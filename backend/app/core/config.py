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
    POSTGRES_USER: str = "levitax"
    POSTGRES_PASSWORD: SecretStr
    POSTGRES_DB: str = "levitax"
    DB_SCHEMA: str = "levitax"

    @property
    def DATABASE_URL(self) -> URL:
        return URL.create(
            drivername="postgresql+asyncpg",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD.get_secret_value(),
            host=self.DB_HOST,
            port=self.DB_PORT,
            database=self.POSTGRES_DB,
        )


@lru_cache
def get_setting() -> Settings:
    return Settings()
