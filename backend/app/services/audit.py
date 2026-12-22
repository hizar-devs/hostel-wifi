"""Audit trail: who changed what. Entries join the caller's transaction."""

from flask import has_request_context, request, session

from app.extensions import db
from app.models import AuditLog

# Field names whose values must never be written to the audit log.
_SECRET_FIELDS = {"password", "passwordHash", "password_hash", "secret", "token"}


def record(action: str, entity_type: str, entity_id: str | None, details: dict | None = None,
           actor_type: str = "system", actor_id: int | None = None) -> None:
    """Add an audit entry to the current session (committed with the change)."""
    if actor_type == "system" and has_request_context() and "user_id" in session:
        actor_type = "student" if session.get("role") == "student" else "admin"
        actor_id = session["user_id"]
    safe_details = (
        {key: value for key, value in details.items() if key not in _SECRET_FIELDS}
        if details
        else None
    )
    db.session.add(
        AuditLog(
            actor_type=actor_type,
            actor_id=actor_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=safe_details,
            ip_address=request.remote_addr if has_request_context() else None,
        )
    )
