from sqlalchemy.orm import Session
from characters import models
from characters import schemas

def get_characters(db: Session):
    return db.query(models.Character).all()

def get_character(db: Session, id: int):
    return db.query(models.Character).filter(models.Character.id == id).first()

def create_character(db: Session, data: schemas.CharacterCreate):
    db_obj = models.Character(**data.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj

def update_character(db: Session, character: schemas.CharacterCreate, id: int):
    db_obj = db.query(models.Character).filter(models.Character.id == id).first()
    if db_obj:
        for key, value in character.model_dump().items():
            setattr(db_obj, key, value)
        db.commit()
        db.refresh(db_obj)
    return db_obj

def delete_character(db: Session, id: int):
    db_obj = db.query(models.Character).filter(models.Character.id == id).first()
    if db_obj:
        db.delete(db_obj)
        db.commit()
    return db_obj
