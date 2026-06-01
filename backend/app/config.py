import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "Bangalore Pothole Detection System"
    DATABASE_URL: str = "sqlite:///./pothole_detection.db"

    # Supabase (set DATABASE_URL to Postgres connection string from Supabase Dashboard)
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""

    SECRET_KEY: str = "bangalore-smart-city-secret-key-2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    UPLOAD_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
    ANNOTATED_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "annotated")

    # OpenRouter (default) — set OPENAI_BASE_URL to https://api.openai.com/v1 for direct OpenAI
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = "https://openrouter.ai/api/v1"
    OPENAI_MODEL: str = "openai/gpt-5.4-nano"
    OPENROUTER_HTTP_REFERER: str = "http://localhost:5173"
    OPENROUTER_APP_TITLE: str = "Bangalore Pothole Detection"

    # Annotation: pillow (free, precise) or openai (gpt-image-2, paid — direct OpenAI only)
    ANNOTATION_BACKEND: str = "pillow"
    OPENAI_IMAGE_MODEL: str = "gpt-image-2"
    OPENAI_REASONING_EFFORT: str = "low"

    CONFIDENCE_THRESHOLD: float = 0.25

    class Config:
        env_file = ".env"

settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.ANNOTATED_DIR, exist_ok=True)
