from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    REDIS_URL: str
    NYLAS_API_KEY: str
    NYLAS_CLIENT_ID: str
    NYLAS_REDIRECT_URI: str
    OPENAI_API_KEY: str
    SECRET_KEY: str
    NYLAS_WEBHOOK_SECRET: str 
    
    class Config:
        env_file = ".env"

settings = Settings()