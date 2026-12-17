"""Convert database rows to JSON in the exact shape of the frontend's TypeScript types.

Secrets (password hashes) are never included.
"""

from app.models import AccessPoint, Notification, Room, Student, WifiAccount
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
