"""Fee status rules shared by the API and the dashboard."""

from datetime import date

from sqlalchemy import update

from app.extensions import db
from app.models import Payment


def mark_overdue() -> None:
    """Unpaid fees past their due date become Overdue (changes the session only)."""
    db.session.execute(
        update(Payment)
        .where(Payment.status.in_(("Pending", "Partial")), Payment.due_date < date.today())
        .values(status="Overdue")
    )


def status_for(amount_due, amount_paid, due_date: date) -> str:
    if amount_paid >= amount_due:
        return "Paid"
    if due_date < date.today():
        return "Overdue"
    return "Partial" if amount_paid > 0 else "Pending"
