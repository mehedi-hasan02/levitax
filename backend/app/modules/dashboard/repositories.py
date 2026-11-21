from datetime import date
from decimal import Decimal

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.deadlines.models import ComplianceDeadline, DeadlineStatus
from app.modules.payments.models import DepositStatus, Payment
from app.modules.vendors.models import Vendor


def total(column: ColumnElement) -> ColumnElement:
    return func.coalesce(func.sum(column), 0)


class DashboardRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def month_totals(
        self, start: date, end: date
    ) -> tuple[int, Decimal, Decimal]:
        stmt = select(
            func.count(), total(Payment.tds_amount), total(Payment.vds_amount)
        ).where(Payment.payment_date >= start, Payment.payment_date < end)
        count, tds, vds = (await self.session.execute(stmt)).one()
        return count, tds, vds

    async def pending_deposits(self) -> tuple[int, Decimal, Decimal]:
        stmt = select(
            func.count(), total(Payment.tds_amount), total(Payment.vds_amount)
        ).where(Payment.deposit_status == DepositStatus.PENDING)
        count, tds, vds = (await self.session.execute(stmt)).one()
        return count, tds, vds

    async def certificates_to_issue(self) -> int:
        stmt = select(func.count()).where(
            Payment.deposit_status == DepositStatus.DEPOSITED,
            Payment.certificate_issued.is_(False),
        )
        return await self.session.scalar(stmt) or 0

    async def vendor_gaps(self) -> tuple[int, int]:
        stmt = select(
            func.count().filter(Vendor.tin.is_(None)),
            func.count().filter(Vendor.bin.is_(None)),
        ).where(Vendor.is_active.is_(True))
        missing_tin, missing_bin = (await self.session.execute(stmt)).one()
        return missing_tin, missing_bin

    async def overdue_deadlines(self, today: date) -> int:
        stmt = select(func.count()).where(
            ComplianceDeadline.status == DeadlineStatus.OPEN,
            ComplianceDeadline.due_date < today,
        )
        return await self.session.scalar(stmt) or 0

    async def next_deadlines(self, today: date, limit: int) -> list[ComplianceDeadline]:
        stmt = (
            select(ComplianceDeadline)
            .where(
                ComplianceDeadline.status == DeadlineStatus.OPEN,
                ComplianceDeadline.due_date >= today,
            )
            .order_by(ComplianceDeadline.due_date, ComplianceDeadline.title)
            .limit(limit)
        )
        return list((await self.session.scalars(stmt)).all())
