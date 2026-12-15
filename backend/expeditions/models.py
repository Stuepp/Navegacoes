from db import Base
from sqlalchemy import Integer, Column, String, Text, ForeignKey, Table, JSON, UniqueConstraint
from sqlalchemy.orm import relationship

expedition_stops_association = Table(
  "expedition_stops",
  Base.metadata,
  Column("expedition_id", Integer, ForeignKey("Expeditions.id")),
  Column("stop_id", Integer, ForeignKey("Stops.id")),
)

expedition_vessels_association = Table(
  "expedition_vessels",
  Base.metadata,
  Column("expedition_id", Integer, ForeignKey("Expeditions.id")),
  Column("vessel_id", Integer, ForeignKey("Vessels.id")),
)

class ExpeditionCharacter(Base):
  __tablename__ = "expedition_characters"
  expedition_id = Column(Integer, ForeignKey("Expeditions.id"), primary_key=True)
  character_id = Column(Integer, ForeignKey("Characters.id"), primary_key=True)
  role = Column(String)
  
  character = relationship("Character")


class ExpeditionStopMedia(Base):
  __tablename__ = "ExpeditionStopMedia"
  __table_args__ = (
    UniqueConstraint("expedition_id", "stop_id", name="uq_expedition_stop_media"),
  )

  id = Column(Integer, primary_key=True, index=True)
  expedition_id = Column(Integer, ForeignKey("Expeditions.id", ondelete="CASCADE"), nullable=False, index=True)
  stop_id = Column(Integer, ForeignKey("Stops.id", ondelete="CASCADE"), nullable=False, index=True)
  outbound_image_url = Column(String, nullable=True)
  return_image_url = Column(String, nullable=True)
  
class Expedition(Base):
  __tablename__ = "Expeditions"
  id = Column(Integer, primary_key=True, index=True)
  name = Column(String, index=True)
  description = Column(String, index=True)
  crew_size = Column(Integer, default=0, nullable=True)
  start_stop_id = Column(Integer, ForeignKey("Stops.id"))
  end_stop_id = Column(Integer, ForeignKey("Stops.id"))

  route_geometry = Column(JSON, nullable=True)
  historical_context = Column(Text, nullable=True)
  primary_source_quote = Column(Text, nullable=True)
  primary_source_ref = Column(String, nullable=True)
  indigenous_local_perspective = Column(Text, nullable=True)
  bibliography_links = Column(JSON, nullable=True)
  patron_id = Column(Integer, ForeignKey("Patrons.id", ondelete="SET NULL"), nullable=True)
  source_locale = Column(String, nullable=True, default="pt-BR")
  translations = Column(JSON, nullable=True)
  references = Column(JSON, nullable=True)
  
  start = relationship("Stop", foreign_keys=[start_stop_id])
  stops = relationship("Stop", secondary=expedition_stops_association)
  end = relationship("Stop", foreign_keys=[end_stop_id])
  vessels = relationship("Vessel", secondary=expedition_vessels_association)
  character_links = relationship("ExpeditionCharacter")
  patron = relationship("Patron")
  stop_media = relationship("ExpeditionStopMedia", cascade="all, delete-orphan")
