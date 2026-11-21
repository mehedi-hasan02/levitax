import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.modules.payments.dependencies import PaymentServiceDep
from app.modules.payments.schemas import (
    Breakdown,
    DepositRequest,
    PaymentCreate,
    PaymentFilters,
    PaymentPage,
    PaymentPreviewRequest,
    PaymentRead,
    PaymentUpdate,
)
from app.modules.users.dependencies import AdminDep, get_current_user, require_admin

router = APIRouter(
    prefix="/payments", tags=["payments"], dependencies=[Depends(get_current_user)]
)
admin_only = [Depends(require_admin)]


@router.get("", response_model=PaymentPage)
async def list_payments(
    filters: Annotated[PaymentFilters, Query()], service: PaymentServiceDep
):
    return await service.list(filters)


@router.post("/preview", response_model=Breakdown)
async def preview_payment(data: PaymentPreviewRequest, service: PaymentServiceDep):
    return await service.preview(data)


@router.post("", response_model=PaymentRead, status_code=status.HTTP_201_CREATED)
async def create_payment(
    data: PaymentCreate, admin: AdminDep, service: PaymentServiceDep
):
    return await service.create(data, admin)


@router.get("/{payment_id}", response_model=PaymentRead)
async def get_payment(payment_id: uuid.UUID, service: PaymentServiceDep):
    return await service.get(payment_id)


@router.patch("/{payment_id}", response_model=PaymentRead, dependencies=admin_only)
async def update_payment(
    payment_id: uuid.UUID, data: PaymentUpdate, service: PaymentServiceDep
):
    return await service.update(payment_id, data)


@router.delete(
    "/{payment_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=admin_only
)
async def delete_payment(payment_id: uuid.UUID, service: PaymentServiceDep) -> None:
    await service.delete(payment_id)


@router.post(
    "/{payment_id}/deposit", response_model=PaymentRead, dependencies=admin_only
)
async def deposit_payment(
    payment_id: uuid.UUID, data: DepositRequest, service: PaymentServiceDep
):
    return await service.deposit(payment_id, data)


@router.post(
    "/{payment_id}/certificate", response_model=PaymentRead, dependencies=admin_only
)
async def issue_certificate(payment_id: uuid.UUID, service: PaymentServiceDep):
    return await service.issue_certificate(payment_id)
