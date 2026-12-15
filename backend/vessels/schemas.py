from pydantic import BaseModel
from common.schemas import ReferenceItem

class VesselClassBase(BaseModel):
    name: str
    size: str
    description: str
    model_3d: str
    source_locale: str | None = "pt-BR"
    translations: dict[str, dict[str, str]] | None = None
    references: list[ReferenceItem] | None = None

class VesselClassCreate(VesselClassBase):
    pass

class VesselClass(VesselClassBase):
    id: int
    
    class Config:
        from_attributes = True

class VesselBase(BaseModel):
    name: str
    vessel_class_id: int
    references: list[ReferenceItem] | None = None

class VesselCreate(VesselBase):
    pass

class Vessel(VesselBase):
    id: int
    vessel_class: VesselClass
    
    class Config:
        from_attributes = True
