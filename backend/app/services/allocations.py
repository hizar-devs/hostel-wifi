"""Keep the room-allocation history in step with a student's current room."""

from datetime import date

from sqlalchemy import select

from app.extensions import db
from app.models import Room, RoomAllocation, Student


def move_student(student: Student, new_room: Room | None, admin_id: int | None = None) -> None:
    """Close the current stay (if the room changed) and open a new one."""
    if student.id is None:
        db.session.flush()
    active = db.session.scalar(
        select(RoomAllocation).where(RoomAllocation.student_id == student.id,
                                     RoomAllocation.end_date.is_(None))
    )
    if active is not None and new_room is not None and active.room_id == new_room.id:
        return
    if active is not None:
        active.end_date = date.today()
        db.session.flush()  # Free the "one active stay" slot before opening the next.
    if new_room is not None:
        db.session.add(RoomAllocation(student_id=student.id, room_id=new_room.id,
                                      start_date=date.today(), created_by_admin_id=admin_id))
