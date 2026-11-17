from fastapi import FastAPI

from app.core.config import get_setting
from app.api.v1.router import api_router

app = FastAPI(title=get_setting().APP_NAME)
app.include_router(api_router)


@app.get("/health")
def health_check():
    return {"status": "ok", "app": "Levitax Agent app"}
