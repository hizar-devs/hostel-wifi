"""Database rules for allocations, complaints, payments and announcements."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.models import Announcement, Complaint, ComplaintEvent, Payment, RoomAllocation
from tests.test_models import make_room, make_student


@pytest.fixture()
def setup(db):
    room = make_room(db)
    other = make_room(db, number="A-102")
    student = make_student(db, room)
    return room, other, student


def fail_commit(db, obj):
    db.session.add(obj)
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_student_can_have_only_one_active_allocation(db, setup):
    room, other, student = setup
    db.session.add(RoomAllocation(student_id=student.id, room_id=room.id, start_date=date(2026, 1, 1)))
    db.session.commit()
    fail_commit(db, RoomAllocation(student_id=student.id, room_id=other.id, start_date=date(2026, 2, 1)))


def test_ended_allocation_allows_a_new_one(db, setup):
    room, other, student = setup
    db.session.add(RoomAllocation(student_id=student.id, room_id=room.id,
                                  start_date=date(2026, 1, 1), end_date=date(2026, 6, 1)))
    db.session.add(RoomAllocation(student_id=student.id, room_id=other.id, start_date=date(2026, 6, 2)))
    db.session.commit()
    assert db.session.query(RoomAllocation).count() == 2


def test_allocation_end_before_start_rejected(db, setup):
    room, _, student = setup
    fail_commit(db, RoomAllocation(student_id=student.id, room_id=room.id,
                                   start_date=date(2026, 5, 1), end_date=date(2026, 4, 1)))


def test_room_with_allocation_history_cannot_be_deleted(db, setup):
    room, other, student = setup
    db.session.add(RoomAllocation(student_id=student.id, room_id=other.id,
                                  start_date=date(2026, 1, 1), end_date=date(2026, 2, 1)))
    db.session.commit()
    db.session.delete(other)
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def make_complaint(db, student, **overrides):
    values = dict(complaint_code="CMP-0001", student_id=student.id, title="Broken fan",
                  description="The ceiling fan does not work.", category="Electrical")
    values.update(overrides)
    complaint = Complaint(**values)
    db.session.add(complaint)
    db.session.commit()
    return complaint


def test_complaint_defaults_and_history(db, setup):
    _, _, student = setup
    complaint = make_complaint(db, student, complaint_code=" cmp-0001 ")
    assert complaint.complaint_code == "CMP-0001"
    assert (complaint.status, complaint.priority) == ("Open", "Medium")
    db.session.add(ComplaintEvent(complaint_id=complaint.id, event_type="status_changed",
                                  actor_type="admin", old_value="Open", new_value="In Progress"))
    db.session.commit()
    assert [e.event_type for e in complaint.events] == ["status_changed"]


@pytest.mark.parametrize("field,value", [
    ("priority", "Critical"), ("status", "Done"), ("category", "Food"),
])
def test_complaint_rejects_unknown_values(db, setup, field, value):
    _, _, student = setup
    fail_commit(db, Complaint(complaint_code="CMP-0009", student_id=student.id, title="x",
                              description="y", **{field: value}))


def test_deleting_complaint_removes_its_history(db, setup):
    _, _, student = setup
    complaint = make_complaint(db, student)
    db.session.add(ComplaintEvent(complaint_id=complaint.id, event_type="comment", comment="Looking into it"))
    db.session.commit()
    db.session.delete(complaint)
    db.session.commit()
    assert db.session.query(ComplaintEvent).count() == 0


def make_payment(student, **overrides):
    values = dict(payment_code="PAY-0001", student_id=student.id, billing_month=date(2026, 12, 1),
                  amount_due=Decimal("15000.00"), amount_paid=Decimal("0"), due_date=date(2026, 12, 10))
    values.update(overrides)
    return Payment(**values)


def test_payment_defaults_and_one_record_per_student_month(db, setup):
    _, _, student = setup
    db.session.add(make_payment(student))
    db.session.commit()
    assert db.session.query(Payment).one().status == "Pending"
    fail_commit(db, make_payment(student, payment_code="PAY-0002"))


@pytest.mark.parametrize("overrides", [
    {"amount_due": Decimal("-1")},
    {"amount_paid": Decimal("20000")},       # more than due
    {"amount_paid": Decimal("-5")},
    {"status": "Refunded"},
    {"method": "Credit Card"},
])
def test_payment_rejects_bad_values(db, setup, overrides):
    _, _, student = setup
    fail_commit(db, make_payment(student, **overrides))


def test_student_with_payment_records_cannot_be_deleted(db, setup):
    _, _, student = setup
    db.session.add(make_payment(student))
    db.session.commit()
    db.session.delete(student)
    with pytest.raises(IntegrityError):
        db.session.commit()
    db.session.rollback()


def test_payments_table_has_no_card_columns(db):
    forbidden = {"card_number", "card", "cvv", "pan", "expiry"}
    assert forbidden.isdisjoint(c.name for c in Payment.__table__.columns)


def test_announcement_rules(db):
    now = datetime.now(timezone.utc)
    db.session.add(Announcement(title="Water outage", body="Tomorrow 9-11am.", severity="warning",
                                published_at=now, expires_at=now + timedelta(days=1)))
    db.session.commit()
    assert db.session.query(Announcement).one().is_published is True
    fail_commit(db, Announcement(title="Bad", body="x", published_at=now, expires_at=now - timedelta(days=1)))
    fail_commit(db, Announcement(title="Bad", body="x", severity="urgent"))
