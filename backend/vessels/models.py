from sqlalchemy import Integer, Column, String, ForeignKey
from sqlalchemy.orm import relationship
from db import Base

class VesselClass(Base):
    __tablename__ = "VesselClasses"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    size = Column(String)
    description = Column(String)
    model_3d = Column(String)

class Vessel(Base):
    __tablename__ = "Vessels"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    vessel_class_id = Column(Integer, ForeignKey("VesselClasses.id"))
    
    vessel_class = relationship("VesselClass")
