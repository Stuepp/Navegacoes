from pydantic import BaseModel

class StopBase(BaseModel):
  data: str
  description: str
  location: str

class StopCreate(StopBase):
  pass

class Stop(StopBase):
  id: int

  class Config:
    # orm_mode = True # pydantic version < 2.x
    from_attributes = True # pydantic version > 2,x
