from fastapi import APIRouter

from app.api.v1.health import router as health_router
from app.modules.chat.controllers import router as chat_router
from app.modules.dashboard.controllers import router as dashboard_router
from app.modules.deadlines.controllers import router as deadlines_router
from app.modules.knowledge.controllers import router as knowledge_router
from app.modules.payments.controllers import router as payments_router
from app.modules.rates.controllers import router as rates_router
from app.modules.users.controllers import router as auth_router
from app.modules.users.controllers import users_router
from app.modules.vendors.controllers import router as vendors_router

api_router = APIRouter(prefix="/api/v1")


api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(vendors_router)
api_router.include_router(rates_router)
api_router.include_router(payments_router)
api_router.include_router(deadlines_router)
api_router.include_router(dashboard_router)
api_router.include_router(users_router)
api_router.include_router(chat_router)
api_router.include_router(knowledge_router)
