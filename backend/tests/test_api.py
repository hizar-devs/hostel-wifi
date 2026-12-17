"""End-to-end API tests: CRUD, validation, conflicts and linked updates."""

from datetime import date, timedelta

import pytest

API = "/api/v1"
FUTURE = (date.today() + timedelta(days=200)).isoformat()


def post(client, path, body):
    return client.post(f"{API}{path}", json=body)


@pytest.fixture()
def room(client):
    response = post(client, "/rooms", {"roomNumber": "a-101", "floor": 1, "capacity": 2, "status": "Available"})
    assert response.status_code == 201, response.get_json()
    return response.get_json()["data"]


@pytest.fixture()
def student(client, room):
    response = post(client, "/students", {
        "id": "hn-2026-001", "fullName": "Amina Khan", "email": "Amina@Example.edu",
        "phone": "+92 300 4128901", "roomNumber": "A-101", "wifiStatus": "Inactive",
    })
    assert response.status_code == 201, response.get_json()
    return response.get_json()["data"]


# --- Rooms --------------------------------------------------------------------

def test_room_create_matches_frontend_shape(room):
    assert room == {"roomNumber": "A-101", "floor": 1, "capacity": 2,
                    "status": "Available", "assignedStudents": 0}


def test_room_validation_reports_every_field(client):
    response = post(client, "/rooms", {"roomNumber": "A 1!", "floor": 99, "capacity": "x", "status": "Nope"})
    assert response.status_code == 422
    fields = response.get_json()["error"]["details"]["fields"]
    assert set(fields) == {"roomNumber", "floor", "capacity", "status"}


def test_room_number_duplicate_is_rejected(client, room):
    response = post(client, "/rooms", {"roomNumber": "A-101", "floor": 1, "capacity": 2, "status": "Available"})
    assert response.status_code == 422
    assert "already exists" in response.get_json()["error"]["details"]["fields"]["roomNumber"]


def test_room_with_students_cannot_be_deleted(client, student):
    response = client.delete(f"{API}/rooms/A-101")
    assert response.status_code == 409
    assert client.get(f"{API}/rooms/A-101").status_code == 200


def test_room_capacity_cannot_drop_below_occupancy(client, student):
    post(client, "/students", {"id": "HN-2", "fullName": "Bilal Ahmed", "email": "b@example.edu",
                               "phone": "0300 1234567", "roomNumber": "A-101"})
    response = client.patch(f"{API}/rooms/A-101", json={"capacity": 1})
    assert response.status_code == 422


def test_room_rename_keeps_students_assigned(client, student):
    response = client.patch(f"{API}/rooms/A-101", json={"roomNumber": "A-111"})
    assert response.status_code == 200
    assert client.get(f"{API}/students/HN-2026-001").get_json()["data"]["roomNumber"] == "A-111"


# --- Students -----------------------------------------------------------------

def test_student_create_normalizes_and_updates_room_status(client, student):
    assert student["id"] == "HN-2026-001"
    assert student["email"] == "amina@example.edu"
    assert student["hasWifiAccount"] is False
    room = client.get(f"{API}/rooms/A-101").get_json()["data"]
    assert room["status"] == "Occupied" and room["assignedStudents"] == 1


def test_student_requires_existing_room(client):
    response = post(client, "/students", {"id": "HN-9", "fullName": "Zara", "email": "z@example.edu",
                                          "phone": "0300 1234567", "roomNumber": "Z-999"})
    assert response.status_code == 422
    assert "does not exist" in response.get_json()["error"]["details"]["fields"]["roomNumber"]


def test_full_room_rejects_new_student(client, student):
    post(client, "/students", {"id": "HN-2", "fullName": "Bilal Ahmed", "email": "b@example.edu",
                               "phone": "0300 1234567", "roomNumber": "A-101"})
    response = post(client, "/students", {"id": "HN-3", "fullName": "Sana Ali", "email": "s@example.edu",
                                          "phone": "0300 7654321", "roomNumber": "A-101"})
    assert response.status_code == 409
    assert "full" in response.get_json()["error"]["message"]


def test_student_email_must_be_unique(client, student):
    response = post(client, "/students", {"id": "HN-2", "fullName": "Copy", "email": "AMINA@example.edu",
                                          "phone": "0300 1234567", "roomNumber": "A-101"})
    assert response.status_code == 422
    assert "email" in response.get_json()["error"]["details"]["fields"]


def test_student_patch_and_put(client, student):
    assert client.patch(f"{API}/students/HN-2026-001", json={"phone": "0333 1112223"}).status_code == 200
    incomplete = client.put(f"{API}/students/HN-2026-001", json={"phone": "0333 1112223"})
    assert incomplete.status_code == 422  # PUT needs every field


def test_student_delete_frees_room(client, student):
    assert client.delete(f"{API}/students/HN-2026-001").status_code == 200
    assert client.get(f"{API}/students/HN-2026-001").status_code == 404
    assert client.get(f"{API}/rooms/A-101").get_json()["data"]["status"] == "Available"


def test_invalid_json_body_is_rejected(client):
    response = client.post(f"{API}/students", data="not json", content_type="application/json")
    assert response.status_code == 400


# --- Wi-Fi accounts -------------------------------------------------------------

def make_account(client, status="Active"):
    return post(client, "/wifi-accounts", {
        "studentId": "HN-2026-001", "username": "Amina.Khan", "password": "demo-pass-123",
        "assignedRoom": "IGNORED", "status": status, "expiryDate": FUTURE,
    })


def test_wifi_account_create_hides_password_and_syncs_student(client, student):
    response = make_account(client)
    assert response.status_code == 201
    body = response.get_data(as_text=True)
    assert "demo-pass-123" not in body and "password" not in body.lower()
    data = response.get_json()["data"]
    assert data["id"] == "WIFI-001" and data["username"] == "amina.khan"
    assert data["assignedRoom"] == "A-101"  # derived from the student, not the request
    assert client.get(f"{API}/students/HN-2026-001").get_json()["data"]["wifiStatus"] == "Active"


def test_wifi_account_password_is_hashed_in_database(client, db, student):
    from app.models import WifiAccount

    make_account(client)
    stored = db.session.query(WifiAccount).one().password_hash
    assert stored != "demo-pass-123" and len(stored) > 30


def test_one_wifi_account_per_student(client, student):
    make_account(client)
    second = post(client, "/wifi-accounts", {"studentId": "HN-2026-001", "username": "other",
                                             "password": "another-pass", "status": "Active",
                                             "expiryDate": FUTURE})
    assert second.status_code == 422


def test_suspending_account_deactivates_student(client, student):
    make_account(client)
    response = client.patch(f"{API}/wifi-accounts/WIFI-001", json={"status": "Suspended"})
    assert response.status_code == 200
    assert client.get(f"{API}/students/HN-2026-001").get_json()["data"]["wifiStatus"] == "Inactive"
    # The student form cannot silently re-activate a suspended account.
    blocked = client.patch(f"{API}/students/HN-2026-001", json={"wifiStatus": "Active"})
    assert blocked.status_code == 409


def test_wifi_validation_and_bad_date(client, student):
    response = post(client, "/wifi-accounts", {"studentId": "HN-2026-001", "username": "a!",
                                               "password": "short", "status": "On",
                                               "expiryDate": "2026-02-30"})
    fields = response.get_json()["error"]["details"]["fields"]
    assert response.status_code == 422
    assert set(fields) == {"username", "password", "status", "expiryDate"}


def test_deleting_student_deletes_wifi_account(client, student):
    make_account(client)
    client.delete(f"{API}/students/HN-2026-001")
    assert client.get(f"{API}/wifi-accounts/WIFI-001").status_code == 404


# --- Access points ----------------------------------------------------------------

AP = {"id": "ap-101", "name": "AP-BlockA-F1", "floor": 1, "location": "Block A • East",
      "ipAddress": "192.168.10.11", "model": "UniFi U6 Pro", "status": "Online"}


def test_access_point_crud_and_monitoring_label(client):
    created = post(client, "/access-points", AP)
    assert created.status_code == 201
    data = created.get_json()["data"]
    assert data["id"] == "AP-101"
    assert data["monitoring"]["source"] == "none"  # no fake live metrics
    assert client.patch(f"{API}/access-points/AP-101", json={"status": "Maintenance"}).status_code == 200
    assert client.delete(f"{API}/access-points/AP-101").status_code == 200


def test_access_point_rejects_public_ip_and_duplicates(client):
    post(client, "/access-points", AP)
    public = post(client, "/access-points", {**AP, "id": "AP-102", "name": "Other", "ipAddress": "8.8.8.8"})
    assert "ipAddress" in public.get_json()["error"]["details"]["fields"]
    duplicate = post(client, "/access-points", {**AP, "id": "AP-103", "name": "Other2"})
    assert "ipAddress" in duplicate.get_json()["error"]["details"]["fields"]


# --- Dashboard, settings, notifications, audit ------------------------------------

def test_dashboard_summary_counts_real_records(client, student):
    make_account(client)
    post(client, "/access-points", AP)
    data = client.get(f"{API}/dashboard/summary").get_json()["data"]
    assert data["students"] == {"total": 1, "withActiveWifi": 1}
    assert data["rooms"]["total"] == 1 and data["rooms"]["occupied"] == 1
    assert data["rooms"]["totalBeds"] == 2 and data["rooms"]["occupiedBeds"] == 1
    assert data["wifiAccounts"]["active"] == 1
    assert data["accessPoints"]["online"] == 1
    assert data["network"]["source"] == "none"


def test_settings_defaults_validation_and_save(client):
    assert client.get(f"{API}/settings").get_json()["data"]["defaultWifiValidityDays"] == 180
    bad = client.patch(f"{API}/settings", json={"defaultWifiValidityDays": 0, "routerPassword": "x"})
    assert bad.status_code == 422
    assert set(bad.get_json()["error"]["details"]["fields"]) == {"defaultWifiValidityDays", "routerPassword"}
    saved = client.patch(f"{API}/settings", json={"hostelName": "Sunrise Hostel"})
    assert saved.get_json()["data"]["hostelName"] == "Sunrise Hostel"


def test_notifications_lifecycle(client):
    created = post(client, "/notifications", {"title": "Maintenance", "message": "Block B router reboot",
                                              "severity": "warning"})
    assert created.status_code == 201
    item_id = created.get_json()["data"]["id"]
    assert client.patch(f"{API}/notifications/{item_id}", json={"isRead": True}).get_json()["data"]["isRead"]
    assert client.get(f"{API}/notifications?unread=1").get_json()["meta"]["total"] == 0
    assert client.delete(f"{API}/notifications/{item_id}").status_code == 200


def test_changes_are_audited_without_secrets(client, student):
    make_account(client)
    client.patch(f"{API}/wifi-accounts/WIFI-001", json={"password": "new-secret-pass"})
    logs = client.get(f"{API}/audit-logs").get_json()["data"]
    actions = {(log["entityType"], log["action"]) for log in logs}
    assert {("room", "create"), ("student", "create"), ("wifi_account", "create"),
            ("wifi_account", "update")} <= actions
    text = client.get(f"{API}/audit-logs").get_data(as_text=True)
    assert "new-secret-pass" not in text and "demo-pass-123" not in text


def test_floors_are_created_automatically(client, room):
    floors = client.get(f"{API}/floors").get_json()["data"]
    assert floors == [{"number": 1, "name": None, "roomCount": 1, "accessPointCount": 0}]
