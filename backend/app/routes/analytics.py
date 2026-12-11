"""Routes for final placement drive analytics, feedback, and the student leaderboard."""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import get_current_user
from app.db.store import compute_overall_score, store
from app.models.analytics import (
    DriveAnalyticsResponse,
    LeaderboardEntry,
    RoundBreakdown,
)
from app.models.auth import UserPublic

router = APIRouter(prefix="/api", tags=["Analytics & Leaderboard"])

ROUND_LABELS = {
    "aptitude": "Round 1: Aptitude Assessment",
    "technical": "Round 2: Technical & Coding",
    "interview": "Round 3: AI Voice Interview",
}


@router.get("/analytics/drive/{drive_id}", response_model=DriveAnalyticsResponse)
def get_drive_analytics(
    drive_id: str,
    current_user: UserPublic = Depends(get_current_user),
):
    """Build a detailed performance report and actionable feedback for a placement drive."""
    drive = store.get_drive_by_id(drive_id)
    if not drive:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Placement drive not found.",
        )

    if current_user.role != "admin" and drive["student_id"] != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view these analytics.",
        )

    overall_score = compute_overall_score(drive)
    if overall_score >= 75 and drive["status"] == "selected":
        readiness_band = "Hire Ready"
    elif overall_score >= 55:
        readiness_band = "Competitive"
    else:
        readiness_band = "Needs Practice"

    rounds: List[RoundBreakdown] = []
    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    for r_key in ("aptitude", "technical", "interview"):
        score = drive["scores"].get(r_key)
        cutoff = drive["cutoffs"].get(r_key, 60)
        r_status = drive["round_statuses"].get(r_key, "locked")
        feedback = drive.get("round_feedback", {}).get(
            r_key,
            "Round not completed yet." if score is None else f"Scored {score}% (Cutoff {cutoff}%).",
        )
        rounds.append(
            RoundBreakdown(
                round_name=r_key,
                label=ROUND_LABELS[r_key],
                status=r_status,
                score=score,
                cutoff=cutoff,
                feedback=feedback,
            )
        )

        if score is not None:
            if score >= cutoff + 10:
                strengths.append(f"Strong performance in {ROUND_LABELS[r_key]} ({score}%).")
            elif score < cutoff:
                weaknesses.append(
                    f"{ROUND_LABELS[r_key]} ({score}%) fell short of the {cutoff}% cutoff."
                )

    if not strengths:
        strengths.append(f"Completed assessment rounds for {drive['company_name']}.")
    if not weaknesses:
        weaknesses.append("No major cutoff gaps detected across completed rounds.")

    if drive["scores"].get("aptitude") is not None and drive["scores"]["aptitude"] < 75:
        recommendations.append("Practice timed quantitative & logical puzzles to boost speed.")
    if drive["scores"].get("technical") is not None and drive["scores"]["technical"] < 75:
        recommendations.append("Review core CS fundamentals (DSA, SQL, OS) and edge-case testing.")
    if drive["scores"].get("interview") is not None and drive["scores"]["interview"] < 75:
        recommendations.append("Use the STAR method and mention concrete metrics in voice answers.")
    if not recommendations:
        recommendations.append(
            f"You are well-prepared for {drive['company_name']}-tier drives—try a harder company next!"
        )

    interview_session = store.get_interview_session(drive_id)
    turns = list(interview_session["turns_by_qid"].values()) if interview_session else []

    return DriveAnalyticsResponse(
        drive=drive,
        overall_score=overall_score,
        readiness_band=readiness_band,
        rounds=rounds,
        strengths=strengths,
        weaknesses=weaknesses,
        recommendations=recommendations,
        interview_turns=turns,
    )


@router.get("/leaderboard", response_model=List[LeaderboardEntry])
def get_student_leaderboard(company_id: Optional[str] = Query(default=None)):
    """Return ranked student performances, optionally filtered by company."""
    return store.get_leaderboard(company_id=company_id)
