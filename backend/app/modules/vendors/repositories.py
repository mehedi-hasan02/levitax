import uuid

from sqlalchemy import Select, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.payments.models import Payment
from app.modules.vendors.models import Vendor
from app.modules.vendors.schemas import VendorFilters


class VendorRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def add(self, vendor: Vendor) -> Vendor:
        self.session.add(vendor)
        return await self.save(vendor)

    async def save(self, vendor: Vendor) -> Vendor:
        await self.session.flush()
        await self.session.refresh(vendor)
        return vendor

    async def delete(self, vendor: Vendor) -> None:
        await self.session.delete(vendor)
        await self.session.flush()

    async def get_by_id(self, vendor_id: uuid.UUID) -> Vendor | None:
        return await self.session.get(Vendor, vendor_id)

    async def get_by_tin(self, tin: str) -> Vendor | None:
        return await self.session.scalar(select(Vendor).where(Vendor.tin == tin))

    async def get_by_bin(self, bin_number: str) -> Vendor | None:
        return await self.session.scalar(select(Vendor).where(Vendor.bin == bin_number))

    async def get_by_name(self, name: str) -> Vendor | None:
        return await self.session.scalar(select(Vendor).where(Vendor.name == name))

    def _filtered(self, f: VendorFilters) -> Select:
        stmt = select(Vendor)
        if f.search:
            pattern = f"%{f.search}%"
            stmt = stmt.where(
                or_(
                    Vendor.name.ilike(pattern),
                    Vendor.tin.ilike(pattern),
                    Vendor.bin.ilike(pattern),
                    Vendor.contact_person.ilike(pattern),
                )
            )
        if f.vendor_type:
            stmt = stmt.where(Vendor.vendor_type == f.vendor_type)
        if f.has_tin is not None:
            stmt = stmt.where(
                Vendor.tin.is_not(None) if f.has_tin else Vendor.tin.is_(None)
            )
        if f.has_bin is not None:
            stmt = stmt.where(
                Vendor.bin.is_not(None) if f.has_bin else Vendor.bin.is_(None)
            )
        if f.is_active is not None:
            stmt = stmt.where(Vendor.is_active.is_(f.is_active))
        return stmt

    async def search(self, f: VendorFilters) -> tuple[list[Vendor], int]:
        base = self._filtered(f)
        total = await self.session.scalar(
            select(func.count()).select_from(base.subquery())
        )
        stmt = (
            base.order_by(Vendor.name, Vendor.id)
            .offset((f.page - 1) * f.size)
            .limit(f.size)
        )
        items = (await self.session.scalars(stmt)).all()
        return list(items), total or 0

    async def has_payments(self, vendor_id: uuid.UUID) -> bool:
        stmt = select(exists().where(Payment.vendor_id == vendor_id))
        return bool(await self.session.scalar(stmt))
