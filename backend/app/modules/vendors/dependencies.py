from typing import Annotated

from fastapi import Depends

from app.db.session import SessionDep
from app.modules.vendors.repositories import VendorRepository
from app.modules.vendors.services import VendorService


def get_vendor_repository(session: SessionDep) -> VendorRepository:
    return VendorRepository(session)


VendorRepositoryDep = Annotated[VendorRepository, Depends(get_vendor_repository)]


def get_vendor_service(repo: VendorRepositoryDep) -> VendorService:
    return VendorService(repo)


VendorServiceDep = Annotated[VendorService, Depends(get_vendor_service)]
