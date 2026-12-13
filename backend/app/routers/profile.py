from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.config import UPLOADS_DIR
from app.db import get_database
from app.routers.auth import sanitize_user
from app.security import get_current_user
from app.services.analytics_service import log_activity, sync_journey_auto_milestones

router = APIRouter(prefix="/api/profile", tags=["Student Profile"])

ALLOWED_RESUME_EXTS = {".pdf", ".doc", ".docx"}
MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB


class PreparationGoals(BaseModel):
    target_role: str = Field(default="Software Development Engineer", max_length=120)
    target_companies: list[str] = Field(default_factory=list)
    daily_study_hours: int = Field(default=2, ge=1, le=16)
    target_date: str = Field(default="", max_length=32)
    notes: str = Field(default="", max_length=600)


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    college: str = Field(..., min_length=2, max_length=150)
    degree: str = Field(..., min_length=2, max_length=80)
    branch: str = Field(..., min_length=2, max_length=80)
    graduation_year: int = Field(..., ge=2020, le=2035)
    usn: str = Field(default="", max_length=40)
    semester: int = Field(default=6, ge=1, le=8)
    cgpa: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    skills: list[str] = Field(default_factory=list)
    avatar_color: str = Field(default="#3B82F6", max_length=20)
    preparation_goals: PreparationGoals = Field(default_factory=PreparationGoals)


@router.get("")
async def get_profile(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"profile": sanitize_user(current_user)}


@router.put("")
async def update_profile(
    payload: ProfileUpdateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    cleaned_skills = []
    seen = set()
    for skill in payload.skills:
        s = skill.strip()
        if s and s.lower() not in seen:
            seen.add(s.lower())
            cleaned_skills.append(s)

    update_fields = {
        "full_name": payload.full_name.strip(),
        "college": payload.college.strip(),
        "degree": payload.degree.strip(),
        "branch": payload.branch.strip(),
        "graduation_year": payload.graduation_year,
        "usn": payload.usn.strip(),
        "semester": payload.semester,
        "cgpa": payload.cgpa if payload.cgpa is not None else current_user.get("cgpa", 0.0),
        "skills": cleaned_skills,
        "avatar_color": payload.avatar_color,
        "preparation_goals": payload.preparation_goals.model_dump(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    await db["users"].update_one({"id": current_user["id"]}, {"$set": update_fields})
    await log_activity(db, current_user["id"], "profile", "Updated student profile & preparation goals", 10)
    await sync_journey_auto_milestones(db, current_user["id"])

    updated = await db["users"].find_one({"id": current_user["id"]})
    return {"profile": sanitize_user(updated), "message": "Profile updated successfully."}


@router.post("/resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No resume file selected.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_RESUME_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF, DOC, or DOCX files are supported.",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > MAX_RESUME_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume file size must be 5 MB or less.",
        )

    # Remove old resume file if present
    old_resume = current_user.get("resume")
    if old_resume and old_resume.get("stored_name"):
        old_path = UPLOADS_DIR / old_resume["stored_name"]
        if old_path.exists():
            old_path.unlink(missing_ok=True)

    stored_name = f"{current_user['id']}_{uuid.uuid4().hex[:8]}{ext}"
    dest = UPLOADS_DIR / stored_name
    dest.write_bytes(content)

    resume_meta = {
        "filename": Path(file.filename).name,
        "stored_name": stored_name,
        "size_bytes": len(content),
        "content_type": file.content_type or "application/pdf",
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
    }

    db = await get_database()
    await db["users"].update_one(
        {"id": current_user["id"]},
        {"$set": {"resume": resume_meta, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    await log_activity(db, current_user["id"], "profile", f"Uploaded resume ({resume_meta['filename']})", 15)
    await sync_journey_auto_milestones(db, current_user["id"])

    updated = await db["users"].find_one({"id": current_user["id"]})
    return {"profile": sanitize_user(updated), "resume": resume_meta, "message": "Resume uploaded successfully."}


@router.get("/resume/download")
async def download_resume(current_user: dict[str, Any] = Depends(get_current_user)) -> FileResponse:
    resume = current_user.get("resume")
    if not resume or not resume.get("stored_name"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No resume uploaded yet.")

    file_path = UPLOADS_DIR / resume["stored_name"]
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume file not found on server.")

    return FileResponse(
        path=file_path,
        filename=resume.get("filename", "resume.pdf"),
        media_type=resume.get("content_type", "application/octet-stream"),
    )


@router.delete("/resume")
async def delete_resume(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    resume = current_user.get("resume")
    if resume and resume.get("stored_name"):
        file_path = UPLOADS_DIR / resume["stored_name"]
        if file_path.exists():
            file_path.unlink(missing_ok=True)

    db = await get_database()
    await db["users"].update_one(
        {"id": current_user["id"]},
        {"$set": {"resume": None, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    updated = await db["users"].find_one({"id": current_user["id"]})
    return {"profile": sanitize_user(updated), "message": "Resume removed."}
