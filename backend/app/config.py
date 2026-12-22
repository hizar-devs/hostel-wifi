"""Configuration classes, selected by the APP_ENV environment variable.

Values come from environment variables (see backend/.env.example).
Never put real secrets in this file.
"""

import logging
import os
import secrets
from datetime import timedelta

logger = logging.getLogger(__name__)

DEFAULT_FRONTEND_ORIGIN = "http://localhost:3000"


def env_flag(name: str, default: bool = False) -> bool:
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_str(name: str) -> str | None:
    """Return a stripped environment value, treating empty strings as unset."""
    value = os.environ.get(name, "").strip()
    return value or None


def normalize_database_url(url: str | None) -> str | None:
    """Make PostgreSQL URLs use the installed psycopg (v3) driver.

    SQLAlchemy maps plain "postgresql://" to psycopg2, which is not installed.
    """
    if not url:
        return None
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


def engine_options_for(url: str) -> dict:
    options: dict = {"pool_pre_ping": True}
    if url.startswith("postgresql"):
        # Fail fast instead of hanging when the database server is down.
        options["connect_args"] = {"connect_timeout": 5}
    return options


def test_database_url() -> str:
    """Database for automated tests: TEST_DATABASE_URL, else in-memory SQLite.

    Tests delete all data, so a PostgreSQL test database must have "test" in
    its name and must differ from DATABASE_URL.
    """
    url = normalize_database_url(env_str("TEST_DATABASE_URL"))
    if not url:
        return "sqlite://"
    if url.startswith("postgresql"):
        database_name = url.rsplit("/", 1)[-1].split("?", 1)[0]
        if "test" not in database_name.lower():
            raise RuntimeError("TEST_DATABASE_URL must point to a database with 'test' in its name.")
        if url == normalize_database_url(env_str("DATABASE_URL")):
            raise RuntimeError("TEST_DATABASE_URL must not be the same as DATABASE_URL.")
    return url


class BaseConfig:
    APP_ENV = "base"
    DEBUG = False
    TESTING = False

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Session cookie hardening (used once authentication is added).
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = False
    SESSION_COOKIE_NAME = "hostelnet_session"
    PERMANENT_SESSION_LIFETIME = timedelta(hours=8)

    # Reject request bodies larger than 1 MB.
    MAX_CONTENT_LENGTH = 1 * 1024 * 1024

    LOG_LEVEL = "INFO"

    def __init__(self) -> None:
        # Read the environment when the config is created (not at import),
        # so tests and different processes get their own values.
        self.FRONTEND_ORIGIN = env_str("FRONTEND_ORIGIN") or DEFAULT_FRONTEND_ORIGIN
        self.LOG_LEVEL = (env_str("LOG_LEVEL") or self.LOG_LEVEL).upper()
        self.SECRET_KEY = env_str("SECRET_KEY")

        database_url = normalize_database_url(env_str("DATABASE_URL"))
        self.DATABASE_CONFIGURED = database_url is not None
        self.SQLALCHEMY_DATABASE_URI = database_url

    def finalize(self) -> None:
        """Fill in engine options once the database URI is known."""
        if self.SQLALCHEMY_DATABASE_URI:
            self.SQLALCHEMY_ENGINE_OPTIONS = engine_options_for(
                self.SQLALCHEMY_DATABASE_URI
            )


class DevelopmentConfig(BaseConfig):
    APP_ENV = "development"

    def __init__(self) -> None:
        super().__init__()
        self.DEBUG = env_flag("FLASK_DEBUG", default=False)

        if not self.SECRET_KEY:
            # Throwaway key: sessions reset whenever the server restarts.
            self.SECRET_KEY = secrets.token_hex(32)
            logger.warning(
                "SECRET_KEY is not set; using a temporary development key. "
                "Set SECRET_KEY in backend/.env."
            )

        if not self.DATABASE_CONFIGURED:
            # Placeholder so the app can start before PostgreSQL is installed.
            # /api/v1/health reports the database as "not_configured".
            self.SQLALCHEMY_DATABASE_URI = "sqlite://"
            logger.warning(
                "DATABASE_URL is not set; database features are unavailable."
            )

        self.finalize()


class TestingConfig(BaseConfig):
    APP_ENV = "testing"
    TESTING = True

    def __init__(self) -> None:
        super().__init__()
        # Tests never use real secrets or the main database.
        self.SECRET_KEY = "testing-only-not-a-secret"
        self.SQLALCHEMY_DATABASE_URI = test_database_url()
        self.DATABASE_CONFIGURED = True
        self.LOG_LEVEL = "WARNING"
        self.finalize()


class ProductionConfig(BaseConfig):
    APP_ENV = "production"
    SESSION_COOKIE_SECURE = True

    def __init__(self) -> None:
        super().__init__()
        missing = [
            name
            for name, value in (
                ("SECRET_KEY", self.SECRET_KEY),
                ("DATABASE_URL", self.SQLALCHEMY_DATABASE_URI),
            )
            if not value
        ]
        if missing:
            raise RuntimeError(
                "Missing required environment variables for production: "
                + ", ".join(missing)
            )
        self.finalize()


CONFIGS = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}


def get_config(name: str | None = None) -> BaseConfig:
    config_name = (name or env_str("APP_ENV") or "development").lower()
    try:
        return CONFIGS[config_name]()
    except KeyError:
        raise RuntimeError(
            f"Unknown APP_ENV '{config_name}'. "
            f"Use one of: {', '.join(CONFIGS)}"
        ) from None
