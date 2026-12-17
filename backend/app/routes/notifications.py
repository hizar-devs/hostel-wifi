"""/api/v1/notifications — administrator notifications."""

from flask import Blueprint, request
from sqlalchemy import select

from app.extensions import db
from app.models import Notification
from app.models.base import NOTIFICATION_SEVERITIES, utcnow
from app.serializers import notification_json
from app.services import audit
from app.services.common import commit_or_conflict, not_found
from app.utils.responses import ok
from app.utils.validation import Payload, get_json_object

bp = Blueprint("notifications", __name__, url_prefix="/notifications")


def _get(notification_id: int) -> Notification:
    item = db.session.get(Notification, notification_id)
    if item is None:
        raise not_found("Notification", str(notification_id))
    return item


@bp.get("")
def list_notifications():
    query = (select(Notification).where(Notification.recipient_student_id.is_(None))
             .order_by(Notification.created_at.desc(), Notification.id.desc()).limit(100))
    if request.args.get("unread") in ("1", "true"):
        query = query.where(Notification.is_read.is_(False))
    items = db.session.scalars(query).all()
    return ok([notification_json(n) for n in items], meta={"total": len(items)})


@bp.post("")
def create_notification():
    payload = Payload(get_json_object())
    title = payload.string("title", "Title", min_len=2, max_len=120)
    message = payload.string("message", "Message", min_len=2, max_len=2000)
    severity = payload.choice("severity", "Severity", NOTIFICATION_SEVERITIES)
    category = payload.string("category", "Category", required=False, max_len=40)
    payload.raise_if_errors()

    item = Notification(title=title, message=message, severity=severity, category=category or None)
    db.session.add(item)
    db.session.flush()
    audit.record("create", "notification", str(item.id), {"severity": severity})
    commit_or_conflict()
    return ok(notification_json(item), 201)


@bp.patch("/<int:notification_id>")
def update_notification(notification_id: int):
    item = _get(notification_id)
    payload = Payload(get_json_object(), partial=True)
    is_read = payload.boolean("isRead", "Read status")
    payload.raise_if_errors()
    if is_read is True and not item.is_read:
        item.is_read, item.read_at = True, utcnow()
    elif is_read is False:
        item.is_read, item.read_at = False, None
    commit_or_conflict()
    return ok(notification_json(item))


@bp.delete("/<int:notification_id>")
def delete_notification(notification_id: int):
    item = _get(notification_id)
    db.session.delete(item)
    audit.record("delete", "notification", str(notification_id))
    commit_or_conflict()
    return ok({"id": notification_id})
