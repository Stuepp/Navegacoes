# Frontend Guidelines (`frontend/`)

Rules specific to the **Next.js (App Router) + React + Tailwind CSS + MapLibre GL + Three.js** frontend. Inherit all root rules from `../AGENTS.md`.

---

## 1. Mapping Standard (MapLibre GL)

- **MapLibre GL is the standard mapping library.** Use `frontend/lib/maplibre.ts` and the worker bundles in `frontend/public/maplibre-gl-worker*.mjs`.
- Do not introduce new features or dependencies tied exclusively to Mapbox GL; aim to phase out `mapbox-gl` cleanly.
- Maintain globe/flat projection support and nautical styling across `frontend/components/Map.tsx` and the `/admin` route editor.
- Always pass route coordinates to MapLibre GeoJSON sources in **`[longitude, latitude]`** order.

---

## 2. Offline Demo Mode & API Sync

- The application MUST remain functional when the FastAPI backend is offline:
  - Keep `INITIAL_EXPEDITIONS` in `frontend/lib/mockData.ts` valid and up to date with `frontend/types/api.ts`.
  - Preserve the `localStorage` cache (`navegacoes_expeditions`) and graceful fallback behavior in `frontend/app/page.tsx` and `/admin` managers.
- Centralize all backend HTTP calls in `frontend/services/api.ts` and all response/payload types in `frontend/types/api.ts`.

---

## 3. 3D Models & Viewers (Three.js / R3F)

- **Always resolve vessel model URLs via `resolveVesselModelUrl()`** in `frontend/lib/vesselModels.ts`. Never hardcode fallback model paths or bypass legacy alias normalization (`/models/caravel.glb` → `/models/berrio.glb`).
- Place `.glb` assets in `frontend/public/models/` and procedural generator scripts in `frontend/scripts/` (wired in `package.json`, e.g., `generate:nau`, `generate:berrio`).
- Reuse `ModelViewer3D` and `FleetViewer3D` rather than creating duplicate Three.js canvas wrappers.

---

## 4. Mandatory Build Verification

- Before finishing any frontend task, run `npm run build` in `frontend/` and verify it exits with code `0` (including TypeScript checks and static generation).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
