from datetime import datetime, timezone
from typing import Any, Literal, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db import get_database
from app.security import get_current_user, require_admin
from app.services.analytics_service import log_activity, sync_journey_auto_milestones

router = APIRouter(prefix="/api/companies", tags=["Target Companies"])

PrepStatus = Literal["Not Started", "In Progress", "Ready", "Applied"]


class CompanyStatusUpdate(BaseModel):
    status: PrepStatus


class CreateCompanyRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    short_code: str = Field(..., min_length=1, max_length=4)
    brand_color: str = Field(default="#3B82F6", max_length=20)
    role: str = Field(..., min_length=2, max_length=100)
    package_ctc: str = Field(default="12 - 18 LPA", max_length=50)
    location: str = Field(default="Bengaluru", max_length=80)
    eligibility_criteria: str = Field(..., min_length=4, max_length=240)
    min_cgpa: float = Field(default=6.5, ge=0.0, le=10.0)
    required_skills: list[str] = Field(default_factory=list)
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"
    interview_rounds: list[str] = Field(default_factory=list)
    description: str = Field(default="", max_length=400)


@router.get("")
async def list_companies(
    search: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    prep_status: Optional[str] = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    companies = await db["companies"].find({}).to_list(length=200)
    progress_docs = await db["company_progress"].find({"user_id": current_user["id"]}).to_list(length=200)
    progress_map = {p["company_id"]: p.get("status", "Not Started") for p in progress_docs}

    apt_attempts = await db["aptitude_attempts"].find({"user_id": current_user["id"]}).to_list(length=200)
    tech_attempts = await db["technical_attempts"].find({"user_id": current_user["id"]}).to_list(length=200)
    interviews = await db["interview_sessions"].find({"user_id": current_user["id"], "status": "completed"}).to_list(length=200)

    user_skills_lower = {s.lower() for s in current_user.get("skills", [])}
    results = []
    for comp in companies:
        comp_id = comp["id"]
        comp_name = comp["name"]
        status_val = progress_map.get(comp_id, "Not Started")
        req_skills = comp.get("required_skills", [])
        matched = sum(1 for s in req_skills if s.lower() in user_skills_lower)
        skill_match_pct = round((matched / len(req_skills)) * 100) if req_skills else 0

        comp_apts = [a for a in apt_attempts if a.get("company_id") == comp_id or a.get("company_name") == comp_name]
        comp_techs = [t for t in tech_attempts if t.get("company_id") == comp_id or t.get("company_name") == comp_name]
        comp_ivs = [iv for iv in interviews if iv.get("company_id") == comp_id or iv.get("company_name") == comp_name]

        rounds = {
            "aptitude": {
                "completed": len(comp_apts) > 0,
                "best_score": max((a.get("score_percentage", 0) for a in comp_apts), default=None),
            },
            "technical": {
                "completed": len(comp_techs) > 0,
                "best_score": max((t.get("score_percentage", 0) for t in comp_techs), default=None),
            },
            "interview": {
                "completed": len(comp_ivs) > 0,
                "best_score": max((iv.get("overall_score", 0) for iv in comp_ivs), default=None),
            },
        }

        item = {
            "id": comp_id,
            "name": comp_name,
            "short_code": comp.get("short_code", comp_name[:2].upper()),
            "brand_color": comp.get("brand_color", "#3B82F6"),
            "role": comp["role"],
            "package_ctc": comp.get("package_ctc", ""),
            "location": comp.get("location", ""),
            "eligibility_criteria": comp["eligibility_criteria"],
            "min_cgpa": comp.get("min_cgpa", 6.0),
            "required_skills": req_skills,
            "difficulty": comp["difficulty"],
            "interview_rounds": comp.get("interview_rounds", []),
            "description": comp.get("description", ""),
            "preparation_status": status_val,
            "skill_match_percentage": skill_match_pct,
            "rounds": rounds,
        }

        if difficulty and difficulty != "All" and item["difficulty"].lower() != difficulty.lower():
            continue
        if prep_status and prep_status != "All" and item["preparation_status"].lower() != prep_status.lower():
            continue
        if search:
            q = search.strip().lower()
            haystack = " ".join([
                item["name"],
                item["role"],
                item["location"],
                " ".join(item["required_skills"]),
            ]).lower()
            if q not in haystack:
                continue

        results.append(item)

    results.sort(key=lambda c: (c["preparation_status"] == "Not Started", c["name"]))
    return {"companies": results, "total": len(results)}


@router.patch("/{company_id}/status")
async def update_company_status(
    company_id: str,
    payload: CompanyStatusUpdate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    company = await db["companies"].find_one({"id": company_id})
    if not company:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target company not found.")

    now = datetime.now(timezone.utc).isoformat()
    existing = await db["company_progress"].find_one({
        "user_id": current_user["id"],
        "company_id": company_id,
    })

    if existing:
        await db["company_progress"].update_one(
            {"id": existing["id"]},
            {"$set": {"status": payload.status, "updated_at": now}},
        )
    else:
        await db["company_progress"].insert_one({
            "id": f"cp-{current_user['id']}-{company_id}",
            "user_id": current_user["id"],
            "company_id": company_id,
            "status": payload.status,
            "updated_at": now,
        })

    await log_activity(
        db,
        current_user["id"],
        "company",
        f"Marked {company['name']} ({company['role']}) as {payload.status}",
        10,
    )
    await sync_journey_auto_milestones(db, current_user["id"])

    return {"company_id": company_id, "preparation_status": payload.status, "message": "Status updated."}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_company(
    payload: CreateCompanyRequest,
    _admin: dict[str, Any] = Depends(require_admin),
) -> dict[str, Any]:
    db = await get_database()
    company_doc = {
        "id": f"comp-{uuid.uuid4().hex[:8]}",
        **payload.model_dump(),
    }
    await db["companies"].insert_one(company_doc)
    return {"company": company_doc, "message": "Company added to target catalog."}
