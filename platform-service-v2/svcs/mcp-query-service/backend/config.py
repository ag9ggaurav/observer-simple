"""Configuration management for MCP Query Service"""
import os
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Server Configuration
    port: int = int(os.getenv("PORT", "8082"))
    host: str = os.getenv("HOST", "0.0.0.0")
    environment: str = os.getenv("ENVIRONMENT", "development")
    
    # Prometheus Configuration
    prometheus_url: str = os.getenv(
        "PROMETHEUS_URL",
        "http://prometheus-kube-prometheus-prometheus.prometheus.svc.cluster.local:9090"
    )
    
    # LLM Configuration (supports OpenAI, vLLM, or any OpenAI-compatible API)
    openai_api_key: Optional[str] = os.getenv("OPENAI_API_KEY", "EMPTY")
    llm_model: str = os.getenv("LLM_MODEL", "gpt-4")
    llm_base_url: Optional[str] = os.getenv("LLM_BASE_URL")  # e.g., "http://vllm-service:8000/v1"
    llm_enabled: bool = os.getenv("LLM_ENABLED", "true").lower() == "true"
    
    # Database
    database_url: str = os.getenv("DATABASE_URL", "sqlite:////data/mcp_query.db")
    
    # JWT Configuration
    jwt_secret: str = os.getenv("JWT_SECRET", "your-secret-key-change-in-production")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    
    # Anomaly Detection
    anomaly_default_algorithm: str = os.getenv("ANOMALY_DEFAULT_ALGORITHM", "isolation_forest")
    anomaly_default_sensitivity: float = float(os.getenv("ANOMALY_DEFAULT_SENSITIVITY", "0.1"))
    
    # Alert Settings
    alert_check_interval: int = int(os.getenv("ALERT_CHECK_INTERVAL", "60"))
    
    # Email Configuration
    email_enabled: bool = os.getenv("EMAIL_ENABLED", "false").lower() == "true"
    email_provider: str = os.getenv("EMAIL_PROVIDER", "gmail")  # "gmail" or "local"
    gmail_address: Optional[str] = os.getenv("GMAIL_ADDRESS")
    gmail_app_password: Optional[str] = os.getenv("GMAIL_APP_PASSWORD")
    smtp_server: Optional[str] = os.getenv("SMTP_SERVER")  # e.g., "localhost" for local relay
    smtp_port: int = int(os.getenv("SMTP_PORT", "587"))  # 25 for local, 587 for Gmail
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
