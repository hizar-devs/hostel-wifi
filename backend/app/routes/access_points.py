"""/api/v1/access-points — access point records (no live monitoring yet)."""

from flask import Blueprint, request
from sqlalchemy import func, or_, select

from app.extensions import db
from app.models import AccessPoint, Floor
from app.models.base import ACCESS_POINT_STATUSES
from app.serializers import access_point_json
from app.services import audit
from app.services.common import commit_or_conflict, get_or_create_floor, not_found
from app.utils.responses import ok
from app.utils.validation import CODE_PATTERN, MISSING, Payload, get_json_object, is_private_ipv4

bp = Blueprint("access_points", __name__, url_prefix="/access-points")


def _get_ap(code: str) -> AccessPoint:
    ap = db.session.scalar(select(AccessPoint).where(AccessPoint.ap_code == code.strip().upper()))
    if ap is None:
        raise not_found("Access point", code)
    return ap


def _read_payload(partial: bool) -> tuple[Payload, dict]:
    payload = Payload(get_json_object(), partial=partial)
    values = {
        "code": payload.string("id", "Access Point ID", max_len=32, pattern=CODE_PATTERN,
                               pattern_message="Access Point ID may only contain letters, numbers, and hyphens."),
        "name": payload.string("name", "Access Point Name", min_len=3, max_len=40),
        "floor": payload.integer("floor", "Floor", min_value=1, max_value=20),
        "location": payload.string("location", "Location", min_len=2, max_len=60),
        "ip_address": payload.string("ipAddress", "IP Address", max_len=15),
        "model": payload.string("model", "Device Model", min_len=2, max_len=50),
        "status": payload.choice("status", "Access point status", ACCESS_POINT_STATUSES),
        "band": payload.string("band", "Band", required=False, max_len=40),
        "channel": payload.string("channel", "Channel", required=False, max_len=40),
    }
    if values["ip_address"] and not is_private_ipv4(values["ip_address"]):
        payload.add_error("ipAddress",
                          "Enter a valid private IPv4 address (192.168.x.x, 10.x.x.x, or 172.16–31.x.x).")
    return payload, values


def _check_unique(payload: Payload, values: dict, current: AccessPoint | None) -> None:
    current_id = current.id if current else -1
    checks = (
        ("code", "id", AccessPoint.ap_code, lambda v: v.upper(), "This Access Point ID is already in use."),
        ("name", "name", AccessPoint.name, lambda v: v, "Another access point already uses this name."),
        ("ip_address", "ipAddress", AccessPoint.ip_address, lambda v: v,
         "Another access point already uses this IP address."),
    )
    for key, field, column, normalize, message in checks:
        if values[key] and db.session.scalar(
            select(AccessPoint.id).where(column == normalize(values[key]), AccessPoint.id != current_id)
        ):
            payload.add_error(field, message)


@bp.get("")
def list_access_points():
    query = select(AccessPoint).join(AccessPoint.floor).order_by(AccessPoint.ap_code)
    if search := request.args.get("search", "").strip():
        like = f"%{search.lower()}%"
        query = query.where(or_(func.lower(AccessPoint.name).like(like),
                                func.lower(AccessPoint.ap_code).like(like),
                                func.lower(AccessPoint.location).like(like),
                                AccessPoint.ip_address.like(like)))
    if (status := request.args.get("status")) in ACCESS_POINT_STATUSES:
        query = query.where(AccessPoint.status == status)
    if (floor := request.args.get("floor", "").strip()).isdigit():
        query = query.where(Floor.number == int(floor))
    aps = db.session.scalars(query).all()
    return ok([access_point_json(ap) for ap in aps], meta={"total": len(aps)})


@bp.get("/<code>")
def get_access_point(code: str):
    return ok(access_point_json(_get_ap(code)))


@bp.post("")
def create_access_point():
    payload, values = _read_payload(partial=False)
    _check_unique(payload, values, None)
    payload.raise_if_errors()

    ap = AccessPoint(
        ap_code=values["code"], name=values["name"], floor=get_or_create_floor(values["floor"]),
        location=values["location"], ip_address=values["ip_address"], model=values["model"],
        status=values["status"], band=values["band"] or None, channel=values["channel"] or None,
    )
    db.session.add(ap)
    db.session.flush()
    audit.record("create", "access_point", ap.ap_code, {"name": ap.name, "status": ap.status})
    commit_or_conflict("An access point with this ID, name or IP address already exists.")
    return ok(access_point_json(ap), 201, message=f"Added access point {ap.name} ({ap.ap_code}).")


@bp.route("/<code>", methods=["PUT", "PATCH"])
def update_access_point(code: str):
    ap = _get_ap(code)
    payload, values = _read_payload(partial=request.method == "PATCH")
    _check_unique(payload, values, ap)
    payload.raise_if_errors()

    changes: dict = {}
    simple_fields = {"code": "ap_code", "name": "name", "location": "location",
                     "ip_address": "ip_address", "model": "model", "status": "status"}
    for key, attr in simple_fields.items():
        if values[key] is not MISSING:
            setattr(ap, attr, values[key])
            changes[attr] = values[key]
    for key in ("band", "channel"):
        if values[key] is not MISSING:
            setattr(ap, key, values[key] or None)
            changes[key] = values[key]
    if values["floor"] is not MISSING and values["floor"] != ap.floor.number:
        ap.floor = get_or_create_floor(values["floor"])
        changes["floor"] = values["floor"]

    db.session.flush()
    audit.record("update", "access_point", ap.ap_code, changes)
    commit_or_conflict("An access point with this ID, name or IP address already exists.")
    return ok(access_point_json(ap), message=f"Updated access point {ap.name}.")


@bp.delete("/<code>")
def delete_access_point(code: str):
    ap = _get_ap(code)
    ap_code, name = ap.ap_code, ap.name
    db.session.delete(ap)
    audit.record("delete", "access_point", ap_code, {"name": name})
    commit_or_conflict()
    return ok({"id": ap_code}, message=f"Removed access point {name} ({ap_code}).")
