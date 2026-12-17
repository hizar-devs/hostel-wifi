"""/api/v1/dashboard/summary — figures computed from database records."""

from datetime import date, timedelta

from flask import Blueprint
from sqlalchemy import func, select

from app.extensions import db
from app.models import AccessPoint, Room, Student, WifiAccount
from app.models.base import ACCESS_POINT_STATUSES, ROOM_STATUSES, WIFI_ACCOUNT_STATUSES
from app.serializers import MONITORING_NOT_CONNECTED
from app.utils.responses import ok

bp = Blueprint("dashboard", __name__, url_prefix="/dashboard")


def _counts_by(column, allowed: tuple[str, ...]) -> dict[str, int]:
    rows = db.session.execute(select(column, func.count()).group_by(column)).all()
    found = {value: count for value, count in rows}
    return {value.lower(): found.get(value, 0) for value in allowed}


@bp.get("/summary")
def summary():
    total_beds = db.session.scalar(select(func.coalesce(func.sum(Room.capacity), 0))) or 0
    assigned = db.session.scalar(
        select(func.count()).select_from(Student).where(Student.room_id.is_not(None))) or 0
    soon = date.today() + timedelta(days=30)

    data = {
        "students": {
            "total": db.session.scalar(select(func.count()).select_from(Student)) or 0,
            "withActiveWifi": db.session.scalar(
                select(func.count()).select_from(Student).where(Student.wifi_status == "Active")) or 0,
        },
        "rooms": {
            "total": db.session.scalar(select(func.count()).select_from(Room)) or 0,
            **_counts_by(Room.status, ROOM_STATUSES),
            "totalBeds": int(total_beds),
            "occupiedBeds": assigned,
        },
        "wifiAccounts": {
            "total": db.session.scalar(select(func.count()).select_from(WifiAccount)) or 0,
            **_counts_by(WifiAccount.status, WIFI_ACCOUNT_STATUSES),
            "expiringWithin30Days": db.session.scalar(
                select(func.count()).select_from(WifiAccount).where(
                    WifiAccount.status == "Active", WifiAccount.expiry_date <= soon)) or 0,
        },
        "accessPoints": {
            "total": db.session.scalar(select(func.count()).select_from(AccessPoint)) or 0,
            # Status values are set by administrators until monitoring is connected.
            **_counts_by(AccessPoint.status, ACCESS_POINT_STATUSES),
        },
        "network": MONITORING_NOT_CONNECTED,
    }
    return ok(data)
