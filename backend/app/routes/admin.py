"""Admin-only routes for managing companies, questions, test cutoffs, and student results."""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import require_admin
from app.db.store import store
from app.models.admin import (
    AdminDriveRow,
    AdminOverviewStats,
    AdminQuestionsResponse,
    CodingCreateRequest,
    CompanyCreateRequest,
    McqCreateRequest,
    TestConfigUpdateRequest,
)
from app.models.auth import UserPublic
from app.models.company import CompanyProfile

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin Management"],
    dependencies=[Depends(require_admin)],
)


@router.get("/overview", response_model=AdminOverviewStats)
def get_admin_overview():
    """Return summary metrics for the Admin Control Center."""
    return store.get_admin_stats()


@router.get("/companies", response_model=List[CompanyProfile])
def admin_list_companies():
    """List all configured hiring companies."""
    return store.list_companies()


@router.post(
    "/companies",
    response_model=CompanyProfile,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_company(payload: CompanyCreateRequest):
    """Create a new company hiring profile."""
    return store.create_company(payload.model_dump())


@router.delete("/companies/{company_id}")
def admin_delete_company(company_id: str):
    """Delete a company profile by ID."""
    if not store.delete_company(company_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found.",
        )
    return {"deleted": True, "company_id": company_id}


@router.patch("/tests/{company_id}", response_model=CompanyProfile)
def admin_update_test_config(company_id: str, payload: TestConfigUpdateRequest):
    """Update round cutoffs and test durations for a company."""
    updated = store.update_company(company_id, payload.model_dump())
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found.",
        )
    return updated


@router.get("/questions", response_model=AdminQuestionsResponse)
def admin_list_questions():
    """Return all Aptitude MCQs, Technical MCQs, and Coding challenges."""
    mcqs = list(store.mcqs_by_id.values())
    coding_problems = store.list_coding_problems()
    return AdminQuestionsResponse(mcqs=mcqs, coding_problems=coding_problems)


@router.post("/questions/mcq", status_code=status.HTTP_201_CREATED)
def admin_create_mcq(payload: McqCreateRequest):
    """Add a new Aptitude or Technical MCQ to the question bank."""
    return store.create_mcq(payload.model_dump())


@router.delete("/questions/mcq/{question_id}")
def admin_delete_mcq(question_id: str):
    """Remove an MCQ from the question bank."""
    if not store.delete_mcq(question_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found.",
        )
    return {"deleted": True, "question_id": question_id}


@router.post("/questions/coding", status_code=status.HTTP_201_CREATED)
def admin_create_coding_problem(payload: CodingCreateRequest):
    """Add a new Python coding challenge to the assessment bank."""
    return store.create_coding_problem(payload.model_dump())


@router.delete("/questions/coding/{problem_id}")
def admin_delete_coding_problem(problem_id: str):
    """Remove a coding challenge from the assessment bank."""
    if not store.delete_coding_problem(problem_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Coding problem not found.",
        )
    return {"deleted": True, "problem_id": problem_id}


@router.get("/results", response_model=List[AdminDriveRow])
def admin_list_results(
    company_id: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
):
    """List all student placement drive results with optional company/status filters."""
    return store.list_all_drives_for_admin(
        company_id=company_id,
        status_filter=status_filter,
    )
