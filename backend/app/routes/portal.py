"""/api/v1/me — the signed-in student's own data. Students can never see anyone else's."""

from datetime import datetime, timezone

from flask import Blueprint
from sqlalchemy import or_, select

from app import security
from app.extensions import db
from app.models import Announcement, Complaint, ComplaintEvent, Notification, Payment, Student
from app.models.base import COMPLAINT_CATEGORIES, utcnow
from app.routes.complaints import add_event
from app.serializers import (announcement_json, complaint_json, notification_json, payment_json,
                             student_json, wifi_account_json)
from app.services import audit, fees
from app.services.common import commit_or_conflict, next_code, not_found
from app.utils.responses import ok
from app.utils.validation import Payload, get_json_object

bp = Blueprint("portal", __name__, url_prefix="/me")


def me() -> Student:
    return db.session.get(Student, security.current_user().id)


@bp.get("")
def profile():
    student = me()
    data = student_json(student)
    data["wifiAccount"] = wifi_account_json(student.wifi_account) if student.wifi_account else None
    return ok(data)


@bp.get("/complaints")
def my_complaints():
    items = db.session.scalars(select(Complaint).where(Complaint.student_id == me().id)
                               .order_by(Complaint.created_at.desc())).all()
    return ok([complaint_json(c, with_events=True) for c in items])


@bp.post("/complaints")
def submit_complaint():
    student = me()
    payload = Payload(get_json_object())
    title = payload.string("title", "Title", min_len=3, max_len=120)
    description = payload.string("description", "Description", min_len=10, max_len=2000)
    category = payload.choice("category", "Category", COMPLAINT_CATEGORIES)
    payload.raise_if_errors()
    complaint = Complaint(complaint_code=next_code(Complaint, Complaint.complaint_code, "CMP", width=4),
                          student_id=student.id, title=title, description=description, category=category)
    db.session.add(complaint)
    db.session.flush()
    add_event(complaint, "created", "student", student.id)
    # Tell administrators (notifications with no recipient are for staff).
    db.session.add(Notification(title="New complaint", message=f"{student.full_name}: {title}",
                                severity="info", category="complaint"))
    audit.record("create", "complaint", complaint.complaint_code)
    commit_or_conflict()
    return ok(complaint_json(complaint, with_events=True), 201, message="Complaint submitted.")


@bp.post("/complaints/<code>/comments")
def comment_on_complaint(code: str):
    student = me()
    complaint = db.session.scalar(select(Complaint).where(Complaint.complaint_code == code.strip().upper(),
                                                          Complaint.student_id == student.id))
    if complaint is None:
        raise not_found("Complaint", code)
    payload = Payload(get_json_object())
    comment = payload.string("comment", "Comment", min_len=2, max_len=2000)
    payload.raise_if_errors()
    add_event(complaint, "comment", "student", student.id, comment=comment)
    complaint.updated_at = utcnow()
    commit_or_conflict()
    return ok(complaint_json(complaint, with_events=True))


@bp.get("/payments")
def my_payments():
    fees.mark_overdue()
    db.session.commit()
    items = db.session.scalars(select(Payment).where(Payment.student_id == me().id)
                               .order_by(Payment.billing_month.desc())).all()
    return ok([payment_json(p) for p in items])


@bp.get("/notifications")
def my_notifications():
    items = db.session.scalars(select(Notification).where(Notification.recipient_student_id == me().id)
                               .order_by(Notification.created_at.desc(), Notification.id.desc()).limit(100)).all()
    return ok([notification_json(n) for n in items])


@bp.patch("/notifications/<int:notification_id>")
def mark_notification_read(notification_id: int):
    item = db.session.scalar(select(Notification).where(Notification.id == notification_id,
                                                        Notification.recipient_student_id == me().id))
    if item is None:
        raise not_found("Notification", str(notification_id))
    if not item.is_read:
        item.is_read, item.read_at = True, utcnow()
        commit_or_conflict()
    return ok(notification_json(item))


@bp.get("/announcements")
def my_announcements():
    now = datetime.now(timezone.utc)
    items = db.session.scalars(
        select(Announcement).where(Announcement.is_published.is_(True),
                                   or_(Announcement.expires_at.is_(None), Announcement.expires_at > now))
        .order_by(Announcement.published_at.desc())).all()
    return ok([announcement_json(a) for a in items])
