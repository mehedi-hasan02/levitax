import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.modules.users.dependencies import AdminDep, get_current_user, require_admin
from app.modules.vendors.dependencies import VendorServiceDep
from app.modules.vendors.schemas import (
    VendorCreate,
    VendorFilters,
    VendorPage,
    VendorRead,
    VendorUpdate,
)

router = APIRouter(
    prefix="/vendors", tags=["vendors"], dependencies=[Depends(get_current_user)]
)


@router.get("", response_model=VendorPage)
async def list_vendors(
    filters: Annotated[VendorFilters, Query()], service: VendorServiceDep
):
    return await service.list(filters)


@router.get("/{vendor_id}", response_model=VendorRead)
async def get_vendor(vendor_id: uuid.UUID, service: VendorServiceDep):
    return await service.get(vendor_id)


@router.post("", response_model=VendorRead, status_code=status.HTTP_201_CREATED)
async def create_vendor(data: VendorCreate, admin: AdminDep, service: VendorServiceDep):
    return await service.create(data, admin)


@router.patch(
    "/{vendor_id}", response_model=VendorRead, dependencies=[Depends(require_admin)]
)
async def update_vendor(
    vendor_id: uuid.UUID, data: VendorUpdate, service: VendorServiceDep
):
    return await service.update(vendor_id, data)


@router.delete(
    "/{vendor_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
async def delete_vendor(vendor_id: uuid.UUID, service: VendorServiceDep) -> None:
    await service.delete(vendor_id)
