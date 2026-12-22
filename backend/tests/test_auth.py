"""Authentication, authorization (roles), CSRF protection and login throttling."""

import pytest

from tests.conftest import ADMIN_PASSWORD, STUDENT_PASSWORD, make_client, sign_in

API = "/api/v1"
PROTECTED = ["/students", "/rooms", "/wifi-accounts", "/access-points", "/dashboard/summary",
             "/notifications", "/complaints", "/payments", "/announcements", "/settings", "/audit-logs", "/me"]


@pytest.mark.parametrize("path", PROTECTED)
def test_every_endpoint_requires_sign_in(anon_client, path):
    response = anon_client.get(API + path)
    assert response.status_code == 401
    assert response.get_json()["status"] == "error"


def test_health_and_session_status_are_public(anon_client):
    assert anon_client.get(f"{API}/health").status_code == 200
    body = anon_client.get(f"{API}/auth/session").get_json()
    assert body["data"]["user"] is None


def test_login_success_never_returns_hashes(anon_client, admin_user):
    response = sign_in(anon_client, "admin", ADMIN_PASSWORD)
    assert response.status_code == 200
    text = response.get_data(as_text=True)
    assert "password" not in text.lower().replace("csrftoken", "")
    assert response.get_json()["data"]["user"]["role"] == "admin"
    cookie = response.headers["Set-Cookie"]
    assert "HttpOnly" in cookie and "SameSite=Lax" in cookie


def test_wrong_password_and_unknown_user_look_identical(anon_client, admin_user):
    wrong = sign_in(anon_client, "admin", "nope-nope-nope")
    unknown = sign_in(anon_client, "ghost", "nope-nope-nope")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.get_json()["error"]["message"] == unknown.get_json()["error"]["message"]


def test_inactive_admin_cannot_sign_in(anon_client, admin_user, db):
    admin_user.is_active = False
    db.session.commit()
    assert sign_in(anon_client, "admin", ADMIN_PASSWORD).status_code == 401


def test_lockout_after_repeated_failures(anon_client, admin_user):
    for _ in range(5):
        assert sign_in(anon_client, "admin", "wrong-password").status_code == 401
    # Even the correct password is refused while locked.
    assert sign_in(anon_client, "admin", ADMIN_PASSWORD).status_code == 429


def test_logout_ends_the_session(client):
    assert client.get(f"{API}/students").status_code == 200
    assert client.post(f"{API}/auth/logout").status_code == 200
    assert client.get(f"{API}/students").status_code == 401


def test_changes_need_csrf_token(app, admin_user):
    client = make_client(app)
    sign_in(client, "admin", ADMIN_PASSWORD)
    client.csrf = None  # Browser forgot the header (e.g. a forged cross-site request).
    response = client.post(f"{API}/rooms", json={"roomNumber": "B-1", "floor": 1, "capacity": 2, "status": "Available"})
    assert response.status_code == 403
    client.csrf = "wrong-token"
    assert client.post(f"{API}/rooms", json={}).status_code == 403


def test_staff_cannot_use_admin_only_areas(app, staff_user):
    client = make_client(app)
    assert sign_in(client, "staff", ADMIN_PASSWORD).status_code == 200
    assert client.get(f"{API}/students").status_code == 200
    assert client.get(f"{API}/settings").status_code == 403
    assert client.get(f"{API}/audit-logs").status_code == 403


@pytest.fixture()
def student_client(app, client):
    client.post(f"{API}/rooms", json={"roomNumber": "A-101", "floor": 1, "capacity": 2, "status": "Available"})
    client.post(f"{API}/students", json={"id": "HN-1", "fullName": "Amina Khan", "email": "amina@example.edu",
                                         "phone": "+92 300 4128901", "roomNumber": "A-101"})
    client.post(f"{API}/students", json={"id": "HN-2", "fullName": "Bilal Ahmed", "email": "bilal@example.edu",
                                         "phone": "+92 300 4128902", "roomNumber": "A-101"})
    for code in ("HN-1", "HN-2"):
        assert client.put(f"{API}/students/{code}/password", json={"password": STUDENT_PASSWORD}).status_code == 200
    student = make_client(app)
    assert sign_in(student, "HN-1", STUDENT_PASSWORD).status_code == 200
    return student


def test_students_cannot_reach_admin_endpoints(student_client):
    for path in ("/students", "/dashboard/summary", "/complaints", "/payments", "/settings"):
        assert student_client.get(API + path).status_code == 403
    assert student_client.post(f"{API}/students", json={}).status_code == 403


def test_admins_cannot_use_student_portal(client):
    assert client.get(f"{API}/me").status_code == 403


def test_student_can_log_in_with_email_and_sees_only_own_profile(app, student_client):
    other = make_client(app)
    assert sign_in(other, "bilal@example.edu", STUDENT_PASSWORD).status_code == 200
    assert student_client.get(f"{API}/me").get_json()["data"]["id"] == "HN-1"
    assert other.get_json if False else other.get(f"{API}/me").get_json()["data"]["id"] == "HN-2"


def test_student_without_portal_password_cannot_sign_in(app, client):
    client.post(f"{API}/rooms", json={"roomNumber": "A-101", "floor": 1, "capacity": 2, "status": "Available"})
    client.post(f"{API}/students", json={"id": "HN-9", "fullName": "No Login", "email": "n@example.edu",
                                         "phone": "+92 300 4128909", "roomNumber": "A-101"})
    assert sign_in(make_client(app), "HN-9", "anything-at-all").status_code == 401


def test_change_password_flow(app, student_client):
    bad = student_client.post(f"{API}/auth/password", json={"currentPassword": "wrong", "newPassword": "brand-new-password"})
    assert bad.status_code == 403
    weak = student_client.post(f"{API}/auth/password", json={"currentPassword": STUDENT_PASSWORD, "newPassword": "short"})
    assert weak.status_code == 422
    good = student_client.post(f"{API}/auth/password", json={"currentPassword": STUDENT_PASSWORD, "newPassword": "brand-new-password"})
    assert good.status_code == 200
    assert sign_in(make_client(app), "HN-1", "brand-new-password").status_code == 200


def test_responses_carry_security_headers(client):
    response = client.get(f"{API}/students")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Cache-Control"] == "no-store"


def test_audit_log_records_actor_but_no_secrets(client, db):
    from app.models import AuditLog
    client.post(f"{API}/rooms", json={"roomNumber": "C-1", "floor": 1, "capacity": 2, "status": "Available"})
    entry = db.session.query(AuditLog).filter_by(action="create", entity_type="room").one()
    assert entry.actor_type == "admin" and entry.actor_id is not None
    assert ADMIN_PASSWORD not in str(db.session.query(AuditLog).all()[0].details)


# --- Warden / administrator management ---------------------------------------

def test_admin_creates_a_warden_who_can_sign_in_but_not_manage_accounts(app, client):
    created = client.post(f"{API}/admins", json={"id": "warden1", "fullName": "Hostel Warden", "role": "staff",
                                                 "password": "warden-password-1"})
    assert created.status_code == 201 and created.get_json()["data"]["role"] == "staff"
    assert "password" not in created.get_data(as_text=True).lower()
    warden = make_client(app)
    assert sign_in(warden, "warden1", "warden-password-1").status_code == 200
    assert warden.get(f"{API}/students").status_code == 200
    assert warden.get(f"{API}/admins").status_code == 403
    assert warden.post(f"{API}/admins", json={}).status_code == 403


def test_account_validation_and_duplicates(client):
    bad = client.post(f"{API}/admins", json={"id": "A", "fullName": "x", "role": "root", "password": "short"})
    assert bad.status_code == 422
    assert set(bad.get_json()["error"]["details"]["fields"]) == {"id", "fullName", "role", "password"}
    body = {"id": "warden2", "fullName": "Second Warden", "role": "staff", "password": "warden-password-2"}
    assert client.post(f"{API}/admins", json=body).status_code == 201
    assert client.post(f"{API}/admins", json=body).status_code == 422


def test_deactivated_warden_cannot_sign_in_and_password_reset_works(app, client):
    client.post(f"{API}/admins", json={"id": "warden3", "fullName": "Third Warden", "role": "staff",
                                       "password": "warden-password-3"})
    assert client.patch(f"{API}/admins/warden3", json={"password": "brand-new-password-3"}).status_code == 200
    assert sign_in(make_client(app), "warden3", "warden-password-3").status_code == 401
    assert sign_in(make_client(app), "warden3", "brand-new-password-3").status_code == 200
    client.patch(f"{API}/admins/warden3", json={"isActive": False})
    assert sign_in(make_client(app), "warden3", "brand-new-password-3").status_code == 401


def test_cannot_lock_out_the_last_administrator(client):
    assert client.patch(f"{API}/admins/admin", json={"isActive": False}).status_code == 409
    assert client.patch(f"{API}/admins/admin", json={"role": "staff"}).status_code == 409
