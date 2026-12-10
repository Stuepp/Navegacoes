from sqlalchemy import Column, Integer, String, Text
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
