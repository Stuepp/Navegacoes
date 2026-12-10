# Navegações — Agent & Model Guidelines

These rules apply across the entire **Navegações** monorepo (`backend/` + `frontend/`). Directory-specific rules live in `backend/AGENTS.md` and `frontend/AGENTS.md`.

---

## 1. Git Workflow & History Protection

- **Branch Policy:** Always create a new branch from `master` for any new task or feature. Name branches using Conventional Commit prefixes:
  - `feat/<short-name>`
  - `fix/<short-name>`
  - `docs/<short-name>`
  - `chore/<short-name>`
  - `refactor/<short-name>`
  - `test/<short-name>`
- **Protected Branch:** Never commit directly to `master`, and never merge into `master` without explicit user confirmation.
- **Historical Milestone:** Never move, modify, or delete the `v1.0-manual-base` tag.
- **Commit Messages:** Follow [Conventional Commits](https://www.conventionalcommits.org/) (e.g., `feat(frontend): add KML route importer`, `fix(backend): validate stop coordinates`, `docs: update roadmap`).
- **Never Commit Secrets or Local Artifacts:** Keep `.env`, `.env.local`, `backend/venv/`, `frontend/node_modules/`, `frontend/.next/`, and temporary files out of Git.

---

## 2. Mandatory Verification Before Completion

- **Frontend changes:** Run `npm run build` inside `frontend/` and ensure both Next.js compilation and TypeScript type-checking succeed with exit code `0`.
- **Backend changes:** Verify Python syntax/imports (`backend/main.py`), ensure `backend/seed.py` remains idempotent, and keep `frontend/types/api.ts` synchronized with any Pydantic schema changes.
- **Cleanliness:** Remove unused imports, temporary debug logs, and scratch files before finishing.

---

## 3. Cross-Layer Contracts

- Backend Pydantic schemas (`backend/<domain>/schemas.py`) and frontend TypeScript interfaces (`frontend/types/api.ts`) are a single contract. Whenever an API field is added, renamed, or removed, update both sides in the same task.
- Preserve compatibility with existing localStorage caches and legacy database rows when evolving data shapes.

---

## 4. Geospatial & 3D Data Standards

- **Coordinate Order (WGS84):** Every coordinate pair in `route_geometry` (`number[][]`) MUST follow **`[longitude, latitude]`** order — never `[latitude, longitude]`.
- **Bounds Validation:** Validate geospatial coordinates on import/save: longitude in `[-180, 180]`, latitude in `[-90, 90]`.
- **3D Models:** Historical vessel models live in `frontend/public/models/*.glb` and must be referenced by public path (`/models/<filename>.glb`).

---

## 5. Agent Execution Discipline

- **Read Before Editing:** Inspect existing files and helpers before writing new code. Reuse established utilities instead of duplicating logic.
- **Keep Docs Current:** Update `to-do.md` (and `ROTAS_HISTORICAS_ROADMAP.md` when completing roadmap phases) whenever significant milestones are finished.
- **Confirm Destructive Actions:** Always ask for explicit user approval before dropping/resetting database tables, deleting 3D `.glb` assets, rewriting Git history (`reset --hard`, `push --force`), or merging into `master`.
- **Shell Compatibility (Windows):** This workspace runs on Windows PowerShell 5.1. Avoid bash-only syntax (`&&`, `||`, `rm -rf`, `grep`, `head`); use PowerShell cmdlets and `;` with `$LASTEXITCODE` checks.
