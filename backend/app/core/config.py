from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    # App
    APP_NAME: str = "Levitax"
    APP_ENV: str = "development"
    DEBUG: bool = False
    CORS_ORIGINS: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    # Database
    DB_HOST: str = "localhost"
    DB_PORT: int = 5433
    DB_USER: str = "levitax"
    DB_PASSWORD: SecretStr
    DB_NAME: str = "levitax"
    DB_SCHEMA: str = "levitax"

    JWT_SECRET_KEY: SecretStr = Field(min_length=32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, gt=0)

    GEMINI_API_KEY: SecretStr
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    LLM_TIMEOUT_SECONDS: int = Field(default=30, gt=0)

    EMBEDDING_URL: str = "http://localhost:8080"
    EMBEDDING_DIM: int = Field(default=384, gt=0)
    EMBEDDING_TIMEOUT_SECONDS: int = Field(default=30, gt=0)

    RAG_TOP_K: int = Field(default=5, ge=1, le=20)
    RAG_MIN_SIMILARITY: float = Field(default=0.60, ge=0, le=1)

    MCP_API_KEY: SecretStr = Field(min_length=16)

    @property
    def DATABASE_URL(self) -> URL:
        return URL.create(
            drivername="postgresql+asyncpg",
            username=self.DB_USER,
            password=self.DB_PASSWORD.get_secret_value(),
            host=self.DB_HOST,
            port=self.DB_PORT,
            database=self.DB_NAME,
        )


@lru_cache
def get_setting() -> Settings:
    return Settings()
