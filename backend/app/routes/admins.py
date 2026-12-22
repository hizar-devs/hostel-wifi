"""/api/v1/admins — manage warden (staff) and administrator accounts. Administrators only."""

from flask import Blueprint
from sqlalchemy import func, select
from werkzeug.security import generate_password_hash

from app import security
from app.errors import ApiError
from app.extensions import db
from app.models import AdminUser
from app.models.base import ADMIN_ROLES
from app.services import audit
from app.services.common import commit_or_conflict, not_found
from app.utils.responses import ok
from app.utils.validation import EMAIL_PATTERN, MISSING, Payload, get_json_object

bp = Blueprint("admins", __name__, url_prefix="/admins")
USERNAME_PATTERN = r"[a-z0-9._-]{3,64}"


def admin_json(user: AdminUser) -> dict:
    return {
        "id": user.username,
        "fullName": user.full_name,
        "email": user.email or "",
        "role": user.role,
        "isActive": user.is_active,
        "lastLoginAt": user.last_login_at.isoformat() if user.last_login_at else None,
    }


def _get(username: str) -> AdminUser:
    user = db.session.scalar(select(AdminUser).where(AdminUser.username == username.strip().lower()))
    if user is None:
        raise not_found("Account", username)
    return user


def _active_admin_count() -> int:
    return db.session.scalar(select(func.count()).select_from(AdminUser).where(
        AdminUser.role == "admin", AdminUser.is_active.is_(True))) or 0


@bp.get("")
def list_admins():
    users = db.session.scalars(select(AdminUser).order_by(AdminUser.role, AdminUser.username)).all()
    return ok([admin_json(u) for u in users], meta={"total": len(users)})


@bp.post("")
def create_admin():
    payload = Payload(get_json_object())
    username = payload.string("id", "Username", pattern=USERNAME_PATTERN, max_len=64,
                              pattern_message="Username: 3–64 lowercase letters, numbers, . _ -")
    name = payload.string("fullName", "Full name", min_len=2, max_len=120)
    email = payload.string("email", "Email", required=False, max_len=254, pattern=EMAIL_PATTERN,
                           pattern_message="Enter a valid email address.")
    role = payload.choice("role", "Role", ADMIN_ROLES)
    password = payload.string("password", "Password", min_len=10, max_len=128)
    payload.raise_if_errors()
    username = username.lower()
    if db.session.scalar(select(AdminUser.id).where(AdminUser.username == username)):
        raise ApiError("Please correct the highlighted fields.", 422, {"fields": {"id": "This username is already taken."}})
    user = AdminUser(username=username, full_name=name, email=email or None, role=role,
                     password_hash=generate_password_hash(password))
    db.session.add(user)
    audit.record("create", "admin_user", username, {"role": role})
    commit_or_conflict("This username or email is already used.")
    return ok(admin_json(user), 201, message=f"Created {role} account '{username}'.")


@bp.patch("/<username>")
def update_admin(username: str):
    user = _get(username)
    me = security.current_user()
    payload = Payload(get_json_object(), partial=True)
    name = payload.string("fullName", "Full name", min_len=2, max_len=120)
    email = payload.string("email", "Email", required=False, max_len=254, pattern=EMAIL_PATTERN,
                           pattern_message="Enter a valid email address.")
    role = payload.choice("role", "Role", ADMIN_ROLES)
    active = payload.boolean("isActive", "Active")
    password = payload.string("password", "Password", required=False, min_len=10, max_len=128)
    payload.raise_if_errors()

    is_self = user.id == me.id
    demoting = role is not MISSING and role != "admin" and user.role == "admin"
    deactivating = active is False and user.is_active
    if (demoting or deactivating) and user.role == "admin" and user.is_active:
        if is_self:
            raise ApiError("You cannot remove your own administrator access.", 409)
        if _active_admin_count() <= 1:
            raise ApiError("At least one active administrator is required.", 409)
    changes = {}
    if name is not MISSING:
        user.full_name = name
    if email is not MISSING:
        user.email = email or None
    if role is not MISSING and role != user.role:
        user.role, changes["role"] = role, role
    if active is not MISSING and active != user.is_active:
        user.is_active, changes["isActive"] = active, active
    if password:
        user.password_hash = generate_password_hash(password)
        changes["passwordReset"] = True
    audit.record("update", "admin_user", user.username, changes)
    commit_or_conflict("This email is already used by another account.")
    return ok(admin_json(user), message=f"Updated '{user.username}'.")
