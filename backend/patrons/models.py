from sqlalchemy import Column, Integer, String, Text, JSON
from db import Base


class Patron(Base):
    __tablename__ = "Patrons"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    title = Column(String, nullable=True)
    kingdom_or_institution = Column(String, nullable=True)
    era = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    image_url = Column(String, nullable=True)
    source_locale = Column(String, nullable=True, default="pt-BR")
    translations = Column(JSON, nullable=True)
    references = Column(JSON, nullable=True)
