from datetime import datetime, timedelta, timezone
import secrets
from typing import Any, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

from app.db import get_database
from app.security import create_access_token, get_current_user, hash_password, verify_password
from app.services.analytics_service import get_or_create_journey, log_activity

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def sanitize_user(user: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": user["id"],
        "full_name": user.get("full_name", ""),
        "email": user.get("email", ""),
        "role": user.get("role", "student"),
        "college": user.get("college", ""),
        "degree": user.get("degree", ""),
        "branch": user.get("branch", ""),
        "graduation_year": user.get("graduation_year", 2027),
        "usn": user.get("usn", ""),
        "semester": user.get("semester", 6),
        "cgpa": user.get("cgpa", 0.0),
        "skills": user.get("skills", []),
        "avatar_color": user.get("avatar_color", "#3B82F6"),
        "resume": user.get("resume"),
        "preparation_goals": user.get("preparation_goals", {}),
        "created_at": user.get("created_at"),
    }


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    college: str = Field(default="University Institute of Technology", max_length=150)
    degree: str = Field(default="B.E. / B.Tech", max_length=80)
    branch: str = Field(..., min_length=2, max_length=80)
    graduation_year: int = Field(default=2027, ge=2020, le=2032)
    usn: str = Field(default="", max_length=40)
    semester: int = Field(default=6, ge=1, le=8)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_code: str = Field(..., min_length=4)
    new_password: str = Field(..., min_length=8, max_length=128)


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_student(payload: RegisterRequest) -> dict[str, Any]:
    db = await get_database()
    normalized_email = payload.email.lower().strip()

    existing = await db["users"].find_one({"email": normalized_email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    now = datetime.now(timezone.utc).isoformat()
    user_id = f"user-{uuid.uuid4().hex[:12]}"
    user_doc = {
        "id": user_id,
        "full_name": payload.full_name.strip(),
        "email": normalized_email,
        "password_hash": hash_password(payload.password),
        "role": "student",
        "college": payload.college.strip(),
        "degree": payload.degree.strip(),
        "branch": payload.branch.strip(),
        "graduation_year": payload.graduation_year,
        "usn": payload.usn.strip(),
        "semester": payload.semester,
        "cgpa": 8.0,
        "skills": [],
        "avatar_color": "#3B82F6",
        "resume": None,
        "preparation_goals": {
            "target_role": "Software Development Engineer",
            "target_companies": [],
            "daily_study_hours": 2,
            "target_date": f"{payload.graduation_year}-03-01",
            "notes": "",
        },
        "created_at": now,
        "updated_at": now,
    }
    await db["users"].insert_one(user_doc)
    await get_or_create_journey(db, user_id)
    await log_activity(db, user_id, "profile", "Joined HireReady AI Placement Platform", 15)

    token = create_access_token({"sub": user_id, "role": "student", "email": normalized_email})
    return {"access_token": token, "token_type": "bearer", "user": sanitize_user(user_doc)}


@router.post("/login")
async def login(payload: LoginRequest) -> dict[str, Any]:
    db = await get_database()
    normalized_email = payload.email.lower().strip()
    user = await db["users"].find_one({"email": normalized_email})

    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token({
        "sub": user["id"],
        "role": user.get("role", "student"),
        "email": user["email"],
    })
    return {"access_token": token, "token_type": "bearer", "user": sanitize_user(user)}


@router.post("/demo-login")
async def demo_login() -> dict[str, Any]:
    db = await get_database()
    user = await db["users"].find_one({"email": "student@hireready.ai"})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo student account is not initialized.",
        )

    token = create_access_token({
        "sub": user["id"],
        "role": user.get("role", "student"),
        "email": user["email"],
    })
    return {"access_token": token, "token_type": "bearer", "user": sanitize_user(user)}


@router.post("/forgot-password")
async def forgot_password(payload: ForgotPasswordRequest) -> dict[str, Any]:
    db = await get_database()
    normalized_email = payload.email.lower().strip()
    user = await db["users"].find_one({"email": normalized_email})

    if not user:
        # Return a safe response, while noting demo reset support
        return {
            "message": "If an account exists for this email, a password reset code has been generated.",
            "demo_reset_code": None,
        }

    reset_code = f"{secrets.randbelow(900000) + 100000}"
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=20)).isoformat()
    await db["password_resets"].delete_many({"email": normalized_email})
    await db["password_resets"].insert_one({
        "id": str(uuid.uuid4()),
        "email": normalized_email,
        "code": reset_code,
        "expires_at": expires_at,
    })

    return {
        "message": "Verification code generated. Use the code below to reset your password in this local environment.",
        "demo_reset_code": reset_code,
    }


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordRequest) -> dict[str, Any]:
    db = await get_database()
    normalized_email = payload.email.lower().strip()
    record = await db["password_resets"].find_one({
        "email": normalized_email,
        "code": payload.reset_code.strip(),
    })

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset verification code.",
        )

    if datetime.fromisoformat(record["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset code has expired. Request a new code.",
        )

    await db["users"].update_one(
        {"email": normalized_email},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    await db["password_resets"].delete_many({"email": normalized_email})
    return {"message": "Password updated successfully. You can now log in with your new password."}


@router.get("/me")
async def get_me(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"user": sanitize_user(current_user)}
