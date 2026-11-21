from typing import Annotated

from fastapi import Depends

from app.db.session import SessionDep
from app.modules.dashboard.repositories import DashboardRepository
from app.modules.dashboard.services import DashboardService


def get_dashboard_repository(session: SessionDep) -> DashboardRepository:
    return DashboardRepository(session)


DashboardRepositoryDep = Annotated[
    DashboardRepository, Depends(get_dashboard_repository)
]


def get_dashboard_service(repo: DashboardRepositoryDep) -> DashboardService:
    return DashboardService(repo)


DashboardServiceDep = Annotated[DashboardService, Depends(get_dashboard_service)]
