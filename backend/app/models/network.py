"""Wi-Fi accounts, access points and network usage records."""

from datetime import date, datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.extensions import db
from app.models.base import (
    ACCESS_POINT_STATUSES,
    USAGE_SOURCES,
    WIFI_ACCOUNT_STATUSES,
    TimestampMixin,
    in_list_check,
    utcnow,
)


class WifiAccount(TimestampMixin, db.Model):
    __tablename__ = "wifi_accounts"
    __table_args__ = (
        CheckConstraint(in_list_check("status", WIFI_ACCOUNT_STATUSES), name="status_allowed"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Public account ID shown in the UI (e.g. "WIFI-001").
    account_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    # One Wi-Fi account per student; deleting the student deletes the account.
    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    username: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    # One-way hash only. Wi-Fi passwords are never returned by the API.
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="Inactive")
    expiry_date: Mapped[date] = mapped_column(Date, nullable=False)

    student: Mapped["Student"] = relationship(back_populates="wifi_account")  # noqa: F821
    usage_records: Mapped[list["NetworkUsageRecord"]] = relationship(
        back_populates="wifi_account", passive_deletes=True
    )

    @validates("username")
    def _normalize_username(self, _key, value: str) -> str:
        return value.strip().lower()

    @validates("account_code")
    def _normalize_code(self, _key, value: str) -> str:
        return value.strip().upper()


class AccessPoint(TimestampMixin, db.Model):
    __tablename__ = "access_points"
    __table_args__ = (
        CheckConstraint(in_list_check("status", ACCESS_POINT_STATUSES), name="status_allowed"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Public ID shown in the UI (e.g. "AP-101").
    ap_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    floor_id: Mapped[int] = mapped_column(
        ForeignKey("floors.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    location: Mapped[str] = mapped_column(String(60), nullable=False)
    ip_address: Mapped[str] = mapped_column(String(45), unique=True, nullable=False)
    model: Mapped[str] = mapped_column(String(50), nullable=False)
    # Set by administrators until real monitoring (MikroTik) is connected.
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="Offline")
    band: Mapped[str | None] = mapped_column(String(40))
    channel: Mapped[str | None] = mapped_column(String(40))
    # Only filled in by a real monitoring source.
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    floor: Mapped["Floor"] = relationship()  # noqa: F821

    @validates("ap_code")
    def _normalize_code(self, _key, value: str) -> str:
        return value.strip().upper()


class NetworkUsageRecord(db.Model):
    """Traffic for one Wi-Fi account over a time period.

    `source` says where the numbers came from; "simulated" rows must be
    labelled as such anywhere they are displayed.
    """

    __tablename__ = "network_usage_records"
    __table_args__ = (
        CheckConstraint(in_list_check("source", USAGE_SOURCES), name="source_allowed"),
        CheckConstraint("download_bytes >= 0 AND upload_bytes >= 0", name="bytes_non_negative"),
        CheckConstraint("period_end > period_start", name="period_valid"),
        Index("ix_network_usage_account_period", "wifi_account_id", "period_start"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    wifi_account_id: Mapped[int] = mapped_column(
        ForeignKey("wifi_accounts.id", ondelete="CASCADE"), nullable=False
    )
    access_point_id: Mapped[int | None] = mapped_column(
        ForeignKey("access_points.id", ondelete="SET NULL"), index=True
    )
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    download_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    upload_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    source: Mapped[str] = mapped_column(String(16), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    wifi_account: Mapped[WifiAccount] = relationship(back_populates="usage_records")
    access_point: Mapped[AccessPoint | None] = relationship()
