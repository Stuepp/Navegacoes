import os
import sys
from pathlib import Path
import tempfile

# Configure an isolated temporary SQLite database before importing backend modules
_tmp_dir = tempfile.mkdtemp(prefix="navegacoes_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir) / 'test.db'}"
os.environ.setdefault("ADMIN_USERNAME", "admin")
os.environ.setdefault("ADMIN_PASSWORD", "test-secret-pass")
os.environ.setdefault("JWT_SECRET", "test-jwt-secret")

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402
from db import SessionLocal  # noqa: E402
from expeditions.models import Expedition  # noqa: E402
from stops.models import Stop  # noqa: E402
from seed import seed  # noqa: E402


def test_get_expeditions():
    with TestClient(app) as client:
        response = client.get("/expeditions/")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1


def _get_admin_headers(client: TestClient) -> dict[str, str]:
    login_resp = client.post(
        "/auth/login",
        json={
            "username": os.environ["ADMIN_USERNAME"],
            "password": os.environ["ADMIN_PASSWORD"],
        },
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_mutating_endpoints_require_auth():
    with TestClient(app) as client:
        stop_payload = {
            "data": "1500-04-22",
            "description": "Arrival at Porto Seguro.",
            "location": "Porto Seguro, Brazil",
            "latitude": -16.4497,
            "longitude": -39.0647,
        }
        assert client.post("/stops/", json=stop_payload).status_code == 401
        assert client.delete("/stops/1").status_code == 401
        assert client.post("/characters/", json={"name": "Test", "nationality": "PT", "title": "Captain"}).status_code == 401
        assert client.post("/vessels/classes", json={"name": "Nau", "description": "Ship"}).status_code == 401
        assert client.post("/expeditions/", json={"name": "Exp", "description": "Desc", "start_date": "1500-01-01", "end_date": "1500-02-01", "route_geometry": [[0.0, 0.0]]}).status_code == 401

        bad_login = client.post("/auth/login", json={"username": "admin", "password": "wrong"})
        assert bad_login.status_code == 401


def test_create_valid_stop_authorized():
    with TestClient(app) as client:
        headers = _get_admin_headers(client)
        me_resp = client.get("/auth/me", headers=headers)
        assert me_resp.status_code == 200
        assert me_resp.json()["username"] == os.environ["ADMIN_USERNAME"]

        payload = {
            "data": "1500-04-22",
            "description": "Arrival at Porto Seguro.",
            "location": "Porto Seguro, Brazil",
            "latitude": -16.4497,
            "longitude": -39.0647,
        }
        response = client.post("/stops/", json=payload, headers=headers)
        assert response.status_code == 200
        body = response.json()
        assert body["location"] == "Porto Seguro, Brazil"
        assert body["latitude"] == -16.4497
        assert body["longitude"] == -39.0647


def test_seed_is_idempotent():
    with TestClient(app):
        db = SessionLocal()
        try:
            initial_expeditions = db.query(Expedition).count()
            initial_stops = db.query(Stop).count()
        finally:
            db.close()

        # Run seed again and verify counts do not grow
        seed()

        db = SessionLocal()
        try:
            assert db.query(Expedition).count() == initial_expeditions
            assert db.query(Stop).count() == initial_stops
        finally:
            db.close()


def test_ai_assistant_unavailable_without_api_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with TestClient(app) as client:
        status_resp = client.get("/ai/status")
        assert status_resp.status_code == 200
        assert status_resp.json() == {"available": False}

        ask_resp = client.post(
            "/ai/ask",
            json={"expedition_id": 1, "question": "Who led this expedition?", "locale": "en"},
        )
        assert ask_resp.status_code == 503

        unauth_draft = client.post(
            "/ai/draft",
            json={"name": "Cabral Voyage", "locale": "pt-BR"},
        )
        assert unauth_draft.status_code == 401
