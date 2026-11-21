from app.core.dates import month_bounds, today_in_dhaka
from app.modules.dashboard.repositories import DashboardRepository
from app.modules.dashboard.schemas import (
    DashboardSummary,
    DeadlineAlerts,
    MonthTotals,
    PendingDeposits,
    VendorGaps,
)
from app.modules.deadlines.schemas import DeadlineRead

NEXT_DEADLINES_LIMIT = 5


class DashboardService:
    def __init__(self, repo: DashboardRepository) -> None:
        self.repo = repo

    async def summary(self) -> DashboardSummary:
        today = today_in_dhaka()
        start, end = month_bounds(today)

        month_count, month_tds, month_vds = await self.repo.month_totals(start, end)
        pending_count, pending_tds, pending_vds = await self.repo.pending_deposits()
        missing_tin, missing_bin = await self.repo.vendor_gaps()
        certificates = await self.repo.certificates_to_issue()
        overdue = await self.repo.overdue_deadlines(today)
        upcoming = await self.repo.next_deadlines(today, NEXT_DEADLINES_LIMIT)

        return DashboardSummary(
            as_of=today,
            this_month=MonthTotals(
                month=f"{start:%Y-%m}",
                payments=month_count,
                tds=month_tds,
                vds=month_vds,
            ),
            pending_deposits=PendingDeposits(
                count=pending_count,
                tds=pending_tds,
                vds=pending_vds,
                total=pending_tds + pending_vds,
            ),
            vendors=VendorGaps(missing_tin=missing_tin, missing_bin=missing_bin),
            certificates_to_issue=certificates,
            deadlines=DeadlineAlerts(
                overdue=overdue,
                next=[DeadlineRead.model_validate(d) for d in upcoming],
            ),
        )
