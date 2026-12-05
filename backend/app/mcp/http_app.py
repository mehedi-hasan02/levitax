import secrets

from mcp.server.transport_security import TransportSecuritySettings
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from app.core.config import get_setting
from app.mcp.server import mcp

API_KEY_HEADER = b"x-api-key"


class ApiKeyMiddleware:
    def __init__(self, app: ASGIApp, api_key: str) -> None:
        self.app = app
        self.api_key = api_key.encode()

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            given = dict(scope["headers"]).get(API_KEY_HEADER, b"")
            if not secrets.compare_digest(given, self.api_key):
                response = JSONResponse(
                    {
                        "error": {
                            "code": "INVALID_API_KEY",
                            "message": "Missing or invalid X-API-Key header.",
                        }
                    },
                    status_code=401,
                )
                await response(scope, receive, send)
                return
        await self.app(scope, receive, send)


def build_mcp_app() -> ASGIApp:
    app = mcp.streamable_http_app(
        streamable_http_path="/mcp",
        stateless_http=True,
        json_response=True,
        transport_security=TransportSecuritySettings(
            enable_dns_rebinding_protection=False
        ),
    )
    api_key = get_setting().MCP_API_KEY.get_secret_value()
    return ApiKeyMiddleware(app, api_key)
