from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from auth.security import require_admin
from db import get_db
from territories import schemas, services

router = APIRouter(prefix="/territories", tags=["Historical Territories"])


@router.get("/", response_model=list[schemas.HistoricalTerritory])
def get_all_territories(
    year: int | None = Query(default=None, description="Filter territories active in this year"),
    territory_type: schemas.TerritoryType | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return services.get_territories(db, year=year, territory_type=territory_type)


@router.get("/{id}", response_model=schemas.HistoricalTerritory)
def get_territory_by_id(id: int, db: Session = Depends(get_db)):
    territory = services.get_territory(db, id)
    if not territory:
        raise HTTPException(status_code=404, detail="Historical territory not found")
    return territory


@router.post("/", response_model=schemas.HistoricalTerritory, dependencies=[Depends(require_admin)])
def create_territory(territory: schemas.HistoricalTerritoryCreate, db: Session = Depends(get_db)):
    return services.create_territory(db, territory)


@router.put("/{id}", response_model=schemas.HistoricalTerritory, dependencies=[Depends(require_admin)])
def update_territory(id: int, territory: schemas.HistoricalTerritoryCreate, db: Session = Depends(get_db)):
    updated = services.update_territory(db, territory, id)
    if not updated:
        raise HTTPException(status_code=404, detail="Historical territory not found")
    return updated


@router.delete("/{id}", response_model=schemas.HistoricalTerritory, dependencies=[Depends(require_admin)])
def delete_territory(id: int, db: Session = Depends(get_db)):
    deleted = services.delete_territory(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Historical territory not found")
    return deleted
