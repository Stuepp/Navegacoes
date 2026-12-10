from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from auth.security import require_admin
from stops import schemas
from db import get_db

from stops import services

router = APIRouter(prefix="/stops", tags=["Stops"])

@router.get("/", response_model=list[schemas.Stop])
async def get_all_stops(db: Session = Depends(get_db)):
  return services.get_stops(db)

@router.get("/{id}", response_model=schemas.Stop)
async def get_stop_by_id(id:int, db: Session = Depends(get_db)):
  stop_queryset = services.get_stop(db, id)
  if stop_queryset:
    return stop_queryset
  raise HTTPException(status_code=404, detail="invalid stop id provided")

@router.post("/", response_model=schemas.Stop, dependencies=[Depends(require_admin)])
async def create_new_stop(stop: schemas.StopCreate, db: Session = Depends(get_db)):
  return services.create_stop(db, stop)

@router.put("/{id}", response_model=schemas.Stop, dependencies=[Depends(require_admin)])
async def update_stop(stop: schemas.StopCreate, id:int, db: Session = Depends(get_db)):
  db_update = services.update_stop(db, stop, id)
  if not db_update:
    raise HTTPException(status_code=404, detail="Stop Not Found")
  return db_update

@router.delete("/{id}", response_model=schemas.Stop, dependencies=[Depends(require_admin)])
async def delete_stop(id: int, db: Session = Depends(get_db)):
  delete_entry = services.delete_stop(db, id)
  if delete_entry:
    return delete_entry
  raise HTTPException(status_code=404, detail="Stop Not Found")
