import math
from pydantic import BaseModel, field_validator
from common.schemas import ReferenceItem


class StopBase(BaseModel):
  data: str
  description: str
  location: str
  latitude: float = 0.0
  longitude: float = 0.0
  indigenous_local_perspective: str | None = None
  image_url: str | None = None
  source_locale: str | None = "pt-BR"
  translations: dict[str, dict[str, str]] | None = None
  references: list[ReferenceItem] | None = None

  @field_validator("latitude")
  @classmethod
  def validate_latitude(cls, v: float) -> float:
    if not math.isfinite(v) or not (-90.0 <= v <= 90.0):
      raise ValueError("latitude must be a finite number between -90 and 90")
    return v

  @field_validator("longitude")
  @classmethod
  def validate_longitude(cls, v: float) -> float:
    if not math.isfinite(v) or not (-180.0 <= v <= 180.0):
      raise ValueError("longitude must be a finite number between -180 and 180")
    return v

class StopCreate(StopBase):
  pass

class Stop(StopBase):
  id: int

  class Config:
    # orm_mode = True # pydantic version < 2.x
    from_attributes = True # pydantic version > 2,x
