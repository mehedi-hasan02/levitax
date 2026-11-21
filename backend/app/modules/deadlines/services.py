import uuid
from datetime import date

from app.core.dates import today_in_dhaka, utc_now
from app.core.exceptions.errors import ConflictError, NotFoundError
from app.modules.deadlines.models import ComplianceDeadline, DeadlineStatus
from app.modules.deadlines.repositories import DeadlineRepository
from app.modules.deadlines.schemas import (
    DeadlineCreate,
    DeadlineFilters,
    DeadlinePage,
    DeadlineRead,
    DeadlineUpdate,
)


class DeadlineService:
    def __init__(self, repo: DeadlineRepository) -> None:
        self.repo = repo

    async def _check_unique(
        self, title: str, due_date: date, current_id: uuid.UUID | None = None
    ) -> None:
        other = await self.repo.get_by_title_and_date(title, due_date)
        if other and other.id != current_id:
            raise ConflictError(
                "A deadline with this title and due date already exists.",
                code="DEADLINE_EXISTS",
            )

    async def get(self, deadline_id: uuid.UUID) -> ComplianceDeadline:
        deadline = await self.repo.get_by_id(deadline_id)
        if deadline is None:
            raise NotFoundError("Deadline", deadline_id)
        return deadline

    async def list(self, filters: DeadlineFilters) -> DeadlinePage:
        items, total = await self.repo.search(filters, today_in_dhaka())
        return DeadlinePage(
            items=[DeadlineRead.model_validate(d) for d in items],
            total=total,
            page=filters.page,
            size=filters.size,
        )

    async def create(self, data: DeadlineCreate) -> ComplianceDeadline:
        await self._check_unique(data.title, data.due_date)
        return await self.repo.add(ComplianceDeadline(**data.model_dump()))

    async def update(
        self, deadline_id: uuid.UUID, data: DeadlineUpdate
    ) -> ComplianceDeadline:
        deadline = await self.get(deadline_id)
        changes = data.model_dump(exclude_unset=True)

        if "title" in changes or "due_date" in changes:
            await self._check_unique(
                changes.get("title", deadline.title),
                changes.get("due_date", deadline.due_date),
                deadline.id,
            )

        new_status = changes.pop("status", None)
        if new_status is not None and new_status != deadline.status:
            deadline.status = new_status
            deadline.completed_at = (
                utc_now() if new_status == DeadlineStatus.DONE else None
            )

        for field, value in changes.items():
            setattr(deadline, field, value)
        return await self.repo.save(deadline)

    async def delete(self, deadline_id: uuid.UUID) -> None:
        deadline = await self.get(deadline_id)
        await self.repo.delete(deadline)
