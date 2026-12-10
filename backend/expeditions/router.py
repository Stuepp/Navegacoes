from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from auth.security import require_admin
from expeditions import schemas
from db import get_db

from expeditions import services

router = APIRouter(prefix="/expeditions", tags=["Expeditions"])

@router.get("/", response_model=list[schemas.Expedition])
async def get_all_expedtions(db: Session = Depends(get_db)):
  return services.get_expeditions(db)

@router.get("/{id}", response_model=schemas.Expedition)
async def get_expedition_by_id(id:int, db: Session = Depends(get_db)):
  return services.get_expedition(db, id)

@router.post("/", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def create_expedtion(expedition: schemas.ExpeditionCreate, db: Session = Depends(get_db)):
  return services.create_expedition(db, expedition)

@router.put("/{id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def update_expedition(expedition: schemas.ExpeditionCreate, id:int, db: Session = Depends(get_db)):
  db_update = services.update_expedition(db, expedition, id)
  if not db_update:
    raise HTTPException(status_code=404, detail="Expedition Not Found")
  return db_update

@router.delete("/{id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def delete_expedition(id:int, db: Session=Depends(get_db)):
  delete_entry = services.delete_expedition(db,id)
  if delete_entry:
    return delete_entry
  raise HTTPException(status_code=303, detail="Expedition Not Found")

@router.post("/{expedition_id}/stops/{stop_id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def add_stop_to_expedition(expedition_id: int, stop_id:int, db:Session=Depends(get_db)):
  update_expedition = services.add_stop_to_expedition(db, expedition_id, stop_id)
  if not update_expedition:
    raise HTTPException(status_code=404, detail="Expedition or Stop not found")
  return update_expedition

@router.delete("/{expedition_id}/stops/{stop_id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def remove_stop_from_expedition(expedition_id:int, stop_id:int, db:Session=Depends(get_db)):
  update_expedition = services.remove_stop_from_expedition(db, expedition_id, stop_id)
  if not update_expedition:
    raise HTTPException(status_code=404, detail="Expedition or Stop not found")
  return update_expedition

@router.post("/{expedition_id}/vessels/{vessel_id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def add_vessel_to_expedition(expedition_id: int, vessel_id:int, db:Session=Depends(get_db)):
  update_expedition = services.add_vessel_to_expedition(db, expedition_id, vessel_id)
  if not update_expedition:
    raise HTTPException(status_code=404, detail="Expedition or Vessel not found")
  return update_expedition

@router.delete("/{expedition_id}/vessels/{vessel_id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def remove_vessel_from_expedition(expedition_id:int, vessel_id:int, db:Session=Depends(get_db)):
  update_expedition = services.remove_vessel_from_expedition(db, expedition_id, vessel_id)
  if not update_expedition:
    raise HTTPException(status_code=404, detail="Expedition or Vessel not found")
  return update_expedition

@router.post("/{expedition_id}/characters/{character_id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def add_character_to_expedition(expedition_id: int, character_id:int, role: str = Body(...), db:Session=Depends(get_db)):
  update_expedition = services.add_character_to_expedition(db, expedition_id, character_id, role)
  if not update_expedition:
    raise HTTPException(status_code=404, detail="Expedition or Character not found")
  return update_expedition

@router.delete("/{expedition_id}/characters/{character_id}", response_model=schemas.Expedition, dependencies=[Depends(require_admin)])
async def remove_character_from_expedition(expedition_id:int, character_id:int, db:Session=Depends(get_db)):
  update_expedition = services.remove_character_from_expedition(db, expedition_id, character_id)
  if not update_expedition:
    raise HTTPException(status_code=404, detail="Expedition or Character not found")
  return update_expedition
