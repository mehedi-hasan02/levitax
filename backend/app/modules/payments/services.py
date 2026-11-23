import uuid
from collections.abc import Sequence
from datetime import date
from decimal import Decimal

from app.core.exceptions.errors import (
    BusinessRuleError,
    ConflictError,
    NotFoundError,
)
from app.modules.payments.calculator import calculate_deduction, fiscal_year_for
from app.modules.payments.models import DepositStatus, Payment
from app.modules.payments.repositories import PaymentRepository
from app.modules.payments.schemas import (
    Breakdown,
    DepositRequest,
    PaymentCreate,
    PaymentFilters,
    PaymentPage,
    PaymentPreviewRequest,
    PaymentRead,
    PaymentTotals,
    PaymentUpdate,
    ServiceTotals,
    VendorTotals,
)
from app.modules.rates.repositories import RateRepository
from app.modules.users.models import User
from app.modules.vendors.repositories import VendorRepository


class PaymentService:
    def __init__(
        self,
        repo: PaymentRepository,
        vendors: VendorRepository,
        rates: RateRepository,
    ) -> None:
        self.repo = repo
        self.vendors = vendors
        self.rates = rates

    async def quote(
        self,
        vendor_id: uuid.UUID,
        service_code: str,
        base_amount: Decimal,
        vat_amount: Decimal,
        payment_date: date,
    ) -> Breakdown:
        vendor = await self.vendors.get_by_id(vendor_id)
        if vendor is None:
            raise NotFoundError("Vendor", vendor_id)
        if not vendor.is_active:
            raise BusinessRuleError("This vendor is inactive.", code="VENDOR_INACTIVE")

        fiscal_year = fiscal_year_for(payment_date)
        rate = await self.rates.find_for_amount(service_code, fiscal_year, base_amount)
        if rate is None:
            raise BusinessRuleError(
                f"No {service_code} rate is configured for {fiscal_year} "
                f"covering {base_amount}. An admin must add it.",
                code="NO_RATE_CONFIGURED",
            )

        result = calculate_deduction(
            base_amount, vat_amount, rate.tds_percent, rate.vds_percent
        )
        return Breakdown(
            vendor_id=vendor.id,
            vendor_name=vendor.name,
            service_code=rate.service_code,
            service_name=rate.service_name,
            fiscal_year=fiscal_year,
            rate_id=rate.id,
            base_amount=base_amount,
            vat_amount=vat_amount,
            tds_percent=rate.tds_percent,
            vds_percent=rate.vds_percent,
            tds_amount=result.tds_amount,
            vds_amount=result.vds_amount,
            net_payable=result.net_payable,
            tds_law_ref=rate.tds_law_ref,
            vds_law_ref=rate.vds_law_ref,
        )

    async def preview(self, data: PaymentPreviewRequest) -> Breakdown:
        return await self.quote(
            data.vendor_id,
            data.service_code,
            data.base_amount,
            data.vat_amount,
            data.payment_date,
        )

    @staticmethod
    def _apply(payment: Payment, b: Breakdown, payment_date: date) -> None:
        payment.rate_id = b.rate_id
        payment.payment_date = payment_date
        payment.fiscal_year = b.fiscal_year
        payment.base_amount = b.base_amount
        payment.vat_amount = b.vat_amount
        payment.tds_percent_applied = b.tds_percent
        payment.vds_percent_applied = b.vds_percent
        payment.tds_amount = b.tds_amount
        payment.vds_amount = b.vds_amount
        payment.net_payable = b.net_payable

    async def _check_invoice_free(
        self, vendor_id: uuid.UUID, invoice_no: str, current_id: uuid.UUID | None = None
    ) -> None:
        other = await self.repo.get_by_invoice(vendor_id, invoice_no)
        if other and other.id != current_id:
            raise ConflictError(
                f"Invoice {invoice_no} is already recorded for this vendor.",
                code="DUPLICATE_INVOICE",
            )

    async def get(self, payment_id: uuid.UUID) -> Payment:
        payment = await self.repo.get_by_id(payment_id)
        if payment is None:
            raise NotFoundError("Payment", payment_id)
        return payment

    async def list(self, filters: PaymentFilters) -> PaymentPage:
        items, total = await self.repo.search(filters)
        return PaymentPage(
            items=[PaymentRead.model_validate(p) for p in items],
            total=total,
            page=filters.page,
            size=filters.size,
        )

    async def totals(self, filters: PaymentFilters) -> PaymentTotals:
        return PaymentTotals.model_validate(await self.repo.totals(filters))

    async def totals_by_service(
        self, filters: PaymentFilters
    ) -> Sequence[ServiceTotals]:
        rows = await self.repo.totals_by_service(filters)
        return [ServiceTotals.model_validate(row) for row in rows]

    async def totals_by_vendor(
        self, filters: PaymentFilters, limit: int
    ) -> Sequence[VendorTotals]:
        rows = await self.repo.totals_by_vendor(filters, limit)
        return [VendorTotals.model_validate(row) for row in rows]

    async def create(self, data: PaymentCreate, user: User) -> Payment:
        await self._check_invoice_free(data.vendor_id, data.invoice_no)
        breakdown = await self.preview(data)
        payment = Payment(
            vendor_id=data.vendor_id,
            invoice_no=data.invoice_no,
            description=data.description,
            created_by=user.id,
        )
        self._apply(payment, breakdown, data.payment_date)
        return await self.repo.add(payment)

    def _ensure_pending(self, payment: Payment) -> None:
        if payment.is_locked:
            raise ConflictError(
                "This payment is deposited, so its amounts are locked.",
                code="PAYMENT_LOCKED",
            )

    async def update(self, payment_id: uuid.UUID, data: PaymentUpdate) -> Payment:
        payment = await self.get(payment_id)
        self._ensure_pending(payment)
        changes = data.model_dump(exclude_unset=True)

        if "invoice_no" in changes:
            await self._check_invoice_free(
                payment.vendor_id, changes["invoice_no"], payment.id
            )
            payment.invoice_no = changes["invoice_no"]
        if "description" in changes:
            payment.description = changes["description"]

        payment_date = changes.get("payment_date", payment.payment_date)
        breakdown = await self.quote(
            payment.vendor_id,
            changes.get("service_code", payment.service_code),
            changes.get("base_amount", payment.base_amount),
            changes.get("vat_amount", payment.vat_amount),
            payment_date,
        )
        self._apply(payment, breakdown, payment_date)
        return await self.repo.save(payment)

    async def delete(self, payment_id: uuid.UUID) -> None:
        payment = await self.get(payment_id)
        self._ensure_pending(payment)
        await self.repo.delete(payment)

    async def deposit(self, payment_id: uuid.UUID, data: DepositRequest) -> Payment:
        payment = await self.get(payment_id)
        if payment.is_locked:
            raise ConflictError(
                "This payment is already deposited.", code="ALREADY_DEPOSITED"
            )
        if payment.tds_amount > 0 and not data.tds_challan_no:
            raise BusinessRuleError(
                "A TDS challan number is required.", code="CHALLAN_REQUIRED"
            )
        if payment.vds_amount > 0 and not data.vds_challan_no:
            raise BusinessRuleError(
                "A VDS challan number is required.", code="CHALLAN_REQUIRED"
            )
        payment.deposit_status = DepositStatus.DEPOSITED
        payment.tds_challan_no = data.tds_challan_no
        payment.vds_challan_no = data.vds_challan_no
        payment.deposited_on = data.deposited_on
        return await self.repo.save(payment)

    async def issue_certificate(self, payment_id: uuid.UUID) -> Payment:
        payment = await self.get(payment_id)
        if not payment.is_locked:
            raise ConflictError(
                "Deposit the payment before issuing a certificate.",
                code="NOT_DEPOSITED",
            )
        if payment.certificate_issued:
            raise ConflictError(
                "The certificate is already issued.",
                code="CERTIFICATE_ALREADY_ISSUED",
            )
        payment.certificate_issued = True
        return await self.repo.save(payment)
