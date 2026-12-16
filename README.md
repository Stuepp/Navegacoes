# Navegações

[![CI](https://github.com/Stuepp/Navegacoes/actions/workflows/ci.yml/badge.svg)](https://github.com/Stuepp/Navegacoes/actions/workflows/ci.yml)

**Navegações** is an open-source interactive historical maritime atlas and educational platform for exploring Age of Discovery voyages, historical territories, 3D fleets, and primary sources. Designed for history teachers, students, and self-learners, it combines an interactive 3D globe, animated oceanic routes, 3D ship inspection, and a curator admin portal in a full-stack monorepo.

---

## ✨ Key Features

- **Interactive 3D Globe & Flat Map (`MapLibre GL`)**
  - Switch seamlessly between 3D globe and flat map projections.
  - Toggle historical map layers with interactive legends and hover details: historical borders, indigenous/regional territories, treaties (e.g., Tordesillas), trade winds, and spheres of influence.
  - Animate expedition routes at configurable playback speeds (`1x`, `2x`, `4x`) and filter by historical period.
- **3D Fleet Visualization (`Three.js` / `React Three Fiber`)**
  - View 3D vessel models (`.glb`) sailing along routes directly on the map with zoom-responsive scaling.
  - Open the **3D Fleet Inspector** with day/night sky and ocean lighting, single-vessel inspection, and full-fleet comparison views.
- **Rich Historical & Academic Context**
  - Detailed expedition itineraries with outbound/return waypoint media, historical illustrations, crew & patron (monarch/sponsor) profiles, indigenous/local perspectives, and typed academic references (books, articles, Wikipedia, YouTube).
- **Classroom & Study Tools**
  - **Classroom Mode:** Step-by-step guided waypoint presentation with keyboard navigation (`←` / `→`) and active map tooltips.
  - **Compare Mode, Quizzes & Study Notes:** Compare expeditions side-by-side, test knowledge with voyage quizzes, and save personal study notes locally with Markdown (`.md`) export.
- **Multilingual Interface & Content (`PT-BR` / `EN` / `ES`)**
  - Full localization across the explorer UI, Classroom Mode, map controls, and curated historical records.
- **Curator Admin Portal (`/admin`)**
  - JWT-authenticated dashboard to create and manage expeditions, import `.geojson` oceanic tracks, pin waypoints, upload `.glb`/`.gltf` 3D ship assets, manage characters/patrons, and edit historical territories.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4 |
| **Mapping & 3D** | MapLibre GL (`react-map-gl`), Three.js (`@react-three/fiber`, `@react-three/drei`) |
| **Backend** | FastAPI, Python 3.10+, SQLAlchemy, Alembic, Pydantic |
| **Database** | PostgreSQL 16 (`psycopg`) |
| **Testing & Tooling** | Docker Compose, Pytest, Vitest, ESLint, `openapi-typescript` |

---

## 📂 Project Structure

```text
Navegacoes-Projeto/
├── backend/                  # FastAPI REST API (Domain-Driven structure)
│   ├── alembic/              # Database migrations
│   ├── auth/                 # Admin JWT authentication
│   ├── characters/           # Historical figures & expedition roles
│   ├── expeditions/          # Core voyages, routes & manifests
│   ├── patrons/              # Monarchs & expedition sponsors
│   ├── stops/                # Waypoints, ports & outbound/return media
│   ├── territories/          # Historical borders, tribes & spheres of influence
│   ├── uploads/              # Image & 3D asset upload endpoints
│   ├── vessels/              # Vessel classes (.glb blueprints) & named ships
│   ├── tests/                # Backend pytest suite
│   ├── db.py                 # SQLAlchemy engine & session setup
│   ├── main.py               # FastAPI app, static mount & router registration
│   ├── seed.py               # Idempotent database seeder
│   └── requirements.txt      # Python dependencies
│
├── frontend/                 # Next.js Web Application
│   ├── app/                  # App Router pages (Explorer & /admin)
│   ├── components/
│   │   ├── admin/            # Curator portal forms & 3D inspection modals
│   │   └── explorer/         # Map drawers, inspectors, Classroom Mode & modals
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # i18n dictionaries, helpers & constants
│   ├── public/               # Static 3D models (/models), waypoint images & samples
│   ├── services/             # Typed API client services
│   └── types/                # TypeScript & OpenAPI-generated contracts
│
├── shared/
│   └── seed-data.json        # Canonical multilingual seed dataset
├── scripts/
│   └── verify.ps1            # Full verification script (pytest, vitest, lint, build)
├── docker-compose.yml        # PostgreSQL + FastAPI + Next.js stack
└── LICENSE                   # MIT License
```

---

## 🚀 Getting Started

### Option 1: Docker Compose (Recommended)

Run PostgreSQL, FastAPI, and Next.js together with one command:

```bash
docker compose up --build
```

- **Frontend:** `http://localhost:3000`
- **Backend API & Swagger Docs:** `http://localhost:8000` (`http://localhost:8000/docs`)
- **PostgreSQL:** `localhost:5433` (database: `navegacoes`)

Optional environment overrides (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET`, `POSTGRES_USER`, `POSTGRES_PASSWORD`) can be placed in a root `.env` file (excluded from Git). On startup, the backend automatically creates tables and runs the idempotent seeder from `shared/seed-data.json`.

---

### Option 2: Local Development

#### Prerequisites
- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js 18+](https://nodejs.org/)
- [PostgreSQL 16](https://www.postgresql.org/)

#### 1. Backend Setup
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` with your PostgreSQL connection string:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5433/navegacoes
```

Start the FastAPI server:
```bash
uvicorn main:app --reload
```

#### 2. Frontend Setup
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 🧪 Verification & Tooling

Run the full verification suite (backend `pytest`, frontend `vitest`, `eslint`, and `next build`) on Windows PowerShell:

```powershell
.\scripts\verify.ps1
```

Or run individual checks:
```bash
# Backend tests
cd backend && pytest

# Frontend unit tests, lint, and production build
cd frontend
npx vitest run
npm run lint
npm run build
```

To regenerate TypeScript types from the live FastAPI OpenAPI schema (`http://localhost:8000/openapi.json`):
```bash
cd frontend
npm run sync:types
```

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository and create a feature branch from `master` using [Conventional Commits](https://www.conventionalcommits.org/) naming (e.g., `feat/new-voyage`, `fix/map-legend`).
2. Keep backend Pydantic schemas and `frontend/types/api.ts` synchronized.
3. Ensure all coordinates in `route_geometry` follow WGS84 `[longitude, latitude]` order.
4. Run tests and build checks before opening a Pull Request.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
