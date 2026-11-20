from typing import Annotated

from fastapi import Depends

from app.db.session import SessionDep
from app.modules.rates.repositories import RateRepository
from app.modules.rates.services import RateService


def get_rate_repository(session: SessionDep) -> RateRepository:
    return RateRepository(session)


RateRepositoryDep = Annotated[RateRepository, Depends(get_rate_repository)]


def get_rate_service(repo: RateRepositoryDep) -> RateService:
    return RateService(repo)


RateServiceDep = Annotated[RateService, Depends(get_rate_service)]
