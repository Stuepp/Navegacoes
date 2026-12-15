from expeditions.models import Expedition, ExpeditionStopMedia
from sqlalchemy.orm import Session
from expeditions.schemas import ExpeditionCreate, ExpeditionStopMediaItem


def _sync_stop_media(
  db: Session,
  expedition_id: int,
  stop_media: list[ExpeditionStopMediaItem] | None,
) -> None:
  if stop_media is None:
    return
  db.query(ExpeditionStopMedia).filter(
    ExpeditionStopMedia.expedition_id == expedition_id
  ).delete()
  seen_stop_ids: set[int] = set()
  for item in stop_media:
    if item.stop_id in seen_stop_ids:
      continue
    seen_stop_ids.add(item.stop_id)
    outbound = (item.outbound_image_url or "").strip() or None
    ret = (item.return_image_url or "").strip() or None
    if outbound or ret:
      db.add(
        ExpeditionStopMedia(
          expedition_id=expedition_id,
          stop_id=item.stop_id,
          outbound_image_url=outbound,
          return_image_url=ret,
        )
      )


def create_expedition(db: Session, data: ExpeditionCreate):
  payload = data.model_dump(exclude={"stop_media"})
  expedition_instance = Expedition(**payload)
  db.add(expedition_instance)
  db.flush()
  _sync_stop_media(db, expedition_instance.id, data.stop_media)
  db.commit()
  db.refresh(expedition_instance)
  return expedition_instance

def get_expeditions(db: Session):
  return db.query(Expedition).all()

def get_expedition(db: Session, id: int):
  return db.query(Expedition).filter(Expedition.id==id).first()

def update_expedition(db: Session, expedition: ExpeditionCreate, id: int):
  expedition_queryset = db.query(Expedition).filter(Expedition.id==id).first()
  if expedition_queryset:
    for key, value in expedition.model_dump(exclude={"stop_media"}).items():
      setattr(expedition_queryset, key, value)
    _sync_stop_media(db, expedition_queryset.id, expedition.stop_media)
    db.commit()
    db.refresh(expedition_queryset)
  return expedition_queryset

def delete_expedition(db: Session, id: int):
  expedition_queryset = db.query(Expedition).filter(Expedition.id==id).first()
  if expedition_queryset:
    db.delete(expedition_queryset)
    db.commit()
  return expedition_queryset

from stops.models import Stop

def add_stop_to_expedition(db: Session, expedition_id: int, stop_id: int):
  expedition = get_expedition(db, expedition_id)
  stop = db.query(Stop).filter(Stop.id==stop_id).first()
  if expedition and stop:
    expedition.stops.append(stop)
    db.commit()
    db.refresh(expedition)
  return expedition

def remove_stop_from_expedition(db:Session, expedition_id:int, stop_id:int):
  expedition = get_expedition(db, expedition_id)
  stop = db.query(Stop).filter(Stop.id==stop_id).first()
  if expedition and stop and stop in expedition.stops:
    expedition.stops.remove(stop)
    db.commit()
    db.refresh(expedition)
  return expedition

from vessels.models import Vessel

def add_vessel_to_expedition(db: Session, expedition_id: int, vessel_id: int):
  expedition = get_expedition(db, expedition_id)
  vessel = db.query(Vessel).filter(Vessel.id==vessel_id).first()
  if expedition and vessel:
    expedition.vessels.append(vessel)
    db.commit()
    db.refresh(expedition)
  return expedition

def remove_vessel_from_expedition(db: Session, expedition_id: int, vessel_id: int):
  expedition = get_expedition(db, expedition_id)
  vessel = db.query(Vessel).filter(Vessel.id==vessel_id).first()
  if expedition and vessel and vessel in expedition.vessels:
    expedition.vessels.remove(vessel)
    db.commit()
    db.refresh(expedition)
  return expedition

from characters.models import Character
from expeditions.models import ExpeditionCharacter

def add_character_to_expedition(db: Session, expedition_id: int, character_id: int, role: str):
  expedition = get_expedition(db, expedition_id)
  character = db.query(Character).filter(Character.id==character_id).first()
  if expedition and character:
    # Explicitly create the middleman row!
    new_link = ExpeditionCharacter(
      expedition_id=expedition_id,
      character_id=character_id,
      role=role
    )
    db.add(new_link)
    db.commit()
    db.refresh(expedition)
  return expedition

def remove_character_from_expedition(db: Session, expedition_id: int, character_id: int):
  expedition = get_expedition(db, expedition_id)
  # Find the middleman row and delete it
  link = db.query(ExpeditionCharacter).filter(
      ExpeditionCharacter.expedition_id == expedition_id,
      ExpeditionCharacter.character_id == character_id
  ).first()
  
  if expedition and link:
    db.delete(link)
    db.commit()
    db.refresh(expedition)
  return expedition
