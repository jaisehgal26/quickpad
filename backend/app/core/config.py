from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    app_name: str = "QuickPad"
    database_url: str
    redis_url: str
    jwt_secret: str
    management_token_pepper: str
    cors_origins: str = "http://localhost:3000"
    frontend_url: str = "http://localhost:3000"
    access_token_expire_minutes: int = 60
    password_attempt_limit: int = 5
    password_attempt_window_seconds: int = 900
    version_retention_limit: int = 50
    max_note_size_bytes: int = 1_048_576
    max_title_length: int = 200
    yjs_compaction_threshold: int = 100
    burn_grace_period_seconds: int = 30

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Support Neon/Heroku-style postgres:// URLs with async SQLAlchemy."""
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+asyncpg://", 1)
        if value.startswith("postgresql://") and "+asyncpg" not in value:
            return value.replace("postgresql://", "postgresql+asyncpg://", 1)
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def database_requires_ssl(self) -> bool:
        url = self.database_url.lower()
        return (
            "neon.tech" in url
            or "sslmode=require" in url
            or "ssl=require" in url
            or self.is_production
        )


settings = Settings()
