import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "AccessLens"
    API_V1_PREFIX: str = "/api/v1"
    DATABASE_URL: str = "sqlite+aiosqlite:///./accesslens.db"
    SQLITE_FILE: str = "./accesslens.db"
    
    # Scanner Limits
    NAVIGATION_TIMEOUT_MS: int = 25000
    RULE_TIMEOUT_MS: int = 15000
    MAX_RESPONSE_BYTES: int = 10 * 1024 * 1024 # 10MB
    DEFAULT_VIEWPORT_WIDTH: int = 1366
    DEFAULT_VIEWPORT_HEIGHT: int = 768
    
    # Security / SSRF
    ALLOW_TEST_FIXTURES: bool = False
    
    # AI Engine Configuration
    AI_PROVIDER: str = "mock" # options: "mock", "gemini", "openai", "none"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-flash"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
