from pydantic import BaseModel
from common.schemas import ReferenceItem


class PatronBase(BaseModel):
    name: str
    title: str | None = None
    kingdom_or_institution: str | None = None
    era: str | None = None
    description: str | None = None
    image_url: str | None = None
    source_locale: str | None = "pt-BR"
    translations: dict[str, dict[str, str]] | None = None
    references: list[ReferenceItem] | None = None


class PatronCreate(PatronBase):
    pass


class Patron(PatronBase):
    id: int

    class Config:
        from_attributes = True
