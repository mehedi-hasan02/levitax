import re
import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

SERVICE_CODE_PATTERN = r"^[A-Z][A-Z0-9_]{1,39}$"
FISCAL_YEAR_PATTERN = r"^\d{4}-\d{2}$"

Money = Field(ge=0, max_digits=14, decimal_places=2)
Percent = Field(ge=0, le=100, max_digits=5, decimal_places=2)


def check_fiscal_year(value: str) -> str:
    if not re.fullmatch(FISCAL_YEAR_PATTERN, value):
        raise ValueError("fiscal year must look like 2026-27")
    start, end = int(value[:4]), int(value[5:])
    if (start + 1) % 100 != end:
        raise ValueError("fiscal year must be two consecutive years, like 2026-27")
    return value


class RateCreate(BaseModel):
    service_code: str = Field(pattern=SERVICE_CODE_PATTERN)
    service_name: str = Field(min_length=2, max_length=255)
    fiscal_year: str
    amount_from: Decimal = Field(
        default=Decimal("0"), ge=0, max_digits=14, decimal_places=2
    )
    amount_to: Decimal | None = Field(
        default=None, gt=0, max_digits=14, decimal_places=2
    )
    tds_percent: Decimal = Percent
    vds_percent: Decimal = Percent
    tds_law_ref: str | None = Field(default=None, max_length=255)
    vds_law_ref: str | None = Field(default=None, max_length=255)
    notes: str | None = None

    @field_validator("service_code", mode="before")
    @classmethod
    def upper_code(cls, value: object) -> object:
        return value.strip().upper() if isinstance(value, str) else value

    @field_validator("fiscal_year")
    @classmethod
    def valid_fiscal_year(cls, value: str) -> str:
        return check_fiscal_year(value)

    @model_validator(mode="after")
    def to_above_from(self) -> "RateCreate":
        if self.amount_to is not None and self.amount_to <= self.amount_from:
            raise ValueError("amount_to must be greater than amount_from")
        return self


class RateUpdate(BaseModel):
    """Service code and fiscal year identify the slab, so they can't change."""

    service_name: str | None = Field(default=None, min_length=2, max_length=255)
    amount_from: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    amount_to: Decimal | None = Field(
        default=None, gt=0, max_digits=14, decimal_places=2
    )
    tds_percent: Decimal | None = Field(
        default=None, ge=0, le=100, max_digits=5, decimal_places=2
    )
    vds_percent: Decimal | None = Field(
        default=None, ge=0, le=100, max_digits=5, decimal_places=2
    )
    tds_law_ref: str | None = Field(default=None, max_length=255)
    vds_law_ref: str | None = Field(default=None, max_length=255)
    notes: str | None = None


class RateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    service_code: str
    service_name: str
    fiscal_year: str
    amount_from: Decimal
    amount_to: Decimal | None
    tds_percent: Decimal
    vds_percent: Decimal
    tds_law_ref: str | None
    vds_law_ref: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class RateFilters(BaseModel):
    """Query parameters for GET /rates."""

    fiscal_year: str | None = None
    service_code: str | None = None
    search: str | None = Field(default=None, min_length=2, max_length=100)
    page: int = Field(default=1, ge=1)
    size: int = Field(default=50, ge=1, le=100)

    @field_validator("service_code", mode="before")
    @classmethod
    def upper_code(cls, value: object) -> object:
        return value.strip().upper() if isinstance(value, str) else value


class RatePage(BaseModel):
    items: list[RateRead]
    total: int
    page: int
    size: int
