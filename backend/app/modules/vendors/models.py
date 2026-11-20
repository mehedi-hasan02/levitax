import enum
import uuid

from sqlalchemy import Boolean, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.db.base import Base, TimeStampMixin


class VendorType(str, enum.Enum):
    COMPANY = "company"
    INDIVIDUAL = "individual"
    NGO = "ngo"
    GOVERNMENT = "government"


class Vendor(TimeStampMixin, Base):
    __tablename__ = "vendors"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), index=True)
    vendor_type: Mapped[VendorType] = mapped_column(
        Enum(
            VendorType,
            name="vendor_type",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda e: [m.value for m in e],
        )
    )
    # Postgres allows many NULLs in a unique column: unique only when present.
    tin: Mapped[str | None] = mapped_column(String(12), unique=True)
    bin: Mapped[str | None] = mapped_column(String(13), unique=True)
    contact_person: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(255))
    address: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true", index=True
    )
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )

    @validates("email")
    def normalize_email(self, _key: str, value: str | None) -> str | None:
        return value.strip().lower() if value else None
