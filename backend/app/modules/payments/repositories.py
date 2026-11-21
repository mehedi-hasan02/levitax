import uuid

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.payments.models import Payment
from app.modules.payments.schemas import PaymentFilters


class PaymentRepository:

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def add(self, payment: Payment) -> Payment:
        self.session.add(payment)
        return await self.save(payment)

    async def save(self, payment: Payment) -> Payment:
        await self.session.flush()
        await self.session.refresh(payment)
        return payment

    async def delete(self, payment: Payment) -> None:
        await self.session.delete(payment)
        await self.session.flush()

    async def get_by_id(self, payment_id: uuid.UUID) -> Payment | None:
        return await self.session.get(Payment, payment_id)

    async def get_by_invoice(
        self, vendor_id: uuid.UUID, invoice_no: str
    ) -> Payment | None:
        stmt = select(Payment).where(
            Payment.vendor_id == vendor_id, Payment.invoice_no == invoice_no
        )
        return await self.session.scalar(stmt)

    async def count(self) -> int:
        return await self.session.scalar(select(func.count()).select_from(Payment)) or 0

    def _filtered(self, f: PaymentFilters) -> Select:
        stmt = select(Payment)
        if f.vendor_id:
            stmt = stmt.where(Payment.vendor_id == f.vendor_id)
        if f.fiscal_year:
            stmt = stmt.where(Payment.fiscal_year == f.fiscal_year)
        if f.date_from:
            stmt = stmt.where(Payment.payment_date >= f.date_from)
        if f.date_to:
            stmt = stmt.where(Payment.payment_date <= f.date_to)
        if f.deposit_status:
            stmt = stmt.where(Payment.deposit_status == f.deposit_status)
        return stmt

    async def search(self, f: PaymentFilters) -> tuple[list[Payment], int]:
        base = self._filtered(f)
        total = await self.session.scalar(
            select(func.count()).select_from(base.subquery())
        )
        stmt = (
            base.order_by(Payment.payment_date.desc(), Payment.id)
            .offset((f.page - 1) * f.size)
            .limit(f.size)
        )
        items = (await self.session.scalars(stmt)).all()
        return list(items), total or 0
