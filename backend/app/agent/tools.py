import logging
import time
import uuid
from collections.abc import Awaitable, Callable
from datetime import date, timedelta
from decimal import Decimal
from typing import Any, Self

from pydantic import (
    BaseModel,
    Field,
    ValidationError,
    field_validator,
    model_validator,
)

from app.core.dates import month_bounds, today_in_dhaka
from app.core.exceptions.errors import AppError
from app.integrations.llm.base import ToolSpec
from app.modules.deadlines.models import DeadlineStatus, TaxType
from app.modules.deadlines.schemas import DeadlineFilters, DeadlineRead
from app.modules.deadlines.services import DeadlineService
from app.modules.knowledge.schemas import KnowledgeSearchRequest
from app.modules.knowledge.services import KnowledgeService
from app.modules.payments.calculator import CENT, fiscal_year_for
from app.modules.payments.schemas import (
    SERVICE_CODE_PATTERN,
    PaymentFilters,
    upper_code,
)
from app.modules.payments.services import PaymentService
from app.modules.rates.schemas import RateFilters, check_fiscal_year
from app.modules.rates.services import RateService
from app.modules.vendors.schemas import VendorFilters, VendorRead, blank_to_none
from app.modules.vendors.services import VendorService

logger = logging.getLogger("uvicorn.error")

MAX_CANDIDATES = 5
LIST_LIMIT = 50
RATE_FIELDS = {
    "service_code",
    "service_name",
    "amount_from",
    "amount_to",
    "tds_percent",
    "vds_percent",
    "tds_law_ref",
    "vds_law_ref",
}
VENDOR_FIELDS = {"name", "vendor_type", "tin", "bin", "is_active"}
YEAR_FIELDS = {"payments", "base_amount", "tds_amount", "vds_amount"}
OPEN_FIELDS = {"pending_payments", "pending_tds", "pending_vds", "certificates_due"}
MONTH_PATTERN = r"^\d{4}-(0[1-9]|1[0-2])$"
DEADLINE_FIELDS = {
    "title",
    "tax_type",
    "due_date",
    "period_label",
    "days_left",
    "law_reference",
}

CALCULATE_DEDUCTION = ToolSpec(
    name="calculate_deduction",
    description=(
        "Calculate the TDS and VDS to deduct from one vendor payment using the "
        "official rate table. Returns the fiscal year, rates, amounts, net payable "
        "and law references. Use it for every tax amount."
    ),
    parameters={
        "type": "object",
        "properties": {
            "vendor": {
                "type": "string",
                "description": "Vendor name or part of it, TIN, or vendor id.",
            },
            "service_code": {
                "type": "string",
                "description": "Service code such as CONSULTANCY or SUPPLY. "
                "Call search_rates first if you are not sure.",
            },
            "base_amount": {
                "type": "number",
                "description": "Payment amount before VAT, in BDT.",
            },
            "vat_amount": {
                "type": "number",
                "description": "VAT on the invoice in BDT. Leave out if not given.",
            },
            "payment_date": {
                "type": "string",
                "description": "Payment date as YYYY-MM-DD. Leave out for today.",
            },
        },
        "required": ["vendor", "service_code", "base_amount"],
    },
)

SEARCH_RATES = ToolSpec(
    name="search_rates",
    description=(
        "Search the TDS and VDS rate table. Returns service codes, slabs, rates and "
        "law references for one fiscal year. Use it to find the right service_code."
    ),
    parameters={
        "type": "object",
        "properties": {
            "keyword": {
                "type": "string",
                "description": "One word from the service, e.g. 'consultancy' or "
                "'rent'. Leave out to list all services.",
            },
            "fiscal_year": {
                "type": "string",
                "description": "Like 2026-27. Leave out for the current one.",
            },
        },
    },
)

UPCOMING_DEADLINES = ToolSpec(
    name="upcoming_deadlines",
    description=(
        "List open compliance deadlines due in the next N days, plus every open "
        "deadline that is already overdue."
    ),
    parameters={
        "type": "object",
        "properties": {
            "days": {
                "type": "integer",
                "description": "How many days ahead to look. Default 30.",
            },
            "tax_type": {
                "type": "string",
                "enum": [t.value for t in TaxType],
            },
        },
    },
)

GET_VENDOR_STATUS = ToolSpec(
    name="get_vendor_status",
    description=(
        "Show one vendor's compliance status: TIN and BIN on file, active or not, "
        "payment and tax totals for the current fiscal year, pending deposits and "
        "certificates still to issue."
    ),
    parameters={
        "type": "object",
        "properties": {
            "vendor": {
                "type": "string",
                "description": "Vendor name or part of it, TIN, BIN or vendor id.",
            },
        },
        "required": ["vendor"],
    },
)

PAYMENTS_SUMMARY = ToolSpec(
    name="payments_summary",
    description=(
        "Totals of payments, TDS and VDS for a month or a date range, split into "
        "pending and deposited, grouped by service and by vendor. Leave out all "
        "arguments for the current month."
    ),
    parameters={
        "type": "object",
        "properties": {
            "month": {
                "type": "string",
                "description": "Month as YYYY-MM, e.g. 2026-11.",
            },
            "date_from": {
                "type": "string",
                "description": "First day as YYYY-MM-DD. Use with date_to, not month.",
            },
            "date_to": {
                "type": "string",
                "description": "Last day as YYYY-MM-DD (included).",
            },
        },
    },
)

SEARCH_KNOWLEDGE = ToolSpec(
    name="search_knowledge",
    description=(
        "Search the Levitax knowledge base: summaries of the Income Tax Act 2023 "
        "withholding rules, the VAT and SD Act 2012 VDS rules, the Finance Act "
        "changes, how-to guides (Mushak-6.6, deposit by challan) and the Levitax FAQ. "
        "Returns matching passages with source and section, or NO_MATCH."
    ),
    parameters={
        "type": "object",
        "properties": {
            "query": {
                "type": "string",
                "description": "The question as a short English search query.",
            },
        },
        "required": ["query"],
    },
)


TOOL_SPECS = [
    CALCULATE_DEDUCTION,
    SEARCH_RATES,
    UPCOMING_DEADLINES,
    GET_VENDOR_STATUS,
    PAYMENTS_SUMMARY,
    SEARCH_KNOWLEDGE,
]


class CalculateDeductionArgs(BaseModel):
    vendor: str = Field(min_length=2, max_length=100)
    service_code: str = Field(pattern=SERVICE_CODE_PATTERN)
    base_amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    vat_amount: Decimal = Field(
        default=Decimal(0), ge=0, max_digits=14, decimal_places=2
    )
    payment_date: date | None = None

    _upper = field_validator("service_code", mode="before")(upper_code)

    @field_validator("base_amount", "vat_amount")
    @classmethod
    def two_decimals(cls, value: Decimal) -> Decimal:
        return value.quantize(CENT)


class SearchRatesArgs(BaseModel):
    keyword: str | None = Field(default=None, min_length=2, max_length=100)
    fiscal_year: str | None = None

    _blank = field_validator("keyword", "fiscal_year", mode="before")(blank_to_none)

    @field_validator("fiscal_year")
    @classmethod
    def valid_fiscal_year(cls, value: str | None) -> str | None:
        return check_fiscal_year(value) if value is not None else None


class UpcomingDeadlinesArgs(BaseModel):
    days: int = Field(default=30, ge=1, le=366)
    tax_type: TaxType | None = None


class VendorStatusArgs(BaseModel):
    vendor: str = Field(min_length=2, max_length=100)


class PaymentsSummaryArgs(BaseModel):
    month: str | None = Field(default=None, pattern=MONTH_PATTERN)
    date_from: date | None = None
    date_to: date | None = None

    _blank = field_validator("month", "date_from", "date_to", mode="before")(
        blank_to_none
    )

    @model_validator(mode="after")
    def one_period(self) -> Self:
        if self.month and (self.date_from or self.date_to):
            raise ValueError("Give either month or date_from and date_to, not both.")
        if (self.date_from is None) != (self.date_to is None):
            raise ValueError("Give both date_from and date_to.")
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("date_from must not be after date_to.")
        return self

    def period(self, today: date) -> tuple[date, date]:
        if self.date_from and self.date_to:
            return self.date_from, self.date_to
        day = date.fromisoformat(f"{self.month}-01") if self.month else today
        start, end = month_bounds(day)
        return start, end - timedelta(days=1)


class SearchKnowledgeArgs(BaseModel):
    query: str = Field(min_length=3, max_length=500)


class ToolError(Exception):
    def __init__(self, payload: dict[str, Any]) -> None:
        super().__init__(payload["error"])
        self.payload = payload


def as_uuid(text: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(text)
    except ValueError:
        return None


def deadline_summary(deadline: DeadlineRead) -> dict[str, Any]:
    return deadline.model_dump(mode="json", include=DEADLINE_FIELDS)


Handler = Callable[[dict[str, Any]], Awaitable[dict[str, Any]]]


class AgentTools:
    def __init__(
        self,
        vendors: VendorService,
        rates: RateService,
        payments: PaymentService,
        deadlines: DeadlineService,
        knowledge: KnowledgeService,
    ) -> None:
        self.vendors = vendors
        self.rates = rates
        self.payments = payments
        self.deadlines = deadlines
        self.knowledge = knowledge
        self.specs = TOOL_SPECS
        self.handlers: dict[str, Handler] = {
            CALCULATE_DEDUCTION.name: self.calculate_deduction,
            SEARCH_RATES.name: self.search_rates,
            UPCOMING_DEADLINES.name: self.upcoming_deadlines,
            GET_VENDOR_STATUS.name: self.get_vendor_status,
            PAYMENTS_SUMMARY.name: self.payments_summary,
            SEARCH_KNOWLEDGE.name: self.search_knowledge,
        }

    async def run(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        handler = self.handlers.get(name)
        if handler is None:
            return {"error": f"Unknown tool: {name}"}

        started = time.perf_counter()
        try:
            result = await handler(args)
        except ValidationError as exc:
            result = {
                "error": "Invalid arguments.",
                "details": [
                    {"field": ".".join(map(str, e["loc"])), "message": e["msg"]}
                    for e in exc.errors()
                ],
            }
        except ToolError as exc:
            result = exc.payload
        except AppError as exc:
            result = {"error": exc.message, "code": exc.code}

        status = "failed" if "error" in result else "ok"
        elapsed = (time.perf_counter() - started) * 1000
        logger.info("Tool %s %s in %.0f ms", name, status, elapsed)
        return result

    async def _find_vendor(self, ref: str) -> VendorRead:
        vendor_id = as_uuid(ref)
        if vendor_id is not None:
            return VendorRead.model_validate(await self.vendors.get(vendor_id))

        page = await self.vendors.list(
            VendorFilters(search=ref, is_active=None, size=MAX_CANDIDATES)
        )
        exact = [v for v in page.items if v.name.casefold() == ref.casefold()]
        matches = exact or page.items
        if len(matches) == 1:
            return matches[0]
        if not matches:
            raise ToolError({"error": f"No vendor matches '{ref}'."})
        raise ToolError(
            {
                "error": f"Several vendors match '{ref}'. Ask the user which one.",
                "candidates": [v.name for v in matches],
            }
        )

    async def calculate_deduction(self, raw: dict[str, Any]) -> dict[str, Any]:
        args = CalculateDeductionArgs.model_validate(raw)
        vendor = await self._find_vendor(args.vendor)
        breakdown = await self.payments.quote(
            vendor.id,
            args.service_code,
            args.base_amount,
            args.vat_amount,
            args.payment_date or today_in_dhaka(),
        )
        return breakdown.model_dump(mode="json", exclude={"vendor_id", "rate_id"})

    async def _rates_for(
        self, fiscal_year: str, keyword: str | None
    ) -> list[dict[str, Any]]:
        page = await self.rates.list(
            RateFilters(search=keyword, fiscal_year=fiscal_year, size=LIST_LIMIT)
        )
        return [r.model_dump(mode="json", include=RATE_FIELDS) for r in page.items]

    async def search_rates(self, raw: dict[str, Any]) -> dict[str, Any]:
        args = SearchRatesArgs.model_validate(raw)
        fiscal_year = args.fiscal_year or fiscal_year_for(today_in_dhaka())
        result: dict[str, Any] = {"fiscal_year": fiscal_year}

        rates = await self._rates_for(fiscal_year, args.keyword)
        if args.keyword and not rates:
            rates = await self._rates_for(fiscal_year, None)
            result["note"] = (
                f"No service matches '{args.keyword}'. These are all services for "
                f"{fiscal_year}. Do not guess: if none clearly fits, ask the user."
            )
        result["rates"] = rates
        return result

    async def upcoming_deadlines(self, raw: dict[str, Any]) -> dict[str, Any]:
        args = UpcomingDeadlinesArgs.model_validate(raw)
        upcoming = await self.deadlines.list(
            DeadlineFilters(
                upcoming_days=args.days,
                tax_type=args.tax_type,
                status=DeadlineStatus.OPEN,
                size=LIST_LIMIT,
            )
        )
        overdue = await self.deadlines.list(
            DeadlineFilters(overdue_only=True, tax_type=args.tax_type, size=LIST_LIMIT)
        )
        return {
            "today": today_in_dhaka().isoformat(),
            "upcoming": [deadline_summary(d) for d in upcoming.items],
            "overdue": [deadline_summary(d) for d in overdue.items],
        }

    async def get_vendor_status(self, raw: dict[str, Any]) -> dict[str, Any]:
        args = VendorStatusArgs.model_validate(raw)
        vendor = await self._find_vendor(args.vendor)
        fiscal_year = fiscal_year_for(today_in_dhaka())
        this_year = await self.payments.totals(
            PaymentFilters(vendor_id=vendor.id, fiscal_year=fiscal_year)
        )
        all_years = await self.payments.totals(PaymentFilters(vendor_id=vendor.id))
        return {
            "vendor": vendor.model_dump(mode="json", include=VENDOR_FIELDS),
            "missing_ids": [
                label
                for label, value in (("TIN", vendor.tin), ("BIN", vendor.bin))
                if not value
            ],
            "fiscal_year": fiscal_year,
            "this_fiscal_year": this_year.model_dump(mode="json", include=YEAR_FIELDS),
            "open_items_all_years": all_years.model_dump(
                mode="json", include=OPEN_FIELDS
            ),
        }

    async def payments_summary(self, raw: dict[str, Any]) -> dict[str, Any]:
        args = PaymentsSummaryArgs.model_validate(raw)
        date_from, date_to = args.period(today_in_dhaka())
        filters = PaymentFilters(date_from=date_from, date_to=date_to)
        totals = await self.payments.totals(filters)
        by_service = await self.payments.totals_by_service(filters)
        by_vendor = await self.payments.totals_by_vendor(filters, LIST_LIMIT)
        return {
            "date_from": date_from.isoformat(),
            "date_to": date_to.isoformat(),
            "totals": totals.model_dump(mode="json"),
            "by_service": [s.model_dump(mode="json") for s in by_service],
            "by_vendor": [v.model_dump(mode="json") for v in by_vendor],
        }

    async def search_knowledge(self, raw: dict[str, Any]) -> dict[str, Any]:
        args = SearchKnowledgeArgs.model_validate(raw)
        found = await self.knowledge.search(KnowledgeSearchRequest(query=args.query))
        if not found.results:
            return {"result": "NO_MATCH", "query": args.query}
        return {"chunks": [hit.model_dump() for hit in found.results]}
