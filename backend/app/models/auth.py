"""Pydantic schemas for authentication requests and user responses."""

from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


UserRole = Literal["student", "admin"]


class StudentRegisterRequest(BaseModel):
    """Data required when a student creates a new account."""

    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    college: Optional[str] = Field(default="", max_length=120)
    branch: Optional[str] = Field(default="", max_length=80)


class LoginRequest(BaseModel):
    """Credentials submitted on the login form."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    """Safe user object returned to the frontend (never includes password hash)."""

    id: str
    name: str
    email: EmailStr
    role: UserRole
    college: str = ""
    branch: str = ""
    target_role: str = ""
    skills: List[str] = Field(default_factory=list)
    bio: str = ""
    created_at: str


class AuthResponse(BaseModel):
    """Response returned after successful registration or login."""

    access_token: str
    token_type: str = "bearer"
    user: UserPublic
