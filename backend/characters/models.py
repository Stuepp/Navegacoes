from sqlalchemy import Integer, Column, String
from db import Base

class Character(Base):
    __tablename__ = "Characters"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    age = Column(Integer)
    gender = Column(String)
    patron = Column(String)
    char_class = Column(String) # class is a reserved keyword in python!
    description = Column(String)
