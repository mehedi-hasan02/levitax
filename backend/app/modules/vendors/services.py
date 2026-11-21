import uuid

from app.core.exceptions.errors import ConflictError, NotFoundError
from app.modules.users.models import User
from app.modules.vendors.models import Vendor
from app.modules.vendors.repositories import VendorRepository
from app.modules.vendors.schemas import (
    VendorCreate,
    VendorFilters,
    VendorPage,
    VendorRead,
    VendorUpdate,
)


class VendorService:
    def __init__(self, repo: VendorRepository) -> None:
        self.repo = repo

    async def _check_unique(
        self,
        tin: str | None,
        bin_number: str | None,
        current_id: uuid.UUID | None = None,
    ) -> None:
        if tin:
            other = await self.repo.get_by_tin(tin)
            if other and other.id != current_id:
                raise ConflictError(
                    "A vendor with this TIN already exists.", code="VENDOR_TIN_EXISTS"
                )
        if bin_number:
            other = await self.repo.get_by_bin(bin_number)
            if other and other.id != current_id:
                raise ConflictError(
                    "A vendor with this BIN already exists.", code="VENDOR_BIN_EXISTS"
                )

    async def get(self, vendor_id: uuid.UUID) -> Vendor:
        vendor = await self.repo.get_by_id(vendor_id)
        if vendor is None:
            raise NotFoundError("Vendor", vendor_id)
        return vendor

    async def list(self, filters: VendorFilters) -> VendorPage:
        items, total = await self.repo.search(filters)
        return VendorPage(
            items=[VendorRead.model_validate(v) for v in items],
            total=total,
            page=filters.page,
            size=filters.size,
        )

    async def create(self, data: VendorCreate, user: User) -> Vendor:
        await self._check_unique(data.tin, data.bin)
        vendor = Vendor(**data.model_dump(), created_by=user.id)
        return await self.repo.add(vendor)

    async def update(self, vendor_id: uuid.UUID, data: VendorUpdate) -> Vendor:
        vendor = await self.get(vendor_id)
        changes = data.model_dump(exclude_unset=True)
        await self._check_unique(changes.get("tin"), changes.get("bin"), vendor.id)
        for field, value in changes.items():
            setattr(vendor, field, value)
        return await self.repo.save(vendor)

    async def delete(self, vendor_id: uuid.UUID) -> None:
        vendor = await self.get(vendor_id)
        if await self.repo.has_payments(vendor.id):
            raise ConflictError(
                "This vendor has payments. Deactivate it instead.",
                code="VENDOR_HAS_PAYMENTS",
            )
        await self.repo.delete(vendor)
