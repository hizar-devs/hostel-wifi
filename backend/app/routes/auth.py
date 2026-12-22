"""/api/v1/auth — sign in, sign out and session status."""

from datetime import datetime, timezone

from flask import Blueprint
from sqlalchemy import select
from werkzeug.security import check_password_hash, generate_password_hash

from app import security
from app.errors import ApiError
from app.extensions import db
from app.models import AdminUser, Student
from app.services import audit
from app.services.common import commit_or_conflict
from app.utils.responses import ok
from app.utils.validation import Payload, get_json_object

bp = Blueprint("auth", __name__, url_prefix="/auth")

# Verified against when the username does not exist, so response time does not
# reveal which usernames are real.
_DUMMY_HASH = generate_password_hash("not-a-real-password")
BAD_LOGIN = "Incorrect username or password."


def user_payload(role: str, user) -> dict:
    if role == "student":
        return {"role": "student", "id": user.student_code, "name": user.full_name, "email": user.email}
    return {"role": role, "id": user.username, "name": user.full_name, "email": user.email}


def _find_account(username: str):
    """Administrators sign in with their username; students with their student ID or email."""
    admin = db.session.scalar(select(AdminUser).where(AdminUser.username == username.lower()))
    if admin is not None:
        return admin.role, admin, admin.is_active
    student = db.session.scalar(
        select(Student).where((Student.student_code == username.upper()) | (Student.email == username.lower()))
    )
    if student is not None:
        return "student", student, student.password_hash is not None
    return None, None, False


@bp.post("/login")
def login():
    payload = Payload(get_json_object())
    username = payload.string("username", "Username", max_len=254)
    password = payload.string("password", "Password", max_len=128)
    payload.raise_if_errors()

    security.check_not_locked(username)
    role, user, usable = _find_account(username)
    stored_hash = user.password_hash if user is not None and usable else _DUMMY_HASH
    valid = check_password_hash(stored_hash, password) and user is not None and usable
    if not valid:
        security.register_failure(username)
        audit.record("login_failed", "session", username.lower()[:64])
        commit_or_conflict()
        raise ApiError(BAD_LOGIN, 401)

    security.clear_failures(username)
    if role != "student":
        user.last_login_at = datetime.now(timezone.utc)
    token = security.login_session(user.id, role)
    audit.record("login", "session", str(user.id), actor_type="student" if role == "student" else "admin",
                 actor_id=user.id)
    commit_or_conflict()
    return ok({"user": user_payload(role, user), "csrfToken": token})


@bp.post("/logout")
def logout():
    from flask import session
    audit.record("logout", "session", None)
    commit_or_conflict()
    session.clear()
    return ok(message="Signed out.")


@bp.get("/session")
def session_status():
    current = security.current_user()
    if current is None:
        return ok({"user": None})
    model = Student if current.role == "student" else AdminUser
    user = db.session.get(model, current.id)
    if user is None or (current.role != "student" and not user.is_active):
        from flask import session
        session.clear()
        return ok({"user": None})
    return ok({"user": user_payload(current.role, user), "csrfToken": security.csrf_token()})


@bp.post("/password")
def change_password():
    current = security.current_user()
    if current is None:
        raise ApiError("Please sign in to continue.", 401)
    payload = Payload(get_json_object())
    old = payload.string("currentPassword", "Current password", max_len=128)
    new = payload.string("newPassword", "New password", min_len=10, max_len=128)
    payload.raise_if_errors()
    model = Student if current.role == "student" else AdminUser
    user = db.session.get(model, current.id)
    if not user.password_hash or not check_password_hash(user.password_hash, old):
        raise ApiError("Current password is incorrect.", 403)
    if old == new:
        raise ApiError("Choose a password different from the current one.", 422)
    user.password_hash = generate_password_hash(new)
    audit.record("password_changed", "user", str(user.id), actor_type="student" if current.role == "student" else "admin", actor_id=user.id)
    commit_or_conflict()
    return ok(message="Password updated.")
