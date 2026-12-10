from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from auth.security import require_admin
from characters import schemas
from db import get_db
from characters import services

router = APIRouter(prefix="/characters", tags=["Characters"])

@router.get("/", response_model=list[schemas.Character])
def get_all_characters(db: Session = Depends(get_db)):
    return services.get_characters(db)

@router.get("/{id}", response_model=schemas.Character)
def get_character_by_id(id: int, db: Session = Depends(get_db)):
    character = services.get_character(db, id)
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    return character

@router.post("/", response_model=schemas.Character, dependencies=[Depends(require_admin)])
def create_character(character: schemas.CharacterCreate, db: Session = Depends(get_db)):
    return services.create_character(db, character)

@router.put("/{id}", response_model=schemas.Character, dependencies=[Depends(require_admin)])
def update_character(character: schemas.CharacterCreate, id: int, db: Session = Depends(get_db)):
    updated = services.update_character(db, character, id)
    if not updated:
        raise HTTPException(status_code=404, detail="Character not found")
    return updated

@router.delete("/{id}", response_model=schemas.Character, dependencies=[Depends(require_admin)])
def delete_character(id: int, db: Session = Depends(get_db)):
    deleted = services.delete_character(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Character not found")
    return deleted
