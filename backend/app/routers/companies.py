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

INDICATIVE_DISCLAIMER = (
    "Indicative only: salary bands, roles, and recruitment stages vary by role, location, "
    "and hiring cycle. Practice questions are original preparation prompts, not leaked official questions."
)


class CompanyStatusUpdate(BaseModel):
    status: PrepStatus


class CreateCompanyRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    short_code: str = Field(..., min_length=1, max_length=4)
    brand_color: str = Field(default="#3B82F6", max_length=20)
    industry: str = Field(default="Product & Technology", max_length=60)
    role: str = Field(..., min_length=2, max_length=100)
    entry_roles: list[str] = Field(default_factory=list)
    package_ctc: str = Field(default="Indicative: 12 - 18 LPA", max_length=60)
    package_min_lpa: float = Field(default=12.0, ge=0.0)
    package_max_lpa: float = Field(default=18.0, ge=0.0)
    location: str = Field(default="Bengaluru", max_length=80)
    eligibility_criteria: str = Field(..., min_length=4, max_length=240)
    min_cgpa: float = Field(default=6.5, ge=0.0, le=10.0)
    required_skills: list[str] = Field(default_factory=list)
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"
    coding_available: bool = True
    interview_rounds: list[str] = Field(default_factory=list)
    description: str = Field(default="", max_length=400)


def _matches_company_scope(doc: dict[str, Any], company_id: str, company_industry: str) -> bool:
    if doc.get("company_id") == company_id:
        return True
    applicable_ids = doc.get("applicable_company_ids") or []
    applicable_inds = doc.get("applicable_industries") or []
    if company_id in applicable_ids:
        return True
    if "*" in applicable_ids:
        if not applicable_inds or "*" in applicable_inds or company_industry in applicable_inds:
            return True
    return False


def _package_matches(
    comp: dict[str, Any],
    package_tier: Optional[str],
    min_lpa: Optional[float],
    max_lpa: Optional[float],
) -> bool:
    c_min = float(comp.get("package_min_lpa") or 0.0)
    c_max = float(comp.get("package_max_lpa") or c_min)
    if package_tier and package_tier != "All":
        if package_tier == "0-8 LPA" and c_min >= 8.0:
            return False
        if package_tier == "8-18 LPA" and (c_max < 8.0 or c_min >= 18.0):
            return False
        if package_tier == "18+ LPA" and c_max < 18.0:
            return False
    if min_lpa is not None and c_max < min_lpa:
        return False
    if max_lpa is not None and c_min > max_lpa:
        return False
    return True


def _build_company_summary(
    comp: dict[str, Any],
    user_skills_lower: set[str],
    progress_map: dict[str, str],
    apt_attempts: list[dict[str, Any]],
    tech_attempts: list[dict[str, Any]],
    coding_attempts: list[dict[str, Any]],
    interviews: list[dict[str, Any]],
) -> dict[str, Any]:
    comp_id = comp["id"]
    comp_name = comp["name"]
    status_val = progress_map.get(comp_id, "Not Started")
    req_skills = comp.get("required_skills", [])
    matched = sum(1 for s in req_skills if s.lower() in user_skills_lower)
    skill_match_pct = round((matched / len(req_skills)) * 100) if req_skills else 0

    comp_apts = [a for a in apt_attempts if a.get("company_id") == comp_id or a.get("company_name") == comp_name]
    comp_techs = [t for t in tech_attempts if t.get("company_id") == comp_id or t.get("company_name") == comp_name]
    comp_codes = [c for c in coding_attempts if c.get("company_id") == comp_id or c.get("company_name") == comp_name]
    comp_ivs = [iv for iv in interviews if iv.get("company_id") == comp_id or iv.get("company_name") == comp_name]

    coding_avail = bool(comp.get("coding_available", True))
    prep_categories = ["Aptitude", "Technical"]
    if coding_avail:
        prep_categories.append("Coding")
    else:
        prep_categories.append("Domain & Case Prep")
    prep_categories.extend(["HR & Behavioral", "Mock Interview"])

    rounds = {
        "aptitude": {
            "completed": len(comp_apts) > 0,
            "best_score": max((a.get("score_percentage", 0) for a in comp_apts), default=None),
            "attempts": len(comp_apts),
        },
        "technical": {
            "completed": len(comp_techs) > 0,
            "best_score": max((t.get("score_percentage", 0) for t in comp_techs), default=None),
            "attempts": len(comp_techs),
        },
        "coding": {
            "completed": len(comp_codes) > 0,
            "best_score": max((c.get("score_percentage", 0) for c in comp_codes), default=None),
            "attempts": len(comp_codes),
        },
        "interview": {
            "completed": len(comp_ivs) > 0,
            "best_score": max((iv.get("overall_score", 0) for iv in comp_ivs), default=None),
            "attempts": len(comp_ivs),
        },
    }

    entry_roles = comp.get("entry_roles") or [comp["role"]]

    return {
        "id": comp_id,
        "name": comp_name,
        "short_code": comp.get("short_code", comp_name[:2].upper()),
        "brand_color": comp.get("brand_color", "#3B82F6"),
        "industry": comp.get("industry", "Product & Technology"),
        "role": comp["role"],
        "entry_roles": entry_roles,
        "package_ctc": comp.get("package_ctc", ""),
        "package_min_lpa": comp.get("package_min_lpa", 0),
        "package_max_lpa": comp.get("package_max_lpa", 0),
        "package_note": comp.get("package_note", "Indicative compensation range; varies by role and cycle."),
        "location": comp.get("location", ""),
        "eligibility_criteria": comp["eligibility_criteria"],
        "min_cgpa": comp.get("min_cgpa", 6.0),
        "required_skills": req_skills,
        "focus_domains": comp.get("focus_domains", []),
        "difficulty": comp["difficulty"],
        "interview_rounds": comp.get("interview_rounds", []),
        "aptitude_available": comp.get("aptitude_available", True),
        "technical_available": comp.get("technical_available", True),
        "coding_available": coding_avail,
        "coding_note": comp.get("coding_note", ""),
        "hr_prep_available": comp.get("hr_prep_available", True),
        "behavioral_prep_available": comp.get("behavioral_prep_available", True),
        "prep_categories": prep_categories,
        "overview": comp.get("overview") or comp.get("description", ""),
        "description": comp.get("description", ""),
        "disclaimer": comp.get("disclaimer", INDICATIVE_DISCLAIMER),
        "preparation_status": status_val,
        "skill_match_percentage": skill_match_pct,
        "rounds": rounds,
    }


@router.get("")
async def list_companies(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    package_tier: Optional[str] = Query(default=None),
    min_lpa: Optional[float] = Query(default=None, ge=0.0),
    max_lpa: Optional[float] = Query(default=None, ge=0.0),
    difficulty: Optional[str] = Query(default=None),
    prep_status: Optional[str] = Query(default=None),
    coding_only: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=200),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    companies = await db["companies"].find({}).to_list(length=500)
    progress_docs = await db["company_progress"].find({"user_id": current_user["id"]}).to_list(length=500)
    progress_map = {p["company_id"]: p.get("status", "Not Started") for p in progress_docs}

    apt_attempts = await db["aptitude_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    tech_attempts = await db["technical_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    coding_attempts = await db["coding_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    interviews = await db["interview_sessions"].find({"user_id": current_user["id"], "status": "completed"}).to_list(length=500)

    user_skills_lower = {s.lower() for s in current_user.get("skills", [])}
    industries_set = sorted({c.get("industry", "Product & Technology") for c in companies})

    filtered = []
    for comp in companies:
        item = _build_company_summary(
            comp, user_skills_lower, progress_map, apt_attempts, tech_attempts, coding_attempts, interviews
        )

        if industry and industry != "All" and item["industry"].lower() != industry.lower():
            continue
        if difficulty and difficulty != "All" and item["difficulty"].lower() != difficulty.lower():
            continue
        if prep_status and prep_status != "All" and item["preparation_status"].lower() != prep_status.lower():
            continue
        if coding_only is True and not item["coding_available"]:
            continue
        if not _package_matches(item, package_tier, min_lpa, max_lpa):
            continue
        if search:
            q = search.strip().lower()
            haystack = " ".join([
                item["name"],
                item["industry"],
                item["role"],
                " ".join(item["entry_roles"]),
                item["location"],
                " ".join(item["required_skills"]),
                " ".join(item["focus_domains"]),
            ]).lower()
            if q not in haystack:
                continue

        filtered.append(item)

    filtered.sort(key=lambda c: (c["preparation_status"] == "Not Started", c["name"]))
    total = len(filtered)
    total_pages = max(1, (total + page_size - 1) // page_size)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = filtered[start:end]

    return {
        "companies": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_prev": page > 1,
        "industries": industries_set,
    }


@router.get("/{company_id}")
async def get_company_detail(
    company_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    comp = await db["companies"].find_one({"id": company_id})
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found.")

    user_skills_lower = {s.lower() for s in current_user.get("skills", [])}
    progress_docs = await db["company_progress"].find({"user_id": current_user["id"]}).to_list(length=500)
    progress_map = {p["company_id"]: p.get("status", "Not Started") for p in progress_docs}

    apt_attempts = await db["aptitude_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    tech_attempts = await db["technical_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    coding_attempts = await db["coding_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    interviews = await db["interview_sessions"].find({"user_id": current_user["id"], "status": "completed"}).to_list(length=500)

    summary = _build_company_summary(
        comp, user_skills_lower, progress_map, apt_attempts, tech_attempts, coding_attempts, interviews
    )

    roles = await db["company_roles"].find({"company_id": company_id}).to_list(length=50)
    rounds = await db["recruitment_rounds"].find({"company_id": company_id}).to_list(length=50)
    rounds.sort(key=lambda r: r.get("round_number", 0))
    roadmap_doc = await db["company_roadmaps"].find_one({"company_id": company_id})

    # Compute exact dataset counts available for this company
    ind = summary["industry"]
    all_qb = await db["question_bank"].find({}).to_list(length=2000)
    apt_cnt = sum(1 for q in all_qb if q.get("recruitment_round") == "Aptitude" and _matches_company_scope(q, company_id, ind))
    tech_cnt = sum(1 for q in all_qb if q.get("recruitment_round") == "Technical" and _matches_company_scope(q, company_id, ind))

    all_coding = await db["coding_problems"].find({}).to_list(length=500)
    coding_cnt = (
        sum(1 for p in all_coding if _matches_company_scope(p, company_id, ind))
        if summary["coding_available"]
        else 0
    )

    all_iv = await db["interview_questions"].find({}).to_list(length=2000)
    hr_cnt = sum(1 for q in all_iv if q.get("recruitment_round") == "HR & Behavioral" and _matches_company_scope(q, company_id, ind))
    tech_iv_cnt = sum(1 for q in all_iv if q.get("recruitment_round") == "Company Interview" and _matches_company_scope(q, company_id, ind))

    return {
        "company": {
            **summary,
            "learning_resources": comp.get("learning_resources", []),
            "preparation_roadmap": comp.get("preparation_roadmap", []),
            "recruitment_stages": comp.get("recruitment_stages", []),
        },
        "roles": [{k: v for k, v in r.items() if k != "_id"} for r in roles],
        "recruitment_rounds": [{k: v for k, v in r.items() if k != "_id"} for r in rounds],
        "roadmap": {k: v for k, v in roadmap_doc.items() if k != "_id"} if roadmap_doc else None,
        "dataset_counts": {
            "aptitude": apt_cnt,
            "technical": tech_cnt,
            "coding": coding_cnt,
            "hr_behavioral": hr_cnt,
            "company_interview": tech_iv_cnt,
        },
    }


@router.get("/{company_id}/questions")
async def get_company_questions(
    company_id: str,
    recruitment_round: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    comp = await db["companies"].find_one({"id": company_id})
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found.")

    ind = comp.get("industry", "Product & Technology")
    all_qb = await db["question_bank"].find({}).to_list(length=2000)
    filtered = []
    for q in all_qb:
        if not _matches_company_scope(q, company_id, ind):
            continue
        if recruitment_round and recruitment_round != "All" and q.get("recruitment_round", "").lower() != recruitment_round.lower():
            continue
        if category and category != "All" and q.get("category", "").lower() != category.lower():
            continue
        if difficulty and difficulty != "All" and q.get("difficulty", "").lower() != difficulty.lower():
            continue
        if role and role.strip():
            q_role = (q.get("job_role") or "").lower()
            if q_role not in ("general entry-level track", "all entry-level roles", role.strip().lower()):
                if role.strip().lower() not in q_role and q.get("company_id") != company_id:
                    continue
        clean = {k: v for k, v in q.items() if k != "_id"}
        filtered.append(clean)

    # Company-specific first, then shared
    filtered.sort(key=lambda x: (0 if x.get("company_id") == company_id else 1, x.get("category", ""), x.get("id", "")))
    total = len(filtered)
    start = (page - 1) * page_size
    end = start + page_size

    return {
        "company_id": company_id,
        "company_name": comp["name"],
        "questions": filtered[start:end],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/{company_id}/coding-problems")
async def get_company_coding_problems(
    company_id: str,
    role: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=100),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    comp = await db["companies"].find_one({"id": company_id})
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found.")

    coding_avail = bool(comp.get("coding_available", True))
    ind = comp.get("industry", "Product & Technology")
    all_coding = await db["coding_problems"].find({}).to_list(length=500)
    filtered = []
    if coding_avail:
        for p in all_coding:
            if not _matches_company_scope(p, company_id, ind):
                continue
            if difficulty and difficulty != "All" and p.get("difficulty", "").lower() != difficulty.lower():
                continue
            filtered.append({k: v for k, v in p.items() if k != "_id"})

    diff_order = {"Beginner": 0, "Intermediate": 1, "Advanced": 2}
    filtered.sort(
        key=lambda x: (
            0 if x.get("company_id") == company_id else (1 if x.get("company_id") == "shared-industry" else 2),
            diff_order.get(x.get("difficulty", "Intermediate"), 1),
            x.get("title", ""),
        )
    )
    total = len(filtered)
    start = (page - 1) * page_size
    return {
        "company_id": company_id,
        "company_name": comp["name"],
        "coding_available": coding_avail,
        "coding_note": comp.get("coding_note", ""),
        "role": role,
        "problems": filtered[start:start + page_size],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/{company_id}/interview-questions")
async def get_company_interview_questions(
    company_id: str,
    recruitment_round: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    comp = await db["companies"].find_one({"id": company_id})
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found.")

    ind = comp.get("industry", "Product & Technology")
    all_iv = await db["interview_questions"].find({}).to_list(length=2000)
    filtered = []
    for q in all_iv:
        if not _matches_company_scope(q, company_id, ind):
            continue
        if recruitment_round and recruitment_round != "All" and q.get("recruitment_round", "").lower() != recruitment_round.lower():
            continue
        if difficulty and difficulty != "All" and q.get("difficulty", "").lower() != difficulty.lower():
            continue
        filtered.append({k: v for k, v in q.items() if k != "_id"})

    filtered.sort(
        key=lambda x: (
            0 if x.get("company_id") == company_id else (1 if x.get("company_id") == "shared-industry" else 2),
            x.get("recruitment_round", ""),
            x.get("id", ""),
        )
    )
    hr_questions = [q for q in filtered if q.get("recruitment_round") == "HR & Behavioral"]
    tech_questions = [q for q in filtered if q.get("recruitment_round") == "Company Interview"]

    total = len(filtered)
    start = (page - 1) * page_size
    return {
        "company_id": company_id,
        "company_name": comp["name"],
        "role": role or comp["role"],
        "questions": filtered[start:start + page_size],
        "hr_behavioral_count": len(hr_questions),
        "company_technical_count": len(tech_questions),
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/{company_id}/roadmap")
async def get_company_roadmap(
    company_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    comp = await db["companies"].find_one({"id": company_id})
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found.")

    roadmap = await db["company_roadmaps"].find_one({"company_id": company_id})
    stages = (roadmap.get("stages") if roadmap else comp.get("preparation_roadmap")) or []

    comp_name = comp["name"]
    apts = await db["aptitude_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    techs = await db["technical_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    codes = await db["coding_attempts"].find({"user_id": current_user["id"]}).to_list(length=500)
    ivs = await db["interview_sessions"].find({"user_id": current_user["id"], "status": "completed"}).to_list(length=500)

    has_apt = any(a.get("company_id") == company_id or a.get("company_name") == comp_name for a in apts)
    has_tech = any(t.get("company_id") == company_id or t.get("company_name") == comp_name for t in techs)
    has_code = any(c.get("company_id") == company_id or c.get("company_name") == comp_name for c in codes)
    has_iv = any(iv.get("company_id") == company_id or iv.get("company_name") == comp_name for iv in ivs)

    enriched_stages = []
    for st in stages:
        st_num = st.get("stage", 1)
        done = (
            (st_num == 1 and has_apt)
            or (st_num == 2 and (has_tech or (comp.get("coding_available") and has_code)))
            or (st_num == 3 and has_tech and (not comp.get("coding_available") or has_code))
            or (st_num == 4 and has_iv)
        )
        enriched_stages.append({**st, "completed": done})

    completed_count = sum(1 for s in enriched_stages if s["completed"])
    return {
        "company_id": company_id,
        "company_name": comp_name,
        "industry": comp.get("industry", ""),
        "stages": enriched_stages,
        "completed_stages": completed_count,
        "total_stages": len(enriched_stages),
        "completion_percentage": round((completed_count / len(enriched_stages)) * 100) if enriched_stages else 0,
        "learning_resources": (roadmap.get("learning_resources") if roadmap else comp.get("learning_resources")) or [],
        "disclaimer": comp.get("disclaimer", INDICATIVE_DISCLAIMER),
    }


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
    data = payload.model_dump()
    if not data.get("entry_roles"):
        data["entry_roles"] = [data["role"]]
    company_doc = {
        "id": f"comp-{uuid.uuid4().hex[:8]}",
        **data,
        "disclaimer": INDICATIVE_DISCLAIMER,
    }
    await db["companies"].insert_one(company_doc)
    return {"company": company_doc, "message": "Company added to target catalog."}
