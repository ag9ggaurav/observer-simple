"""
MCP Query Service - AI-Powered Metrics Querying and Monitoring
Provides natural language query, anomaly detection, and alert management
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import logging
import os
from pathlib import Path

from .config import settings
from .routes import router as api_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="MCP Query Service",
    description="AI-Powered Prometheus Query, Anomaly Detection & Alert Management",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api/v1")

# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "mcp-query-service",
        "version": "1.0.0",
        "environment": settings.environment
    }

@app.get("/ready")
async def readiness_check():
    """Readiness check endpoint"""
    # Check Prometheus connectivity
    try:
        from .clients.prometheus_client import PrometheusClient
        prom_client = PrometheusClient(settings.prometheus_url)
        # Simple query to check connectivity
        result = await prom_client.query("up", limit=1)
        if result.get("status") == "error":
            raise HTTPException(status_code=503, detail="Prometheus not reachable")
    except Exception as e:
        logger.error(f"Readiness check failed: {e}")
        raise HTTPException(status_code=503, detail=f"Service not ready: {str(e)}")
    
    return {"status": "ready"}

# Serve React frontend
frontend_path = Path(__file__).parent.parent / "frontend" / "build"
if frontend_path.exists():
    app.mount("/static", StaticFiles(directory=str(frontend_path / "static")), name="static")
    
    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        """Serve React frontend for all non-API routes"""
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        
        file_path = frontend_path / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_path / "index.html")
else:
    logger.warning(f"Frontend build directory not found: {frontend_path}")

@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    logger.info(f"🚀 Starting MCP Query Service on {settings.host}:{settings.port}")
    logger.info(f"Environment: {settings.environment}")
    logger.info(f"Prometheus URL: {settings.prometheus_url}")
    
    # Initialize database
    from .models.database import init_db
    init_db()
    logger.info("✅ Database initialized")
    
    # Start background alert checker if configured
    # TODO: Implement background task for alert checking
    
    logger.info("✅ MCP Query Service ready")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down MCP Query Service")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.environment == "development"
    )
