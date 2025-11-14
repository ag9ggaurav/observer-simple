"""Database models and initialization"""
from sqlalchemy import create_engine, Column, Integer, String, DateTime, JSON, Boolean, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import logging

from ..config import settings

logger = logging.getLogger(__name__)

Base = declarative_base()


class Alert(Base):
    __tablename__ = 'alerts'
    
    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True, nullable=False)
    metric = Column(String, nullable=False)
    condition = Column(JSON, nullable=False)  # {"type": "threshold", "operator": ">", "value": 80}
    severity = Column(String, default='warning')  # critical, warning, info
    status = Column(String, default='active')  # active, triggered, resolved, suppressed
    notification_channels = Column(JSON, default=[])
    created_at = Column(DateTime, default=datetime.now)
    triggered_at = Column(DateTime)
    resolved_at = Column(DateTime)
    last_checked = Column(DateTime)
    trigger_count = Column(Integer, default=0)
    extra_data = Column(JSON, default={})


class AlertHistory(Base):
    __tablename__ = 'alert_history'
    
    id = Column(Integer, primary_key=True)
    alert_id = Column(Integer, nullable=False)
    alert_name = Column(String)
    status = Column(String)  # triggered, resolved
    value = Column(Float)
    threshold = Column(Float)
    message = Column(String)
    timestamp = Column(DateTime, default=datetime.now)
    extra_data = Column(JSON, default={})


class AnomalyResult(Base):
    __tablename__ = 'anomaly_results'
    
    id = Column(Integer, primary_key=True)
    metric_name = Column(String, nullable=False)
    algorithm = Column(String, nullable=False)
    time_range = Column(String)
    anomalies_found = Column(Integer, default=0)
    anomaly_percentage = Column(Float)
    timestamp = Column(DateTime, default=datetime.now)
    results = Column(JSON, default={})


# Database session
engine = None
SessionLocal = None


def init_db():
    """Initialize database and create tables"""
    global engine, SessionLocal
    
    try:
        engine = create_engine(
            settings.database_url,
            connect_args={"check_same_thread": False} if "sqlite" in settings.database_url else {}
        )
        Base.metadata.create_all(bind=engine)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        logger.info("✅ Database initialized successfully")
    except Exception as e:
        logger.error(f"❌ Database initialization failed: {e}")
        raise


def get_db():
    """Get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
