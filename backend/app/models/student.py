"""Pydantic schemas for student dashboard metrics, journey milestones, and profile updates."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


MilestoneStatus = Literal["completed", "in_progress", "pending"]


class ActivityRecord(BaseModel):
    """Timestamped student activity event recorded by the backend."""

    id: str
    student_id: str
    event_type: str
    title: str
    description: str
    drive_id: Optional[str] = None
    company_name: Optional[str] = None
    score_percent: Optional[float] = None
    timestamp: str


class AchievementBadge(BaseModel):
    """Preparation badge unlocked strictly from verified student progress."""

    id: str
    title: str
    description: str
    unlocked: bool
    unlocked_at: Optional[str] = None


class SkillTrackProgress(BaseModel):
    """Aggregated progress for Aptitude, Technical/Coding, or Interview."""

    attempted: int
    passed: int
    average_score: Optional[float] = None
    best_score: Optional[float] = None
    progress_percent: float


class TargetCompanySummary(BaseModel):
    """Active/started company drive progress displayed on Home Dashboard."""

    drive_id: str
    company_id: str
    company_name: str
    role_title: str
    package_lpa: str
    difficulty: str
    current_round: str
    status: str
    progress_percent: float
    updated_at: str


class RecommendedTask(BaseModel):
    """Next actionable preparation step derived from the student's actual state."""

    id: str
    title: str
    description: str
    action_label: str
    route: str
    priority: Literal["high", "medium", "low"]


class StudentDashboardResponse(BaseModel):
    """Complete factual summary for the Student Home Dashboard."""

    student_name: str
    overall_progress_percent: float
    readiness_score: Optional[float] = None
    readiness_label: str
    total_drives: int
    assessments_attempted: int
    assessments_completed: int
    mock_interviews_completed: int
    average_score: Optional[float] = None
    streak_days: int
    aptitude_progress: SkillTrackProgress
    technical_progress: SkillTrackProgress
    interview_progress: SkillTrackProgress
    target_companies: List[TargetCompanySummary]
    recommended_tasks: List[RecommendedTask]
    recent_activities: List[ActivityRecord]
    achievements: List[AchievementBadge]


class JourneyMilestone(BaseModel):
    """Single milestone node on the Preparation Journey timeline."""

    id: str
    title: str
    description: str
    status: MilestoneStatus
    completed_at: Optional[str] = None
    progress_percent: int
    detail: str = ""


class StudentJourneyResponse(BaseModel):
    """Preparation journey timeline and chronological activity records."""

    completed_count: int
    total_milestones: int
    overall_journey_percent: float
    streak_days: int
    milestones: List[JourneyMilestone]
    activities: List[ActivityRecord]


class CategoryAggregate(BaseModel):
    """Topic-level accuracy aggregated across all submitted assessments."""

    category: str
    correct: int
    total: int
    accuracy_percent: float


class StudentAnalyticsResponse(BaseModel):
    """Cross-drive performance analytics for the Progress Analytics page."""

    total_drives: int
    selected_drives: int
    average_aptitude: Optional[float] = None
    average_technical: Optional[float] = None
    average_interview: Optional[float] = None
    overall_average: Optional[float] = None
    category_accuracy: List[CategoryAggregate]
    strengths: List[str]
    improvements: List[str]
    drives: List[dict]


class ProfileUpdateRequest(BaseModel):
    """Editable student profile fields."""

    name: str = Field(..., min_length=2, max_length=80)
    college: str = Field(default="", max_length=120)
    branch: str = Field(default="", max_length=80)
    target_role: str = Field(default="", max_length=100)
    skills: List[str] = Field(default_factory=list)
    bio: str = Field(default="", max_length=400)
