from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from stops.router import router as stops_router
from expeditions.router import router as expeditions_router
from vessels.router import router as vessels_router
from characters.router import router as characters_router

app = FastAPI(title="Navegacoes API")

origens = [
  "http://localhost:3000",
]

app.add_middleware(
  CORSMiddleware,
  allow_origins=origens,
  allow_credentials=True,
  allow_methods=["*"], # Allow all methdos (GET, POST, PUT, DELETE)
  allow_headers=["*"] # Allows all headers
)

app.include_router(stops_router)
app.include_router(expeditions_router)
app.include_router(vessels_router)
app.include_router(characters_router)
