"""/api/v1/rooms and /api/v1/floors."""

from flask import Blueprint, request
from sqlalchemy import func, select

from app.errors import ApiError
from app.extensions import db
from app.models import AccessPoint, Floor, Room, Student
from app.models.base import ROOM_STATUSES
from app.serializers import room_json, student_json
from app.services import audit
from app.services.common import commit_or_conflict, count_where, get_or_create_floor, not_found
from app.services.linked import refresh_room_status, students_in_room
from app.utils.responses import ok
from app.utils.validation import MISSING, ROOM_NUMBER_PATTERN, Payload, get_json_object

bp = Blueprint("rooms", __name__, url_prefix="/rooms")
floors_bp = Blueprint("floors", __name__, url_prefix="/floors")


def _get_room(number: str) -> Room:
    room = db.session.scalar(select(Room).where(Room.room_number == number.strip().upper()))
    if room is None:
        raise not_found("Room", number)
    return room


def _read_payload(partial: bool) -> tuple[Payload, dict]:
    payload = Payload(get_json_object(), partial=partial)
    values = {
        "room_number": payload.string(
            "roomNumber", "Room number", min_len=2, max_len=12, pattern=ROOM_NUMBER_PATTERN,
            pattern_message="Room number may only contain letters, numbers, and hyphens (2-12 characters)."),
        "floor": payload.integer("floor", "Floor number", min_value=1, max_value=20),
        "capacity": payload.integer("capacity", "Total bed capacity", min_value=1, max_value=12),
        "status": payload.choice("status", "Room status", ROOM_STATUSES),
    }
    return payload, values


def _check_unique(payload: Payload, room_number, current: Room | None) -> None:
    if room_number and db.session.scalar(
        select(Room.id).where(Room.room_number == room_number.upper(),
                              Room.id != (current.id if current else -1))
    ):
        payload.add_error("roomNumber", "This room number already exists.")


@bp.get("")
def list_rooms():
    query = select(Room).join(Room.floor).order_by(Room.room_number)
    if search := request.args.get("search", "").strip():
        query = query.where(func.lower(Room.room_number).like(f"%{search.lower()}%"))
    if (floor := request.args.get("floor", "").strip()).isdigit():
        query = query.where(Floor.number == int(floor))
    if (status := request.args.get("status")) in ROOM_STATUSES:
        query = query.where(Room.status == status)
    rooms = db.session.scalars(query).all()
    return ok([room_json(r) for r in rooms], meta={"total": len(rooms)})


@bp.get("/<number>")
def get_room(number: str):
    return ok(room_json(_get_room(number)))


@bp.get("/<number>/students")
def list_room_students(number: str):
    room = _get_room(number)
    students = db.session.scalars(
        select(Student).where(Student.room_id == room.id).order_by(Student.full_name)
    ).all()
    return ok([student_json(s) for s in students], meta={"total": len(students)})


@bp.post("")
def create_room():
    payload, values = _read_payload(partial=False)
    _check_unique(payload, values["room_number"], None)
    payload.raise_if_errors()

    room = Room(room_number=values["room_number"], floor=get_or_create_floor(values["floor"]),
                capacity=values["capacity"], status=values["status"])
    db.session.add(room)
    db.session.flush()
    audit.record("create", "room", room.room_number,
                 {"floor": values["floor"], "capacity": room.capacity, "status": room.status})
    commit_or_conflict("This room number already exists.")
    return ok(room_json(room), 201, message=f"Added Room {room.room_number}.")


@bp.route("/<number>", methods=["PUT", "PATCH"])
def update_room(number: str):
    room = _get_room(number)
    payload, values = _read_payload(partial=request.method == "PATCH")
    _check_unique(payload, values["room_number"], room)
    assigned = students_in_room(room)
    if values["capacity"] is not MISSING and values["capacity"] < assigned:
        payload.add_error("capacity", f"Capacity cannot be less than the {assigned} currently assigned students.")
    payload.raise_if_errors()

    changes: dict = {}
    # Renaming is safe: students reference the room by its internal id,
    # so they move with it automatically.
    if values["room_number"] is not MISSING and values["room_number"].upper() != room.room_number:
        changes["roomNumber"] = {"from": room.room_number, "to": values["room_number"].upper()}
        room.room_number = values["room_number"]
    if values["floor"] is not MISSING and values["floor"] != room.floor.number:
        room.floor = get_or_create_floor(values["floor"])
        changes["floor"] = values["floor"]
    if values["capacity"] is not MISSING:
        room.capacity = values["capacity"]
        changes["capacity"] = values["capacity"]
    if values["status"] is not MISSING:
        room.status = values["status"]
        changes["status"] = values["status"]
        refresh_room_status(room)  # "Available"/"Occupied" must match real occupancy.

    db.session.flush()
    audit.record("update", "room", room.room_number, changes)
    commit_or_conflict("This room number already exists.")
    return ok(room_json(room), message=f"Updated Room {room.room_number}.")


@bp.delete("/<number>")
def delete_room(number: str):
    room = _get_room(number)
    assigned = students_in_room(room)
    if assigned:
        raise ApiError(
            f"Room {room.room_number} still has {assigned} assigned student"
            f"{'' if assigned == 1 else 's'}. Move them to another room first.", 409)
    room_number = room.room_number
    db.session.delete(room)
    audit.record("delete", "room", room_number)
    commit_or_conflict("This room cannot be deleted because other records still use it.")
    return ok({"roomNumber": room_number}, message=f"Removed Room {room_number}.")


@floors_bp.get("")
def list_floors():
    floors = db.session.scalars(select(Floor).order_by(Floor.number)).all()
    data = [
        {
            "number": floor.number,
            "name": floor.name,
            "roomCount": count_where(Room, Room.floor_id == floor.id),
            "accessPointCount": count_where(AccessPoint, AccessPoint.floor_id == floor.id),
        }
        for floor in floors
    ]
    return ok(data, meta={"total": len(data)})
