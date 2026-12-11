"""Routes for the Round 3 AI Voice Interview session."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import require_student
from app.db.store import store
from app.models.auth import UserPublic
from app.models.interview import (
    InterviewAnswerRequest,
    InterviewFinishResponse,
    InterviewTurnFeedback,
    StartInterviewResponse,
)
from app.services.ai_interviewer import (
    evaluate_interview_answer,
    generate_company_questions,
    summarize_interview,
)
from app.services.progression import apply_round_result

router = APIRouter(prefix="/api/interview", tags=["AI Voice Interview"])


def _get_unlocked_interview_drive(drive_id: str, student_id: str) -> tuple[dict, dict]:
    drive = store.get_drive_by_id(drive_id)
    if not drive:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Placement drive not found.",
        )
    if drive["student_id"] != student_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this placement drive.",
        )
    if drive["round_statuses"].get("interview") != "unlocked":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Interview round is currently {drive['round_statuses'].get('interview')}.",
        )
    company = store.get_company_by_id(drive["company_id"])
    return drive, company


@router.post("/{drive_id}/start", response_model=StartInterviewResponse)
def start_voice_interview(
    drive_id: str,
    student: UserPublic = Depends(require_student),
):
    """Initialize or resume the AI Voice Interview session for Round 3."""
    drive, company = _get_unlocked_interview_drive(drive_id, student.id)

    session = store.get_interview_session(drive_id)
    if not session:
        questions = generate_company_questions(company)
        session = store.save_interview_session(
            drive_id,
            {"questions": questions, "turns_by_qid": {}},
        )

    existing_turns = list(session["turns_by_qid"].values())
    return StartInterviewResponse(
        drive=drive,
        questions=session["questions"],
        existing_turns=existing_turns,
    )


@router.post("/{drive_id}/answer", response_model=InterviewTurnFeedback)
def submit_interview_answer(
    drive_id: str,
    payload: InterviewAnswerRequest,
    student: UserPublic = Depends(require_student),
):
    """Evaluate one spoken/typed interview answer and return instant AI feedback."""
    _, company = _get_unlocked_interview_drive(drive_id, student.id)
    session = store.get_interview_session(drive_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interview session has not been started yet.",
        )

    question = next(
        (q for q in session["questions"] if q["id"] == payload.question_id), None
    )
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview question not found.",
        )

    turn = evaluate_interview_answer(question, payload.answer_text, company)
    session["turns_by_qid"][payload.question_id] = turn
    store.save_interview_session(drive_id, session)
    return turn


@router.post("/{drive_id}/complete", response_model=InterviewFinishResponse)
def complete_voice_interview(
    drive_id: str,
    student: UserPublic = Depends(require_student),
):
    """Finalize the interview, compute overall Round 3 score, and complete the drive."""
    drive, company = _get_unlocked_interview_drive(drive_id, student.id)
    session = store.get_interview_session(drive_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interview session has not been started yet.",
        )

    ordered_turns = [
        session["turns_by_qid"][q["id"]]
        for q in session["questions"]
        if q["id"] in session["turns_by_qid"]
    ]
    if not ordered_turns:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please answer at least one interview question before completing.",
        )

    summary_data = summarize_interview(ordered_turns, company)
    interview_score = summary_data["score"]

    apply_round_result(drive, "interview", interview_score)
    cutoff = drive["cutoffs"]["interview"]
    passed = drive["round_statuses"]["interview"] == "passed"

    summary_text = (
        f"Congratulations! You cleared {drive['company_name']}'s AI Voice Interview ({interview_score}% >= {cutoff}%) and completed the placement drive."
        if passed
        else f"Interview score {interview_score}% was below the {cutoff}% cutoff for {drive['company_name']}."
    )
    drive["round_feedback"]["interview"] = summary_text
    session["summary_data"] = summary_data
    store.save_interview_session(drive_id, session)
    store.save_drive(drive)
    store.record_activity(
        student_id=student.id,
        event_type="interview_completed",
        title=f"AI Mock Interview — {drive['company_name']}",
        description=f"Scored {interview_score}% ({'Cleared' if passed else 'Below cutoff'} vs {cutoff}%).",
        drive_id=drive["id"],
        company_name=drive["company_name"],
        score_percent=interview_score,
    )

    return InterviewFinishResponse(
        drive=drive,
        interview_score=interview_score,
        cutoff=cutoff,
        passed=passed,
        summary=summary_text,
        strengths=summary_data["strengths"],
        improvements=summary_data["improvements"],
        turns=ordered_turns,
    )
