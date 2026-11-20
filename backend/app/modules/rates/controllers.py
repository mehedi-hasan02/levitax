import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.modules.rates.dependencies import RateServiceDep
from app.modules.rates.schemas import (
    RateCreate,
    RateFilters,
    RatePage,
    RateRead,
    RateUpdate,
)
from app.modules.users.dependencies import AdminDep, get_current_user, require_admin

router = APIRouter(
    prefix="/rates", tags=["rates"], dependencies=[Depends(get_current_user)]
)


@router.get("", response_model=RatePage)
async def list_rates(filters: Annotated[RateFilters, Query()], service: RateServiceDep):
    return await service.list(filters)


@router.get("/{rate_id}", response_model=RateRead)
async def get_rate(rate_id: uuid.UUID, service: RateServiceDep):
    return await service.get(rate_id)


@router.post("", response_model=RateRead, status_code=status.HTTP_201_CREATED)
async def create_rate(data: RateCreate, admin: AdminDep, service: RateServiceDep):
    return await service.create(data, admin)


@router.patch(
    "/{rate_id}", response_model=RateRead, dependencies=[Depends(require_admin)]
)
async def update_rate(rate_id: uuid.UUID, data: RateUpdate, service: RateServiceDep):
    return await service.update(rate_id, data)


@router.delete(
    "/{rate_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
async def delete_rate(rate_id: uuid.UUID, service: RateServiceDep) -> None:
    await service.delete(rate_id)
