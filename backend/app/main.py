from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import close_database, ensure_indexes, get_db_mode
from app.routers import analytics, aptitude, auth, coding, companies, interviews, journey, portal, profile, technical
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await ensure_indexes()
    await seed_database()
    yield
    await close_database()


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="AI-powered student placement preparation & mock interview backend",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(companies.router)
app.include_router(aptitude.router)
app.include_router(technical.router)
app.include_router(coding.router)
app.include_router(interviews.router)
app.include_router(journey.router)
app.include_router(analytics.router)
app.include_router(portal.router)


@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "database_mode": get_db_mode(),
    }
