import uuid
from datetime import date, timedelta

from sqlalchemy import Select, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.deadlines.models import ComplianceDeadline, DeadlineStatus
from app.modules.deadlines.schemas import DeadlineFilters


class DeadlineRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def add(self, deadline: ComplianceDeadline) -> ComplianceDeadline:
        self.session.add(deadline)
        return await self.save(deadline)

    async def save(self, deadline: ComplianceDeadline) -> ComplianceDeadline:
        await self.session.flush()
        await self.session.refresh(deadline)
        return deadline

    async def delete(self, deadline: ComplianceDeadline) -> None:
        await self.session.delete(deadline)
        await self.session.flush()

    async def get_by_id(self, deadline_id: uuid.UUID) -> ComplianceDeadline | None:
        return await self.session.get(ComplianceDeadline, deadline_id)

    async def get_by_title_and_date(
        self, title: str, due_date: date
    ) -> ComplianceDeadline | None:
        stmt = select(ComplianceDeadline).where(
            ComplianceDeadline.title == title, ComplianceDeadline.due_date == due_date
        )
        return await self.session.scalar(stmt)

    def _filtered(self, f: DeadlineFilters, today: date) -> Select:
        stmt = select(ComplianceDeadline)
        if f.search:
            pattern = f"%{f.search}%"
            stmt = stmt.where(
                or_(
                    ComplianceDeadline.title.ilike(pattern),
                    ComplianceDeadline.law_reference.ilike(pattern),
                )
            )
        if f.upcoming_days is not None:
            last_day = today + timedelta(days=f.upcoming_days)
            stmt = stmt.where(ComplianceDeadline.due_date.between(today, last_day))
        if f.tax_type:
            stmt = stmt.where(ComplianceDeadline.tax_type == f.tax_type)
        if f.status:
            stmt = stmt.where(ComplianceDeadline.status == f.status)
        if f.fiscal_year:
            stmt = stmt.where(ComplianceDeadline.fiscal_year == f.fiscal_year)
        if f.overdue_only:
            stmt = stmt.where(
                ComplianceDeadline.status == DeadlineStatus.OPEN,
                ComplianceDeadline.due_date < today,
            )
        return stmt

    async def search(
        self, f: DeadlineFilters, today: date
    ) -> tuple[list[ComplianceDeadline], int]:
        base = self._filtered(f, today)
        total = await self.session.scalar(
            select(func.count()).select_from(base.subquery())
        )
        stmt = (
            base.order_by(ComplianceDeadline.due_date, ComplianceDeadline.title)
            .offset((f.page - 1) * f.size)
            .limit(f.size)
        )
        items = (await self.session.scalars(stmt)).all()
        return list(items), total or 0
