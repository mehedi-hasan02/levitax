from fastapi import FastAPI

from app.core.config import get_setting

app = FastAPI(title=get_setting().APP_NAME)


@app.get("/health")
def health_check():
    return {"status": "ok", "app": "Levitax Agent app"}
