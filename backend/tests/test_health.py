import pytest

from app import create_app
from app.config import normalize_database_url


def test_legacy_health_response_is_unchanged(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json() == {
        "status": "success",
        "message": "HostelNet API is running",
    }


def test_v1_health_reports_version_and_database(client):
    response = client.get("/api/v1/health")
    body = response.get_json()
    assert response.status_code == 200
    assert body["status"] == "success"
    assert body["apiVersion"] == "v1"
    assert body["environment"] == "testing"
    assert body["database"] == "ok"


def test_v1_health_without_database_url(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    app = create_app("development")
    body = app.test_client().get("/api/v1/health").get_json()
    assert body["database"] == "not_configured"
    assert body["status"] == "success"


def test_v1_health_reports_unreachable_database(monkeypatch):
    # Nothing listens on port 1, so the connection must fail quickly.
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pw@127.0.0.1:1/none")
    app = create_app("development")
    response = app.test_client().get("/api/v1/health")
    assert response.status_code == 503
    assert response.get_json()["database"] == "unavailable"


def test_unknown_route_returns_json_404(client):
    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404
    body = response.get_json()
    assert body["status"] == "error"
    assert body["error"]["code"] == 404


def test_wrong_method_returns_json_405_with_allow_header(client):
    response = client.post("/api/health")
    assert response.status_code == 405
    assert response.get_json()["error"]["code"] == 405
    assert "GET" in response.headers["Allow"]


def test_unexpected_error_returns_generic_json_500():
    app = create_app("testing")

    @app.get("/api/v1/boom")
    def boom():
        raise RuntimeError("internal detail that must not leak")

    response = app.test_client().get("/api/v1/boom")
    assert response.status_code == 500
    body = response.get_json()
    assert body["error"]["message"] == "An unexpected error occurred."
    assert "internal detail" not in response.get_data(as_text=True)


def test_cors_allows_only_frontend_origin(client):
    allowed = client.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert allowed.headers.get("Access-Control-Allow-Origin") == "http://localhost:3000"

    other = client.get("/api/health", headers={"Origin": "http://evil.example"})
    assert "Access-Control-Allow-Origin" not in other.headers


def test_production_requires_secret_key_and_database(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with pytest.raises(RuntimeError, match="SECRET_KEY, DATABASE_URL"):
        create_app("production")


def test_production_config_with_required_values(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "x" * 64)
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:p@127.0.0.1:5432/db")
    app = create_app("production")
    assert app.config["DEBUG"] is False
    assert app.config["SESSION_COOKIE_SECURE"] is True
    assert app.config["SQLALCHEMY_DATABASE_URI"].startswith("postgresql+psycopg://")


def test_unknown_app_env_is_rejected():
    with pytest.raises(RuntimeError, match="Unknown APP_ENV"):
        create_app("staging")


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("postgresql://u:p@h/db", "postgresql+psycopg://u:p@h/db"),
        ("postgres://u:p@h/db", "postgresql+psycopg://u:p@h/db"),
        ("postgresql+psycopg://u:p@h/db", "postgresql+psycopg://u:p@h/db"),
        ("sqlite://", "sqlite://"),
        (None, None),
    ],
)
def test_normalize_database_url(raw, expected):
    assert normalize_database_url(raw) == expected
