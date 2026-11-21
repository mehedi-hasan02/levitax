from datetime import date
from decimal import Decimal

from pydantic import BaseModel

from app.modules.deadlines.schemas import DeadlineRead


class MonthTotals(BaseModel):
    month: str
    payments: int
    tds: Decimal
    vds: Decimal


class PendingDeposits(BaseModel):
    count: int
    tds: Decimal
    vds: Decimal
    total: Decimal


class VendorGaps(BaseModel):
    missing_tin: int
    missing_bin: int


class DeadlineAlerts(BaseModel):
    overdue: int
    next: list[DeadlineRead]


class DashboardSummary(BaseModel):
    as_of: date
    this_month: MonthTotals
    pending_deposits: PendingDeposits
    vendors: VendorGaps
    certificates_to_issue: int
    deadlines: DeadlineAlerts
