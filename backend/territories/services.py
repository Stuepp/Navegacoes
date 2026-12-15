from sqlalchemy.orm import Session
from territories import models, schemas


def get_territories(
    db: Session,
    year: int | None = None,
    territory_type: str | None = None,
):
    query = db.query(models.HistoricalTerritory)
    if year is not None:
        query = query.filter(
            models.HistoricalTerritory.valid_from_year <= year,
            models.HistoricalTerritory.valid_to_year >= year,
        )
    if territory_type is not None:
        query = query.filter(models.HistoricalTerritory.territory_type == territory_type)
    return query.order_by(models.HistoricalTerritory.valid_from_year.asc(), models.HistoricalTerritory.id.asc()).all()


def get_territory(db: Session, id: int):
    return db.query(models.HistoricalTerritory).filter(models.HistoricalTerritory.id == id).first()


def create_territory(db: Session, data: schemas.HistoricalTerritoryCreate):
    db_obj = models.HistoricalTerritory(**data.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def update_territory(db: Session, data: schemas.HistoricalTerritoryCreate, id: int):
    db_obj = db.query(models.HistoricalTerritory).filter(models.HistoricalTerritory.id == id).first()
    if db_obj:
        for key, value in data.model_dump().items():
            setattr(db_obj, key, value)
        db.commit()
        db.refresh(db_obj)
    return db_obj


def delete_territory(db: Session, id: int):
    db_obj = db.query(models.HistoricalTerritory).filter(models.HistoricalTerritory.id == id).first()
    if db_obj:
        db.delete(db_obj)
        db.commit()
    return db_obj
