"""/api/v1/usage — internet usage records and statistics.

Numbers only exist when a real source supplies them. A router integration (e.g. a MikroTik
poller) posts records here with source "mikrotik"; "simulated" rows exist only for demos and are
always labelled as such. With no records the API reports that honestly instead of inventing data.
"""

from datetime import datetime, timedelta, timezone

from flask import Blueprint, request
from sqlalchemy import func, select

from app.errors import ApiError
from app.extensions import db
from app.models import NetworkUsageRecord, Student, WifiAccount
from app.models.base import USAGE_SOURCES
from app.services import audit
from app.services.common import commit_or_conflict, not_found
from app.utils.responses import ok
from app.utils.validation import Payload, get_json_object

bp = Blueprint("usage", __name__, url_prefix="/usage")
MAX_BYTES = 10**13  # 10 TB per record; guards against typos.


def _parse_time(payload: Payload, field: str, label: str):
    raw = payload.data.get(field)
    try:
        value = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
    except ValueError:
        payload.add_error(field, f"{label} must be a valid date and time.")
        return None
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


@bp.get("/summary")
def summary():
    days = min(max(request.args.get("days", 30, type=int), 1), 365)
    since = datetime.now(timezone.utc) - timedelta(days=days)
    base = NetworkUsageRecord.period_start >= since
    rows = db.session.execute(
        select(NetworkUsageRecord.source, func.count(), func.coalesce(func.sum(NetworkUsageRecord.download_bytes), 0),
               func.coalesce(func.sum(NetworkUsageRecord.upload_bytes), 0)).where(base).group_by(NetworkUsageRecord.source)
    ).all()
    top = db.session.execute(
        select(WifiAccount.username, Student.full_name,
               func.sum(NetworkUsageRecord.download_bytes + NetworkUsageRecord.upload_bytes).label("total"))
        .join(WifiAccount, NetworkUsageRecord.wifi_account_id == WifiAccount.id)
        .join(Student, WifiAccount.student_id == Student.id)
        .where(base).group_by(WifiAccount.username, Student.full_name)
        .order_by(func.sum(NetworkUsageRecord.download_bytes + NetworkUsageRecord.upload_bytes).desc()).limit(5)
    ).all()
    return ok({
        "days": days,
        "hasData": bool(rows),
        "sources": [{"source": s, "records": int(n), "downloadBytes": int(d), "uploadBytes": int(u),
                     "simulated": s == "simulated"} for s, n, d, u in rows],
        "topUsers": [{"username": u, "name": n, "totalBytes": int(t)} for u, n, t in top],
        "message": None if rows else "No usage data yet. Usage appears once a router integration reports it.",
    })


@bp.post("")
def record_usage():
    payload = Payload(get_json_object())
    code = payload.string("accountId", "Wi-Fi account", max_len=32)
    start = _parse_time(payload, "periodStart", "Period start")
    end = _parse_time(payload, "periodEnd", "Period end")
    down = payload.integer("downloadBytes", "Download bytes", min_value=0, max_value=MAX_BYTES)
    up = payload.integer("uploadBytes", "Upload bytes", min_value=0, max_value=MAX_BYTES)
    source = payload.choice("source", "Source", USAGE_SOURCES)
    payload.raise_if_errors()
    if end <= start:
        raise ApiError("Period end must be after period start.", 422, {"fields": {"periodEnd": "Must be after the start."}})
    account = db.session.scalar(select(WifiAccount).where(WifiAccount.account_code == code.upper()))
    if account is None:
        raise not_found("Wi-Fi account", code)
    record = NetworkUsageRecord(wifi_account_id=account.id, period_start=start, period_end=end,
                                download_bytes=down, upload_bytes=up, source=source)
    db.session.add(record)
    audit.record("create", "usage_record", account.account_code, {"source": source})
    commit_or_conflict()
    return ok({"id": record.id}, 201, message="Usage recorded.")
