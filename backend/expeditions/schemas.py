import math
from stops.schemas import Stop
from vessels.schemas import Vessel
from characters.schemas import Character
from patrons.schemas import Patron
from pydantic import BaseModel, field_validator
from common.schemas import ReferenceItem

class BibliographyLink(BaseModel):
  title: str
  url: str


class ExpeditionCharacterSchema(BaseModel):
  role: str
  character: Character
  
  class Config:
    from_attributes = True


class ExpeditionStopMediaItem(BaseModel):
  stop_id: int
  outbound_image_url: str | None = None
  return_image_url: str | None = None

  class Config:
    from_attributes = True

class ExpeditionBase(BaseModel):
  name: str
  description: str
  start_stop_id: int
  end_stop_id: int
  crew_size: int = 0
  route_geometry: list[list[float]] = []
  historical_context: str | None = None
  primary_source_quote: str | None = None
  primary_source_ref: str | None = None
  indigenous_local_perspective: str | None = None
  bibliography_links: list[BibliographyLink] | None = None
  patron_id: int | None = None
  source_locale: str | None = "pt-BR"
  translations: dict[str, dict[str, str]] | None = None
  references: list[ReferenceItem] | None = None

  @field_validator("route_geometry")
  @classmethod
  def validate_route_geometry(cls, v: list[list[float]]) -> list[list[float]]:
    for idx, coord in enumerate(v):
      if len(coord) != 2:
        raise ValueError(f"route_geometry[{idx}] must be a [longitude, latitude] pair")
      lng, lat = coord
      if not math.isfinite(lng) or not (-180.0 <= lng <= 180.0):
        raise ValueError(f"route_geometry[{idx}] longitude must be between -180 and 180")
      if not math.isfinite(lat) or not (-90.0 <= lat <= 90.0):
        raise ValueError(f"route_geometry[{idx}] latitude must be between -90 and 90")
    return v


class ExpeditionCreate(ExpeditionBase):
  stop_media: list[ExpeditionStopMediaItem] | None = None

class Expedition(ExpeditionBase):
  id: int
  start: Stop
  end: Stop
  stops: list[Stop] = []
  vessels: list[Vessel] = []
  character_links: list[ExpeditionCharacterSchema] = []
  patron: Patron | None = None
  stop_media: list[ExpeditionStopMediaItem] = []

  class Config:
    from_attributes = True
