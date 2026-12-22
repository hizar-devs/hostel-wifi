"""Blueprint registration and API versioning.

Feature blueprints are registered on `api_v1`, so they are served under /api/v1/....
"""

from flask import Blueprint, Flask

from app import security

from app.routes import (
    access_points,
    admins,
    announcements,
    auth,
    complaints,
    payments,
    portal,
    usage,
    dashboard,
    health,
    notifications,
    rooms,
    settings,
    students,
    wifi_accounts,
)


def register_blueprints(app: Flask) -> None:
    api_v1 = Blueprint("api_v1", __name__, url_prefix="/api/v1")
    api_v1.before_request(security.guard)
    for blueprint in (
        health.v1_bp,
        auth.bp,
        admins.bp,
        usage.bp,
        portal.bp,
        complaints.bp,
        payments.bp,
        announcements.bp,
        students.bp,
        rooms.bp,
        rooms.floors_bp,
        wifi_accounts.bp,
        access_points.bp,
        dashboard.bp,
        notifications.bp,
        settings.bp,
        settings.audit_bp,
    ):
        api_v1.register_blueprint(blueprint)

    app.register_blueprint(api_v1)
    app.register_blueprint(health.legacy_bp)
