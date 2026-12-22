"""Floors, rooms and students."""

from sqlalchemy import Boolean, CheckConstraint, ForeignKey, Integer, String, true
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.extensions import db
from app.models.base import (
    ROOM_STATUSES,
    STUDENT_WIFI_STATUSES,
    TimestampMixin,
    in_list_check,
)


class Floor(TimestampMixin, db.Model):
    __tablename__ = "floors"
    __table_args__ = (CheckConstraint("number BETWEEN 1 AND 20", name="number_range"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[int] = mapped_column(Integer, unique=True, nullable=False)
    name: Mapped[str | None] = mapped_column(String(60))

    # passive_deletes="all": never auto-detach rooms; the database blocks the delete.
    rooms: Mapped[list["Room"]] = relationship(back_populates="floor", passive_deletes="all")


class Room(TimestampMixin, db.Model):
    __tablename__ = "rooms"
    __table_args__ = (
        CheckConstraint("capacity BETWEEN 1 AND 12", name="capacity_range"),
        CheckConstraint(in_list_check("status", ROOM_STATUSES), name="status_allowed"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Stored upper-case (e.g. "A-101") so uniqueness is case-insensitive.
    room_number: Mapped[str] = mapped_column(String(12), unique=True, nullable=False)
    floor_id: Mapped[int] = mapped_column(
        ForeignKey("floors.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="Available")

    floor: Mapped[Floor] = relationship(back_populates="rooms")
    # passive_deletes="all": never silently un-assign students when a room is
    # deleted; the database (ON DELETE RESTRICT) refuses instead.
    students: Mapped[list["Student"]] = relationship(back_populates="room", passive_deletes="all")

    @validates("room_number")
    def _normalize_room_number(self, _key, value: str) -> str:
        return value.strip().upper()


class Student(TimestampMixin, db.Model):
    __tablename__ = "students"
    __table_args__ = (
        CheckConstraint(
            in_list_check("wifi_status", STUDENT_WIFI_STATUSES), name="wifi_status_allowed"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Public student ID shown in the UI (e.g. "HN-2026-001"), stored upper-case.
    student_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(254), unique=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    # A room cannot be deleted while students are assigned to it.
    room_id: Mapped[int | None] = mapped_column(
        ForeignKey("rooms.id", ondelete="RESTRICT"), index=True
    )
    wifi_status: Mapped[str] = mapped_column(String(16), nullable=False, default="Inactive")
    # Inactive students (e.g. left the hostel) cannot sign in; their records are kept.
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default=true())
    # For the student portal login (authentication phase). Hash only.
    password_hash: Mapped[str | None] = mapped_column(String(255))

    room: Mapped[Room | None] = relationship(back_populates="students")
    wifi_account: Mapped["WifiAccount | None"] = relationship(  # noqa: F821
        back_populates="student", cascade="all, delete-orphan", passive_deletes=True
    )

    @validates("student_code")
    def _normalize_code(self, _key, value: str) -> str:
        return value.strip().upper()

    @validates("email")
    def _normalize_email(self, _key, value: str) -> str:
        return value.strip().lower()
