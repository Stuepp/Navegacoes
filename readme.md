# Navegações: Historical Navigation SaaS

**Navegações** is an educational SaaS application designed for use in history classes. It provides an interactive platform to explore the rich history of maritime navigation, starting with the Age of Discovery and the expeditions to the Americas. 

By combining interactive maps, 3D vessel models, and detailed expedition logs, the platform brings historical voyages, their crews, and their fleets to life.

---

## 🏗️ Tech Stack

This project is built as a modern, decoupled monorepo:

### **Backend**
*   **Framework:** FastAPI (Python)
*   **Database:** PostgreSQL
*   **ORM:** SQLAlchemy (with Pydantic for data validation/schemas)
*   **Architecture:** Domain-Driven Design (Feature-based routing)

### **Frontend**
*   **Framework:** Next.js (React)
*   **Styling:** Tailwind CSS
*   **3D Rendering:** Three.js (via React Three Fiber)
*   **Mapping:** Interactive geospatial mapping for expedition routes

---

## 📂 Project Architecture

The codebase is split into two distinct environments to ensure clean dependency management and scalable deployments.

```text
Navegacoes-Projeto/
├── backend/               # FastAPI API
│   ├── main.py            # API Hub & Router Registration
│   ├── db.py              # PostgreSQL Database Connection
│   ├── requirements.txt   # Python Dependencies
│   ├── .env               # Environment Variables (Secrets)
│   │
│   ├── expeditions/       # Domain: Core expedition logic
│   ├── characters/        # Domain: Crew & Roles (Association Object Pattern)
│   ├── vessels/           # Domain: Ships & Vessel Classes (One-to-Many)
│   └── stops/             # Domain: Geographic points and routes
│
└── frontend/              # Next.js Web Application
    ├── package.json       # Node Dependencies
    ├── app/               # React UI & Next.js App Router
    └── public/            # Static assets
```

---

## 🧭 Domain Modeling

The backend features a robust relational database schema designed to accurately simulate complex historical data:

*   **Expeditions:** The core entity representing a historical voyage.
*   **Stops:** Many-to-Many relationship tracking the geographical routes of an expedition.
*   **Vessels & VesselClasses:** A One-to-Many relationship separating the blueprints of historical ships (e.g., Caravels) from the unique, named vessels that actually sailed.
*   **Characters & Roles:** Utilizes the **Association Object Pattern** to link historical figures to expeditions, tracking exactly what specific *role* (e.g., Navigator, Captain) they played on each unique voyage.

---

## 🚀 Getting Started (Local Development)

### Prerequisites
*   [Python 3.10+](https://www.python.org/downloads/)
*   [Node.js 18+](https://nodejs.org/)
*   [PostgreSQL](https://www.postgresql.org/) running locally on your machine.

### 1. Database Setup
Ensure your local PostgreSQL server is running. Create a new database named `navegacoes`. 

### 2. Backend Setup
Open a terminal and navigate to the `backend` directory:
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate  # On Windows
pip install -r requirements.txt
```

Create a `.env` file in the `backend` folder and add your database URL:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5433/navegacoes
```

Start the FastAPI server:
```bash
uvicorn main:app --reload
```
*The API will be available at `http://localhost:8000`. You can view the automatic Swagger documentation at `http://localhost:8000/docs`.*

### 3. Frontend Setup
Open a *second* terminal and navigate to the `frontend` directory:
```bash
cd frontend
npm install
npm run dev
```
*The web application will be available at `http://localhost:3000`.*

### 4. One-Command Docker Compose Setup
To spin up PostgreSQL, FastAPI, and Next.js together with a single command:
```bash
docker compose up --build
```
Optional environment overrides (such as `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET`, and `GEMINI_API_KEY`) can be placed in a root `.env` file (never committed to Git).

### 5. Syncing TypeScript Types from FastAPI OpenAPI
With the backend running on `http://localhost:8000`, regenerate TypeScript definitions from the live OpenAPI schema:
```bash
cd frontend
npm run sync:types
```
This writes `frontend/types/openapi.generated.ts` using `openapi-typescript`.

---

## 🏛️ Professor & Curator Guide: Admin Portal (`/admin`)

The **Admin Portal** allows professors, historians, and researchers to curate voyages, configure navigational waypoints, inspect 3D ship models, and assign crews without editing code or running manual database scripts.

To access the portal, click **"Manage Expeditions"** in the top-right header on the home page, or navigate directly to `http://localhost:3000/admin`.

### 1. Managing Waypoints & Stops (`/admin` ➔ Waypoints & Stops)
Historical routes rely on geographic coordinates to render correctly on the globe. When creating or editing a stop:
* **Method 1 (City Search via Mapbox):** Type the city or landmark name (e.g., *Lisbon*, *Cape of Good Hope*, *Calicut*). Suggestions will appear automatically with precise decimal coordinates.
* **Method 2 (Click to Pin on Mini-Map):** Click anywhere on the embedded map canvas or drag the pin (`📍`) along coastlines and archipelagos to set coordinates interactively.
* **Date & Context:** Enter the historical arrival or departure date (`YYYY-MM-DD` or year) along with historical context notes.

### 2. Managing Vessels & 3D Blueprints (`/admin` ➔ Vessels & Classes)
* **Vessel Classes:** Define ship classifications (e.g., *Caravela Redonda*, *Nau / Carrack*, *Galleon*).
  * Select tonnage and size specifications from preset options or type a custom size.
  * Upload `.glb`, `.gltf`, or `.obj` 3D ship assets via the drag-and-drop dropzone.
  * Use the **Interactive 3D Inspection Viewer** to rotate (left-click & drag), zoom (scroll), or auto-spin models before saving.
* **Individual Vessels:** Register unique, named ships that sailed (e.g., *São Gabriel*, *Bérrio*) and link them to their ship class.

### 3. Managing Characters & Roles (`/admin` ➔ Characters)
* Register historical figures (e.g., *Vasco da Gama*, *Paulo da Gama*, *Nicolau Coelho*).
* Set their age (restricted to $\ge 0$), gender, social/naval class, monarch or patron (e.g., *King Manuel I*), and detailed biography.

### 4. Curating Expeditions & The Ship Manifest (`/admin` ➔ Expeditions)
* **Basic Details:** Set the voyage name, historical description, and total **Recorded Crew Size** (e.g., 170 sailors).
* **Route Structure:** Select the **Departure Port (Start)**, **Destination Port (End)**, and add intermediate waypoints visited in chronological order (use `▲` and `▼` to reorder).
* **Oceanic Route Tracks (Import GeoJSON):** To prevent ships from cutting across land in straight lines and accurately depict oceanic maneuvers like the *Volta do Mar*, upload a `.geojson` file containing coordinates along the sea.
* **Manage Manifest Drawer:** Once created, click **"Manage Manifest"** on any expedition to:
  * Add or remove vessels assigned to the fleet.
  * Assign crew members with specific expedition titles (e.g., *Captain-Major*, *Chief Pilot*, *Chronicler*).

---

## 🌐 Where to Find More Historical Routes Online

To import authentic oceanic curves for new voyages (e.g., Pedro Álvares Cabral 1500, Ferdinand Magellan 1519, Christopher Columbus 1492):

### 1. Pre-built Sample in the Repository
A complete historical GeoJSON track for Vasco da Gama's 1497 voyage—including the wide South Atlantic *Volta do Mar* arc—is provided in:
```
frontend/public/samples/vasco_da_gama_1497.geojson
```
You can upload this file directly in the Expedition modal to test the track rendering immediately.

### 2. Create Custom Sea Routes with GeoJSON.io (Recommended)
1. Visit [geojson.io](https://geojson.io/).
2. Select the **Draw Line** tool on the right toolbar.
3. Click through the ocean along coastlines and trade winds to trace the historical route.
4. Click **Save ➔ GeoJSON** from the top menu to download the `.geojson` file.
5. In Navegações Admin, click **"Upload .geojson"** and select your downloaded file.

### 3. Open Historical GIS Archives & Wikimedia
* **Wikimedia Commons / Wikipedia:** Search for articles on historical voyages (e.g., *"Voyage of Pedro Álvares Cabral"*). Look under the map's file information for open vector or GeoJSON data layers.
* **David Rumsey Historical Map Collection:** High-resolution digital cartography archives offering historical maritime routes and charts.
* **Harvard WorldMap / OpenHistoricalMap:** Free crowdsourced historical geographic projects with exportable GeoJSON features for early modern oceanic routes.

---

## 🤝 Contributing
Contributions are welcome! Please ensure that you follow the established Domain-Driven folder structure in the backend, and use atomic commits for any new features.
