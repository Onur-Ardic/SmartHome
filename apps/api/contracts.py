"""Response shapes published in FastAPI's OpenAPI schema."""
from typing import Generic, TypeVar
from pydantic import BaseModel
from .schemas import Kind, House

T=TypeVar('T')


class Data(BaseModel, Generic[T]):
    data: T


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    alerts: bool


class AuthOut(BaseModel):
    user: UserOut
    token: str | None = None


class HomeOut(House):
    id: int


class ReadingOut(BaseModel):
    id: int
    kind: Kind
    period: str
    quantity: float
    bill: float | None


class Forecast(BaseModel):
    quantity: float
    bill: float | None
    model: str
    rate_period: str | None


class Metric(BaseModel):
    model: str
    mae: float
    test_months: int


class Resource(BaseModel):
    kind: Kind
    unit: str
    count: int
    latest: ReadingOut | None
    previous: ReadingOut | None
    change_pct: float | None
    forecast: Forecast | None
    metrics: list[Metric]
    alert: str | None
    tip: str | None


class AnalysisOut(BaseModel):
    period: str
    resources: list[Resource]
    estimated_total: float | None


class BillMonth(BaseModel):
    period: str
    amounts: dict[Kind, float]
    total: float | None
    complete: bool


class Comparison(BaseModel):
    first: ReadingOut | None
    second: ReadingOut | None
    quantity_delta: float | None
    percent: float | None
    bill_delta: float | None
