"""Linked updates that must happen together, inside one transaction.

These functions only change the session; the caller commits once, so either
everything is saved or nothing is.
"""

from app.errors import ApiError
from app.models import Room, Student, WifiAccount
from app.services.common import count_where


def students_in_room(room: Room, exclude_student_id: int | None = None) -> int:
    conditions = [Student.room_id == room.id]
    if exclude_student_id is not None:
        conditions.append(Student.id != exclude_student_id)
    return count_where(Student, *conditions)


def ensure_room_has_space(room: Room, exclude_student_id: int | None = None) -> None:
    if room.status == "Maintenance":
        raise ApiError(f"Room {room.room_number} is under maintenance and cannot take students.", 409)
    occupied = students_in_room(room, exclude_student_id)
    if occupied >= room.capacity:
        raise ApiError(
            f"Room {room.room_number} is full ({occupied} of {room.capacity} beds used).", 409
        )


def refresh_room_status(room: Room | None) -> None:
    """Keep Available/Occupied in step with real occupancy (never touches Maintenance)."""
    if room is None or room.status == "Maintenance":
        return
    room.status = "Occupied" if students_in_room(room) > 0 else "Available"


def wifi_status_for_student(account_status: str) -> str:
    return "Active" if account_status == "Active" else "Inactive"


def sync_student_from_account(account: WifiAccount) -> None:
    account.student.wifi_status = wifi_status_for_student(account.status)


def sync_account_from_student(student: Student, new_wifi_status: str) -> None:
    """Student form changed Wi-Fi status: apply it to the student's account too."""
    account = student.wifi_account
    if account is None:
        return
    if account.status == "Suspended" and new_wifi_status == "Active":
        raise ApiError(
            "This student's Wi-Fi account is suspended. Reactivate it on the Wi-Fi Accounts page.",
            409,
        )
    if account.status == "Suspended":
        return  # Inactive requested; a suspended account stays suspended.
    account.status = new_wifi_status
