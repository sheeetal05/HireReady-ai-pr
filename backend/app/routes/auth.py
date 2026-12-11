"""Authentication routes for Student registration, Student/Admin login, and profile checks."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
    to_public_user,
    verify_password,
)
from app.db.store import store
from app.models.auth import (
    AuthResponse,
    LoginRequest,
    StudentRegisterRequest,
    UserPublic,
)
from app.models.student import ProfileUpdateRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_student(payload: StudentRegisterRequest):
    """Register a new student account and immediately issue a JWT access token."""
    existing = store.get_user_by_email(payload.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    user_record = store.create_student(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        college=payload.college or "",
        branch=payload.branch or "",
    )
    store.record_activity(
        student_id=user_record["id"],
        event_type="registered",
        title="Account Created",
        description="Joined HireReady AI placement preparation platform.",
    )
    token = create_access_token(user_id=user_record["id"], role=user_record["role"])
    return AuthResponse(access_token=token, user=to_public_user(user_record))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    """Authenticate either a student or an admin and return a signed JWT."""
    user_record = store.get_user_by_email(payload.email)
    if not user_record or not verify_password(payload.password, user_record["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user_id=user_record["id"], role=user_record["role"])
    return AuthResponse(access_token=token, user=to_public_user(user_record))


@router.get("/me", response_model=UserPublic)
def read_current_user(current_user: UserPublic = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return current_user


@router.patch("/profile", response_model=UserPublic)
def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: UserPublic = Depends(get_current_user),
):
    """Update profile information for the currently authenticated user."""
    updated = store.update_user_profile(
        current_user.id,
        {
            "name": payload.name.strip(),
            "college": payload.college.strip(),
            "branch": payload.branch.strip(),
            "target_role": payload.target_role.strip(),
            "skills": [s.strip() for s in payload.skills if s.strip()],
            "bio": payload.bio.strip(),
        },
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )
    return to_public_user(updated)


@router.get("/admin-check")
def admin_access_check(admin_user: UserPublic = Depends(require_admin)):
    """Protected admin-only endpoint to verify role-based access control."""
    return {
        "status": "authorized",
        "message": f"Welcome, {admin_user.name}. Admin access verified.",
        "admin_email": admin_user.email,
    }
