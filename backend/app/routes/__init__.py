"""Blueprint registration and API versioning.

Feature blueprints are registered on `api_v1`, so they are served under /api/v1/....
"""

from flask import Blueprint, Flask

from app.routes import (
    access_points,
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
    for blueprint in (
        health.v1_bp,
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
