from stops.schemas import Stop
from vessels.schemas import Vessel
from characters.schemas import Character
from pydantic import BaseModel

class ExpeditionCharacterSchema(BaseModel):
  role: str
  character: Character
  
  class Config:
    from_attributes = True

class ExpeditionBase(BaseModel):
  name: str
  description: str
  start_stop_id: int
  end_stop_id: int
  crew_size: int = 0
  route_geometry: list[list[float]] = []


class ExpeditionCreate(ExpeditionBase):
  pass

class Expedition(ExpeditionBase):
  id: int
  start: Stop
  end: Stop
  stops: list[Stop] = []
  vessels: list[Vessel] = []
  character_links: list[ExpeditionCharacterSchema] = []

  class Config:
    from_attributes = True
