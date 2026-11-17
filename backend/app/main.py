from fastapi import FastAPI

app = FastAPI(title="Levitax Agent API")


@app.get("/health")
def health_check():
    return {"status": "ok", "app": "Levitax Agent app"}
