import uuid
from decimal import Decimal

from sqlalchemy import Select, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.payments.models import Payment
from app.modules.rates.models import DeductionRate
from app.modules.rates.schemas import RateFilters


class RateRepository:

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def add(self, rate: DeductionRate) -> DeductionRate:
        self.session.add(rate)
        return await self.save(rate)

    async def save(self, rate: DeductionRate) -> DeductionRate:
        await self.session.flush()
        await self.session.refresh(rate)
        return rate

    async def delete(self, rate: DeductionRate) -> None:
        await self.session.delete(rate)
        await self.session.flush()

    async def get_by_id(self, rate_id: uuid.UUID) -> DeductionRate | None:
        return await self.session.get(DeductionRate, rate_id)

    async def get_slab(
        self, service_code: str, fiscal_year: str, amount_from: Decimal
    ) -> DeductionRate | None:
        stmt = select(DeductionRate).where(
            DeductionRate.service_code == service_code,
            DeductionRate.fiscal_year == fiscal_year,
            DeductionRate.amount_from == amount_from,
        )
        return await self.session.scalar(stmt)

    async def find_overlapping(
        self,
        service_code: str,
        fiscal_year: str,
        amount_from: Decimal,
        amount_to: Decimal | None,
        exclude_id: uuid.UUID | None = None,
    ) -> DeductionRate | None:
        stmt = select(DeductionRate).where(
            DeductionRate.service_code == service_code,
            DeductionRate.fiscal_year == fiscal_year,
            or_(
                DeductionRate.amount_to.is_(None), DeductionRate.amount_to > amount_from
            ),
        )
        if amount_to is not None:
            stmt = stmt.where(DeductionRate.amount_from < amount_to)
        if exclude_id is not None:
            stmt = stmt.where(DeductionRate.id != exclude_id)
        return await self.session.scalar(stmt.limit(1))

    async def find_for_amount(
        self, service_code: str, fiscal_year: str, amount: Decimal
    ) -> DeductionRate | None:
        stmt = select(DeductionRate).where(
            DeductionRate.service_code == service_code,
            DeductionRate.fiscal_year == fiscal_year,
            DeductionRate.amount_from <= amount,
            or_(DeductionRate.amount_to.is_(None), DeductionRate.amount_to > amount),
        )
        return await self.session.scalar(stmt)

    def _filtered(self, f: RateFilters) -> Select:
        stmt = select(DeductionRate)
        if f.fiscal_year:
            stmt = stmt.where(DeductionRate.fiscal_year == f.fiscal_year)
        if f.service_code:
            stmt = stmt.where(DeductionRate.service_code == f.service_code)
        if f.search:
            pattern = f"%{f.search}%"
            stmt = stmt.where(
                or_(
                    DeductionRate.service_code.ilike(pattern),
                    DeductionRate.service_name.ilike(pattern),
                )
            )
        return stmt

    async def search(self, f: RateFilters) -> tuple[list[DeductionRate], int]:
        base = self._filtered(f)
        total = await self.session.scalar(
            select(func.count()).select_from(base.subquery())
        )
        stmt = (
            base.order_by(
                DeductionRate.fiscal_year.desc(),
                DeductionRate.service_code,
                DeductionRate.amount_from,
            )
            .offset((f.page - 1) * f.size)
            .limit(f.size)
        )
        items = (await self.session.scalars(stmt)).all()
        return list(items), total or 0

    async def is_used(self, rate_id: uuid.UUID) -> bool:
        stmt = select(exists().where(Payment.rate_id == rate_id))
        return bool(await self.session.scalar(stmt))
