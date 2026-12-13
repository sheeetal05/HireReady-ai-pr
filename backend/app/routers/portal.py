from datetime import datetime, timedelta, timezone
from typing import Any, Literal
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.db import get_database
from app.security import get_current_user, hash_password, verify_password
from app.services.analytics_service import compute_dashboard_analytics

router = APIRouter(prefix="/api/portal", tags=["Student Portal"])


async def ensure_user_notifications(db: Any, user: dict[str, Any]) -> list[dict[str, Any]]:
    user_id = user["id"]
    existing = await db["notifications"].find({"user_id": user_id}).to_list(length=100)
    if not existing:
        now = datetime.now(timezone.utc)
        starter = [
            {
                "id": f"notif-{uuid.uuid4().hex[:8]}",
                "user_id": user_id,
                "title": "Welcome to HireReady AI Placement Suite",
                "message": "Start with an Aptitude Test or select a Target Company to track your 3-round readiness.",
                "category": "system",
                "action_route": "/companies",
                "read": False,
                "created_at": (now - timedelta(hours=12)).isoformat(),
            },
            {
                "id": f"notif-{uuid.uuid4().hex[:8]}",
                "user_id": user_id,
                "title": "Complete Your Skill Gap Check",
                "message": "Compare your profile skills against top recruiters like Google, Microsoft, and Razorpay.",
                "category": "recommendation",
                "action_route": "/skill-gap",
                "read": False,
                "created_at": (now - timedelta(hours=5)).isoformat(),
            },
            {
                "id": f"notif-{uuid.uuid4().hex[:8]}",
                "user_id": user_id,
                "title": "AI Voice Interview Ready",
                "message": "Practice speaking answers aloud with real-time communication and confidence rubric feedback.",
                "category": "interview",
                "action_route": "/interview?mode=voice",
                "read": False,
                "created_at": (now - timedelta(hours=1)).isoformat(),
            },
        ]
        await db["notifications"].insert_many(starter)
        existing = starter

    existing.sort(key=lambda n: n.get("created_at", ""), reverse=True)
    return [{k: v for k, v in n.items() if k != "_id"} for n in existing]


@router.get("/notifications")
async def list_notifications(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    items = await ensure_user_notifications(db, current_user)
    unread_count = sum(1 for item in items if not item.get("read"))
    return {"notifications": items, "unread_count": unread_count}


@router.patch("/notifications/{notif_id}/read")
async def mark_notification_read(
    notif_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    existing = await db["notifications"].find_one({"id": notif_id, "user_id": current_user["id"]})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")

    await db["notifications"].update_one({"id": notif_id}, {"$set": {"read": True}})
    items = await ensure_user_notifications(db, current_user)
    unread_count = sum(1 for item in items if not item.get("read"))
    return {"notifications": items, "unread_count": unread_count}


@router.post("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    await db["notifications"].update_many({"user_id": current_user["id"]}, {"$set": {"read": True}})
    items = await ensure_user_notifications(db, current_user)
    return {"notifications": items, "unread_count": 0}


@router.get("/achievements")
async def get_achievements(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    analytics = await compute_dashboard_analytics(db, current_user)
    stats = analytics["stats"]
    streak = analytics["streak"]
    attempts = await db["aptitude_attempts"].find({"user_id": current_user["id"]}).to_list(length=100)
    tech_attempts = await db["technical_attempts"].find({"user_id": current_user["id"]}).to_list(length=100)
    interviews = await db["interview_sessions"].find({"user_id": current_user["id"], "status": "completed"}).to_list(length=100)

    best_apt = max((a.get("score_percentage", 0) for a in attempts), default=0)
    best_tech = max((t.get("score_percentage", 0) for t in tech_attempts), default=0)
    best_iv = max((iv.get("overall_score", 0) for iv in interviews), default=0)

    badges = [
        {
            "id": "badge-first-test",
            "title": "Aptitude Starter",
            "description": "Complete your first 40-question Aptitude Assessment.",
            "category": "Aptitude",
            "xp": 150,
            "unlocked": len(attempts) >= 1,
            "progress": min(100, len(attempts) * 100),
        },
        {
            "id": "badge-apt-ace",
            "title": "Aptitude Ace",
            "description": "Score 75% or higher in a timed Aptitude Test.",
            "category": "Aptitude",
            "xp": 300,
            "unlocked": best_apt >= 75,
            "progress": min(100, round((best_apt / 75) * 100)) if best_apt else 0,
        },
        {
            "id": "badge-tech-explorer",
            "title": "Core CS Specialist",
            "description": "Complete a Round 2 Technical Assessment.",
            "category": "Technical",
            "xp": 250,
            "unlocked": len(tech_attempts) >= 1,
            "progress": min(100, len(tech_attempts) * 100),
        },
        {
            "id": "badge-tech-pro",
            "title": "Systems & DSA Master",
            "description": "Score 75%+ on a Technical Assessment.",
            "category": "Technical",
            "xp": 350,
            "unlocked": best_tech >= 75,
            "progress": min(100, round((best_tech / 75) * 100)) if best_tech else 0,
        },
        {
            "id": "badge-voice-comm",
            "title": "Confident Communicator",
            "description": "Complete an AI Voice or Mock Interview session.",
            "category": "Interview",
            "xp": 250,
            "unlocked": len(interviews) >= 1,
            "progress": min(100, len(interviews) * 100),
        },
        {
            "id": "badge-streak-5",
            "title": "5-Day Consistency Streak",
            "description": "Stay active for 5 consecutive days on HireReady AI.",
            "category": "Consistency",
            "xp": 300,
            "unlocked": streak.get("longest_streak", 0) >= 5,
            "progress": min(100, round((streak.get("longest_streak", 0) / 5) * 100)),
        },
        {
            "id": "badge-resume-ready",
            "title": "ATS Resume Ready",
            "description": "Upload your resume or save your Resume Builder profile.",
            "category": "Profile",
            "xp": 200,
            "unlocked": bool(current_user.get("resume") or current_user.get("resume_builder")),
            "progress": 100 if (current_user.get("resume") or current_user.get("resume_builder")) else 25,
        },
        {
            "id": "badge-placement-ready",
            "title": "Placement Ready Champion",
            "description": "Reach 80%+ overall readiness score and mark 2+ companies Ready.",
            "category": "Readiness",
            "xp": 500,
            "unlocked": stats.get("overall_score", 0) >= 80 and stats.get("ready_companies_count", 0) >= 2,
            "progress": min(100, round((stats.get("overall_score", 0) / 80) * 100)),
        },
    ]

    total_xp = sum(b["xp"] for b in badges if b["unlocked"])
    unlocked_count = sum(1 for b in badges if b["unlocked"])
    level = max(1, (total_xp // 350) + 1)

    return {
        "badges": badges,
        "unlocked_count": unlocked_count,
        "total_badges": len(badges),
        "total_xp": total_xp,
        "level": level,
        "best_scores": {"aptitude": best_apt, "technical": best_tech, "interview": best_iv},
    }


@router.get("/skill-gap")
async def get_skill_gap_analysis(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    companies = await db["companies"].find({}).to_list(length=500)
    progress_docs = await db["company_progress"].find({"user_id": current_user["id"]}).to_list(length=500)
    progress_map = {p["company_id"]: p.get("status", "Not Started") for p in progress_docs}

    user_skills = current_user.get("skills", [])
    user_skills_lower = {s.lower() for s in user_skills}

    # Frequency of required skills across all companies (and prioritized for active target companies)
    skill_demand: dict[str, dict[str, Any]] = {}
    company_gaps = []

    for comp in companies:
        req = comp.get("required_skills", [])
        matched = [s for s in req if s.lower() in user_skills_lower]
        missing = [s for s in req if s.lower() not in user_skills_lower]
        match_pct = round((len(matched) / len(req)) * 100) if req else 0
        comp_status = progress_map.get(comp["id"], "Not Started")

        company_gaps.append({
            "company_id": comp["id"],
            "company_name": comp["name"],
            "role": comp["role"],
            "difficulty": comp["difficulty"],
            "status": comp_status,
            "match_percentage": match_pct,
            "matched_skills": matched,
            "missing_skills": missing,
        })

        weight = 2 if comp_status in ("In Progress", "Ready", "Applied") else 1
        for s in req:
            key = s.lower()
            if key not in skill_demand:
                skill_demand[key] = {
                    "skill": s,
                    "demand_count": 0,
                    "priority_score": 0,
                    "has_skill": key in user_skills_lower,
                    "companies": [],
                }
            skill_demand[key]["demand_count"] += 1
            skill_demand[key]["priority_score"] += weight
            skill_demand[key]["companies"].append(comp["name"])

    missing_skills_ranked = sorted(
        [v for v in skill_demand.values() if not v["has_skill"]],
        key=lambda x: (-x["priority_score"], -x["demand_count"], x["skill"]),
    )
    matched_skills_ranked = sorted(
        [v for v in skill_demand.values() if v["has_skill"]],
        key=lambda x: (-x["demand_count"], x["skill"]),
    )

    company_gaps.sort(key=lambda c: (c["status"] == "Not Started", -c["match_percentage"]))

    return {
        "user_skills": user_skills,
        "matched_skills": matched_skills_ranked,
        "missing_skills": missing_skills_ranked,
        "company_gaps": company_gaps,
        "overall_coverage": round(
            (len(matched_skills_ranked) / max(1, len(skill_demand))) * 100
        ),
    }


class ResumeProject(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    tech_stack: str = Field(default="", max_length=140)
    impact: str = Field(default="", max_length=400)


class ResumeExperience(BaseModel):
    role: str = Field(..., min_length=1, max_length=100)
    organization: str = Field(default="", max_length=100)
    duration: str = Field(default="", max_length=60)
    highlights: str = Field(default="", max_length=400)


class ResumeBuilderPayload(BaseModel):
    headline: str = Field(default="Final Year Computer Science Student | Full Stack & DSA", max_length=150)
    summary: str = Field(default="", max_length=700)
    phone: str = Field(default="", max_length=30)
    github_url: str = Field(default="", max_length=180)
    linkedin_url: str = Field(default="", max_length=180)
    projects: list[ResumeProject] = Field(default_factory=list)
    experience: list[ResumeExperience] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)


@router.get("/resume-builder")
async def get_resume_builder(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    saved = current_user.get("resume_builder")
    if not saved:
        saved = {
            "headline": f"{current_user.get('degree', 'B.Tech')} {current_user.get('branch', 'CS')} Student • Placement Candidate",
            "summary": "Motivated engineering student with hands-on experience building full-stack web applications, REST APIs, and solving algorithmic challenges.",
            "phone": "",
            "github_url": "",
            "linkedin_url": "",
            "projects": [
                {
                    "title": "HireReady AI Placement Prep Platform",
                    "tech_stack": "React, Tailwind CSS, FastAPI, MongoDB",
                    "impact": "Designed JWT-authenticated assessment engine with 40-MCQ tests and AI interview evaluation.",
                }
            ],
            "experience": [],
            "certifications": [],
        }
    return {"resume_builder": saved}


@router.put("/resume-builder")
async def save_resume_builder(
    payload: ResumeBuilderPayload,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    data = payload.model_dump()
    await db["users"].update_one(
        {"id": current_user["id"]},
        {"$set": {"resume_builder": data, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"resume_builder": data, "message": "Resume builder data saved."}


class UserSettingsPayload(BaseModel):
    email_notifications: bool = True
    daily_study_reminder: bool = True
    reminder_time: str = Field(default="19:00", max_length=10)
    preferred_interview_mode: Literal["voice", "text"] = "voice"
    auto_speak_ai: bool = True
    weekly_goal_hours: int = Field(default=12, ge=1, le=60)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)


@router.get("/settings")
async def get_settings(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    saved = current_user.get("settings") or UserSettingsPayload().model_dump()
    return {"settings": saved}


@router.put("/settings")
async def update_settings(
    payload: UserSettingsPayload,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    data = payload.model_dump()
    await db["users"].update_one(
        {"id": current_user["id"]},
        {"$set": {"settings": data, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"settings": data, "message": "Settings updated successfully."}


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if not verify_password(payload.current_password, current_user.get("password_hash", "")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")

    db = await get_database()
    await db["users"].update_one(
        {"id": current_user["id"]},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    return {"message": "Password changed successfully."}
