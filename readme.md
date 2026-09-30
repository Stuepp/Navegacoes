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

---

## 🤝 Contributing
Contributions are welcome! Please ensure that you follow the established Domain-Driven folder structure in the backend, and use atomic commits for any new features.
