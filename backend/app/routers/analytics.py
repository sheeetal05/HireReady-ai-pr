from typing import Any

from fastapi import APIRouter, Depends

from app.db import get_database
from app.security import get_current_user, require_admin
from app.services.analytics_service import compute_dashboard_analytics

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/dashboard")
async def get_dashboard_analytics(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    data = await compute_dashboard_analytics(db, current_user)
    return data


@router.get("/admin/overview")
async def get_admin_overview(_admin: dict[str, Any] = Depends(require_admin)) -> dict[str, Any]:
    db = await get_database()
    students = await db["users"].find({"role": "student"}).to_list(length=500)
    attempts = await db["aptitude_attempts"].find({}).to_list(length=1000)
    interviews = await db["interview_sessions"].find({"status": "completed"}).to_list(length=1000)
    companies = await db["companies"].find({}).to_list(length=200)

    avg_apt = round(sum(a.get("score_percentage", 0) for a in attempts) / len(attempts), 1) if attempts else 0.0
    avg_iv = round(sum(i.get("overall_score", 0) for i in interviews) / len(interviews), 1) if interviews else 0.0

    return {
        "total_students": len(students),
        "total_aptitude_tests": len(attempts),
        "total_interviews": len(interviews),
        "total_companies": len(companies),
        "average_aptitude_score": avg_apt,
        "average_interview_score": avg_iv,
        "students": [
            {
                "id": s["id"],
                "full_name": s.get("full_name", ""),
                "email": s.get("email", ""),
                "branch": s.get("branch", ""),
                "graduation_year": s.get("graduation_year", 2027),
                "skills_count": len(s.get("skills", [])),
            }
            for s in students
        ],
    }
