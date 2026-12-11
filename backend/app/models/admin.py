"""Pydantic schemas for Admin management of companies, questions, tests, and results."""

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from app.models.assessment import SampleTestCase
from app.models.company import DifficultyLevel


class AdminOverviewStats(BaseModel):
    """High-level KPI counts shown at the top of the Admin Dashboard."""

    total_students: int
    total_companies: int
    total_mcqs: int
    total_coding_problems: int
    total_drives: int
    selected_drives: int
    average_score: float


class CompanyCreateRequest(BaseModel):
    """Payload to create or update a company hiring track."""

    name: str = Field(..., min_length=2, max_length=80)
    industry: str = Field(..., min_length=2, max_length=80)
    role_title: str = Field(..., min_length=2, max_length=100)
    package_lpa: str = Field(..., min_length=2, max_length=40)
    difficulty: DifficultyLevel = "Medium"
    description: str = Field(..., min_length=5, max_length=400)
    aptitude_cutoff: int = Field(default=60, ge=0, le=100)
    technical_cutoff: int = Field(default=60, ge=0, le=100)
    interview_cutoff: int = Field(default=60, ge=0, le=100)
    aptitude_duration_min: int = Field(default=15, ge=5, le=120)
    technical_duration_min: int = Field(default=30, ge=5, le=180)
    tags: List[str] = Field(default_factory=list)


class TestConfigUpdateRequest(BaseModel):
    """Payload for updating round cutoffs and test durations for a company."""

    aptitude_cutoff: int = Field(..., ge=0, le=100)
    technical_cutoff: int = Field(..., ge=0, le=100)
    interview_cutoff: int = Field(..., ge=0, le=100)
    aptitude_duration_min: int = Field(..., ge=5, le=120)
    technical_duration_min: int = Field(..., ge=5, le=180)


class McqCreateRequest(BaseModel):
    """Payload to add a new Aptitude or Technical MCQ."""

    round_type: Literal["aptitude", "technical"]
    category: str = Field(..., min_length=2, max_length=60)
    difficulty: DifficultyLevel = "Medium"
    prompt: str = Field(..., min_length=5, max_length=500)
    options: List[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(default="", max_length=500)


class CodingCaseInput(BaseModel):
    """Test case input/expected output provided by Admin."""

    args: List
    expected: object
    explanation: str = ""


class CodingCreateRequest(BaseModel):
    """Payload to add a new Python coding challenge."""

    title: str = Field(..., min_length=2, max_length=100)
    difficulty: DifficultyLevel = "Medium"
    description: str = Field(..., min_length=10, max_length=1000)
    function_name: str = Field(..., min_length=2, max_length=60)
    starter_code: str = Field(..., min_length=10)
    sample_cases: List[SampleTestCase] = Field(..., min_length=1)
    hidden_cases: List[CodingCaseInput] = Field(default_factory=list)


class AdminQuestionsResponse(BaseModel):
    """Full question bank visible to admins."""

    mcqs: List[dict]
    coding_problems: List[dict]


class AdminDriveRow(BaseModel):
    """Student placement drive summary row in Admin Results."""

    drive_id: str
    student_id: str
    student_name: str
    student_email: str
    company_id: str
    company_name: str
    role_title: str
    allocation_mode: str
    current_round: str
    status: str
    scores: Dict[str, Optional[float]]
    overall_score: float
    updated_at: str
