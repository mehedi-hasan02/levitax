import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.modules.vendors.models import VendorType

TIN_PATTERN = r"^\d{12}$"
BIN_PATTERN = r"^\d{13}$"
OPTIONAL_TEXT = ("tin", "bin", "contact_person", "phone", "email", "address")


def blank_to_none(value: object) -> object:
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


class VendorCreate(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    vendor_type: VendorType
    tin: str | None = Field(default=None, pattern=TIN_PATTERN)
    bin: str | None = Field(default=None, pattern=BIN_PATTERN)
    contact_person: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = None
    address: str | None = None

    _blank = field_validator(*OPTIONAL_TEXT, mode="before")(blank_to_none)


class VendorUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    vendor_type: VendorType | None = None
    tin: str | None = Field(default=None, pattern=TIN_PATTERN)
    bin: str | None = Field(default=None, pattern=BIN_PATTERN)
    contact_person: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = None
    address: str | None = None
    is_active: bool | None = None

    _blank = field_validator(*OPTIONAL_TEXT, mode="before")(blank_to_none)


class VendorRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    vendor_type: VendorType
    tin: str | None
    bin: str | None
    contact_person: str | None
    phone: str | None
    email: str | None
    address: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class VendorFilters(BaseModel):
    search: str | None = Field(default=None, min_length=2, max_length=100)
    vendor_type: VendorType | None = None
    has_tin: bool | None = None
    has_bin: bool | None = None
    is_active: bool | None = True
    page: int = Field(default=1, ge=1)
    size: int = Field(default=20, ge=1, le=100)


class VendorPage(BaseModel):
    items: list[VendorRead]
    total: int
    page: int
    size: int
