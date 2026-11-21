import enum
import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    Enum,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimeStampMixin
from app.modules.rates.models import DeductionRate
from app.modules.vendors.models import Vendor


class DepositStatus(str, enum.Enum):
    PENDING = "pending"
    DEPOSITED = "deposited"


class Payment(TimeStampMixin, Base):
    __tablename__ = "payments"
    __table_args__ = (
        UniqueConstraint("vendor_id", "invoice_no", name="vendor_invoice"),
        CheckConstraint("base_amount > 0", name="base_amount_positive"),
        CheckConstraint("vat_amount >= 0", name="vat_amount_non_negative"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    vendor_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vendors.id", ondelete="RESTRICT")
    )
    rate_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("deduction_rates.id", ondelete="RESTRICT"), index=True
    )
    invoice_no: Mapped[str] = mapped_column(String(50))
    payment_date: Mapped[date] = mapped_column(Date, index=True)
    fiscal_year: Mapped[str] = mapped_column(String(7), index=True)
    description: Mapped[str | None] = mapped_column(Text)

    base_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    vat_amount: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), default=Decimal(0), server_default="0"
    )

    tds_percent_applied: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    vds_percent_applied: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    tds_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    vds_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    net_payable: Mapped[Decimal] = mapped_column(Numeric(14, 2))

    deposit_status: Mapped[DepositStatus] = mapped_column(
        Enum(
            DepositStatus,
            name="deposit_status",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda e: [m.value for m in e],
        ),
        default=DepositStatus.PENDING,
        server_default=DepositStatus.PENDING.value,
        index=True,
    )
    tds_challan_no: Mapped[str | None] = mapped_column(String(50))
    vds_challan_no: Mapped[str | None] = mapped_column(String(50))
    deposited_on: Mapped[date | None] = mapped_column(Date)
    certificate_issued: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )

    vendor: Mapped[Vendor] = relationship(lazy="selectin")
    rate: Mapped[DeductionRate] = relationship(lazy="selectin")

    @property
    def vendor_name(self) -> str:
        return self.vendor.name

    @property
    def service_code(self) -> str:
        return self.rate.service_code

    @property
    def service_name(self) -> str:
        return self.rate.service_name

    @property
    def is_locked(self) -> bool:
        return self.deposit_status == DepositStatus.DEPOSITED
