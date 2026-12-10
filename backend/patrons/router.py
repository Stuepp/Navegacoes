from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from auth.security import require_admin
from db import get_db
from patrons import schemas, services

router = APIRouter(prefix="/patrons", tags=["Patrons"])


@router.get("/", response_model=list[schemas.Patron])
def get_all_patrons(db: Session = Depends(get_db)):
    return services.get_patrons(db)


@router.get("/{id}", response_model=schemas.Patron)
def get_patron_by_id(id: int, db: Session = Depends(get_db)):
    patron = services.get_patron(db, id)
    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")
    return patron


@router.post("/", response_model=schemas.Patron, dependencies=[Depends(require_admin)])
def create_patron(patron: schemas.PatronCreate, db: Session = Depends(get_db)):
    return services.create_patron(db, patron)


@router.put("/{id}", response_model=schemas.Patron, dependencies=[Depends(require_admin)])
def update_patron(id: int, patron: schemas.PatronCreate, db: Session = Depends(get_db)):
    updated = services.update_patron(db, patron, id)
    if not updated:
        raise HTTPException(status_code=404, detail="Patron not found")
    return updated


@router.delete("/{id}", response_model=schemas.Patron, dependencies=[Depends(require_admin)])
def delete_patron(id: int, db: Session = Depends(get_db)):
    deleted = services.delete_patron(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Patron not found")
    return deleted
