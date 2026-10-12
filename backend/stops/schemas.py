from pydantic import BaseModel

class StopBase(BaseModel):
  data: str
  description: str
  location: str
  latitude: float = 0.0
  longitude: float = 0.0

class StopCreate(StopBase):
  pass

class Stop(StopBase):
  id: int

  class Config:
    # orm_mode = True # pydantic version < 2.x
    from_attributes = True # pydantic version > 2,x
