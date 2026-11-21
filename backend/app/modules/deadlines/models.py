import enum
import uuid
from datetime import date, datetime

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimeStampMixin


class TaxType(str, enum.Enum):
    TDS = "TDS"
    VDS = "VDS"
    VAT_RETURN = "VAT_RETURN"
    TDS_RETURN = "TDS_RETURN"
    OTHER = "OTHER"


class DeadlineStatus(str, enum.Enum):
    OPEN = "open"
    DONE = "done"


class ComplianceDeadline(TimeStampMixin, Base):
    __tablename__ = "compliance_deadlines"
    __table_args__ = (
        UniqueConstraint(
            "title", "due_date", name="uq_compliance_deadlines_title_due_date"
        ),
        CheckConstraint(
            "(status = 'done') = (completed_at IS NOT NULL)",
            name="completed_at_matches_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    tax_type: Mapped[TaxType] = mapped_column(
        Enum(
            TaxType,
            name="tax_type",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda e: [m.value for m in e],
        ),
        index=True,
    )
    due_date: Mapped[date] = mapped_column(Date, index=True)
    period_label: Mapped[str | None] = mapped_column(String(20))
    fiscal_year: Mapped[str] = mapped_column(String(7), index=True)
    description: Mapped[str | None] = mapped_column(Text)
    law_reference: Mapped[str | None] = mapped_column(String(255))
    status: Mapped[DeadlineStatus] = mapped_column(
        Enum(
            DeadlineStatus,
            name="deadline_status",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda e: [m.value for m in e],
        ),
        default=DeadlineStatus.OPEN,
        server_default=DeadlineStatus.OPEN.value,
        index=True,
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
