"""Pydantic schemas for companies and student placement drive sessions."""

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


DifficultyLevel = Literal["Easy", "Medium", "Hard"]
AllocationMode = Literal["manual", "random"]
RoundName = Literal["aptitude", "technical", "interview"]
RoundStatus = Literal["locked", "unlocked", "passed", "failed"]
DriveStatus = Literal["in_progress", "selected", "eliminated"]


class CompanyProfile(BaseModel):
    """Represents a hiring company and its round cutoff rules."""

    id: str
    name: str
    industry: str
    role_title: str
    package_lpa: str
    difficulty: DifficultyLevel
    description: str
    aptitude_cutoff: int = Field(..., ge=0, le=100)
    technical_cutoff: int = Field(..., ge=0, le=100)
    interview_cutoff: int = Field(..., ge=0, le=100)
    aptitude_duration_min: int = 15
    technical_duration_min: int = 30
    tags: List[str] = []


class StartDriveRequest(BaseModel):
    """Request payload when a student selects a company or requests random allocation."""

    mode: AllocationMode = "manual"
    company_id: Optional[str] = None


class DriveSession(BaseModel):
    """Tracks a student's progress across all recruitment rounds for one company."""

    id: str
    student_id: str
    student_name: str
    company_id: str
    company_name: str
    role_title: str
    difficulty: DifficultyLevel
    allocation_mode: AllocationMode
    current_round: Literal["aptitude", "technical", "interview", "completed", "eliminated"]
    status: DriveStatus
    round_statuses: Dict[RoundName, RoundStatus]
    cutoffs: Dict[RoundName, int]
    scores: Dict[RoundName, Optional[float]]
    started_at: str
    updated_at: str


class StartDriveResponse(BaseModel):
    """Response returned when a new placement drive begins."""

    drive: DriveSession
    company: CompanyProfile
