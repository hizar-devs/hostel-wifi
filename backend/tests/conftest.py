import os
import tempfile
from pathlib import Path

import pytest
from dotenv import dotenv_values
from flask.testing import FlaskClient
from werkzeug.security import generate_password_hash

from app import create_app
from app import security
from app.extensions import db as _db
from app.models import AdminUser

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


class CsrfClient(FlaskClient):
    """Test client that sends the CSRF token automatically once one is set."""

    csrf = None

    def open(self, *args, **kwargs):
        if self.csrf:
            kwargs.setdefault("headers", {})
            kwargs["headers"] = {**kwargs["headers"], "X-CSRF-Token": self.csrf}
        return super().open(*args, **kwargs)


ADMIN_PASSWORD = "correct-horse-battery"
STUDENT_PASSWORD = "student-pass-12345"


def make_client(app):
    app.test_client_class = CsrfClient
    return app.test_client()


def sign_in(client, username, password):
    response = client.post("/api/v1/auth/login", json={"username": username, "password": password})
    if response.status_code == 200:
        client.csrf = response.get_json()["data"]["csrfToken"]
    return response


@pytest.fixture(autouse=True)
def _reset_throttle():
    security.reset_throttle()


@pytest.fixture()
def anon_client(app):
    return make_client(app)


@pytest.fixture()
def admin_user(db):
    user = AdminUser(username="admin", full_name="Test Admin", email="admin@example.edu",
                     role="admin", password_hash=generate_password_hash(ADMIN_PASSWORD))
    db.session.add(user)
    db.session.commit()
    return user


@pytest.fixture()
def staff_user(db):
    user = AdminUser(username="staff", full_name="Test Staff", role="staff",
                     password_hash=generate_password_hash(ADMIN_PASSWORD))
    db.session.add(user)
    db.session.commit()
    return user


@pytest.fixture()
def client(app, admin_user):
    """An administrator who is already signed in (most API tests use this)."""
    client = make_client(app)
    assert sign_in(client, "admin", ADMIN_PASSWORD).status_code == 200
    return client


@pytest.fixture()
def db(app):
    return _db
