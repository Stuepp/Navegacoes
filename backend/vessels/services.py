from sqlalchemy.orm import Session
from vessels import models
from vessels import schemas

# VesselClasses
def get_vessel_classes(db: Session):
    return db.query(models.VesselClass).all()

def create_vessel_class(db: Session, data: schemas.VesselClassCreate):
    db_obj = models.VesselClass(**data.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj

# Vessels
def get_vessels(db: Session):
    return db.query(models.Vessel).all()

def create_vessel(db: Session, data: schemas.VesselCreate):
    db_obj = models.Vessel(**data.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj
