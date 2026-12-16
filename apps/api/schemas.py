from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, EmailStr, Field, StringConstraints, field_validator

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Kind = Literal['electricity','gas','water']


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class Registration(Credentials):
    name: Text


class Profile(BaseModel):
    name: Text
    alerts: bool


class House(BaseModel):
    name: Text
    city: Text
    occupants: int = Field(ge=1, le=100)


class Entry(BaseModel):
    kind: Kind
    period: date
    quantity: Decimal = Field(ge=0, max_digits=14, decimal_places=3)
    bill: Decimal | None = Field(default=None, ge=0, max_digits=14, decimal_places=2)

    @field_validator('period')
    @classmethod
    def month(cls, v):
        if v.day != 1 or v > date.today() or v.year < 1900:
            raise ValueError('Geçmiş veya güncel bir ayın ilk gününü seçin.')
        return v


class Device(BaseModel):
    token: str = Field(pattern='^Expo(?:nent)?PushToken\\[[A-Za-z0-9_-]+\\]$', max_length=256)
