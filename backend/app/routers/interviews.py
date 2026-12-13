from datetime import datetime, timezone
from typing import Any, Literal
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.db import get_database
from app.security import get_current_user
from app.services.analytics_service import log_activity, sync_journey_auto_milestones
from app.services.interview_ai import (
    build_interview_questions,
    evaluate_interview_answer,
    summarize_interview_session,
)

router = APIRouter(prefix="/api/interviews", tags=["AI Mock Interviews"])


class StartInterviewRequest(BaseModel):
    company_id: str = Field(..., min_length=2)
    job_role: str = Field(..., min_length=2, max_length=100)
    difficulty: Literal["Beginner", "Intermediate", "Hard"] = "Intermediate"


class SubmitAnswerRequest(BaseModel):
    question_index: int = Field(..., ge=0, le=20)
    answer: str = Field(..., min_length=2, max_length=4000)
    answer_mode: Literal["text", "voice"] = "text"


@router.post("/start", status_code=status.HTTP_201_CREATED)
async def start_interview(
    payload: StartInterviewRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    company = await db["companies"].find_one({"id": payload.company_id})
    company_name = company["name"] if company else "Target Tech Company"

    questions = build_interview_questions(company_name, payload.job_role.strip(), payload.difficulty)
    now = datetime.now(timezone.utc).isoformat()
    session_doc = {
        "id": f"interview-{uuid.uuid4().hex[:10]}",
        "user_id": current_user["id"],
        "company_id": payload.company_id,
        "company_name": company_name,
        "job_role": payload.job_role.strip(),
        "difficulty": payload.difficulty,
        "status": "in_progress",
        "questions": questions,
        "turns": [],
        "overall_score": 0,
        "scores": {
            "communication": 0,
            "confidence": 0,
            "technical_accuracy": 0,
            "answer_quality": 0,
        },
        "recommendations": [],
        "created_at": now,
        "completed_at": None,
    }
    await db["interview_sessions"].insert_one(session_doc)

    clean = {k: v for k, v in session_doc.items() if k != "_id"}
    return {"session": clean}


@router.post("/{session_id}/answer")
async def submit_interview_answer(
    session_id: str,
    payload: SubmitAnswerRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    session = await db["interview_sessions"].find_one({
        "id": session_id,
        "user_id": current_user["id"],
    })
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")

    questions = session.get("questions", [])
    if payload.question_index >= len(questions):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid question index.")

    q_obj = questions[payload.question_index]
    feedback = evaluate_interview_answer(
        q_obj,
        payload.answer,
        session.get("difficulty", "Intermediate"),
        payload.answer_mode,
    )

    turns = [t for t in session.get("turns", []) if t.get("question_index") != payload.question_index]
    turns.append({
        "question_index": payload.question_index,
        "topic": q_obj.get("topic", "Technical"),
        "question": q_obj["question"],
        "answer": payload.answer.strip(),
        "answer_mode": payload.answer_mode,
        "feedback": feedback,
    })
    turns.sort(key=lambda t: t["question_index"])

    is_complete = len(turns) >= len(questions)
    summary = summarize_interview_session(
        turns,
        session.get("company_name", "Target Company"),
        session.get("difficulty", "Intermediate"),
    )
    now = datetime.now(timezone.utc).isoformat()

    updates: dict[str, Any] = {
        "turns": turns,
        "overall_score": summary["overall_score"],
        "scores": summary["scores"],
        "recommendations": summary["recommendations"],
        "status": "completed" if is_complete else "in_progress",
        "completed_at": now if is_complete else session.get("completed_at"),
    }
    await db["interview_sessions"].update_one({"id": session_id}, {"$set": updates})

    if is_complete:
        await log_activity(
            db,
            current_user["id"],
            "interview",
            f"Completed {session['company_name']} {session['job_role']} AI Interview ({summary['overall_score']}%)",
            30,
        )
        await sync_journey_auto_milestones(db, current_user["id"])

    updated = await db["interview_sessions"].find_one({"id": session_id})
    return {
        "turn_feedback": feedback,
        "session": {k: v for k, v in updated.items() if k != "_id"},
        "is_completed": is_complete,
    }


@router.post("/{session_id}/complete")
async def complete_interview(
    session_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    session = await db["interview_sessions"].find_one({
        "id": session_id,
        "user_id": current_user["id"],
    })
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")

    turns = session.get("turns", [])
    summary = summarize_interview_session(
        turns,
        session.get("company_name", "Target Company"),
        session.get("difficulty", "Intermediate"),
    )
    now = datetime.now(timezone.utc).isoformat()

    await db["interview_sessions"].update_one(
        {"id": session_id},
        {
            "$set": {
                "status": "completed",
                "overall_score": summary["overall_score"],
                "scores": summary["scores"],
                "recommendations": summary["recommendations"],
                "completed_at": now,
            }
        },
    )
    if turns:
        await log_activity(
            db,
            current_user["id"],
            "interview",
            f"Completed {session['company_name']} {session['job_role']} AI Interview ({summary['overall_score']}%)",
            max(15, len(turns) * 6),
        )
        await sync_journey_auto_milestones(db, current_user["id"])

    updated = await db["interview_sessions"].find_one({"id": session_id})
    return {"session": {k: v for k, v in updated.items() if k != "_id"}}


@router.get("/history")
async def get_interview_history(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    sessions = await db["interview_sessions"].find({"user_id": current_user["id"]}).to_list(length=100)
    sessions.sort(key=lambda s: s.get("created_at", ""), reverse=True)
    return {
        "sessions": [
            {k: v for k, v in s.items() if k != "_id"}
            for s in sessions
        ]
    }
