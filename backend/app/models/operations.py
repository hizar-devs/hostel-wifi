"""Room allocation history, complaints, fee payments and announcements."""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    text,
    true,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.extensions import db
from app.models.base import (
    COMPLAINT_CATEGORIES,
    COMPLAINT_EVENT_TYPES,
    COMPLAINT_PRIORITIES,
    COMPLAINT_STATUSES,
    NOTIFICATION_SEVERITIES,
    PAYMENT_METHODS,
    PAYMENT_STATUSES,
    TimestampMixin,
    in_list_check,
    utcnow,
)

_ACTIVE_STAY = text("end_date IS NULL")


class RoomAllocation(TimestampMixin, db.Model):
    """One stay of a student in a room. An empty `end_date` means the current stay."""

    __tablename__ = "room_allocations"
    __table_args__ = (
        CheckConstraint("end_date IS NULL OR end_date >= start_date", name="dates_valid"),
        # A student can have at most one current allocation.
        Index(
            "uq_room_allocations_active_student",
            "student_id",
            unique=True,
            postgresql_where=_ACTIVE_STAY,
            sqlite_where=_ACTIVE_STAY,
        ),
        Index("ix_room_allocations_room_active", "room_id", "end_date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # History must survive: a room with allocation records cannot be deleted.
    room_id: Mapped[int] = mapped_column(ForeignKey("rooms.id", ondelete="RESTRICT"), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date)
    created_by_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL")
    )

    student: Mapped["Student"] = relationship()  # noqa: F821
    room: Mapped["Room"] = relationship()  # noqa: F821


class Complaint(TimestampMixin, db.Model):
    __tablename__ = "complaints"
    __table_args__ = (
        CheckConstraint(in_list_check("category", COMPLAINT_CATEGORIES), name="category_allowed"),
        CheckConstraint(in_list_check("priority", COMPLAINT_PRIORITIES), name="priority_allowed"),
        CheckConstraint(in_list_check("status", COMPLAINT_STATUSES), name="status_allowed"),
        Index("ix_complaints_status_priority", "status", "priority"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Public ID shown in the UI (e.g. "CMP-0001").
    complaint_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(24), nullable=False, default="Other")
    priority: Mapped[str] = mapped_column(String(16), nullable=False, default="Medium")
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="Open")
    assigned_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL"), index=True
    )
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    student: Mapped["Student"] = relationship()  # noqa: F821
    assigned_admin: Mapped["AdminUser | None"] = relationship()  # noqa: F821
    events: Mapped[list["ComplaintEvent"]] = relationship(
        back_populates="complaint",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ComplaintEvent.created_at",
    )

    @validates("complaint_code")
    def _normalize_code(self, _key, value: str) -> str:
        return value.strip().upper()


class ComplaintEvent(db.Model):
    """Append-only history of a complaint (status changes, comments, assignment)."""

    __tablename__ = "complaint_events"
    __table_args__ = (
        CheckConstraint(in_list_check("event_type", COMPLAINT_EVENT_TYPES), name="event_type_allowed"),
        CheckConstraint("actor_type IN ('admin', 'student', 'system')", name="actor_type_allowed"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    complaint_id: Mapped[int] = mapped_column(
        ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(24), nullable=False)
    actor_type: Mapped[str] = mapped_column(String(16), nullable=False, default="system")
    actor_id: Mapped[int | None] = mapped_column()
    old_value: Mapped[str | None] = mapped_column(String(120))
    new_value: Mapped[str | None] = mapped_column(String(120))
    comment: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    complaint: Mapped[Complaint] = relationship(back_populates="events")


class Payment(TimestampMixin, db.Model):
    """The monthly hostel fee for one student, and how much of it has been paid.

    Only a payment method label and an optional receipt reference are stored.
    Card numbers or other payment credentials are never stored.
    """

    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint(in_list_check("status", PAYMENT_STATUSES), name="status_allowed"),
        CheckConstraint(
            "method IS NULL OR " + in_list_check("method", PAYMENT_METHODS), name="method_allowed"
        ),
        CheckConstraint("amount_due >= 0", name="amount_due_non_negative"),
        CheckConstraint("amount_paid >= 0 AND amount_paid <= amount_due", name="amount_paid_range"),
        # One fee record per student per billing month.
        Index("uq_payments_student_month", "student_id", "billing_month", unique=True),
        Index("ix_payments_status_due", "status", "due_date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Public receipt/record ID shown in the UI (e.g. "PAY-0001").
    payment_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    # Fee records are financial history, so a student with payments cannot be deleted.
    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    # First day of the billed month, e.g. 2026-12-01.
    billing_month: Mapped[date] = mapped_column(Date, nullable=False)
    amount_due: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    amount_paid: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0"))
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="Pending")
    method: Mapped[str | None] = mapped_column(String(16))
    reference: Mapped[str | None] = mapped_column(String(64))
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    recorded_by_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL")
    )

    student: Mapped["Student"] = relationship()  # noqa: F821

    @validates("payment_code")
    def _normalize_code(self, _key, value: str) -> str:
        return value.strip().upper()


class Announcement(TimestampMixin, db.Model):
    __tablename__ = "announcements"
    __table_args__ = (
        CheckConstraint(in_list_check("severity", NOTIFICATION_SEVERITIES), name="severity_allowed"),
        CheckConstraint("expires_at IS NULL OR expires_at > published_at", name="expiry_valid"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(16), nullable=False, default="info")
    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=true()
    )
    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, index=True
    )
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_by_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL")
    )
