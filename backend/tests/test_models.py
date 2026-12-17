"""Database-level rules: uniqueness, allowed values, and linked deletes."""

from datetime import date, datetime, timedelta, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app.models import (
    AuditLog,
    Floor,
    NetworkUsageRecord,
    Room,
    Student,
    SystemSetting,
    WifiAccount,
)


def make_room(db, number="A-101", floor_number=1, capacity=2):
    floor = db.session.query(Floor).filter_by(number=floor_number).one_or_none()
    if floor is None:
        floor = Floor(number=floor_number)
        db.session.add(floor)
    room = Room(room_number=number, floor=floor, capacity=capacity, status="Available")
    db.session.add(room)
    db.session.commit()
    return room


def make_student(db, room, code="HN-2026-001", email="amina@example.edu"):
    student = Student(
        student_code=code, full_name="Amina Khan", email=email,
        phone="+92 300 0000000", room=room, wifi_status="Inactive",
    )
    db.session.add(student)
    db.session.commit()
    return student


def test_codes_and_emails_are_normalized(db):
    room = make_room(db, number=" a-101 ")
    student = make_student(db, room, code="hn-2026-001", email="Amina@Example.EDU")
    assert room.room_number == "A-101"
    assert student.student_code == "HN-2026-001"
    assert student.email == "amina@example.edu"


def test_room_number_is_unique_ignoring_case(db):
    make_room(db, number="A-101")
    with pytest.raises(IntegrityError):
        make_room(db, number="a-101")
    db.session.rollback()


def test_room_capacity_check_constraint(db):
    with pytest.raises(IntegrityError):
        make_room(db, capacity=50)
    db.session.rollback()


def test_room_status_check_constraint(db):
    room = make_room(db)
    room.status = "Flooded"
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_room_with_students_cannot_be_deleted(db):
    room = make_room(db)
    make_student(db, room)
    db.session.delete(room)
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_one_wifi_account_per_student(db):
    student = make_student(db, make_room(db))
    expiry = date.today() + timedelta(days=30)
    db.session.add(WifiAccount(account_code="WIFI-001", student=student, username="amina",
                               password_hash="x", status="Active", expiry_date=expiry))
    db.session.commit()
    db.session.add(WifiAccount(account_code="WIFI-002", student_id=student.id, username="amina2",
                               password_hash="x", status="Active", expiry_date=expiry))
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_deleting_student_removes_wifi_account_and_usage(db):
    student = make_student(db, make_room(db))
    account = WifiAccount(account_code="WIFI-001", student=student, username="amina",
                          password_hash="x", status="Active",
                          expiry_date=date.today() + timedelta(days=30))
    db.session.add(account)
    db.session.commit()
    start = datetime.now(timezone.utc)
    db.session.add(NetworkUsageRecord(wifi_account=account, period_start=start,
                                      period_end=start + timedelta(hours=1),
                                      download_bytes=10, upload_bytes=5, source="simulated"))
    db.session.commit()

    db.session.delete(student)
    db.session.commit()
    assert db.session.query(WifiAccount).count() == 0
    assert db.session.query(NetworkUsageRecord).count() == 0


def test_usage_source_must_be_labelled(db):
    student = make_student(db, make_room(db))
    account = WifiAccount(account_code="WIFI-001", student=student, username="amina",
                          password_hash="x", status="Active",
                          expiry_date=date.today() + timedelta(days=30))
    db.session.add(account)
    db.session.commit()
    start = datetime.now(timezone.utc)
    db.session.add(NetworkUsageRecord(wifi_account=account, period_start=start,
                                      period_end=start + timedelta(hours=1), source="guess"))
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_json_columns_round_trip(db):
    db.session.add(SystemSetting(key="hostel_name", value={"text": "HostelNet"}))
    db.session.add(AuditLog(action="create", entity_type="room", entity_id="A-101",
                            details={"capacity": 2}))
    db.session.commit()
    assert db.session.get(SystemSetting, "hostel_name").value == {"text": "HostelNet"}
    assert db.session.query(AuditLog).one().details == {"capacity": 2}
    assert db.session.query(AuditLog).one().created_at is not None
