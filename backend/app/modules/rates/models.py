import uuid
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimeStampMixin


class DeductionRate(TimeStampMixin, Base):
    __tablename__ = "deduction_rates"
    __table_args__ = (
        UniqueConstraint("service_code", "fiscal_year", "amount_from", name="slab"),
        Index("ix_deduction_rates_service_fy", "service_code", "fiscal_year"),
        CheckConstraint("amount_from >= 0", name="amount_from_non_negative"),
        CheckConstraint(
            "amount_to IS NULL OR amount_to > amount_from", name="amount_to_above_from"
        ),
        CheckConstraint("tds_percent BETWEEN 0 AND 100", name="tds_percent_range"),
        CheckConstraint("vds_percent BETWEEN 0 AND 100", name="vds_percent_range"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    service_code: Mapped[str] = mapped_column(String(40))
    service_name: Mapped[str] = mapped_column(String(255))
    fiscal_year: Mapped[str] = mapped_column(String(7))
    amount_from: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), default=Decimal("0"), server_default="0"
    )
    amount_to: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    tds_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    vds_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    tds_law_ref: Mapped[str | None] = mapped_column(String(255))
    vds_law_ref: Mapped[str | None] = mapped_column(String(255))
    notes: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )
