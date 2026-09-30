from db import Base
from sqlalchemy import Integer, Column, String

class Stop(Base):
  __tablename__ = "Stops"
  id = Column(Integer, primary_key=True, index=True)
  data = Column(String, index=True)
  description = Column(String, index=True)
  location = Column(String, index=True)
