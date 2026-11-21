from typing import Annotated

from fastapi import Depends

from app.db.session import SessionDep
from app.modules.deadlines.repositories import DeadlineRepository
from app.modules.deadlines.services import DeadlineService


def get_deadline_repository(session: SessionDep) -> DeadlineRepository:
    return DeadlineRepository(session)


DeadlineRepositoryDep = Annotated[DeadlineRepository, Depends(get_deadline_repository)]


def get_deadline_service(repo: DeadlineRepositoryDep) -> DeadlineService:
    return DeadlineService(repo)


DeadlineServiceDep = Annotated[DeadlineService, Depends(get_deadline_service)]
