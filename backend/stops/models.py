from db import Base
from sqlalchemy import Integer, Column, String, Float, Text, JSON

class Stop(Base):
  __tablename__ = "Stops"
  id = Column(Integer, primary_key=True, index=True)
  data = Column(String, index=True)
  description = Column(String, index=True)
  location = Column(String, index=True)
  latitude = Column(Float, nullable=True, default=0.0)
  longitude = Column(Float, nullable=True, default=0.0)
  indigenous_local_perspective = Column(Text, nullable=True)
  image_url = Column(String, nullable=True)
  source_locale = Column(String, nullable=True, default="pt-BR")
  translations = Column(JSON, nullable=True)
  references = Column(JSON, nullable=True)
