from sqlalchemy import Column, Integer, String, Text, JSON
from db import Base


class HistoricalTerritory(Base):
    __tablename__ = "HistoricalTerritories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    territory_type = Column(String, nullable=False, default="official_border", index=True)
    valid_from_year = Column(Integer, nullable=False, index=True)
    valid_to_year = Column(Integer, nullable=False, index=True)
    color = Column(String, nullable=False, default="#d97706")
    description = Column(Text, nullable=True)
    geojson = Column(JSON, nullable=False)
    references = Column(JSON, nullable=True)
    source_locale = Column(String, nullable=True, default="pt-BR")
    translations = Column(JSON, nullable=True)
