import uuid
from datetime import date, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    computed_field,
    field_validator,
    model_validator,
)

from app.core.dates import today_in_dhaka
from app.modules.deadlines.models import DeadlineStatus, TaxType
from app.modules.rates.schemas import check_fiscal_year
from app.modules.vendors.schemas import blank_to_none

OPTIONAL_TEXT = ("period_label", "description", "law_reference")
REQUIRED_ON_UPDATE = ("title", "tax_type", "due_date", "fiscal_year", "status")


class DeadlineCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=3, max_length=255)
    tax_type: TaxType
    due_date: date
    period_label: str | None = Field(default=None, max_length=20)
    fiscal_year: str
    description: str | None = None
    law_reference: str | None = Field(default=None, max_length=255)

    _blank = field_validator(*OPTIONAL_TEXT, mode="before")(blank_to_none)

    @field_validator("fiscal_year")
    @classmethod
    def valid_fiscal_year(cls, value: str) -> str:
        return check_fiscal_year(value)


class DeadlineUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=3, max_length=255)
    tax_type: TaxType | None = None
    due_date: date | None = None
    period_label: str | None = Field(default=None, max_length=20)
    fiscal_year: str | None = None
    description: str | None = None
    law_reference: str | None = Field(default=None, max_length=255)
    status: DeadlineStatus | None = None

    _blank = field_validator(*OPTIONAL_TEXT, mode="before")(blank_to_none)

    @field_validator("fiscal_year")
    @classmethod
    def valid_fiscal_year(cls, value: str | None) -> str | None:
        return check_fiscal_year(value) if value is not None else None

    @model_validator(mode="after")
    def required_fields_not_null(self) -> "DeadlineUpdate":
        for name in REQUIRED_ON_UPDATE:
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name} cannot be null")
        return self


class DeadlineRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    tax_type: TaxType
    due_date: date
    period_label: str | None
    fiscal_year: str
    description: str | None
    law_reference: str | None
    status: DeadlineStatus
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def days_left(self) -> int:
        return (self.due_date - today_in_dhaka()).days

    @computed_field
    @property
    def is_overdue(self) -> bool:
        return self.status == DeadlineStatus.OPEN and self.days_left < 0


class DeadlineFilters(BaseModel):
    search: str | None = Field(default=None, min_length=2, max_length=100)
    upcoming_days: int | None = Field(default=None, ge=1, le=366)
    tax_type: TaxType | None = None
    status: DeadlineStatus | None = None
    fiscal_year: str | None = None
    overdue_only: bool = False
    page: int = Field(default=1, ge=1)
    size: int = Field(default=20, ge=1, le=100)


class DeadlinePage(BaseModel):
    items: list[DeadlineRead]
    total: int
    page: int
    size: int
