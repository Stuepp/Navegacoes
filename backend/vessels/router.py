from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from auth.security import require_admin
from vessels import schemas
from db import get_db
from vessels import services

router = APIRouter(prefix="/vessels", tags=["Vessels"])

@router.get("/classes", response_model=list[schemas.VesselClass])
def get_vessel_classes(db: Session = Depends(get_db)):
    return services.get_vessel_classes(db)

@router.post("/classes", response_model=schemas.VesselClass, dependencies=[Depends(require_admin)])
def create_vessel_class(vessel_class: schemas.VesselClassCreate, db: Session = Depends(get_db)):
    return services.create_vessel_class(db, vessel_class)

@router.get("/", response_model=list[schemas.Vessel])
def get_vessels(db: Session = Depends(get_db)):
    return services.get_vessels(db)

@router.post("/", response_model=schemas.Vessel, dependencies=[Depends(require_admin)])
def create_vessel(vessel: schemas.VesselCreate, db: Session = Depends(get_db)):
    return services.create_vessel(db, vessel)
