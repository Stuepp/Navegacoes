from pydantic import BaseModel

class CharacterBase(BaseModel):
    name: str
    age: int
    gender: str
    patron: str
    char_class: str
    description: str

class CharacterCreate(CharacterBase):
    pass

class Character(CharacterBase):
    id: int
    
    class Config:
        from_attributes = True
