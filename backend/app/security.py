"""Authentication guard, CSRF protection, login throttling and security headers.

Rules (applied to every /api/v1 request in `guard`):
  * Public:       health check, login endpoints, session status.
  * Admin area:   any signed-in administrator or staff member.
  * Admin only:   settings and the audit log (role "admin"; "staff" is refused).
  * Student area: /api/v1/me/* for signed-in students only.
  * Every POST/PUT/PATCH/DELETE needs the X-CSRF-Token header issued at login.
"""

import hmac
import secrets
import time
from dataclasses import dataclass

from flask import Flask, current_app, g, request, session

from app.errors import ApiError

# Blueprint names (Flask endpoint prefixes) that need no session.
PUBLIC_ENDPOINTS = {"api_v1.health.health_v1", "api_v1.auth.login", "api_v1.auth.session_status"}
# Endpoints that are exempt from the CSRF header because there is no session yet.
CSRF_EXEMPT = {"api_v1.auth.login"}
ADMIN_ONLY_BLUEPRINTS = {"api_v1.settings", "api_v1.audit_logs", "api_v1.admins"}
STUDENT_BLUEPRINT = "api_v1.portal"
ANY_SIGNED_IN_BLUEPRINTS = {"api_v1.auth"}
UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}

MAX_FAILED_LOGINS = 5
LOCKOUT_SECONDS = 15 * 60
_failures: dict[str, tuple[int, float]] = {}


@dataclass
class CurrentUser:
    id: int
    role: str  # "admin" | "staff" | "student"

    @property
    def is_staff_side(self) -> bool:
        return self.role in ("admin", "staff")


def current_user() -> CurrentUser | None:
    if "user_id" in session and "role" in session:
        return CurrentUser(session["user_id"], session["role"])
    return None


def login_session(user_id: int, role: str) -> str:
    session.clear()  # Drop any old session (prevents session fixation).
    session.permanent = True
    session["user_id"] = user_id
    session["role"] = role
    session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]


def csrf_token() -> str:
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]


# --- Login throttling (in memory: one server process; resets on restart) --------

def _throttle_key(username: str) -> str:
    return f"{request.remote_addr}|{username.lower()}"


def check_not_locked(username: str) -> None:
    count, since = _failures.get(_throttle_key(username), (0, 0.0))
    if count >= MAX_FAILED_LOGINS:
        remaining = int(since + LOCKOUT_SECONDS - time.time())
        if remaining > 0:
            raise ApiError(
                f"Too many failed sign-in attempts. Try again in {remaining // 60 + 1} minutes.", 429
            )
        _failures.pop(_throttle_key(username), None)


def register_failure(username: str) -> None:
    key = _throttle_key(username)
    count, _ = _failures.get(key, (0, 0.0))
    _failures[key] = (count + 1, time.time())


def clear_failures(username: str) -> None:
    _failures.pop(_throttle_key(username), None)


def reset_throttle() -> None:
    _failures.clear()


# --- Request guard --------------------------------------------------------------

def guard() -> None:
    endpoint = request.endpoint or ""
    if request.method == "OPTIONS" or endpoint in PUBLIC_ENDPOINTS:
        return
    user = current_user()
    if user is None:
        raise ApiError("Please sign in to continue.", 401)

    from app.extensions import db
    from app.models import AdminUser, Student

    account = db.session.get(Student if user.role == "student" else AdminUser, user.id)
    if account is None or not account.is_active:
        session.clear()  # Deactivated or removed since sign-in: end the session at once.
        raise ApiError("Your account is no longer active. Please contact the hostel office.", 401)

    blueprint = endpoint.rsplit(".", 1)[0]
    if blueprint in ANY_SIGNED_IN_BLUEPRINTS:
        pass
    elif blueprint == STUDENT_BLUEPRINT:
        if user.role != "student":
            raise ApiError("This area is for students only.", 403)
    else:
        if not user.is_staff_side:
            raise ApiError("You do not have permission to do that.", 403)
        if blueprint in ADMIN_ONLY_BLUEPRINTS and user.role != "admin":
            raise ApiError("Only administrators can do that.", 403)

    if request.method in UNSAFE_METHODS and endpoint not in CSRF_EXEMPT:
        sent = request.headers.get("X-CSRF-Token", "")
        if not sent or not hmac.compare_digest(sent, session.get("csrf", "")):
            raise ApiError("Security token missing or invalid. Refresh the page and try again.", 403)
    g.current_user = user


def add_security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
    if current_app.config.get("APP_ENV") == "production":
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


def init_security(app: Flask) -> None:
    app.after_request(add_security_headers)
