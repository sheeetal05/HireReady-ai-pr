"""Main entry point for the HireReady AI FastAPI backend."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.store import DATABASE_MODE
from app.routes.admin import router as admin_router
from app.routes.analytics import router as analytics_router
from app.routes.assessments import router as assessments_router
from app.routes.auth import router as auth_router
from app.routes.companies import router as companies_router
from app.routes.interview import router as interview_router
from app.routes.student import router as student_router
from app.services.ai_interviewer import get_ai_mode

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered placement simulation and mock interview platform.",
)

# Allow local dev and configured production frontend origins to call the API.
_allowed_origins = {
    settings.FRONTEND_URL.rstrip("/"),
    "http://localhost:5173",
    "http://127.0.0.1:5173",
}
if settings.CORS_ORIGINS:
    for origin in settings.CORS_ORIGINS.split(","):
        cleaned = origin.strip().rstrip("/")
        if cleaned:
            _allowed_origins.add(cleaned)

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(_allowed_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(companies_router)
app.include_router(assessments_router)
app.include_router(interview_router)
app.include_router(analytics_router)
app.include_router(admin_router)
app.include_router(student_router)


@app.get("/", tags=["Root"])
def read_root():
    """Simple welcome route to confirm the API server is running."""
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs_url": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint used by the frontend to verify backend connectivity."""
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "version": settings.APP_VERSION,
        "database_mode": DATABASE_MODE,
        "ai_mode": get_ai_mode(),
    }
