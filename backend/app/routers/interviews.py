from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.config import INTERVIEW_AUDIO_DIR, settings
from app.db import get_database
from app.security import get_current_user
from app.services.analytics_service import log_activity, sync_journey_auto_milestones
from app.services.interview_ai import (
    build_interview_questions,
    evaluate_interview_answer,
    evaluate_interview_audio_with_gemini,
    summarize_interview_session,
)

router = APIRouter(prefix="/api/interviews", tags=["AI Mock Interviews"])

MAX_AUDIO_BYTES = 15 * 1024 * 1024  # 15 MB


def default_integrity_state(camera_consent: bool = False, mic_consent: bool = False) -> dict[str, Any]:
    return {
        "camera_consented": camera_consent,
        "mic_consented": mic_consent,
        "camera_monitoring_active": camera_consent,
        "camera_toggled_off_count": 0,
        "tab_switch_count": 0,
        "focus_warning_count": 0,
        "attention_anomaly_count": 0,
        "face_visibility_interruptions": 0,
        "multiple_faces_count": 0,
        "flagged_for_review": False,
        "status": "No issues detected",
        "events": [],
    }


def compute_integrity_status(integrity: dict[str, Any]) -> str:
    if integrity.get("flagged_for_review") or integrity.get("focus_warning_count", 0) >= 3:
        return "FLAGGED_FOR_REVIEW"
    if integrity.get("attention_anomaly_count", 0) >= 2 or integrity.get("multiple_faces_count", 0) >= 1:
        return "Multiple attention anomalies detected"
    if (
        integrity.get("tab_switch_count", 0) > 0
        or integrity.get("focus_warning_count", 0) > 0
        or integrity.get("attention_anomaly_count", 0) == 1
        or integrity.get("face_visibility_interruptions", 0) > 0
        or integrity.get("camera_toggled_off_count", 0) > 0
    ):
        return "Minor interruptions"
    return "No issues detected"


class StartInterviewRequest(BaseModel):
    company_id: str = Field(..., min_length=2)
    job_role: str = Field(..., min_length=2, max_length=100)
    difficulty: Literal["Beginner", "Intermediate", "Hard"] = "Intermediate"
    round_focus: Literal["mixed", "company_technical", "hr_behavioral"] = "mixed"
    response_mode: Literal["voice_audio", "text"] = "voice_audio"
    camera_consent: bool = False
    mic_consent: bool = False


class SubmitAnswerRequest(BaseModel):
    question_index: int = Field(..., ge=0, le=20)
    answer: str = Field(..., min_length=2, max_length=4000)
    answer_mode: Literal["text", "voice"] = "text"


class IntegrityEventRequest(BaseModel):
    event_type: Literal[
        "tab_switch",
        "window_blur",
        "attention_anomaly",
        "sustained_gaze_deviation",
        "face_visibility_loss",
        "multiple_faces",
        "camera_off",
        "camera_on",
    ]
    detail: str = Field(default="", max_length=240)
    warning_number: int = Field(default=0, ge=0, le=10)


@router.get("/capabilities")
async def get_interview_capabilities(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {
        "direct_audio_ai_enabled": bool(settings.gemini_api_key),
        "gemini_model": settings.gemini_model if settings.gemini_api_key else None,
        "allow_continue_after_flag": True,
    }


@router.post("/start", status_code=status.HTTP_201_CREATED)
async def start_interview(
    payload: StartInterviewRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    company = await db["companies"].find_one({"id": payload.company_id})
    company_name = company["name"] if company else "Target Tech Company"
    company_industry = company.get("industry", "Product & Technology") if company else None

    fallback_questions = build_interview_questions(company_name, payload.job_role.strip(), payload.difficulty)

    # Pull company-tailored questions from database interview_questions bank when available
    db_iv_docs = await db["interview_questions"].find({}).to_list(length=2000)
    matched_tech: list[dict[str, Any]] = []
    matched_hr: list[dict[str, Any]] = []
    for doc in db_iv_docs:
        applicable = doc.get("applicable_company_ids") or []
        inds = doc.get("applicable_industries") or []
        in_company = doc.get("company_id") == payload.company_id or payload.company_id in applicable
        in_shared = "*" in applicable or (company_industry and company_industry in inds)
        if not (in_company or in_shared):
            continue
        if doc.get("recruitment_round") == "HR & Behavioral":
            matched_hr.append(doc)
        else:
            matched_tech.append(doc)

    # Prioritize exact company items first
    matched_tech.sort(key=lambda d: (0 if d.get("company_id") == payload.company_id else 1, d.get("id", "")))
    matched_hr.sort(key=lambda d: (0 if d.get("company_id") == payload.company_id else 1, d.get("id", "")))

    chosen_docs: list[dict[str, Any]] = []
    if payload.round_focus == "hr_behavioral":
        chosen_docs = matched_hr[:5]
    elif payload.round_focus == "company_technical":
        chosen_docs = matched_tech[:5]
    else:
        chosen_docs = matched_tech[:3] + matched_hr[:2]

    questions = []
    for idx, doc in enumerate(chosen_docs[:5]):
        pts = doc.get("expected_answer_points") or []
        sks = doc.get("skills_assessed") or []
        kw_tokens = list({w.lower() for phrase in (sks + pts[:2]) for w in phrase.replace("/", " ").split() if len(w) > 3})[:8]
        prefix = f"[{company_name} • {payload.job_role.strip()}] " if idx == 0 and f"[{company_name}" not in doc["question"] else ""
        questions.append({
            "index": idx,
            "topic": doc.get("topic", doc.get("category", "Interview")),
            "question": f"{prefix}{doc['question']}",
            "keywords": kw_tokens or ["architecture", "design", "tradeoff", "scale", "testing"],
            "expected_answer_points": pts,
            "evaluation_rubric": doc.get("evaluation_rubric", ""),
            "follow_up_questions": doc.get("follow_up_questions", []),
            "source_label": doc.get("source_label", "Company-Inspired Practice"),
        })

    if len(questions) < 5:
        for fb in fallback_questions:
            if len(questions) >= 5:
                break
            questions.append({**fb, "index": len(questions)})
    now = datetime.now(timezone.utc).isoformat()
    session_doc = {
        "id": f"interview-{uuid.uuid4().hex[:10]}",
        "user_id": current_user["id"],
        "company_id": payload.company_id,
        "company_name": company_name,
        "job_role": payload.job_role.strip(),
        "difficulty": payload.difficulty,
        "response_mode": payload.response_mode,
        "status": "in_progress",
        "questions": questions,
        "turns": [],
        "overall_score": 0,
        "has_evaluated_scores": False,
        "scores": {
            "communication": 0,
            "confidence": 0,
            "technical_accuracy": 0,
            "answer_quality": 0,
        },
        "recommendations": [],
        "integrity": default_integrity_state(payload.camera_consent, payload.mic_consent),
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
        "audio": None,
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
        "has_evaluated_scores": summary["has_evaluated_scores"],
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


@router.post("/{session_id}/audio-answer")
async def submit_interview_audio_answer(
    session_id: str,
    question_index: int = Form(...),
    duration_seconds: float = Form(0.0),
    audio: UploadFile = File(...),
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
    if question_index < 0 or question_index >= len(questions):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid question index.")

    audio_bytes = await audio.read()
    if len(audio_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Recorded audio file is empty.")
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Recorded audio exceeds 15 MB limit.")

    ext = Path(audio.filename or "recording.webm").suffix.lower() or ".webm"
    if ext not in {".webm", ".ogg", ".wav", ".mp3", ".mp4", ".m4a"}:
        ext = ".webm"

    stored_name = f"{session_id}_q{question_index}_{uuid.uuid4().hex[:6]}{ext}"
    dest = INTERVIEW_AUDIO_DIR / stored_name
    dest.write_bytes(audio_bytes)

    q_obj = questions[question_index]
    gemini_feedback = await evaluate_interview_audio_with_gemini(
        q_obj,
        audio_bytes,
        audio.content_type or "audio/webm",
        session.get("difficulty", "Intermediate"),
    )

    rounded_dur = round(max(0.0, duration_seconds), 1)
    if gemini_feedback:
        feedback = gemini_feedback
    else:
        feedback = {
            "communication": None,
            "confidence": None,
            "technical_accuracy": None,
            "answer_quality": None,
            "evaluated": False,
            "evaluation_source": "audio_recorded_unscored",
            "matched_keywords": [],
            "missing_keywords": [],
            "summary": (
                f"Audio response recorded and saved ({rounded_dur}s). "
                "Direct AI audio evaluation is not active (GEMINI_API_KEY is not configured on the backend); "
                "your spoken answer was stored for playback without AI grading."
            ),
            "interviewer_reply": (
                f"Recorded your {rounded_dur}s audio answer. You can replay it anytime or proceed to the next question."
            ),
        }

    audio_meta = {
        "stored_name": stored_name,
        "mime_type": audio.content_type or "audio/webm",
        "size_bytes": len(audio_bytes),
        "duration_seconds": rounded_dur,
        "recorded_at": datetime.now(timezone.utc).isoformat(),
    }

    turns = [t for t in session.get("turns", []) if t.get("question_index") != question_index]
    turns.append({
        "question_index": question_index,
        "topic": q_obj.get("topic", "Technical"),
        "question": q_obj["question"],
        "answer": f"[Audio response recorded — {rounded_dur}s]",
        "answer_mode": "voice_audio",
        "audio": audio_meta,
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
        "has_evaluated_scores": summary["has_evaluated_scores"],
        "scores": summary["scores"],
        "recommendations": summary["recommendations"],
        "status": "completed" if is_complete else "in_progress",
        "completed_at": now if is_complete else session.get("completed_at"),
    }
    await db["interview_sessions"].update_one({"id": session_id}, {"$set": updates})

    if is_complete:
        label = (
            f"Completed {session['company_name']} {session['job_role']} AI Voice Interview ({summary['overall_score']}%)"
            if summary["has_evaluated_scores"]
            else f"Completed {session['company_name']} {session['job_role']} AI Voice Interview (Audio Recorded)"
        )
        await log_activity(db, current_user["id"], "interview", label, 30)
        await sync_journey_auto_milestones(db, current_user["id"])

    updated = await db["interview_sessions"].find_one({"id": session_id})
    return {
        "turn_feedback": feedback,
        "session": {k: v for k, v in updated.items() if k != "_id"},
        "is_completed": is_complete,
    }


@router.get("/{session_id}/audio/{question_index}")
async def get_interview_audio(
    session_id: str,
    question_index: int,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> FileResponse:
    db = await get_database()
    session = await db["interview_sessions"].find_one({
        "id": session_id,
        "user_id": current_user["id"],
    })
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")

    turn = next((t for t in session.get("turns", []) if t.get("question_index") == question_index), None)
    audio_meta = (turn or {}).get("audio")
    if not audio_meta or not audio_meta.get("stored_name"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio recording not found.")

    file_path = INTERVIEW_AUDIO_DIR / audio_meta["stored_name"]
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio file missing on server.")

    return FileResponse(
        path=file_path,
        media_type=audio_meta.get("mime_type", "audio/webm"),
        filename=audio_meta["stored_name"],
    )


@router.post("/{session_id}/integrity-event")
async def record_integrity_event(
    session_id: str,
    payload: IntegrityEventRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    session = await db["interview_sessions"].find_one({
        "id": session_id,
        "user_id": current_user["id"],
    })
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")

    integrity = session.get("integrity") or default_integrity_state()
    events = integrity.get("events", [])
    now = datetime.now(timezone.utc).isoformat()

    evt_type = payload.event_type
    category = "focus" if evt_type in ("tab_switch", "window_blur") else (
        "camera" if evt_type in ("camera_off", "camera_on") else "attention"
    )

    if evt_type in ("tab_switch", "window_blur"):
        integrity["tab_switch_count"] = integrity.get("tab_switch_count", 0) + 1
        integrity["focus_warning_count"] = min(3, integrity.get("focus_warning_count", 0) + 1)
        if integrity["focus_warning_count"] >= 3:
            integrity["flagged_for_review"] = True
    elif evt_type in ("attention_anomaly", "sustained_gaze_deviation"):
        integrity["attention_anomaly_count"] = integrity.get("attention_anomaly_count", 0) + 1
    elif evt_type == "face_visibility_loss":
        integrity["face_visibility_interruptions"] = integrity.get("face_visibility_interruptions", 0) + 1
    elif evt_type == "multiple_faces":
        integrity["multiple_faces_count"] = integrity.get("multiple_faces_count", 0) + 1
        integrity["attention_anomaly_count"] = integrity.get("attention_anomaly_count", 0) + 1
    elif evt_type == "camera_off":
        integrity["camera_monitoring_active"] = False
        integrity["camera_toggled_off_count"] = integrity.get("camera_toggled_off_count", 0) + 1
    elif evt_type == "camera_on":
        integrity["camera_monitoring_active"] = True

    events.append({
        "id": str(uuid.uuid4())[:8],
        "timestamp": now,
        "category": category,
        "event_type": evt_type,
        "warning_number": payload.warning_number,
        "detail": payload.detail,
    })
    integrity["events"] = events
    integrity["status"] = compute_integrity_status(integrity)

    await db["interview_sessions"].update_one(
        {"id": session_id},
        {"$set": {"integrity": integrity}},
    )
    return {"integrity": integrity}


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

    integrity = session.get("integrity") or default_integrity_state()
    integrity["status"] = compute_integrity_status(integrity)

    await db["interview_sessions"].update_one(
        {"id": session_id},
        {
            "$set": {
                "status": "completed",
                "overall_score": summary["overall_score"],
                "has_evaluated_scores": summary["has_evaluated_scores"],
                "scores": summary["scores"],
                "recommendations": summary["recommendations"],
                "integrity": integrity,
                "completed_at": now,
            }
        },
    )
    if turns:
        label = (
            f"Completed {session['company_name']} {session['job_role']} AI Interview ({summary['overall_score']}%)"
            if summary["has_evaluated_scores"]
            else f"Completed {session['company_name']} {session['job_role']} AI Voice Interview (Audio Recorded)"
        )
        await log_activity(db, current_user["id"], "interview", label, max(15, len(turns) * 6))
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


@router.get("/{session_id}")
async def get_interview_session(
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
    return {"session": {k: v for k, v in session.items() if k != "_id"}}
