import json
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from mcp import MCPError
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp_types import INVALID_PARAMS

from app.agent.tools import MONTH_PATTERN, AgentTools
from app.db.session import SessionLocal
from app.integrations.embeddings.dependencies import get_embedder
from app.modules.deadlines.repositories import DeadlineRepository
from app.modules.deadlines.services import DeadlineService
from app.modules.knowledge.repositories import KnowledgeRepository
from app.modules.knowledge.services import KnowledgeService
from app.modules.payments.repositories import PaymentRepository
from app.modules.payments.services import PaymentService
from app.modules.rates.repositories import RateRepository
from app.modules.rates.services import RateService
from app.modules.vendors.repositories import VendorRepository
from app.modules.vendors.services import VendorService

mcp = MCPServer(
    name="Levitax",
    instructions=(
        "Levitax tracks withholding tax (TDS) and VAT deducted at source (VDS) for "
        "a company in Bangladesh. Use the tools for every number; never calculate "
        "tax yourself. All tools are read-only."
    ),
)


@asynccontextmanager
async def open_tools() -> AsyncIterator[AgentTools]:
    async with SessionLocal() as session:
        vendor_repo = VendorRepository(session)
        rate_repo = RateRepository(session)
        yield AgentTools(
            VendorService(vendor_repo),
            RateService(rate_repo),
            PaymentService(PaymentRepository(session), vendor_repo, rate_repo),
            DeadlineService(DeadlineRepository(session)),
            KnowledgeService(KnowledgeRepository(session), get_embedder()),
        )


async def run_tool(name: str, args: dict[str, Any]) -> dict[str, Any]:
    given = {key: value for key, value in args.items() if value is not None}
    async with open_tools() as tools:
        result = await tools.run(name, given)
    if "error" in result:
        raise ToolError(json.dumps(result))
    return result


@mcp.tool()
async def calculate_deduction(
    vendor: str,
    service_code: str,
    base_amount: float,
    vat_amount: float | None = None,
    payment_date: str | None = None,
) -> dict[str, Any]:
    return await run_tool(
        "calculate_deduction",
        {
            "vendor": vendor,
            "service_code": service_code,
            "base_amount": base_amount,
            "vat_amount": vat_amount,
            "payment_date": payment_date,
        },
    )


@mcp.tool()
async def get_vendor_status(vendor: str) -> dict[str, Any]:
    return await run_tool("get_vendor_status", {"vendor": vendor})


@mcp.tool()
async def upcoming_deadlines(
    days: int = 30, tax_type: str | None = None
) -> dict[str, Any]:
    return await run_tool("upcoming_deadlines", {"days": days, "tax_type": tax_type})


@mcp.tool()
async def payments_summary(
    month: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
) -> dict[str, Any]:

    return await run_tool(
        "payments_summary",
        {"month": month, "date_from": date_from, "date_to": date_to},
    )


@mcp.resource(
    "levitax://rates/current",
    name="current_rates",
    description="TDS and VDS rate table for the current fiscal year.",
    mime_type="application/json",
)
async def current_rates() -> str:
    async with open_tools() as tools:
        result = await tools.run("search_rates", {})
    return json.dumps(result, indent=2)


@mcp.prompt()
def monthly_compliance_review(month: str) -> str:
    if not re.fullmatch(MONTH_PATTERN, month):
        raise MCPError(code=INVALID_PARAMS, message="month must look like 2026-11.")
    return f"""Prepare a TDS and VDS compliance review for {month}.

1. Call payments_summary with month="{month}". Report total payments, TDS and VDS,
   and how much is still pending deposit.
2. For each vendor in by_vendor that has pending amounts, call get_vendor_status.
   List vendors with a missing TIN or BIN and certificates still to issue.
3. Call upcoming_deadlines with days=30. List overdue deadlines first, then the
   next ones due.
4. Write a short report with three headings: Summary, Problems, Next actions.
   Use only numbers returned by the tools. Write amounts in BDT with two decimals.
"""
