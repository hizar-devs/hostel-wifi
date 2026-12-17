"""/api/v1/wifi-accounts — Wi-Fi accounts (records only; no router control yet).

Passwords are stored as one-way hashes and are never returned.
"""

from flask import Blueprint, request
from sqlalchemy import func, or_, select
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.models import Room, Student, WifiAccount
from app.models.base import WIFI_ACCOUNT_STATUSES
from app.serializers import wifi_account_json
from app.services import audit
from app.services.common import commit_or_conflict, next_code, not_found
from app.services.linked import sync_student_from_account
from app.utils.responses import ok
from app.utils.validation import (
    CODE_PATTERN,
    MISSING,
    WIFI_USERNAME_PATTERN,
    Payload,
    get_json_object,
)

bp = Blueprint("wifi_accounts", __name__, url_prefix="/wifi-accounts")


def _get_account(code: str) -> WifiAccount:
    account = db.session.scalar(
        select(WifiAccount).where(WifiAccount.account_code == code.strip().upper())
    )
    if account is None:
        raise not_found("Wi-Fi account", code)
    return account


def _read_payload(partial: bool, creating: bool) -> tuple[Payload, dict]:
    payload = Payload(get_json_object(), partial=partial)
    values = {
        "student_code": payload.string("studentId", "Student", max_len=32, pattern=CODE_PATTERN,
                                       required=creating),
        "username": payload.string(
            "username", "Username", min_len=3, max_len=32, pattern=WIFI_USERNAME_PATTERN,
            pattern_message="Username must be 3–32 characters (letters, numbers, ., _, or -)."),
        # Required when creating; optional when editing (blank = keep current password).
        "password": payload.string("password", "Password", min_len=8, max_len=128,
                                   required=creating),
        "status": payload.choice("status", "Account status", WIFI_ACCOUNT_STATUSES),
        "expiry_date": payload.date("expiryDate", "Expiry date"),
    }
    # "assignedRoom" is ignored on purpose: it always comes from the student's room.
    return payload, values


def _check_username(payload: Payload, username, current: WifiAccount | None) -> None:
    if username and db.session.scalar(
        select(WifiAccount.id).where(WifiAccount.username == username.lower(),
                                     WifiAccount.id != (current.id if current else -1))
    ):
        payload.add_error("username", "This username is already taken. Choose a unique username.")


@bp.get("")
def list_accounts():
    query = (select(WifiAccount).join(WifiAccount.student).outerjoin(Student.room)
             .order_by(WifiAccount.account_code))
    if search := request.args.get("search", "").strip():
        like = f"%{search.lower()}%"
        query = query.where(or_(func.lower(Student.full_name).like(like),
                                func.lower(WifiAccount.username).like(like)))
    if (status := request.args.get("status")) in WIFI_ACCOUNT_STATUSES:
        query = query.where(WifiAccount.status == status)
    if room := request.args.get("room", "").strip():
        query = query.where(Room.room_number == room.upper())
    accounts = db.session.scalars(query).all()
    return ok([wifi_account_json(a) for a in accounts], meta={"total": len(accounts)})


@bp.get("/<code>")
def get_account(code: str):
    return ok(wifi_account_json(_get_account(code)))


@bp.post("")
def create_account():
    payload, values = _read_payload(partial=False, creating=True)
    _check_username(payload, values["username"], None)
    student = None
    if values["student_code"]:
        student = db.session.scalar(
            select(Student).where(Student.student_code == values["student_code"].upper()))
        if student is None:
            payload.add_error("studentId", "The selected student does not exist.")
        elif student.wifi_account is not None:
            payload.add_error("studentId",
                              f"{student.full_name} already has Wi-Fi account "
                              f"{student.wifi_account.account_code}.")
    payload.raise_if_errors()

    account = WifiAccount(
        account_code=next_code(WifiAccount, WifiAccount.account_code, "WIFI"),
        student=student, username=values["username"],
        password_hash=generate_password_hash(values["password"]),
        status=values["status"], expiry_date=values["expiry_date"],
    )
    db.session.add(account)
    sync_student_from_account(account)
    db.session.flush()
    audit.record("create", "wifi_account", account.account_code,
                 {"student": student.student_code, "status": account.status})
    commit_or_conflict("This username or student already has a Wi-Fi account.")
    return ok(wifi_account_json(account), 201,
              message=f"Created Wi-Fi account @{account.username} for {student.full_name}.")


@bp.route("/<code>", methods=["PUT", "PATCH"])
def update_account(code: str):
    account = _get_account(code)
    payload, values = _read_payload(partial=request.method == "PATCH", creating=False)
    _check_username(payload, values["username"], account)
    if values["student_code"] and values["student_code"].upper() != account.student.student_code:
        payload.add_error("studentId", "A Wi-Fi account cannot be moved to another student.")
    payload.raise_if_errors()

    changes: dict = {}
    if values["username"] is not MISSING:
        account.username = values["username"]
        changes["username"] = account.username
    if values["password"]:
        account.password_hash = generate_password_hash(values["password"])
        changes["passwordChanged"] = True
    if values["status"] is not MISSING and values["status"] != account.status:
        changes["status"] = {"from": account.status, "to": values["status"]}
        account.status = values["status"]
        sync_student_from_account(account)
    if values["expiry_date"] is not MISSING:
        account.expiry_date = values["expiry_date"]
        changes["expiryDate"] = values["expiry_date"].isoformat()

    db.session.flush()
    audit.record("update", "wifi_account", account.account_code, changes)
    commit_or_conflict("This username is already taken.")
    return ok(wifi_account_json(account), message=f"Updated Wi-Fi account @{account.username}.")


@bp.delete("/<code>")
def delete_account(code: str):
    account = _get_account(code)
    student = account.student
    account_code = account.account_code
    db.session.delete(account)
    student.wifi_status = "Inactive"
    audit.record("delete", "wifi_account", account_code, {"student": student.student_code})
    commit_or_conflict()
    return ok({"id": account_code}, message=f"Removed Wi-Fi account {account_code}.")
