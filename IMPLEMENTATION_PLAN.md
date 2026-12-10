# Navegações — Master Phased Implementation Plan

> **Designed for AI Agent Execution (optimized for fast/lightweight models such as Hydrogen):**
> Each phase is broken into **atomic, independent tasks** (`1 task = 1 short branch = 1 clear goal`).
> Execute **one task at a time**, validate with the exact commands listed, and **never** stack multiple tasks before verifying the build.

---

## Golden Rules for the Executing Agent

Before starting any task, read `AGENTS.md`, `backend/AGENTS.md`, and `frontend/AGENTS.md`. Always follow:
1. **1 task = 1 new branch from `master`** using the exact branch name listed (Conventional Commit prefix).
2. **Never** commit directly to `master` or merge into `master` without explicit user confirmation.
3. **WGS84 Coordinate Order:** always `[longitude, latitude]`.
4. **3D Vessel Models:** always resolve paths via `resolveVesselModelUrl()` (`frontend/lib/vesselModels.ts`).
5. **Offline Demo Mode:** the frontend MUST remain functional when the FastAPI backend is offline (`mockData.ts` + `localStorage`).
6. **Windows PowerShell 5.1:** use `;` and `$LASTEXITCODE` checks; never use bash-only syntax (`&&`, `||`, `rm -rf`, `grep`).
7. **Mandatory verification after every task:**
   - Frontend: `Push-Location frontend; npm run build; Pop-Location` (exit code `0`).
   - Backend: `python -m py_compile` on modified files + `pytest` (starting from Task 0.3).
8. **Track progress:** check off completed tasks (`[x]`) in this file and update `to-do.md` when completing a phase.

---

## Phase 0 — Engineering Foundations & AI-Readiness
*Goal: remove technical debt, establish automated verification (`pytest` + `vitest` + `verify.ps1`), add Alembic, and unify seed data before redesigning UX.*

### [ ] Task 0.1 — Remove `mapbox-gl` and verify build
- **Branch:** `chore/remove-mapbox-gl`
- **Scope:**
  1. Check for any remaining imports/references to `mapbox-gl` in `frontend/`.
  2. Uninstall `mapbox-gl` from `frontend/package.json` (`npm uninstall mapbox-gl`).
  3. Confirm all map code uses `maplibre-gl` via `frontend/lib/maplibre.ts`.
- **Out of scope:** visual changes in `Map.tsx` or backend files.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location` exits with `0`.

### [ ] Task 0.2 — Backend WGS84 Geo Validation & Configurable CORS
- **Branch:** `fix/backend-geo-validation`
- **Target files:** `backend/stops/schemas.py`, `backend/expeditions/schemas.py`, `backend/main.py`
- **Scope:**
  1. Add Pydantic `field_validator` in `Stop` schemas: `latitude` in `[-90, 90]`, `longitude` in `[-180, 180]`.
  2. Add Pydantic `field_validator` in `Expedition` schemas for `route_geometry`: each item must be a 2-number `[lng, lat]` pair within WGS84 bounds.
  3. Read `CORS_ORIGINS` from `os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")` in `backend/main.py`.
- **Verification:** `Push-Location backend; python -m py_compile main.py stops/schemas.py expeditions/schemas.py; Pop-Location`.

### [ ] Task 0.3 — Initial Test Suite (`pytest` + `vitest`) & `scripts/verify.ps1`
- **Branch:** `test/setup-automated-verification`
- **Target files:** `backend/tests/test_api.py`, `backend/requirements.txt`, `frontend/vitest.config.ts`, `frontend/lib/__tests__/vesselModels.test.ts`, `scripts/verify.ps1`
- **Scope:**
  1. Backend: add `pytest` + `httpx` (FastAPI `TestClient`) using a temporary SQLite test DB covering `GET /expeditions/`, valid/invalid `Stop` coordinate creation, and `seed()` idempotency.
  2. Frontend: configure `vitest` and add unit tests for `resolveVesselModelUrl()`.
  3. Create `scripts/verify.ps1` at repo root running backend `pytest`, frontend `vitest run`, and `npm run build`.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 0.4 — Configure Alembic Migrations in Backend
- **Branch:** `chore/setup-alembic`
- **Target files:** `backend/alembic.ini`, `backend/alembic/env.py`, `backend/alembic/versions/*`, `backend/requirements.txt`
- **Scope:**
  1. Add `alembic` to `backend/requirements.txt`.
  2. Initialize Alembic wired to `Base.metadata` and `DB_URL` from `backend/db.py`.
  3. Generate baseline migration matching existing models (`expeditions`, `stops`, `vessels`, `characters`).
- **Out of scope:** keep `create_table()` working for zero-config local startup.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 0.5 — Single Source of Truth for Seed Data (`shared/seed-data.json`)
- **Branch:** `refactor/shared-seed-data`
- **Target files:** `shared/seed-data.json`, `backend/seed.py`, `frontend/lib/mockData.ts`
- **Scope:**
  1. Extract initial Stops, VesselClasses, Vessels, Characters, and Expeditions into `shared/seed-data.json`.
  2. Update `backend/seed.py` to load from `../shared/seed-data.json` while keeping strict idempotency and legacy alias upgrades.
  3. Update `frontend/lib/mockData.ts` to load/type the same data conforming to `frontend/types/api.ts`.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

---

## Phase 1 — Full UX Redesign ("Fullscreen Nautical Atlas") & PT-BR i18n
*Goal: redesign the main experience into a map-first fullscreen nautical atlas (`100dvh`), unify the dark cartographic theme, decompose `page.tsx`, and introduce PT-BR (default) + EN.*

### [ ] Task 1.1 — Lightweight i18n (`pt-BR` default + `en`) & Typography
- **Branch:** `feat/i18n-pt-en`
- **Target files:** `frontend/lib/i18n.ts`, `frontend/hooks/useLocale.ts`, `frontend/app/layout.tsx`
- **Scope:**
  1. Create a typed translation dictionary (`pt-BR` and `en`) with no heavy external library.
  2. Persist locale in `localStorage` (`navegacoes_locale`), defaulting to `pt-BR`.
  3. Set `<html lang="pt-BR">` and configure editorial serif + clean sans fonts via `next/font/google` in `layout.tsx`.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

### [ ] Task 1.2 — Extract `useExpeditions` Hook & Pure `geoUtils`
- **Branch:** `refactor/extract-explorer-hooks`
- **Target files:** `frontend/hooks/useExpeditions.ts`, `frontend/lib/geoUtils.ts`, `frontend/lib/__tests__/geoUtils.test.ts`, `frontend/app/page.tsx`
- **Scope:**
  1. Move API fetch, `localStorage` cache (`navegacoes_expeditions`), offline fallback, and filtering logic out of `page.tsx` into `hooks/useExpeditions.ts`.
  2. Create `lib/geoUtils.ts` with pure helpers: `calculateRouteDistanceKm(coords)` (Haversine), `calculateDurationDays(startDate, endDate)`, and `getDynamicYearBounds(expeditions)`.
  3. Add Vitest unit tests in `geoUtils.test.ts`.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 1.3 — Fullscreen Nautical Atlas UX Layout (`100dvh`)
- **Branch:** `feat/ux-atlas-redesign`
- **Target files:**
  - `frontend/app/globals.css` (nautical dark tokens, glassmorphism, subtle scrollbars)
  - `frontend/app/page.tsx` (`h-dvh w-screen overflow-hidden relative`)
  - `frontend/components/explorer/TopBar.tsx` (quick search, locale toggle, Globe/Flat toggle, Classroom Mode button, `/admin` link)
  - `frontend/components/explorer/ExplorerDrawer.tsx` (collapsible left drawer replacing white `FilterPanel`: unified dark theme, active filter chips, "Clear filters" button, compact expedition list)
  - `frontend/components/explorer/ExpeditionInspector.tsx` (right slide-over panel with tabs: *Overview & Metrics*, *Itinerary*, *3D Fleet*, *Crew*, *Sources*)
- **UX Requirements:**
  - Map fills 100% of viewport; floating panels use `bg-slate-950/80 backdrop-blur-md border-amber-500/20`.
  - Mobile-friendly (drawers adapt cleanly to overlay/bottom sheet).
  - Accessibility: `Esc` key closes modals/drawers, `aria-modal="true"` on dialogs.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

### [ ] Task 1.4 — Bidirectional Sync: Map ↔ Explorer/Inspector
- **Branch:** `feat/map-list-sync`
- **Target files:** `frontend/components/Map.tsx`, `frontend/app/page.tsx`, `frontend/components/explorer/ExplorerDrawer.tsx`, `frontend/components/explorer/ExpeditionInspector.tsx`
- **Scope:**
  1. Add `selectedExpeditionId`, `onSelectExpedition(id)`, and `onSelectStop(stop)` props to `Map.tsx`.
  2. Selecting an expedition in the drawer smoothly calls `map.fitBounds(...)` and highlights its route in bright gold while dimming other routes.
  3. Clicking a route or stop marker on the map opens `ExpeditionInspector` on the matching expedition/stop.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

---

## Phase 2 — Geospatial Engine, Animated Timeline & Classroom Mode
*Goal: deliver high-impact classroom and interactive map capabilities.*

### [ ] Task 2.1 — Dynamic Floating Timeline + Play/Pause Route Animation
- **Branch:** `feat/timeline-route-playback`
- **Target files:** `frontend/components/explorer/TimelineBar.tsx`, `frontend/lib/geoUtils.ts`, `frontend/components/Map.tsx`
- **Scope:**
  1. Replace hardcoded `1490–1550` `RangeSlider` with `TimelineBar` using `getDynamicYearBounds` and year markers.
  2. When an expedition is selected, display **Play / Pause / Speed (1x, 2x, 4x)** and voyage progress scrubber.
  3. Interpolate `[lng, lat]` along `route_geometry` via `requestAnimationFrame` to animate a ship marker on MapLibre and highlight active stops.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 2.2 — Historical Map Layers (Treaty of Tordesillas & Winds/Currents)
- **Branch:** `feat/historical-map-layers`
- **Target files:** `frontend/public/geo/tordesillas-1494.geojson`, `frontend/public/geo/atlantic-winds-currents.geojson`, `frontend/components/Map.tsx`, `frontend/components/explorer/LayerControl.tsx`
- **Scope:**
  1. Add lightweight GeoJSON overlays for the **1494 Treaty of Tordesillas** line and major **Atlantic trade winds / Volta do Mar** currents.
  2. Add a floating `LayerControl` toggle on the map for each historical layer.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

### [ ] Task 2.3 — Classroom Presentation Mode ("Modo Aula")
- **Branch:** `feat/classroom-presentation-mode`
- **Target files:** `frontend/components/explorer/PresentationOverlay.tsx`, `frontend/app/page.tsx`
- **Scope:**
  1. Toggle in `TopBar` hides non-essential UI chrome and enlarges typography for projector/classroom visibility.
  2. When an expedition is active, allow stepping through stops with `ArrowLeft` / `ArrowRight` keys or large on-screen buttons, flying the camera (`flyTo`) to each stop with an expanded historical caption.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

---

## Phase 3 — Historical Rigor & Self-Learner Tools
*Goal: enrich historical content with primary sources and empower independent study.*

### [ ] Task 3.1 — Historical Context & Primary Sources Schema (Fullstack)
- **Branch:** `feat/historical-sources-schema`
- **Target files:**
  - Backend: `backend/expeditions/models.py`, `backend/expeditions/schemas.py`, `backend/alembic/versions/*`, `shared/seed-data.json`
  - Frontend: `frontend/types/api.ts`, `frontend/components/admin/ExpeditionsManager.tsx`, `frontend/components/explorer/ExpeditionInspector.tsx`
- **Contract (optional fields on `Expedition`):**
  - `historical_context?: string`
  - `primary_source_quote?: string`
  - `primary_source_ref?: string`
  - `bibliography_links?: { title: string; url: string }[]`
- **Scope:** Add optional fields with Alembic migration, seed sample quotes/links in `shared/seed-data.json`, allow editing in `/admin`, and render them in the *Sources* tab of `ExpeditionInspector` in parchment style.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 3.2 — Cross-Linking, Favorites & Personal Study Notes
- **Branch:** `feat/self-learner-crosslink-notes`
- **Target files:** `frontend/hooks/useStudyNotes.ts`, `frontend/components/explorer/CrossLinkDrawer.tsx`, `frontend/components/explorer/ExpeditionInspector.tsx`
- **Scope:**
  1. Make character names, ports, and patrons clickable inside `ExpeditionInspector` to view/filter all related expeditions.
  2. Add favorites toggle and personal study notes persisted in `localStorage` (`navegacoes_notes`) with one-click Markdown (`.md`) export.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

### [ ] Task 3.3 — Side-by-Side Expedition Comparator
- **Branch:** `feat/expedition-comparator`
- **Target files:** `frontend/components/explorer/CompareModal.tsx`, `frontend/components/Map.tsx`, `frontend/app/page.tsx`
- **Scope:**
  1. Allow selecting 2 expeditions for simultaneous comparison.
  2. Render both routes on the map in distinct colors (gold vs. cyan) and display a comparison table (dates, duration, distance in km/nm, fleet size, crew size, stops).
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

---

## Phase 4 — Interactive 3D, Student Engagement & Route Formats
*Goal: make 3D ships educational, add quizzes, and complete Roadmap Phases 2 & 3 for route import/export.*

### [ ] Task 4.1 — Educational 3D Hotspots & Scale Indicator in `ModelViewer3D`
- **Branch:** `feat/3d-vessel-hotspots`
- **Target files:** `frontend/lib/vesselHotspots.ts`, `frontend/components/admin/ModelViewer3D.tsx`
- **Scope:**
  1. Define 3D annotation hotspots (`position: [x, y, z]`, `title`, `description`) for `nau.glb` and `berrio.glb`.
  2. Render interactive `<Html>` markers from `@react-three/drei` (with a show/hide toggle) plus real-world length comparison.
  3. Add `<Suspense>` loading skeleton and graceful fallback when WebGL is unavailable.
- **Verification:** `Push-Location frontend; npm run build; Pop-Location`.

### [ ] Task 4.2 — Interactive Expedition Quizzes
- **Branch:** `feat/expedition-quizzes`
- **Target files:** `shared/seed-data.json`, `frontend/types/api.ts`, `frontend/components/explorer/QuizPanel.tsx`, `frontend/components/explorer/ExpeditionInspector.tsx`
- **Scope:**
  1. Add optional `quiz?: { question: string; options: string[]; correctIndex: number; explanation: string }[]` to sample expeditions.
  2. Build `QuizPanel.tsx` with immediate explanatory feedback and score saved in `localStorage`.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 4.3 — KML/GPX Route Import & GeoJSON/Bundle Export
- **Branch:** `feat/route-kml-gpx-and-export`
- **Target files:** `frontend/lib/routeFormats.ts`, `frontend/lib/__tests__/routeFormats.test.ts`, `frontend/components/admin/ExpeditionsManager.tsx`
- **Scope:**
  1. Implement pure parsers/serializers in `lib/routeFormats.ts` for **KML**, **GPX**, and **GeoJSON** with strict WGS84 `[lng, lat]` validation.
  2. Add **Export GeoJSON**, **Export Expedition Bundle (`.json`)**, and **Import Bundle (`.json`)** actions in `/admin`.
  3. Add Vitest unit tests covering valid and malformed inputs.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.

---

## Phase 5 — `/admin` Security, Docker DevEx & Contextual AI
*Goal: prepare the platform for real classroom deployments and add optional contextual AI.*

### [ ] Task 5.1 — JWT Authentication Protecting `/admin`
- **Branch:** `feat/admin-jwt-auth`
- **Target files:** `backend/auth/router.py`, `backend/auth/security.py`, `backend/main.py`, `frontend/app/admin/page.tsx`, `frontend/services/api.ts`
- **Scope:**
  1. Add `POST /auth/login` verifying env-configured credentials (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET`).
  2. Protect mutating (`POST`, `PUT`, `DELETE`) endpoints across all 4 domains with `require_admin` while keeping public `GET` endpoints open.
  3. Add a clean login gate in `/admin` when unauthenticated.
- **Verification:** `.\scripts\verify.ps1` exits with `0` (including `401` unauthorized and `200` authorized tests).

### [ ] Task 5.2 — `docker-compose.yml` & OpenAPI Type Sync
- **Branch:** `chore/docker-and-openapi-types`
- **Target files:** `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/package.json`, `readme.md`
- **Scope:**
  1. Provide a one-command `docker-compose.yml` running PostgreSQL, FastAPI, and Next.js.
  2. Add `sync:types` script in `frontend/package.json` using OpenAPI schema generation and document usage in `readme.md`.
- **Verification:** `docker compose config` succeeds + `.\scripts\verify.ps1` exits with `0`.

### [ ] Task 5.3 — Contextual History Assistant (Gemini API)
- **Branch:** `feat/contextual-history-assistant`
- **Target files:** `backend/ai/router.py`, `backend/main.py`, `frontend/components/explorer/HistoryAssistant.tsx`, `frontend/components/explorer/ExpeditionInspector.tsx`
- **Scope:**
  1. Add `POST /ai/ask` (using `google-genai` SDK and `GEMINI_API_KEY` from backend `.env`) grounded strictly in the selected expedition's data and primary sources.
  2. Gracefully hide/disable the assistant UI when `GEMINI_API_KEY` is absent or the backend is offline.
- **Verification:** `.\scripts\verify.ps1` exits with `0`.
