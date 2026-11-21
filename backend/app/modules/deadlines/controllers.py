import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.modules.deadlines.dependencies import DeadlineServiceDep
from app.modules.deadlines.schemas import (
    DeadlineCreate,
    DeadlineFilters,
    DeadlinePage,
    DeadlineRead,
    DeadlineUpdate,
)
from app.modules.users.dependencies import get_current_user, require_admin

router = APIRouter(
    prefix="/deadlines", tags=["deadlines"], dependencies=[Depends(get_current_user)]
)
admin_only = [Depends(require_admin)]


@router.get("", response_model=DeadlinePage)
async def list_deadlines(
    filters: Annotated[DeadlineFilters, Query()], service: DeadlineServiceDep
):
    return await service.list(filters)


@router.get("/{deadline_id}", response_model=DeadlineRead)
async def get_deadline(deadline_id: uuid.UUID, service: DeadlineServiceDep):
    return await service.get(deadline_id)


@router.post(
    "",
    response_model=DeadlineRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=admin_only,
)
async def create_deadline(data: DeadlineCreate, service: DeadlineServiceDep):
    return await service.create(data)


@router.patch("/{deadline_id}", response_model=DeadlineRead, dependencies=admin_only)
async def update_deadline(
    deadline_id: uuid.UUID, data: DeadlineUpdate, service: DeadlineServiceDep
):
    return await service.update(deadline_id, data)


@router.delete(
    "/{deadline_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=admin_only,
)
async def delete_deadline(deadline_id: uuid.UUID, service: DeadlineServiceDep) -> None:
    await service.delete(deadline_id)
