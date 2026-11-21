from fastapi import APIRouter, Depends

from app.modules.dashboard.dependencies import DashboardServiceDep
from app.modules.dashboard.schemas import DashboardSummary
from app.modules.users.dependencies import get_current_user

router = APIRouter(
    prefix="/dashboard", tags=["dashboard"], dependencies=[Depends(get_current_user)]
)


@router.get("/summary", response_model=DashboardSummary)
async def get_summary(service: DashboardServiceDep):
    return await service.summary()
