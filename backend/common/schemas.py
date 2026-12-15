from typing import Literal, Optional
from pydantic import BaseModel, field_validator


ReferenceType = Literal["book", "article", "wikipedia", "youtube"]


class ReferenceItem(BaseModel):
    """Unified academic/historical reference or source attached to an entity."""

    url: str
    type: ReferenceType
    title: Optional[str] = None
    quote: Optional[str] = None

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Reference url cannot be empty")
        return trimmed
