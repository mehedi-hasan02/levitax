from typing import Annotated

from fastapi import Depends

from app.db.session import SessionDep
from app.modules.payments.repositories import PaymentRepository
from app.modules.payments.services import PaymentService
from app.modules.rates.dependencies import RateRepositoryDep
from app.modules.vendors.dependencies import VendorRepositoryDep


def get_payment_repository(session: SessionDep) -> PaymentRepository:
    return PaymentRepository(session)


PaymentRepositoryDep = Annotated[PaymentRepository, Depends(get_payment_repository)]


def get_payment_service(
    repo: PaymentRepositoryDep,
    vendors: VendorRepositoryDep,
    rates: RateRepositoryDep,
) -> PaymentService:
    return PaymentService(repo, vendors, rates)


PaymentServiceDep = Annotated[PaymentService, Depends(get_payment_service)]
