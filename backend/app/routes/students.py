"""/api/v1/students — student records."""

from flask import Blueprint, request
from werkzeug.security import generate_password_hash
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError

from app.errors import ApiError

from app.extensions import db
from app.models import Room, Student
from app.models.base import STUDENT_WIFI_STATUSES
from app.serializers import student_json
from app.services import audit
from app.services.common import commit_or_conflict, not_found
from app.services.allocations import move_student
from app.services.linked import ensure_room_has_space, refresh_room_status, sync_account_from_student
from app.utils.responses import ok
from app.utils.validation import (
    CODE_PATTERN,
    EMAIL_PATTERN,
    MISSING,
    ROOM_NUMBER_PATTERN,
    Payload,
    get_json_object,
    valid_phone,
)

bp = Blueprint("students", __name__, url_prefix="/students")


def _get_student(code: str) -> Student:
    student = db.session.scalar(select(Student).where(Student.student_code == code.strip().upper()))
    if student is None:
        raise not_found("Student", code)
    return student


def _read_payload(partial: bool) -> tuple[Payload, dict]:
    payload = Payload(get_json_object(), partial=partial)
    values = {
        "code": payload.string("id", "Student ID", max_len=32, pattern=CODE_PATTERN,
                               pattern_message="Student ID may only contain letters, numbers, and hyphens."),
        "full_name": payload.string("fullName", "Full name", min_len=2, max_len=120),
        "email": payload.string("email", "Email address", max_len=254, pattern=EMAIL_PATTERN,
                                pattern_message="Enter a valid email address."),
        "phone": payload.string("phone", "Phone number", max_len=32),
        "room_number": payload.string("roomNumber", "Room number", min_len=2, max_len=12,
                                      pattern=ROOM_NUMBER_PATTERN,
                                      pattern_message="Enter a valid room number (e.g. A-101)."),
        "wifi_status": payload.choice("wifiStatus", "Wi-Fi status", STUDENT_WIFI_STATUSES,
                                      required=False),
    }
    values["is_active"] = payload.boolean("isActive", "Account active", required=False)
    if values["phone"] and not valid_phone(values["phone"]):
        payload.add_error("phone", "Enter a valid phone number (7 to 15 digits).")
    return payload, values


def _check_unique(payload: Payload, values: dict, current: Student | None) -> None:
    if values["code"] and db.session.scalar(
        select(Student.id).where(Student.student_code == values["code"].upper(),
                                 Student.id != (current.id if current else -1))
    ):
        payload.add_error("id", "This Student ID is already assigned to another student.")
    if values["email"] and db.session.scalar(
        select(Student.id).where(Student.email == values["email"].lower(),
                                 Student.id != (current.id if current else -1))
    ):
        payload.add_error("email", "This email address is already used by another student.")


def _find_room(payload: Payload, room_number) -> Room | None:
    if not room_number:
        return None
    room = db.session.scalar(select(Room).where(Room.room_number == room_number.upper()))
    if room is None:
        payload.add_error("roomNumber", f"Room {room_number.upper()} does not exist. Create it on the Rooms page first.")
    return room


@bp.get("")
def list_students():
    query = select(Student).order_by(Student.student_code)
    search = request.args.get("search", "").strip()
    if search:
        like = f"%{search.lower()}%"
        query = query.where(or_(func.lower(Student.full_name).like(like),
                                func.lower(Student.email).like(like),
                                func.lower(Student.student_code).like(like)))
    if room := request.args.get("room", "").strip():
        query = query.join(Student.room).where(Room.room_number == room.upper())
    if (wifi_status := request.args.get("wifiStatus")) in STUDENT_WIFI_STATUSES:
        query = query.where(Student.wifi_status == wifi_status)
    students = db.session.scalars(query).all()
    return ok([student_json(s) for s in students], meta={"total": len(students)})


@bp.get("/<code>")
def get_student(code: str):
    return ok(student_json(_get_student(code)))


@bp.post("")
def create_student():
    payload, values = _read_payload(partial=False)
    _check_unique(payload, values, None)
    room = _find_room(payload, values["room_number"])
    payload.raise_if_errors()

    ensure_room_has_space(room)
    student = Student(
        student_code=values["code"], full_name=values["full_name"], email=values["email"],
        phone=values["phone"], room=room, wifi_status=values["wifi_status"] or "Inactive",
        is_active=values["is_active"] is not False,
    )
    db.session.add(student)
    db.session.flush()
    refresh_room_status(room)
    move_student(student, room)
    audit.record("create", "student", student.student_code,
                 {"room": room.room_number, "wifiStatus": student.wifi_status})
    commit_or_conflict("A student with this ID or email already exists.")
    return ok(student_json(student), 201, message=f"Added {student.full_name} ({student.student_code}).")


@bp.route("/<code>", methods=["PUT", "PATCH"])
def update_student(code: str):
    student = _get_student(code)
    payload, values = _read_payload(partial=request.method == "PATCH")
    _check_unique(payload, values, student)
    new_room = _find_room(payload, values["room_number"]) if values["room_number"] is not MISSING else MISSING
    payload.raise_if_errors()

    changes: dict = {}
    old_room = student.room
    if new_room is not MISSING and new_room is not old_room:
        ensure_room_has_space(new_room, exclude_student_id=student.id)
        student.room = new_room
        changes["room"] = new_room.room_number
    for field, attr in (("code", "student_code"), ("full_name", "full_name"),
                        ("email", "email"), ("phone", "phone")):
        if values[field] is not MISSING:
            setattr(student, attr, values[field])
            changes[attr] = values[field] if attr != "email" else "updated"
    if values["is_active"] not in (MISSING, None) and values["is_active"] != student.is_active:
        student.is_active = values["is_active"]
        changes["isActive"] = values["is_active"]
    if values["wifi_status"] and values["wifi_status"] != student.wifi_status:
        sync_account_from_student(student, values["wifi_status"])
        student.wifi_status = values["wifi_status"]
        changes["wifiStatus"] = values["wifi_status"]

    db.session.flush()
    if "room" in changes:
        move_student(student, student.room)
        refresh_room_status(old_room)
        refresh_room_status(student.room)
    audit.record("update", "student", student.student_code, changes)
    commit_or_conflict("A student with this ID or email already exists.")
    return ok(student_json(student), message=f"Updated {student.full_name} ({student.student_code}).")


@bp.delete("/<code>")
def delete_student(code: str):
    student = _get_student(code)
    room = student.room
    had_wifi = student.wifi_account is not None
    name, student_code = student.full_name, student.student_code
    db.session.delete(student)  # The Wi-Fi account is deleted with the student.
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        raise ApiError("This student has fee records and cannot be deleted. "
                       "Mark the account inactive instead.", 409) from None
    refresh_room_status(room)
    audit.record("delete", "student", student_code, {"deletedWifiAccount": had_wifi})
    commit_or_conflict("This student has fee records and cannot be deleted. Mark the account inactive instead.")
    return ok({"id": student_code}, message=f"Removed {name} ({student_code}).")


@bp.put("/<code>/password")
def set_student_password(code: str):
    """Administrator sets (or resets) a student's portal password."""
    student = _get_student(code)
    payload = Payload(get_json_object())
    password = payload.string("password", "Password", min_len=10, max_len=128)
    payload.raise_if_errors()
    student.password_hash = generate_password_hash(password)
    audit.record("set_password", "student", student.student_code)
    commit_or_conflict()
    return ok({"id": student.student_code}, message=f"Portal password set for {student.full_name}.")
