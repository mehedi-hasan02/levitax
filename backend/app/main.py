from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.v1.router import api_router
from app.core.config import get_setting
from app.core.exceptions.handlers import register_exception_handlers
from app.mcp.http_app import build_mcp_app
from app.mcp.server import mcp

mcp_app = build_mcp_app()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    async with mcp.session_manager.run():
        yield


app = FastAPI(title=get_setting().APP_NAME, lifespan=lifespan)


register_exception_handlers(app)
app.include_router(api_router)
app.add_route("/mcp", mcp_app, methods=["GET", "POST", "DELETE"])
