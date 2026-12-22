"""/api/v1/announcements — hostel notices written by administrators."""

from datetime import datetime, timezone

from flask import Blueprint
from sqlalchemy import select

from app import security
from app.errors import ApiError
from app.extensions import db
from app.models import Announcement, Student
from app.models.base import NOTIFICATION_SEVERITIES
from app.serializers import announcement_json
from app.services import audit
from app.services.common import commit_or_conflict, not_found
from app.services.notify import notify_student
from app.utils.responses import ok
from app.utils.validation import MISSING, Payload, get_json_object

bp = Blueprint("announcements", __name__, url_prefix="/announcements")


def _get(announcement_id: int) -> Announcement:
    item = db.session.get(Announcement, announcement_id)
    if item is None:
        raise not_found("Announcement", str(announcement_id))
    return item


def _parse_expiry(payload: Payload):
    raw = payload.data.get("expiresAt")
    if raw in (None, ""):
        return None
    try:
        value = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
    except ValueError:
        payload.add_error("expiresAt", "Expiry must be a valid date and time.")
        return None
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


@bp.get("")
def list_announcements():
    items = db.session.scalars(select(Announcement).order_by(Announcement.published_at.desc())).all()
    return ok([announcement_json(a) for a in items], meta={"total": len(items)})


@bp.post("")
def create_announcement():
    payload = Payload(get_json_object())
    title = payload.string("title", "Title", min_len=2, max_len=120)
    body = payload.string("body", "Message", min_len=2, max_len=4000)
    severity = payload.choice("severity", "Severity", NOTIFICATION_SEVERITIES)
    expires = _parse_expiry(payload)
    payload.raise_if_errors()
    now = datetime.now(timezone.utc)
    if expires and expires <= now:
        raise ApiError("Expiry must be in the future.", 422, {"fields": {"expiresAt": "Expiry must be in the future."}})
    item = Announcement(title=title, body=body, severity=severity, published_at=now, expires_at=expires,
                        created_by_admin_id=security.current_user().id)
    db.session.add(item)
    # One notification per student so it shows up in their portal bell.
    for student in db.session.scalars(select(Student)):
        notify_student(student, title, body[:300], severity, "announcement")
    db.session.flush()
    audit.record("create", "announcement", str(item.id), {"severity": severity})
    commit_or_conflict()
    return ok(announcement_json(item), 201, message="Announcement published.")


@bp.patch("/<int:announcement_id>")
def update_announcement(announcement_id: int):
    item = _get(announcement_id)
    payload = Payload(get_json_object(), partial=True)
    title = payload.string("title", "Title", min_len=2, max_len=120)
    body = payload.string("body", "Message", min_len=2, max_len=4000)
    severity = payload.choice("severity", "Severity", NOTIFICATION_SEVERITIES)
    published = payload.boolean("isPublished", "Published")
    payload.raise_if_errors()
    for attr, value in (("title", title), ("body", body), ("severity", severity), ("is_published", published)):
        if value is not MISSING:
            setattr(item, attr, value)
    audit.record("update", "announcement", str(item.id))
    commit_or_conflict()
    return ok(announcement_json(item))


@bp.delete("/<int:announcement_id>")
def delete_announcement(announcement_id: int):
    item = _get(announcement_id)
    db.session.delete(item)
    audit.record("delete", "announcement", str(announcement_id))
    commit_or_conflict()
    return ok({"id": announcement_id})
