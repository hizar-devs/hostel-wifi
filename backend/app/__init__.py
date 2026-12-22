"""HostelNet API — application factory (development stage, not production-ready)."""

import logging

from flask import Flask

from app import security
from app.cli import register_cli, register_demo_cli
from app.config import get_config
from app.errors import register_error_handlers
from app.extensions import cors, db, migrate
from app.routes import register_blueprints


def configure_logging(app: Flask) -> None:
    level = getattr(logging, app.config.get("LOG_LEVEL", "INFO"), logging.INFO)
    logging.basicConfig(
        level=level,
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
    )
    app.logger.setLevel(level)


def create_app(config_name: str | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(get_config(config_name))

    configure_logging(app)

    db.init_app(app)
    # Register every model so Flask-Migrate can see all tables.
    from app import models as _models  # noqa: F401

    migrate.init_app(app, db, compare_type=True)

    # Only the configured frontend origin (Next.js dev server) may call /api/*
    # from a browser. Normal traffic arrives same-origin via the Next.js rewrite.
    cors.init_app(app, resources={r"/api/*": {"origins": [app.config["FRONTEND_ORIGIN"]]}})

    security.init_security(app)
    register_error_handlers(app)
    register_blueprints(app)
    register_cli(app)
    register_demo_cli(app)

    app.logger.info("HostelNet API started (environment: %s)", app.config["APP_ENV"])
    return app
