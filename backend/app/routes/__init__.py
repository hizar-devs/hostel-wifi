"""Blueprint registration and API versioning.

New feature blueprints (students, rooms, ...) are registered on `api_v1`
so they are served under /api/v1/....
"""

from flask import Blueprint, Flask

from app.routes import health


def register_blueprints(app: Flask) -> None:
    api_v1 = Blueprint("api_v1", __name__, url_prefix="/api/v1")
    api_v1.register_blueprint(health.v1_bp)

    app.register_blueprint(api_v1)
    app.register_blueprint(health.legacy_bp)
