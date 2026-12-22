"""Workflows: complaints, fees, announcements, notifications, dashboard and room history."""

from datetime import date, timedelta

import pytest

from tests.conftest import STUDENT_PASSWORD, make_client, sign_in

API = "/api/v1"
NEXT_WEEK = (date.today() + timedelta(days=7)).isoformat()
LAST_WEEK = (date.today() - timedelta(days=7)).isoformat()


@pytest.fixture()
def world(app, client):
    client.post(f"{API}/rooms", json={"roomNumber": "A-101", "floor": 1, "capacity": 3, "status": "Available"})
    for n in (1, 2):
        client.post(f"{API}/students", json={"id": f"HN-{n}", "fullName": f"Student {n}",
                    "email": f"s{n}@example.edu", "phone": f"+92 300 412890{n}", "roomNumber": "A-101"})
        client.put(f"{API}/students/HN-{n}/password", json={"password": STUDENT_PASSWORD})
    student = make_client(app)
    sign_in(student, "HN-1", STUDENT_PASSWORD)
    return client, student


def test_complaint_lifecycle_with_history_and_notifications(world):
    admin, student = world
    created = student.post(f"{API}/me/complaints", json={
        "title": "Broken window", "description": "The window latch in my room is broken.", "category": "Maintenance"})
    assert created.status_code == 201
    code = created.get_json()["data"]["id"]
    assert code == "CMP-0001"

    # Staff sees it, sets priority, assigns, changes status.
    assert admin.get(f"{API}/complaints").get_json()["meta"]["total"] == 1
    patched = admin.patch(f"{API}/complaints/{code}", json={
        "priority": "High", "status": "In Progress", "assignedTo": "admin", "comment": "Sending maintenance today."})
    assert patched.status_code == 200
    data = patched.get_json()["data"]
    assert (data["priority"], data["status"], data["assignedTo"]) == ("High", "In Progress", "admin")
    assert [e["type"] for e in data["history"]] == ["created", "status_changed", "priority_changed", "assigned", "comment"]

    # The student is notified and can follow up.
    notes = student.get(f"{API}/me/notifications").get_json()["data"]
    assert any("In Progress" in n["message"] for n in notes)
    assert student.post(f"{API}/me/complaints/{code}/comments", json={"comment": "Thanks!"}).status_code == 200

    admin.patch(f"{API}/complaints/{code}", json={"status": "Resolved"})
    assert admin.get(f"{API}/complaints/{code}").get_json()["data"]["resolvedAt"] is not None


def test_complaint_validation_and_ownership(app, world):
    admin, student = world
    bad = student.post(f"{API}/me/complaints", json={"title": "x", "description": "short", "category": "Nope"})
    assert bad.status_code == 422
    assert set(bad.get_json()["error"]["details"]["fields"]) == {"title", "description", "category"}
    code = student.post(f"{API}/me/complaints", json={
        "title": "Leaky tap", "description": "The tap in the bathroom leaks.", "category": "Plumbing"}).get_json()["data"]["id"]
    other = make_client(app)
    sign_in(other, "HN-2", STUDENT_PASSWORD)
    assert other.get(f"{API}/me/complaints").get_json()["data"] == []
    assert other.post(f"{API}/me/complaints/{code}/comments", json={"comment": "snoop"}).status_code == 404
    assert admin.patch(f"{API}/complaints/{code}", json={"assignedTo": "nobody"}).status_code == 422


def test_generate_fees_record_payments_and_statuses(world):
    admin, student = world
    generated = admin.post(f"{API}/payments/generate", json={
        "billingMonth": date.today().isoformat(), "amountDue": 15000, "dueDate": NEXT_WEEK})
    assert generated.status_code == 201 and generated.get_json()["data"]["created"] == 2
    again = admin.post(f"{API}/payments/generate", json={
        "billingMonth": date.today().isoformat(), "amountDue": 15000, "dueDate": NEXT_WEEK})
    assert again.get_json()["data"]["created"] == 0  # No duplicates.

    mine = student.get(f"{API}/me/payments").get_json()["data"]
    assert len(mine) == 1 and mine[0]["studentId"] == "HN-1" and mine[0]["status"] == "Pending"
    code = mine[0]["id"]

    partial = admin.post(f"{API}/payments/{code}/record", json={"amount": 5000, "method": "Cash", "reference": "R-1"})
    assert partial.get_json()["data"]["status"] == "Partial"
    assert partial.get_json()["data"]["balance"] == 10000
    too_much = admin.post(f"{API}/payments/{code}/record", json={"amount": 99999, "method": "Cash"})
    assert too_much.status_code == 422
    paid = admin.post(f"{API}/payments/{code}/record", json={"amount": 10000, "method": "Bank Transfer"})
    assert paid.get_json()["data"]["status"] == "Paid"
    assert admin.post(f"{API}/payments/{code}/record", json={"amount": 1, "method": "Cash"}).status_code == 409
    assert any("received" in n["message"] for n in student.get(f"{API}/me/notifications").get_json()["data"])


def test_card_payment_methods_are_refused(world):
    admin, _ = world
    admin.post(f"{API}/payments", json={"studentId": "HN-1", "billingMonth": "2026-12-01", "amountDue": 100, "dueDate": NEXT_WEEK})
    response = admin.post(f"{API}/payments/PAY-0001/record", json={"amount": 10, "method": "Credit Card", "cardNumber": "4111111111111111"})
    assert response.status_code == 422


def test_overdue_and_reminders(world):
    admin, student = world
    admin.post(f"{API}/payments", json={"studentId": "HN-1", "billingMonth": "2026-11-01", "amountDue": 100, "dueDate": LAST_WEEK})
    listing = admin.get(f"{API}/payments?status=Overdue").get_json()
    assert listing["meta"]["total"] == 1
    assert admin.post(f"{API}/payments/remind").get_json()["data"]["sent"] == 1
    assert any(n["severity"] == "critical" for n in student.get(f"{API}/me/notifications").get_json()["data"])


@pytest.mark.parametrize("body", [
    {"amountDue": -5}, {"amountDue": 10.555}, {"amountDue": "abc"}, {"amountDue": 0},
])
def test_amount_validation(world, body):
    admin, _ = world
    payload = {"studentId": "HN-1", "billingMonth": "2026-12-01", "dueDate": NEXT_WEEK, **body}
    assert admin.post(f"{API}/payments", json=payload).status_code == 422


def test_announcements_reach_students_and_respect_expiry(world):
    admin, student = world
    created = admin.post(f"{API}/announcements", json={"title": "Water outage", "body": "Tomorrow 9-11am.", "severity": "warning"})
    assert created.status_code == 201
    assert student.get(f"{API}/me/announcements").get_json()["data"][0]["title"] == "Water outage"
    assert any(n["category"] == "announcement" for n in student.get(f"{API}/me/notifications").get_json()["data"])
    past = admin.post(f"{API}/announcements", json={"title": "Old", "body": "x1", "severity": "info", "expiresAt": "2020-01-01T00:00:00Z"})
    assert past.status_code == 422
    ann_id = created.get_json()["data"]["id"]
    admin.patch(f"{API}/announcements/{ann_id}", json={"isPublished": False})
    assert student.get(f"{API}/me/announcements").get_json()["data"] == []


def test_dashboard_numbers_come_from_the_database(world):
    admin, student = world
    student.post(f"{API}/me/complaints", json={"title": "No water", "description": "There is no water since morning.", "category": "Plumbing"})
    admin.post(f"{API}/payments/generate", json={"billingMonth": date.today().isoformat(), "amountDue": 1000, "dueDate": NEXT_WEEK})
    admin.post(f"{API}/payments/PAY-0001/record", json={"amount": 400, "method": "Cash"})
    data = admin.get(f"{API}/dashboard/summary").get_json()["data"]
    assert data["students"]["total"] == 2
    assert data["rooms"]["total"] == 1 and data["rooms"]["occupiedBeds"] == 2
    assert data["complaints"]["pending"] == 1
    assert (data["fees"]["due"], data["fees"]["collected"], data["fees"]["outstanding"]) == (2000, 400, 1600)


def test_room_history_follows_moves_and_protects_finances(app, world, db):
    from app.models import RoomAllocation
    admin, _ = world
    admin.post(f"{API}/rooms", json={"roomNumber": "B-201", "floor": 2, "capacity": 2, "status": "Available"})
    assert admin.patch(f"{API}/students/HN-1", json={"roomNumber": "B-201"}).status_code == 200
    stays = db.session.query(RoomAllocation).order_by(RoomAllocation.id).all()
    assert len(stays) == 3  # HN-1 first room (closed), HN-1 new room, HN-2
    assert sum(1 for s in stays if s.end_date is None) == 2
    admin.post(f"{API}/payments", json={"studentId": "HN-1", "billingMonth": "2026-12-01", "amountDue": 100, "dueDate": NEXT_WEEK})
    blocked = admin.delete(f"{API}/students/HN-1")
    assert blocked.status_code == 409 and "fee records" in blocked.get_json()["error"]["message"]
