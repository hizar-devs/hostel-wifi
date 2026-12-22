"""/api/v1/complaints — administrator view of student complaints."""

from flask import Blueprint, request
from sqlalchemy import func, or_, select

from app import security
from app.extensions import db
from app.models import AdminUser, Complaint, ComplaintEvent, Student
from app.models.base import COMPLAINT_PRIORITIES, COMPLAINT_STATUSES, utcnow
from app.serializers import complaint_json
from app.services import audit
from app.services.common import commit_or_conflict, not_found
from app.services.notify import notify_student
from app.utils.responses import ok
from app.utils.validation import MISSING, Payload, get_json_object

bp = Blueprint("complaints", __name__, url_prefix="/complaints")


def get_complaint(code: str) -> Complaint:
    complaint = db.session.scalar(select(Complaint).where(Complaint.complaint_code == code.strip().upper()))
    if complaint is None:
        raise not_found("Complaint", code)
    return complaint


def add_event(complaint, event_type, actor_type, actor_id, old=None, new=None, comment=None):
    db.session.add(ComplaintEvent(complaint_id=complaint.id, event_type=event_type, actor_type=actor_type,
                                  actor_id=actor_id, old_value=old, new_value=new, comment=comment))


@bp.get("")
def list_complaints():
    query = select(Complaint).join(Complaint.student).order_by(Complaint.created_at.desc(), Complaint.id.desc())
    if (status := request.args.get("status")) in COMPLAINT_STATUSES:
        query = query.where(Complaint.status == status)
    if (priority := request.args.get("priority")) in COMPLAINT_PRIORITIES:
        query = query.where(Complaint.priority == priority)
    if search := request.args.get("search", "").strip().lower():
        like = f"%{search}%"
        query = query.where(or_(func.lower(Complaint.title).like(like),
                                func.lower(Complaint.complaint_code).like(like),
                                func.lower(Student.full_name).like(like)))
    items = db.session.scalars(query).all()
    return ok([complaint_json(c) for c in items], meta={"total": len(items)})


@bp.get("/<code>")
def get_one(code: str):
    return ok(complaint_json(get_complaint(code), with_events=True))


@bp.route("/<code>", methods=["PATCH"])
def update_complaint(code: str):
    complaint = get_complaint(code)
    user = security.current_user()
    payload = Payload(get_json_object(), partial=True)
    status = payload.choice("status", "Status", COMPLAINT_STATUSES)
    priority = payload.choice("priority", "Priority", COMPLAINT_PRIORITIES)
    comment = payload.string("comment", "Comment", required=False, max_len=2000)
    assignee_name = MISSING
    if "assignedTo" in payload.data:
        raw = payload.data["assignedTo"]
        assignee_name = None if raw in (None, "") else str(raw).strip().lower()
    assignee = None
    if assignee_name:
        assignee = db.session.scalar(select(AdminUser).where(AdminUser.username == assignee_name,
                                                              AdminUser.is_active.is_(True)))
        if assignee is None:
            payload.add_error("assignedTo", "No active staff member has that username.")
    payload.raise_if_errors()

    student_message = None
    if status is not MISSING and status != complaint.status:
        add_event(complaint, "status_changed", "admin", user.id, complaint.status, status)
        complaint.status = status
        complaint.resolved_at = utcnow() if status in ("Resolved", "Closed") else None
        student_message = f"Your complaint {complaint.complaint_code} is now {status}."
    if priority is not MISSING and priority != complaint.priority:
        add_event(complaint, "priority_changed", "admin", user.id, complaint.priority, priority)
        complaint.priority = priority
    if assignee_name is not MISSING:
        previous = complaint.assigned_admin.username if complaint.assigned_admin else None
        if previous != assignee_name:
            add_event(complaint, "assigned", "admin", user.id, previous, assignee_name)
            complaint.assigned_admin_id = assignee.id if assignee else None
    if comment:
        add_event(complaint, "comment", "admin", user.id, comment=comment)
        student_message = student_message or f"Staff replied on your complaint {complaint.complaint_code}."
    if student_message:
        notify_student(complaint.student, "Complaint update", student_message, "info", "complaint")
    complaint.updated_at = utcnow()
    audit.record("update", "complaint", complaint.complaint_code,
                 {k: v for k, v in (("status", status), ("priority", priority)) if v is not MISSING})
    commit_or_conflict()
    return ok(complaint_json(complaint, with_events=True), message=f"Updated {complaint.complaint_code}.")
