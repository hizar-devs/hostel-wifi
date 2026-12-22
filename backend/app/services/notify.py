"""Create in-app notifications for students."""

from app.extensions import db
from app.models import Notification, Student


def notify_student(student: Student, title: str, message: str, severity: str = "info",
                   category: str | None = None) -> None:
    db.session.add(Notification(title=title, message=message, severity=severity,
                                category=category, recipient_student_id=student.id))
