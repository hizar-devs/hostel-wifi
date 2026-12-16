"""Health-check endpoints."""

from flask import Blueprint, current_app, jsonify
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db

# Original unversioned endpoint, kept unchanged for compatibility.
legacy_bp = Blueprint("health_legacy", __name__, url_prefix="/api")

# Versioned endpoint, mounted under /api/v1 by routes/__init__.py.
v1_bp = Blueprint("health", __name__)


@legacy_bp.get("/health")
def health():
    return jsonify(status="success", message="HostelNet API is running")


def database_status() -> str:
    if not current_app.config.get("DATABASE_CONFIGURED"):
        return "not_configured"
    try:
        with db.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return "ok"
    except SQLAlchemyError as error:
        # Log only the error type: connection errors can contain host details.
        current_app.logger.warning("Database health check failed: %s", type(error).__name__)
        return "unavailable"


@v1_bp.get("/health")
def health_v1():
    database = database_status()
    healthy = database != "unavailable"
    body = {
        "status": "success" if healthy else "error",
        "message": "HostelNet API is running",
        "apiVersion": "v1",
        "environment": current_app.config.get("APP_ENV"),
        "database": database,
    }
    return jsonify(body), (200 if healthy else 503)
