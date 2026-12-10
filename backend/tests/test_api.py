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


def test_upload_image_and_serve_static():
    with TestClient(app) as client:
        # Unauthenticated upload is rejected
        unauth_resp = client.post(
            "/uploads/images",
            files={"file": ("test.png", b"\x89PNG\r\n\x1a\n", "image/png")},
        )
        assert unauth_resp.status_code == 401

        headers = _get_admin_headers(client)

        # Unsupported MIME type is rejected
        bad_mime = client.post(
            "/uploads/images",
            headers=headers,
            files={"file": ("note.txt", b"hello", "text/plain")},
        )
        assert bad_mime.status_code == 400

        # Valid PNG upload succeeds and is served under /static/uploads/
        png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
        ok_resp = client.post(
            "/uploads/images",
            headers=headers,
            files={"file": ("portrait.png", png_bytes, "image/png")},
        )
        assert ok_resp.status_code == 200
        url = ok_resp.json()["url"]
        assert url.startswith("/static/uploads/")
        assert url.endswith(".png")

        static_resp = client.get(url)
        assert static_resp.status_code == 200
        assert static_resp.content == png_bytes


def test_patron_crud_and_character_expedition_links():
    with TestClient(app) as client:
        headers = _get_admin_headers(client)

        # Seeded patron exists
        patrons_resp = client.get("/patrons/")
        assert patrons_resp.status_code == 200
        assert len(patrons_resp.json()) >= 1

        # Create patron
        create_resp = client.post(
            "/patrons/",
            headers=headers,
            json={
                "name": "Infante D. Henrique",
                "title": "Duke of Viseu",
                "kingdom_or_institution": "Order of Christ",
                "era": "1394-1460",
                "description": "Early sponsor of Portuguese Atlantic exploration.",
                "image_url": "/static/uploads/henrique.png",
            },
        )
        assert create_resp.status_code == 200
        patron = create_resp.json()
        assert patron["name"] == "Infante D. Henrique"
        patron_id = patron["id"]

        # Create character linked to patron + image_url
        char_resp = client.post(
            "/characters/",
            headers=headers,
            json={
                "name": "Gil Eanes",
                "age": 39,
                "gender": "Male",
                "patron": "Infante D. Henrique",
                "patron_id": patron_id,
                "char_class": "Navigator",
                "description": "First European to sail beyond Cape Bojador.",
                "image_url": "/static/uploads/gil.png",
            },
        )
        assert char_resp.status_code == 200
        char_body = char_resp.json()
        assert char_body["patron_id"] == patron_id
        assert char_body["patron_entity"]["name"] == "Infante D. Henrique"
        assert char_body["image_url"] == "/static/uploads/gil.png"

        # Delete patron sets character.patron_id to None cleanly
        del_resp = client.delete(f"/patrons/{patron_id}", headers=headers)
        assert del_resp.status_code == 200

        refetched_char = client.get(f"/characters/{char_body['id']}")
        assert refetched_char.status_code == 200
        assert refetched_char.json()["patron_id"] is None
        assert refetched_char.json()["patron_entity"] is None


def test_multilingual_translations_and_ai_translate_cache(monkeypatch):
    from ai import router as ai_router

    with TestClient(app) as client:
        headers = _get_admin_headers(client)

        stop_resp = client.post(
            "/stops/",
            headers=headers,
            json={
                "data": "1500-04-22",
                "location": "Porto Seguro, Brasil",
                "description": "Primeiro desembarque oficial da esquadra de Cabral.",
                "latitude": -16.4497,
                "longitude": -39.0647,
                "source_locale": "pt-BR",
                "translations": {
                    "en": {
                        "location": "Porto Seguro, Brazil",
                        "description": "First official landing of Cabral's fleet.",
                    }
                },
            },
        )
        assert stop_resp.status_code == 200
        stop = stop_resp.json()
        assert stop["source_locale"] == "pt-BR"
        assert stop["translations"]["en"]["location"] == "Porto Seguro, Brazil"

        # Requesting an already-cached locale ('en') succeeds without Gemini API key
        monkeypatch.delenv("GEMINI_API_KEY", raising=False)
        cached_resp = client.post(
            "/ai/translate",
            json={
                "entity_type": "stop",
                "entity_id": stop["id"],
                "source_locale": "pt-BR",
                "target_locales": ["en"],
            },
        )
        assert cached_resp.status_code == 200
        assert cached_resp.json()["cached"] is True
        assert cached_resp.json()["translations"]["en"]["location"] == "Porto Seguro, Brazil"

        # Requesting an uncached locale ('es') calls translator and persists to DB
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        monkeypatch.setattr(
            ai_router,
            "_call_gemini_translate",
            lambda **kwargs: {
                "es": {
                    "location": "Porto Seguro, Brasil",
                    "description": "Primer desembarco oficial de la flota de Cabral.",
                }
            },
        )
        gen_resp = client.post(
            "/ai/translate",
            json={
                "entity_type": "stop",
                "entity_id": stop["id"],
                "source_locale": "pt-BR",
                "target_locales": ["es"],
            },
        )
        assert gen_resp.status_code == 200
        gen_body = gen_resp.json()
        assert gen_body["cached"] is False
        assert gen_body["translations"]["es"]["description"].startswith("Primer desembarco")

        # Subsequent GET /stops/{id} returns persisted 'en' + 'es' translations
        fetched = client.get(f"/stops/{stop['id']}")
        assert fetched.status_code == 200
        assert "es" in fetched.json()["translations"]
        assert "en" in fetched.json()["translations"]

        # Clean up created test stop
        del_stop = client.delete(f"/stops/{stop['id']}", headers=headers)
        assert del_stop.status_code == 200

