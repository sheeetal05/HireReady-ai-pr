"""Routes for Aptitude and Technical (MCQ + Coding) assessments and auto-progression."""

from collections import defaultdict
from typing import Dict, List, Tuple

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import require_student
from app.db.store import store
from app.models.assessment import (
    AptitudeSubmitRequest,
    AptitudeTestResponse,
    CodingProblemPublic,
    CodingProblemResult,
    McqQuestionPublic,
    RoundSubmissionResponse,
    RunCodeRequest,
    TechnicalSubmitRequest,
    TechnicalTestResponse,
)
from app.models.auth import UserPublic
from app.services.code_runner import evaluate_python_submission
from app.services.progression import apply_round_result

router = APIRouter(prefix="/api/assessments", tags=["Assessments"])


def _get_owned_drive(drive_id: str, student_id: str) -> dict:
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
    return drive


def _ensure_round_unlocked(drive: dict, round_name: str) -> None:
    round_status = drive["round_statuses"].get(round_name)
    if round_status != "unlocked":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Round '{round_name}' is currently {round_status} and cannot be submitted.",
        )


def _grade_mcqs(questions: list, answers: dict) -> Tuple[float, list]:
    correct_count = 0
    feedback = []
    for q in questions:
        selected = answers.get(q["id"])
        is_correct = selected is not None and selected == q["correct_index"]
        if is_correct:
            correct_count += 1
        feedback.append(
            {
                "question_id": q["id"],
                "category": q.get("category", "General"),
                "prompt": q["prompt"],
                "options": q["options"],
                "selected_index": selected,
                "correct_index": q["correct_index"],
                "is_correct": is_correct,
                "explanation": q["explanation"],
            }
        )
    score_pct = round((correct_count / len(questions)) * 100, 1) if questions else 0.0
    return score_pct, feedback


def _build_round_insights(
    mcq_feedback: List[dict],
    coding_feedback: List[dict],
    round_name: str,
    cutoff: int,
    score_percent: float,
) -> Tuple[List[dict], List[str], List[str]]:
    """Generate topic-level accuracy, exact mistakes made, and tailored study suggestions."""
    counts_by_cat: Dict[str, List[int]] = defaultdict(lambda: [0, 0])
    unanswered_count = 0
    wrong_items = []

    for item in mcq_feedback:
        cat = item["category"]
        counts_by_cat[cat][1] += 1
        if item["is_correct"]:
            counts_by_cat[cat][0] += 1
        else:
            wrong_items.append(item)
            if item["selected_index"] is None:
                unanswered_count += 1

    category_breakdown = []
    weak_categories = []
    for cat, (correct, total) in counts_by_cat.items():
        acc = round((correct / total) * 100, 1) if total else 0.0
        category_breakdown.append(
            {
                "category": cat,
                "correct": correct,
                "total": total,
                "accuracy_percent": acc,
            }
        )
        if acc < 70.0:
            weak_categories.append((cat, correct, total, acc))

    category_breakdown.sort(key=lambda c: c["accuracy_percent"])

    mistakes: List[str] = []
    suggestions: List[str] = []

    if unanswered_count > 0:
        mistakes.append(
            f"Left {unanswered_count} MCQ(s) unanswered, losing easy potential marks."
        )
        suggestions.append(
            "Keep an eye on the countdown timer and attempt every MCQ since there is no negative marking."
        )

    for cat, correct, total, acc in weak_categories[:4]:
        mistakes.append(f"Low accuracy in {cat}: {correct}/{total} correct ({acc}%).")
        suggestions.append(
            f"Revise {cat} fundamentals and practice 10-15 timed problems in this topic."
        )

    for item in wrong_items[:3]:
        selected_txt = (
            item["options"][item["selected_index"]]
            if item["selected_index"] is not None
            and 0 <= item["selected_index"] < len(item["options"])
            else "Not answered"
        )
        correct_txt = item["options"][item["correct_index"]]
        mistakes.append(
            f"Missed ({item['category']}): chose '{selected_txt}' instead of '{correct_txt}'."
        )

    for prob in coding_feedback:
        if prob["passed_count"] < prob["total_count"]:
            failed_cases = [c for c in prob["cases"] if not c["passed"]]
            first_err = failed_cases[0].get("error") if failed_cases else None
            detail = f" ({first_err})" if first_err else ""
            mistakes.append(
                f"Coding '{prob['title']}': passed {prob['passed_count']}/{prob['total_count']} test cases{detail}."
            )
            suggestions.append(
                f"For '{prob['title']}', test edge cases (duplicates, negative numbers, empty inputs) using 'Run Sample Tests' before submitting."
            )

    if not mistakes:
        mistakes.append("No mistakes detected — you answered every question and test case accurately!")
    if not suggestions:
        if score_percent >= cutoff:
            suggestions.append(
                f"Great accuracy in {round_name.title()}! Maintain your pace and attempt harder company tiers next."
            )
        else:
            suggestions.append(
                "Review the explanations below carefully and retry another mock drive to cross the cutoff."
            )

    return category_breakdown, mistakes, suggestions


def _to_public_mcq(question: dict) -> McqQuestionPublic:
    return McqQuestionPublic(
        id=question["id"],
        round_type=question["round_type"],
        category=question["category"],
        difficulty=question["difficulty"],
        prompt=question["prompt"],
        options=question["options"],
    )


def _to_public_coding(problem: dict) -> CodingProblemPublic:
    return CodingProblemPublic(
        id=problem["id"],
        title=problem["title"],
        difficulty=problem["difficulty"],
        description=problem["description"],
        function_name=problem["function_name"],
        starter_code=problem["starter_code"],
        sample_cases=problem["sample_cases"],
    )


@router.get("/{drive_id}/aptitude", response_model=AptitudeTestResponse)
def get_aptitude_test(
    drive_id: str,
    student: UserPublic = Depends(require_student),
):
    """Fetch Aptitude MCQs for an unlocked placement drive."""
    drive = _get_owned_drive(drive_id, student.id)
    _ensure_round_unlocked(drive, "aptitude")
    company = store.get_company_by_id(drive["company_id"])
    questions = [_to_public_mcq(q) for q in store.list_mcqs("aptitude")]

    return AptitudeTestResponse(
        drive=drive,
        duration_minutes=company["aptitude_duration_min"] if company else 35,
        questions=questions,
    )


@router.post("/{drive_id}/aptitude/submit", response_model=RoundSubmissionResponse)
def submit_aptitude_test(
    drive_id: str,
    payload: AptitudeSubmitRequest,
    student: UserPublic = Depends(require_student),
):
    """Grade Aptitude MCQs, build progress insights, and auto-unlock Round 2 if passed."""
    drive = _get_owned_drive(drive_id, student.id)
    _ensure_round_unlocked(drive, "aptitude")

    questions = store.list_mcqs("aptitude")
    score_pct, mcq_feedback = _grade_mcqs(questions, payload.answers)

    apply_round_result(drive, "aptitude", score_pct)
    cutoff = drive["cutoffs"]["aptitude"]
    passed = drive["round_statuses"]["aptitude"] == "passed"

    category_breakdown, mistakes, suggestions = _build_round_insights(
        mcq_feedback=mcq_feedback,
        coding_feedback=[],
        round_name="aptitude",
        cutoff=cutoff,
        score_percent=score_pct,
    )

    summary = (
        f"Cleared Aptitude cutoff ({score_pct}% >= {cutoff}%). Round 2: Technical & Coding is now unlocked!"
        if passed
        else f"Scored {score_pct}%, below the {cutoff}% cutoff for {drive['company_name']}."
    )
    drive["round_feedback"]["aptitude"] = summary
    drive.setdefault("round_reports", {})["aptitude"] = {
        "category_breakdown": category_breakdown,
        "mistakes_summary": mistakes,
        "improvement_suggestions": suggestions,
    }
    store.save_drive(drive)
    store.record_activity(
        student_id=student.id,
        event_type="aptitude_completed",
        title=f"Aptitude Assessment — {drive['company_name']}",
        description=f"Scored {score_pct}% ({'Passed' if passed else 'Below cutoff'} vs {cutoff}%).",
        drive_id=drive["id"],
        company_name=drive["company_name"],
        score_percent=score_pct,
    )

    return RoundSubmissionResponse(
        drive=drive,
        round_name="aptitude",
        score_percent=score_pct,
        cutoff=cutoff,
        passed=passed,
        summary=summary,
        mcq_score_percent=score_pct,
        category_breakdown=category_breakdown,
        mistakes_summary=mistakes,
        improvement_suggestions=suggestions,
        mcq_feedback=mcq_feedback,
    )


@router.get("/{drive_id}/technical", response_model=TechnicalTestResponse)
def get_technical_test(
    drive_id: str,
    student: UserPublic = Depends(require_student),
):
    """Fetch Technical MCQs and Coding problems once Round 2 is unlocked."""
    drive = _get_owned_drive(drive_id, student.id)
    _ensure_round_unlocked(drive, "technical")
    company = store.get_company_by_id(drive["company_id"])

    mcqs = [_to_public_mcq(q) for q in store.list_mcqs("technical")]
    coding_problems = [_to_public_coding(p) for p in store.list_coding_problems()]

    return TechnicalTestResponse(
        drive=drive,
        duration_minutes=company["technical_duration_min"] if company else 30,
        mcqs=mcqs,
        coding_problems=coding_problems,
    )


@router.post("/code/run", response_model=CodingProblemResult)
def run_sample_code(
    payload: RunCodeRequest,
    student: UserPublic = Depends(require_student),
):
    """Run a student's Python solution against visible sample cases before submitting."""
    problem = store.get_coding_problem_by_id(payload.problem_id)
    if not problem:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Coding problem not found.",
        )

    return evaluate_python_submission(
        problem=problem,
        code=payload.code,
        include_hidden=False,
    )


@router.post("/{drive_id}/technical/submit", response_model=RoundSubmissionResponse)
def submit_technical_test(
    drive_id: str,
    payload: TechnicalSubmitRequest,
    student: UserPublic = Depends(require_student),
):
    """
    Grade Technical MCQs (50%) and Coding challenges (50%), generate topic/mistake
    insights, and automatically unlock Round 3 if the cutoff is met.
    """
    drive = _get_owned_drive(drive_id, student.id)
    _ensure_round_unlocked(drive, "technical")

    mcqs = store.list_mcqs("technical")
    mcq_pct, mcq_feedback = _grade_mcqs(mcqs, payload.mcq_answers)

    coding_problems = store.list_coding_problems()
    coding_feedback = []
    for problem in coding_problems:
        code = payload.coding_submissions.get(problem["id"], "")
        coding_feedback.append(
            evaluate_python_submission(problem=problem, code=code, include_hidden=True)
        )

    coding_pct = (
        round(
            sum(item["score_percent"] for item in coding_feedback) / len(coding_feedback),
            1,
        )
        if coding_feedback
        else 0.0
    )

    combined_score = round((0.5 * mcq_pct) + (0.5 * coding_pct), 1)
    apply_round_result(drive, "technical", combined_score)

    cutoff = drive["cutoffs"]["technical"]
    passed = drive["round_statuses"]["technical"] == "passed"

    category_breakdown, mistakes, suggestions = _build_round_insights(
        mcq_feedback=mcq_feedback,
        coding_feedback=coding_feedback,
        round_name="technical",
        cutoff=cutoff,
        score_percent=combined_score,
    )

    summary = (
        f"Cleared Technical round ({combined_score}% >= {cutoff}%). Round 3: AI Interview is unlocked!"
        if passed
        else f"Combined Technical score {combined_score}% did not meet the {cutoff}% cutoff."
    )
    drive["round_feedback"]["technical"] = summary
    drive.setdefault("round_reports", {})["technical"] = {
        "mcq_score_percent": mcq_pct,
        "coding_score_percent": coding_pct,
        "category_breakdown": category_breakdown,
        "mistakes_summary": mistakes,
        "improvement_suggestions": suggestions,
    }
    store.save_drive(drive)
    store.record_activity(
        student_id=student.id,
        event_type="technical_completed",
        title=f"Technical Assessment — {drive['company_name']}",
        description=f"Combined {combined_score}% (MCQ {mcq_pct}% / Coding {coding_pct}%).",
        drive_id=drive["id"],
        company_name=drive["company_name"],
        score_percent=combined_score,
    )
    store.record_activity(
        student_id=student.id,
        event_type="coding_completed",
        title=f"Coding Challenges — {drive['company_name']}",
        description=f"Achieved {coding_pct}% across coding test cases.",
        drive_id=drive["id"],
        company_name=drive["company_name"],
        score_percent=coding_pct,
    )

    return RoundSubmissionResponse(
        drive=drive,
        round_name="technical",
        score_percent=combined_score,
        cutoff=cutoff,
        passed=passed,
        summary=summary,
        mcq_score_percent=mcq_pct,
        coding_score_percent=coding_pct,
        category_breakdown=category_breakdown,
        mistakes_summary=mistakes,
        improvement_suggestions=suggestions,
        mcq_feedback=mcq_feedback,
        coding_feedback=coding_feedback,
    )
