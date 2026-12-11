"""Pydantic schemas for performance analytics and the student leaderboard."""

from typing import List, Literal, Optional
from pydantic import BaseModel

from app.models.company import DriveSession
from app.models.interview import InterviewTurnFeedback


class RoundBreakdown(BaseModel):
    """Score comparison against company cutoff for one recruitment round."""

    round_name: str
    label: str
    status: str
    score: Optional[float]
    cutoff: int
    feedback: str


class DriveAnalyticsResponse(BaseModel):
    """Comprehensive post-drive performance report and recommendations."""

    drive: DriveSession
    overall_score: float
    readiness_band: Literal["Hire Ready", "Competitive", "Needs Practice"]
    rounds: List[RoundBreakdown]
    strengths: List[str]
    weaknesses: List[str]
    recommendations: List[str]
    interview_turns: List[InterviewTurnFeedback] = []


class LeaderboardEntry(BaseModel):
    """Ranked row displayed on the Student Leaderboard."""

    rank: int
    drive_id: str
    student_id: str
    student_name: str
    college: str
    branch: str
    company_id: str
    company_name: str
    role_title: str
    overall_score: float
    aptitude_score: Optional[float]
    technical_score: Optional[float]
    interview_score: Optional[float]
    status: str
    updated_at: str
