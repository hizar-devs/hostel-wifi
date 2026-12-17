import os
import tempfile
from pathlib import Path

import pytest
from dotenv import dotenv_values

from app import create_app
from app.extensions import db as _db

# Use the PostgreSQL test database from backend/.env when available.
# Only TEST_DATABASE_URL is read; no other .env value enters the test process.
# Set TEST_DATABASE_URL=sqlite:// in the shell to force in-memory SQLite.
if "TEST_DATABASE_URL" not in os.environ:
    _value = dotenv_values(Path(__file__).resolve().parents[1] / ".env").get("TEST_DATABASE_URL")
    if _value:
        os.environ["TEST_DATABASE_URL"] = _value

# SQLite fallback: use a temporary file, because every new connection to an
# in-memory SQLite database would start empty.
if os.environ.get("TEST_DATABASE_URL", "sqlite://") == "sqlite://":
    _sqlite_file = Path(tempfile.mkdtemp(prefix="hostelnet-tests-")) / "test.sqlite3"
    os.environ["TEST_DATABASE_URL"] = f"sqlite:///{_sqlite_file.as_posix()}"


@pytest.fixture(scope="session")
def _schema():
    """Create all tables once per test run (and drop them at the end)."""
    app = create_app("testing")
    with app.app_context():
        _db.drop_all()
        _db.create_all()
    yield
    with app.app_context():
        _db.drop_all()
        _db.engine.dispose()


@pytest.fixture()
def app(_schema):
    app = create_app("testing")
    with app.app_context():
        yield app
        # Empty every table after each test (children before parents).
        _db.session.remove()
        with _db.engine.begin() as connection:
            for table in reversed(_db.metadata.sorted_tables):
                connection.execute(table.delete())
        _db.engine.dispose()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def db(app):
    return _db
