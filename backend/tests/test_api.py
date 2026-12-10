import os
import sys
from pathlib import Path
import tempfile

# Configure an isolated temporary SQLite database before importing backend modules
_tmp_dir = tempfile.mkdtemp(prefix="navegacoes_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir) / 'test.db'}"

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


def test_create_valid_stop():
    with TestClient(app) as client:
        payload = {
            "data": "1500-04-22",
            "description": "Arrival at Porto Seguro.",
            "location": "Porto Seguro, Brazil",
            "latitude": -16.4497,
            "longitude": -39.0647,
        }
        response = client.post("/stops/", json=payload)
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
