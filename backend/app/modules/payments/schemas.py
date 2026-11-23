import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.payments.models import DepositStatus

SERVICE_CODE_PATTERN = r"^[A-Z][A-Z0-9_]{1,39}$"


def upper_code(value: object) -> object:
    return value.strip().upper() if isinstance(value, str) else value


class PaymentPreviewRequest(BaseModel):
    vendor_id: uuid.UUID
    service_code: str = Field(pattern=SERVICE_CODE_PATTERN)
    base_amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    vat_amount: Decimal = Field(
        default=Decimal(0), ge=0, max_digits=14, decimal_places=2
    )
    payment_date: date = Field(default_factory=date.today)

    _upper = field_validator("service_code", mode="before")(upper_code)


class PaymentCreate(PaymentPreviewRequest):
    invoice_no: str = Field(min_length=1, max_length=50)
    description: str | None = None

    @field_validator("invoice_no")
    @classmethod
    def strip_invoice(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("invoice number must not be empty")
        return value


class PaymentUpdate(BaseModel):
    invoice_no: str | None = Field(default=None, min_length=1, max_length=50)
    description: str | None = None
    service_code: str | None = Field(default=None, pattern=SERVICE_CODE_PATTERN)
    base_amount: Decimal | None = Field(
        default=None, gt=0, max_digits=14, decimal_places=2
    )
    vat_amount: Decimal | None = Field(
        default=None, ge=0, max_digits=14, decimal_places=2
    )
    payment_date: date | None = None

    _upper = field_validator("service_code", mode="before")(upper_code)


class Breakdown(BaseModel):
    vendor_id: uuid.UUID
    vendor_name: str
    service_code: str
    service_name: str
    fiscal_year: str
    rate_id: uuid.UUID
    base_amount: Decimal
    vat_amount: Decimal
    tds_percent: Decimal
    vds_percent: Decimal
    tds_amount: Decimal
    vds_amount: Decimal
    net_payable: Decimal
    tds_law_ref: str | None
    vds_law_ref: str | None


class PaymentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    vendor_id: uuid.UUID
    vendor_name: str
    rate_id: uuid.UUID
    service_code: str
    service_name: str
    invoice_no: str
    payment_date: date
    fiscal_year: str
    description: str | None
    base_amount: Decimal
    vat_amount: Decimal
    tds_percent_applied: Decimal
    vds_percent_applied: Decimal
    tds_amount: Decimal
    vds_amount: Decimal
    net_payable: Decimal
    deposit_status: DepositStatus
    tds_challan_no: str | None
    vds_challan_no: str | None
    deposited_on: date | None
    certificate_issued: bool
    created_at: datetime
    updated_at: datetime


class PaymentFilters(BaseModel):
    vendor_id: uuid.UUID | None = None
    fiscal_year: str | None = None
    date_from: date | None = None
    date_to: date | None = None
    deposit_status: DepositStatus | None = None
    page: int = Field(default=1, ge=1)
    size: int = Field(default=20, ge=1, le=100)


class PaymentPage(BaseModel):
    items: list[PaymentRead]
    total: int
    page: int
    size: int


class DepositRequest(BaseModel):
    tds_challan_no: str | None = Field(default=None, max_length=50)
    vds_challan_no: str | None = Field(default=None, max_length=50)
    deposited_on: date = Field(default_factory=date.today)


class PaymentTotals(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    payments: int
    base_amount: Decimal
    tds_amount: Decimal
    vds_amount: Decimal
    pending_payments: int
    pending_tds: Decimal
    pending_vds: Decimal
    deposited_payments: int
    deposited_tds: Decimal
    deposited_vds: Decimal
    certificates_due: int


class ServiceTotals(PaymentTotals):
    service_code: str
    service_name: str


class VendorTotals(PaymentTotals):
    vendor_name: str
