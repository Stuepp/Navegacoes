import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from stops.router import router as stops_router
from expeditions.router import router as expeditions_router
from vessels.router import router as vessels_router
from characters.router import router as characters_router
from patrons.router import router as patrons_router
from territories.router import router as territories_router
from uploads.router import router as uploads_router
from auth.router import router as auth_router

import stops.models
import vessels.models
import characters.models
import patrons.models
import expeditions.models
import territories.models
from db import create_table
from seed import seed

app = FastAPI(title="Navegacoes API")

STATIC_DIR = Path(__file__).resolve().parent / "static"
(STATIC_DIR / "uploads").mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

@app.on_event("startup")
def on_startup():
    create_table()
    seed()

raw_origins = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
origens = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
  CORSMiddleware,
  allow_origins=origens,
  allow_credentials=True,
  allow_methods=["*"], # Allow all methods (GET, POST, PUT, DELETE)
  allow_headers=["*"] # Allows all headers
)

app.include_router(auth_router)
app.include_router(uploads_router)
app.include_router(patrons_router)
app.include_router(stops_router)
app.include_router(expeditions_router)
app.include_router(vessels_router)
app.include_router(characters_router)
app.include_router(territories_router)
