"""Command-line helpers: flask create-admin."""

import click
from flask import Flask
from sqlalchemy import select
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.models import AdminUser


def register_cli(app: Flask) -> None:
    @app.cli.command("create-admin")
    @click.option("--username", prompt=True)
    @click.option("--full-name", prompt=True)
    @click.option("--email", default=None)
    @click.option("--role", type=click.Choice(["admin", "staff"]), default="admin", show_default=True)
    @click.password_option(prompt="Password (min 10 characters)")
    def create_admin(username, full_name, email, role, password):
        """Create an administrator account. The password is never echoed or stored in plain text."""
        username = username.strip().lower()
        if len(password) < 10:
            raise click.ClickException("Password must be at least 10 characters.")
        if db.session.scalar(select(AdminUser).where(AdminUser.username == username)):
            raise click.ClickException(f"User '{username}' already exists.")
        db.session.add(AdminUser(username=username, full_name=full_name.strip(), email=email,
                                 role=role, password_hash=generate_password_hash(password)))
        db.session.commit()
        click.echo(f"Created {role} '{username}'.")


def register_demo_cli(app: Flask) -> None:
    @app.cli.command("seed-demo")
    @click.option("--yes", is_flag=True, help="Confirm that fake demo data should be added.")
    def seed_demo(yes):
        """Fill an EMPTY database with clearly fake demo data (for screenshots and local demos).

        Refuses to run in production or when students already exist. Demo logins:
        admin "demo-admin" and students "HN-2026-001".."HN-2026-006", all with the password
        "demo-password-2026" -- for local use only, never deploy this data.
        """
        from datetime import date, timedelta
        from decimal import Decimal

        from app.models import (Announcement, Complaint, ComplaintEvent, Floor, Payment, Room,
                                Student, WifiAccount)
        from app.models.base import utcnow
        from app.services.allocations import move_student
        from app.services.linked import refresh_room_status

        if app.config.get("APP_ENV") == "production":
            raise click.ClickException("seed-demo is disabled in production.")
        if not yes:
            raise click.ClickException("Add --yes to confirm you want fake demo data.")
        if db.session.scalar(select(Student.id).limit(1)) is not None:
            raise click.ClickException("The database already has students; refusing to add demo data.")

        password = generate_password_hash("demo-password-2026")
        if not db.session.scalar(select(AdminUser).where(AdminUser.username == "demo-admin")):
            db.session.add(AdminUser(username="demo-admin", full_name="Demo Administrator",
                                     role="admin", password_hash=password))
        floors = {n: Floor(number=n, name=f"Floor {n}") for n in (1, 2)}
        db.session.add_all(floors.values())
        rooms = [Room(room_number=f"{'A' if f == 1 else 'B'}-{f}0{i}", floor=floors[f], capacity=cap,
                      status="Available")
                 for f, i, cap in ((1, 1, 3), (1, 2, 2), (2, 1, 3), (2, 2, 2))]
        db.session.add_all(rooms)
        names = ["Ayesha Malik", "Bilal Raza", "Hira Shah", "Usman Tariq", "Sana Iqbal", "Zain Abbas"]
        students = []
        for n, name in enumerate(names, start=1):
            student = Student(student_code=f"HN-2026-{n:03d}", full_name=name,
                              email=f"student{n}@example.edu", phone=f"+92 300 000000{n}",
                              room=rooms[(n - 1) % 4], wifi_status="Active" if n <= 4 else "Inactive",
                              password_hash=password)
            students.append(student)
        db.session.add_all(students)
        db.session.flush()
        for student in students:
            move_student(student, student.room)
        for room in rooms:
            refresh_room_status(room)
        for n, student in enumerate(students[:4], start=1):
            db.session.add(WifiAccount(account_code=f"WIFI-{n:03d}", student_id=student.id,
                                       username=f"user{n}", password_hash=password, status="Active",
                                       expiry_date=date.today() + timedelta(days=150)))
        month = date.today().replace(day=1)
        for n, student in enumerate(students, start=1):
            paid = Decimal("15000") if n <= 3 else (Decimal("5000") if n == 4 else Decimal("0"))
            status = "Paid" if n <= 3 else ("Partial" if n == 4 else "Pending")
            db.session.add(Payment(payment_code=f"PAY-{n:04d}", student_id=student.id, billing_month=month,
                                   amount_due=Decimal("15000"), amount_paid=paid, status=status,
                                   due_date=month + timedelta(days=14), method="Cash" if paid else None))
        for n, (title, category, priority, status) in enumerate(
            [("Ceiling fan not working", "Electrical", "High", "In Progress"),
             ("Wi-Fi is slow in the evening", "Internet", "Medium", "Open"),
             ("Leaking tap in bathroom", "Plumbing", "Low", "Resolved")], start=1):
            complaint = Complaint(complaint_code=f"CMP-{n:04d}", student_id=students[n].id, title=title,
                                  description=f"Demo complaint: {title.lower()}.", category=category,
                                  priority=priority, status=status)
            db.session.add(complaint)
            db.session.flush()
            db.session.add(ComplaintEvent(complaint_id=complaint.id, event_type="created", actor_type="student"))
        db.session.add(Announcement(title="Water supply maintenance", severity="warning",
                                    body="Water will be off on Sunday from 9 to 11 am.", published_at=utcnow()))
        db.session.commit()
        click.echo("Demo data added. Sign in as demo-admin or HN-2026-001 with password demo-password-2026.")
