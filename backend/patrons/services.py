from sqlalchemy.orm import Session
from patrons import models, schemas
from characters.models import Character
from expeditions.models import Expedition


def get_patrons(db: Session):
    return db.query(models.Patron).all()


def get_patron(db: Session, id: int):
    return db.query(models.Patron).filter(models.Patron.id == id).first()


def create_patron(db: Session, data: schemas.PatronCreate):
    db_obj = models.Patron(**data.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def update_patron(db: Session, data: schemas.PatronCreate, id: int):
    db_obj = db.query(models.Patron).filter(models.Patron.id == id).first()
    if db_obj:
        for key, value in data.model_dump().items():
            setattr(db_obj, key, value)
        db.commit()
        db.refresh(db_obj)
    return db_obj


def delete_patron(db: Session, id: int):
    db_obj = db.query(models.Patron).filter(models.Patron.id == id).first()
    if db_obj:
        db.query(Character).filter(Character.patron_id == id).update(
            {Character.patron_id: None}, synchronize_session=False
        )
        db.query(Expedition).filter(Expedition.patron_id == id).update(
            {Expedition.patron_id: None}, synchronize_session=False
        )
        db.delete(db_obj)
        db.commit()
    return db_obj
