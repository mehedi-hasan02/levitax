import uuid

from app.core.exceptions.errors import BusinessRuleError, ConflictError, NotFoundError
from app.modules.rates.models import DeductionRate
from app.modules.rates.repositories import RateRepository
from app.modules.rates.schemas import (
    RateCreate,
    RateFilters,
    RatePage,
    RateRead,
    RateUpdate,
)
from app.modules.users.models import User


class RateService:
    def __init__(self, repo: RateRepository) -> None:
        self.repo = repo

    async def get(self, rate_id: uuid.UUID) -> DeductionRate:
        rate = await self.repo.get_by_id(rate_id)
        if rate is None:
            raise NotFoundError("Rate", rate_id)
        return rate

    async def list(self, filters: RateFilters) -> RatePage:
        items, total = await self.repo.search(filters)
        return RatePage(
            items=[RateRead.model_validate(r) for r in items],
            total=total,
            page=filters.page,
            size=filters.size,
        )

    async def _check_no_overlap(
        self, rate: DeductionRate | RateCreate, exclude_id: uuid.UUID | None = None
    ) -> None:
        other = await self.repo.find_overlapping(
            rate.service_code,
            rate.fiscal_year,
            rate.amount_from,
            rate.amount_to,
            exclude_id,
        )
        if other:
            limit = other.amount_to if other.amount_to is not None else "no limit"
            raise BusinessRuleError(
                f"This range overlaps the {other.service_code} slab "
                f"{other.amount_from} to {limit} for {other.fiscal_year}.",
                code="OVERLAPPING_SLAB",
            )

    async def create(self, data: RateCreate, user: User) -> DeductionRate:
        if await self.repo.get_slab(
            data.service_code, data.fiscal_year, data.amount_from
        ):
            raise ConflictError(
                "A slab for this service and fiscal year already starts at this amount.",
                code="RATE_SLAB_EXISTS",
            )
        await self._check_no_overlap(data)
        return await self.repo.add(
            DeductionRate(**data.model_dump(), created_by=user.id)
        )

    async def update(self, rate_id: uuid.UUID, data: RateUpdate) -> DeductionRate:
        rate = await self.get(rate_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(rate, field, value)
        if rate.amount_to is not None and rate.amount_to <= rate.amount_from:
            raise BusinessRuleError(
                "amount_to must be greater than amount_from.", code="INVALID_SLAB"
            )
        await self._check_no_overlap(rate, exclude_id=rate.id)
        return await self.repo.save(rate)

    async def delete(self, rate_id: uuid.UUID) -> None:
        rate = await self.get(rate_id)
        if await self.repo.is_used(rate.id):
            raise ConflictError(
                "Payments used this rate, so it can't be deleted.", code="RATE_IN_USE"
            )
        await self.repo.delete(rate)
