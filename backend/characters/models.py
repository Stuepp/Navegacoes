from sqlalchemy import Integer, Column, String, ForeignKey, JSON
from sqlalchemy.orm import relationship
from db import Base

class Character(Base):
    __tablename__ = "Characters"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    age = Column(Integer)
    gender = Column(String)
    patron = Column(String, default="")
    patron_id = Column(Integer, ForeignKey("Patrons.id", ondelete="SET NULL"), nullable=True)
    char_class = Column(String) # class is a reserved keyword in python!
    description = Column(String)
    image_url = Column(String, nullable=True)
    source_locale = Column(String, nullable=True, default="pt-BR")
    translations = Column(JSON, nullable=True)
    references = Column(JSON, nullable=True)

    patron_entity = relationship("Patron")
