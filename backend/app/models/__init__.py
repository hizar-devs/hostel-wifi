"""Database models. Importing this package registers every table with SQLAlchemy."""

from app.models.hostel import Floor, Room, Student
from app.models.network import AccessPoint, NetworkUsageRecord, WifiAccount
from app.models.operations import Announcement, Complaint, ComplaintEvent, Payment, RoomAllocation
from app.models.system import AuditLog, Notification, SystemSetting
from app.models.users import AdminUser

__all__ = [
    "AccessPoint",
    "Announcement",
    "Complaint",
    "ComplaintEvent",
    "Payment",
    "RoomAllocation",
    "AdminUser",
    "AuditLog",
    "Floor",
    "NetworkUsageRecord",
    "Notification",
    "Room",
    "Student",
    "SystemSetting",
    "WifiAccount",
]
