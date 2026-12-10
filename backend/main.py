import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from stops.router import router as stops_router
from expeditions.router import router as expeditions_router
from vessels.router import router as vessels_router
from characters.router import router as characters_router
from auth.router import router as auth_router
from ai.router import router as ai_router

import stops.models
import vessels.models
import characters.models
import expeditions.models
from db import create_table
from seed import seed

app = FastAPI(title="Navegacoes API")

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
app.include_router(ai_router)
app.include_router(stops_router)
app.include_router(expeditions_router)
app.include_router(vessels_router)
app.include_router(characters_router)
