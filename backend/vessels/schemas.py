from pydantic import BaseModel

class VesselClassBase(BaseModel):
    name: str
    size: str
    description: str
    model_3d: str
    source_locale: str | None = "pt-BR"
    translations: dict[str, dict[str, str]] | None = None

class VesselClassCreate(VesselClassBase):
    pass

class VesselClass(VesselClassBase):
    id: int
    
    class Config:
        from_attributes = True

class VesselBase(BaseModel):
    name: str
    vessel_class_id: int

class VesselCreate(VesselBase):
    pass

class Vessel(VesselBase):
    id: int
    vessel_class: VesselClass
    
    class Config:
        from_attributes = True
