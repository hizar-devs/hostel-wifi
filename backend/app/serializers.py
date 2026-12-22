"""Convert database rows to JSON in the exact shape of the frontend's TypeScript types.

Secrets (password hashes) are never included.
"""

from app.models import (AccessPoint, Announcement, Complaint, ComplaintEvent, Notification, Payment,
                        Room, Student, WifiAccount)
from app.services.linked import students_in_room

# Live network metrics need a real monitoring source (MikroTik phase).
MONITORING_NOT_CONNECTED = {
    "source": "none",
    "simulated": False,
    "message": "Live metrics are not available until network monitoring is connected.",
}


def student_json(student: Student) -> dict:
    return {
        "id": student.student_code,
        "fullName": student.full_name,
        "email": student.email,
        "roomNumber": student.room.room_number if student.room else "",
        "phone": student.phone,
        "wifiStatus": student.wifi_status,
        "hasWifiAccount": student.wifi_account is not None,
        "hasPortalLogin": student.password_hash is not None,
        "isActive": student.is_active,
    }


def room_json(room: Room) -> dict:
    return {
        "roomNumber": room.room_number,
        "floor": room.floor.number,
        "capacity": room.capacity,
        "status": room.status,
        "assignedStudents": students_in_room(room),
    }


def wifi_account_json(account: WifiAccount) -> dict:
    student = account.student
    return {
        "id": account.account_code,
        "studentId": student.student_code,
        "studentName": student.full_name,
        "username": account.username,
        "assignedRoom": student.room.room_number if student.room else "",
        "status": account.status,
        "createdDate": account.created_at.date().isoformat(),
        "expiryDate": account.expiry_date.isoformat(),
    }


def access_point_json(ap: AccessPoint) -> dict:
    return {
        "id": ap.ap_code,
        "name": ap.name,
        "floor": ap.floor.number,
        "location": ap.location,
        "ipAddress": ap.ip_address,
        "model": ap.model,
        "status": ap.status,
        "band": ap.band or "",
        "channel": ap.channel or "",
        "lastSeen": ap.last_seen_at.isoformat() if ap.last_seen_at else "Not monitored",
        # Not measured yet: zeros, clearly marked by "monitoring" below.
        "connectedUsers": 0,
        "downloadMbps": 0,
        "uploadMbps": 0,
        "uptimePercent": "N/A",
        "monitoring": MONITORING_NOT_CONNECTED,
    }


def notification_json(item: Notification) -> dict:
    return {
        "id": item.id,
        "title": item.title,
        "message": item.message,
        "severity": item.severity,
        "category": item.category,
        "isRead": item.is_read,
        "createdAt": item.created_at.isoformat(),
        "readAt": item.read_at.isoformat() if item.read_at else None,
    }


def complaint_event_json(event: ComplaintEvent) -> dict:
    return {
        "id": event.id,
        "type": event.event_type,
        "actor": event.actor_type,
        "from": event.old_value,
        "to": event.new_value,
        "comment": event.comment,
        "createdAt": event.created_at.isoformat(),
    }


def complaint_json(c: Complaint, with_events: bool = False) -> dict:
    data = {
        "id": c.complaint_code,
        "studentId": c.student.student_code,
        "studentName": c.student.full_name,
        "roomNumber": c.student.room.room_number if c.student.room else "",
        "title": c.title,
        "description": c.description,
        "category": c.category,
        "priority": c.priority,
        "status": c.status,
        "assignedTo": c.assigned_admin.username if c.assigned_admin else None,
        "createdAt": c.created_at.isoformat(),
        "updatedAt": c.updated_at.isoformat(),
        "resolvedAt": c.resolved_at.isoformat() if c.resolved_at else None,
    }
    if with_events:
        data["history"] = [complaint_event_json(e) for e in c.events]
    return data


def payment_json(p: Payment) -> dict:
    due, paid = p.amount_due, p.amount_paid
    return {
        "id": p.payment_code,
        "studentId": p.student.student_code,
        "studentName": p.student.full_name,
        "billingMonth": p.billing_month.isoformat(),
        "amountDue": float(due),
        "amountPaid": float(paid),
        "balance": float(due - paid),
        "dueDate": p.due_date.isoformat(),
        "status": p.status,
        "method": p.method,
        "reference": p.reference,
        "paidAt": p.paid_at.isoformat() if p.paid_at else None,
    }


def announcement_json(a: Announcement) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "body": a.body,
        "severity": a.severity,
        "isPublished": a.is_published,
        "publishedAt": a.published_at.isoformat(),
        "expiresAt": a.expires_at.isoformat() if a.expires_at else None,
    }
