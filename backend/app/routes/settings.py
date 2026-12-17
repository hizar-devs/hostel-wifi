"""/api/v1/settings and /api/v1/audit-logs."""

from flask import Blueprint, request
from sqlalchemy import select

from app.extensions import db
from app.models import AuditLog, SystemSetting
from app.services import audit
from app.services.common import commit_or_conflict
from app.utils.responses import ok
from app.utils.validation import Payload, get_json_object

bp = Blueprint("settings", __name__, url_prefix="/settings")
audit_bp = Blueprint("audit_logs", __name__, url_prefix="/audit-logs")

# Only these settings exist; each has a default and a validation rule.
# Secrets (router passwords etc.) never belong here — they stay in backend/.env.
SETTINGS = {
    "hostelName": {"default": "HostelNet Hostel", "kind": "string", "min": 2, "max": 80,
                   "label": "Hostel name"},
    "supportContact": {"default": "", "kind": "string", "min": 0, "max": 120,
                       "label": "Support contact"},
    "defaultWifiValidityDays": {"default": 180, "kind": "integer", "min": 1, "max": 730,
                                "label": "Default Wi-Fi validity (days)"},
}


def _current_settings() -> dict:
    stored = {row.key: row.value for row in db.session.scalars(select(SystemSetting))}
    return {key: stored.get(key, spec["default"]) for key, spec in SETTINGS.items()}


@bp.get("")
def get_settings():
    return ok(_current_settings())


@bp.route("", methods=["PUT", "PATCH"])
def update_settings():
    data = get_json_object()
    payload = Payload(data, partial=True)
    unknown = sorted(set(data) - set(SETTINGS))
    for key in unknown:
        payload.add_error(key, "Unknown setting.")

    values = {}
    for key, spec in SETTINGS.items():
        if spec["kind"] == "integer":
            value = payload.integer(key, spec["label"], min_value=spec["min"], max_value=spec["max"])
        else:
            value = payload.string(key, spec["label"], required=spec["min"] > 0,
                                   min_len=max(spec["min"], 1), max_len=spec["max"])
        if key in data and value is not None and key not in payload.errors:
            values[key] = value
    payload.raise_if_errors()

    for key, value in values.items():
        row = db.session.get(SystemSetting, key)
        if row is None:
            db.session.add(SystemSetting(key=key, value=value))
        else:
            row.value = value
    audit.record("update", "settings", None, values)
    commit_or_conflict()
    return ok(_current_settings(), message="Settings saved.")


@audit_bp.get("")
def list_audit_logs():
    limit = min(max(request.args.get("limit", 100, type=int), 1), 500)
    query = select(AuditLog).order_by(AuditLog.created_at.desc(), AuditLog.id.desc()).limit(limit)
    if entity := request.args.get("entityType"):
        query = query.where(AuditLog.entity_type == entity)
    logs = db.session.scalars(query).all()
    return ok([
        {
            "id": log.id, "actorType": log.actor_type, "actorId": log.actor_id,
            "action": log.action, "entityType": log.entity_type, "entityId": log.entity_id,
            "details": log.details, "createdAt": log.created_at.isoformat(),
        }
        for log in logs
    ], meta={"total": len(logs)})
