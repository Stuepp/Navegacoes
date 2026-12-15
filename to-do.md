# Project To-Do List

## Backend (FastAPI + PostgreSQL)
- [x] **Database & Domain Models:** Expeditions, Stops (with lat/lng), Vessels, VesselClasses, and Characters (Association Object Pattern).
- [x] **Route Geometry Support:** Added `route_geometry` support and schema updates for historical routes.
- [x] **Seed the Database:** Created `backend/seed.py` with automatic startup seeding in `backend/main.py` (Expeditions, VesselClasses, Vessels, Characters, Stops).
- [x] **Automated Tests:** Add pytest coverage for API endpoints and route geometry validation (plus Vitest + `scripts/verify.ps1`).

## Frontend (Next.js + MapLibre / Mapbox + Three.js)
- [x] **Initialize Mapping Library:** Interactive map with globe/flat projection toggle and dynamic routes.
- [x] **Admin Dashboard (CRUD):** `/admin` portal for managing Expeditions, Vessels, Characters, and Stops, plus click-to-steer route editor and GeoJSON import.
- [x] **3D Model & Fleet Viewers:** Three.js / React Three Fiber viewers (`ModelViewer3D`, `FleetViewer3D`) with generated `.glb` ship models (`nau.glb`, `berrio.glb`).
- [x] **API Service & Offline Demo Mode:** Connected `/admin` and Main Explorer View (`app/page.tsx`) to FastAPI with `localStorage` caching and `mockData.ts` offline fallback.
- [x] **Cleanup Mapping Dependency:** Consolidate on `maplibre-gl` (remove unused `mapbox-gl` if no longer needed).

## Próximas Fases (ver `ROTAS_HISTORICAS_ROADMAP.md`)
- [ ] **Fase 1 (Refinamento):** Drag-and-drop de vértices e suavização geodésica/spline no editor de rotas do `/admin`.
- [ ] **Fase 2 (Importação):** Suporte a importação de arquivos KML e GPX além de GeoJSON.
- [ ] **Fase 3 (Exportação):** Exportação de rotas em GeoJSON e pacote completo da expedição (JSON/ZIP).

## Governança & Engenharia
- [x] **Regras para Agentes:** Definidos `AGENTS.md`, `backend/AGENTS.md` e `frontend/AGENTS.md` para padronizar branches, Conventional Commits, validações, arquitetura e padrões geoespaciais/3D.
- [x] **Fase 0 (`IMPLEMENTATION_PLAN.md`):** Remoção do `mapbox-gl`, validação WGS84 + CORS configurável, suíte `pytest` + `vitest` + `scripts/verify.ps1`, Alembic baseline e `shared/seed-data.json`.
- [x] **V3 Review Phases 1–6:**
  - [x] **Fase 1:** Correções de UX/Layout (ExplorerDrawer não sobrepõe legenda, `Map3DFleetOverlay` com escala progressiva por zoom), `EntityDetailModal` para Characters/Patrons e remoção de auto-tradução por IA paga.
  - [x] **Fase 2:** Conteúdo multilíngue unificado (`PT-BR` / `EN` / `ES`) com `LanguageTabsBar`, `IncompleteTranslationsModal` (com destaque/animação ao adicionar mais idiomas) e correção de traduções em Characters.
  - [x] **Fase 3:** Sistema de Referências & Fontes tipadas (`book`, `article`, `wikipedia`, `youtube`) em todas as entidades (Expeditions, Characters, Patrons, VesselClasses, Vessels, Stops, HistoricalTerritories) com `ReferencesEditor` e `ReferencesList`.
  - [x] **Fase 4:** Waypoints contextuais por expedição (`ExpeditionStopContext` com imagem de ida/volta e destaque de primeira expedição).
  - [x] **Fase 5:** CRUD completo de Territórios Históricos (`HistoricalTerritories`) com editor GeoJSON no `/admin`, validação WGS84 e 9 territórios acadêmicos no seed.
  - [x] **Fase 6:** Dataset estático `modern-borders.geojson` (Natural Earth 110m), filtragem temporal dinâmica por ano ativo, camadas separadas (Fronteiras Oficiais, Tribos & Nações Descentralizadas, Fronteiras Atuais) e popup interativo com referências no mapa.
