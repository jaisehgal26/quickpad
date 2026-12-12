from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# libpq query params that asyncpg does not accept in the URL
_ASYNCPG_STRIP_QUERY_PARAMS = frozenset({"sslmode", "ssl", "channel_binding"})


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    app_name: str = "QuickPad"
    database_url: str
    redis_url: str
    jwt_secret: str
    cors_origins: str = "http://localhost:3000"
    # Preview deployments of this project only. Was any *.vercel.app, which let every
    # Vercel site on the internet call this API from a browser.
    cors_origin_regex: str = r"https://quickpad-[a-z0-9-]+-jai-sehgals-projects\.vercel\.app"
    frontend_url: str = "http://localhost:3000"
    access_token_expire_minutes: int = 60
    password_attempt_limit: int = 5
    password_attempt_window_seconds: int = 900
    max_note_size_bytes: int = 1_048_576
    max_title_length: int = 200
    yjs_compaction_threshold: int = 100

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Support Neon/Heroku-style postgres:// URLs with async SQLAlchemy."""
        value = value.strip().strip('"').strip("'")
        if value.startswith("postgres://"):
            value = value.replace("postgres://", "postgresql+asyncpg://", 1)
        elif value.startswith("postgresql://") and "+asyncpg" not in value:
            value = value.replace("postgresql://", "postgresql+asyncpg://", 1)

        parsed = urlparse(value)
        if not parsed.query:
            return value

        query = [
            (key, val)
            for key, val in parse_qsl(parsed.query, keep_blank_values=True)
            if key not in _ASYNCPG_STRIP_QUERY_PARAMS
        ]
        return urlunparse(parsed._replace(query=urlencode(query)))

    @field_validator("database_url", mode="after")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        host = urlparse(value).hostname
        if not host:
            raise ValueError("DATABASE_URL is missing a hostname. Check for quotes or typos.")

        placeholder_hosts = ("ep-xxx-pooler.region.aws.neon.tech",)
        if host in placeholder_hosts or "ep-xxx" in host:
            raise ValueError(
                "DATABASE_URL still uses the example placeholder hostname. "
                "Copy the pooled connection string from the Neon console."
            )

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
