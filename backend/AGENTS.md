# Backend Guidelines (`backend/`)

Rules specific to the **FastAPI + SQLAlchemy + PostgreSQL** backend. Inherit all root rules from `../AGENTS.md`.

---

## 1. Domain-Driven Architecture

- Follow the existing feature-based domain folders:
  - `expeditions/` — Core voyages and `route_geometry`
  - `stops/` — Geographic waypoints (`latitude`, `longitude`, `data`, `location`)
  - `vessels/` — `VesselClass` (blueprints with `model_3d`) and `Vessel` (named ships)
  - `characters/` — Historical figures linked to expeditions via the **Association Object Pattern** (preserving per-voyage `role`)
- Register new routers in `backend/main.py` and ensure their models are imported before `create_table()` runs.

---

## 2. Database & Startup Seeding

- `backend/main.py` invokes `create_table()` and `seed()` on startup.
- **`backend/seed.py` MUST remain strictly idempotent:** Running it repeatedly against an existing database must never duplicate rows or fail.
- When renaming or migrating default asset paths (such as legacy `/models/caravel.glb` → `/models/berrio.glb`), include safe, idempotent upgrade logic in `seed.py` for existing rows.
- Never hardcode production credentials; read `DATABASE_URL` via `os.environ.get` with `.env` loaded by `python-dotenv` (`backend/db.py`).

---

## 3. Schemas & Validation

- Keep Pydantic schemas synchronized with `frontend/types/api.ts`.
- Validate `route_geometry` entries as `[[longitude, latitude], ...]` within WGS84 bounds (`-180 <= lng <= 180`, `-90 <= lat <= 90`).
- Validate `Stop` coordinates (`latitude`, `longitude`) consistently with WGS84 bounds.

---

## 4. Verification

- After editing backend files, verify there are no syntax or import errors (e.g., compiling/checking changed Python modules) and confirm CORS origins in `backend/main.py` still allow `http://localhost:3000` and `http://127.0.0.1:3000`.
