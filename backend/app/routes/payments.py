"""/api/v1/payments — monthly hostel fees and payment records."""

from datetime import date, datetime, timezone
from decimal import Decimal

from flask import Blueprint, request
from sqlalchemy import func, or_, select

from app import security
from app.errors import ApiError
from app.extensions import db
from app.models import Payment, Student
from app.models.base import PAYMENT_METHODS, PAYMENT_STATUSES
from app.serializers import payment_json
from app.services import audit, fees
from app.services.common import commit_or_conflict, next_code, not_found
from app.services.notify import notify_student
from app.utils.responses import ok
from app.utils.validation import CODE_PATTERN, Payload, get_json_object

bp = Blueprint("payments", __name__, url_prefix="/payments")


def get_payment(code: str) -> Payment:
    payment = db.session.scalar(select(Payment).where(Payment.payment_code == code.strip().upper()))
    if payment is None:
        raise not_found("Payment", code)
    return payment


def first_of_month(value: date) -> date:
    return value.replace(day=1)


def _new_code() -> str:
    return next_code(Payment, Payment.payment_code, "PAY", width=4)


@bp.get("")
def list_payments():
    fees.mark_overdue()
    db.session.commit()
    query = select(Payment).join(Payment.student).order_by(Payment.billing_month.desc(), Payment.payment_code)
    if (status := request.args.get("status")) in PAYMENT_STATUSES:
        query = query.where(Payment.status == status)
    if month := request.args.get("month"):
        try:
            query = query.where(Payment.billing_month == first_of_month(date.fromisoformat(month + "-01")))
        except ValueError:
            raise ApiError("month must look like 2026-12.", 400) from None
    if code := request.args.get("studentId", "").strip():
        query = query.where(Student.student_code == code.upper())
    if search := request.args.get("search", "").strip().lower():
        like = f"%{search}%"
        query = query.where(or_(func.lower(Student.full_name).like(like),
                                func.lower(Student.student_code).like(like),
                                func.lower(Payment.payment_code).like(like)))
    items = db.session.scalars(query).all()
    return ok([payment_json(p) for p in items], meta={"total": len(items)})


@bp.post("")
def create_payment():
    payload = Payload(get_json_object())
    code = payload.string("studentId", "Student ID", max_len=32, pattern=CODE_PATTERN)
    month = payload.date("billingMonth", "Billing month")
    amount = payload.money("amountDue", "Amount due")
    due = payload.date("dueDate", "Due date")
    payload.raise_if_errors()
    student = db.session.scalar(select(Student).where(Student.student_code == code.upper()))
    if student is None:
        raise not_found("Student", code)
    payment = Payment(payment_code=_new_code(), student_id=student.id, billing_month=first_of_month(month),
                      amount_due=amount, amount_paid=Decimal("0"), due_date=due,
                      status="Overdue" if due < date.today() else "Pending")
    db.session.add(payment)
    db.session.flush()
    audit.record("create", "payment", payment.payment_code, {"student": student.student_code})
    commit_or_conflict("This student already has a fee record for that month.")
    return ok(payment_json(payment), 201, message=f"Created {payment.payment_code}.")


@bp.post("/generate")
def generate_monthly_fees():
    """Create the month's fee for every student who has a room (skips existing ones)."""
    payload = Payload(get_json_object())
    month = first_of_month(payload.date("billingMonth", "Billing month") or date.today())
    amount = payload.money("amountDue", "Amount due")
    due = payload.date("dueDate", "Due date")
    payload.raise_if_errors()

    existing = set(db.session.scalars(select(Payment.student_id).where(Payment.billing_month == month)))
    students = db.session.scalars(select(Student).where(Student.room_id.is_not(None)).order_by(Student.id)).all()
    created = 0
    for student in students:
        if student.id in existing:
            continue
        db.session.add(Payment(payment_code=_new_code(), student_id=student.id, billing_month=month,
                               amount_due=amount, amount_paid=Decimal("0"), due_date=due, status="Pending"))
        db.session.flush()  # So the next code sees this row.
        created += 1
    audit.record("generate", "payment", month.isoformat(), {"created": created})
    commit_or_conflict()
    return ok({"created": created, "skipped": len(students) - created},
              201 if created else 200, message=f"Created {created} fee record(s) for {month:%B %Y}.")


@bp.post("/<code>/record")
def record_payment(code: str):
    """Record money received. Only the method label and a receipt number are stored."""
    payment = get_payment(code)
    payload = Payload(get_json_object())
    amount = payload.money("amount", "Amount")
    method = payload.choice("method", "Payment method", PAYMENT_METHODS)
    reference = payload.string("reference", "Receipt reference", required=False, max_len=64)
    payload.raise_if_errors()
    balance = payment.amount_due - payment.amount_paid
    if balance <= 0:
        raise ApiError("This fee is already fully paid.", 409)
    if amount > balance:
        raise ApiError(f"Amount is more than the outstanding balance ({balance}).", 422,
                       {"fields": {"amount": f"Cannot exceed the outstanding balance of {balance}."}})
    payment.amount_paid += amount
    payment.method, payment.reference = method, reference or None
    payment.paid_at = datetime.now(timezone.utc)
    payment.recorded_by_admin_id = security.current_user().id
    payment.status = fees.status_for(payment.amount_due, payment.amount_paid, payment.due_date)
    notify_student(payment.student, "Payment received",
                   f"We received {amount} for {payment.billing_month:%B %Y}. Status: {payment.status}.",
                   "info", "payment")
    audit.record("record_payment", "payment", payment.payment_code, {"amount": str(amount), "method": method})
    commit_or_conflict()
    return ok(payment_json(payment), message=f"Recorded {amount} for {payment.payment_code}.")


@bp.post("/remind")
def send_reminders():
    """Notify every student who still owes money."""
    fees.mark_overdue()
    unpaid = db.session.scalars(select(Payment).where(Payment.status.in_(("Pending", "Partial", "Overdue")))).all()
    for p in unpaid:
        overdue = p.status == "Overdue"
        notify_student(p.student, "Payment overdue" if overdue else "Payment reminder",
                       f"{p.amount_due - p.amount_paid} is outstanding for {p.billing_month:%B %Y} "
                       f"(due {p.due_date.isoformat()}).", "critical" if overdue else "warning", "payment")
    audit.record("remind", "payment", None, {"count": len(unpaid)})
    commit_or_conflict()
    return ok({"sent": len(unpaid)}, message=f"Sent {len(unpaid)} reminder(s).")
