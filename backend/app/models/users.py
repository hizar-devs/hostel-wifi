"""Administrator accounts (login is implemented in the authentication phase)."""

from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, String, true
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.extensions import db
from app.models.base import ADMIN_ROLES, TimestampMixin, in_list_check


class AdminUser(TimestampMixin, db.Model):
    __tablename__ = "admin_users"
    __table_args__ = (CheckConstraint(in_list_check("role", ADMIN_ROLES), name="role_allowed"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    email: Mapped[str | None] = mapped_column(String(254), unique=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    # Only a one-way hash is stored, never the password itself.
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False, default="admin", server_default="admin")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default=true())
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    @validates("username")
    def _normalize_username(self, _key, value: str) -> str:
        return value.strip().lower()

    @validates("email")
    def _normalize_email(self, _key, value: str | None) -> str | None:
        return value.strip().lower() if value else None
