from pydantic import BaseModel
from common.schemas import ReferenceItem
from patrons.schemas import Patron

class CharacterBase(BaseModel):
    name: str
    age: int
    gender: str
    patron: str = ""
    patron_id: int | None = None
    char_class: str
    description: str
    image_url: str | None = None
    source_locale: str | None = "pt-BR"
    translations: dict[str, dict[str, str]] | None = None
    references: list[ReferenceItem] | None = None

class CharacterCreate(CharacterBase):
    pass

class Character(CharacterBase):
    id: int
    patron_entity: Patron | None = None
    
    class Config:
        from_attributes = True
