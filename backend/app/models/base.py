"""Shared model helpers: timestamps and allowed status values."""

from datetime import datetime, timezone

from sqlalchemy import DateTime, func
from sqlalchemy.orm import Mapped, mapped_column

# Allowed values (kept identical to the frontend's TypeScript types).
ROOM_STATUSES = ("Available", "Occupied", "Maintenance")
STUDENT_WIFI_STATUSES = ("Active", "Inactive")
WIFI_ACCOUNT_STATUSES = ("Active", "Inactive", "Suspended")
ACCESS_POINT_STATUSES = ("Online", "Offline", "Maintenance")
ADMIN_ROLES = ("admin", "staff")
NOTIFICATION_SEVERITIES = ("info", "warning", "critical")
AUDIT_ACTOR_TYPES = ("admin", "student", "system")
USAGE_SOURCES = ("simulated", "mikrotik")
COMPLAINT_CATEGORIES = ("Maintenance", "Electrical", "Plumbing", "Internet", "Cleanliness", "Security", "Other")
COMPLAINT_PRIORITIES = ("Low", "Medium", "High", "Urgent")
COMPLAINT_STATUSES = ("Open", "In Progress", "Resolved", "Closed")
COMPLAINT_EVENT_TYPES = ("created", "status_changed", "priority_changed", "assigned", "comment")
PAYMENT_STATUSES = ("Pending", "Partial", "Paid", "Overdue")
# Payment methods are labels only. Card numbers are never stored anywhere.
PAYMENT_METHODS = ("Cash", "Bank Transfer", "Online", "Other")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def in_list_check(column: str, values: tuple[str, ...]) -> str:
    """SQL CHECK expression restricting a text column to fixed values."""
    quoted = ", ".join(f"'{value}'" for value in values)
    return f"{column} IN ({quoted})"


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        onupdate=utcnow,
        server_default=func.now(),
    )
