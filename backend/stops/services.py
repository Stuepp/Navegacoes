from stops.models import Stop
from sqlalchemy.orm import Session
from stops.schemas import StopCreate

def create_stop(db: Session, data: StopCreate):
  stop_instance = Stop(**data.model_dump())
  db.add(stop_instance)
  db.commit()
  db.refresh(stop_instance)
  return stop_instance

def get_stops(db: Session):
  return db.query(Stop).all()

def get_stop(db: Session, stop_id: int):
  return db.query(Stop).filter(Stop.id==stop_id).first()

def update_stop(db: Session, stop: StopCreate, stop_id: int):
  stop_queryset = db.query(Stop).filter(Stop.id==stop_id).first()
  if stop_queryset:
    for key, value in stop.model_dump().items():
      setattr(stop_queryset, key, value)
    db.commit()
    db.refresh(stop_queryset)
  return stop_queryset

def delete_stop(db:Session, id: int):
  stop_queryset = db.query(Stop).filter(Stop.id==id).first()
  if stop_queryset:
    db.delete(stop_queryset)
    db.commit()
  return stop_queryset
