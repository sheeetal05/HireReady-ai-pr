from datetime import datetime, timezone
import random
from typing import Any, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db import get_database
from app.security import get_current_user
from app.services.analytics_service import log_activity, sync_journey_auto_milestones

router = APIRouter(prefix="/api/aptitude", tags=["Aptitude Tests"])


class AnswerItem(BaseModel):
    question_id: str
    selected_index: Optional[int] = None
    marked_for_review: bool = False


class SubmitAptitudeRequest(BaseModel):
    title: str = Field(default="40-Question Placement Aptitude Assessment", max_length=120)
    company_id: Optional[str] = Field(default=None, max_length=60)
    company_name: Optional[str] = Field(default=None, max_length=80)
    answers: list[AnswerItem]
    time_taken_seconds: int = Field(default=0, ge=0, le=7200)


@router.get("/questions")
async def start_aptitude_test(
    count: int = 40,
    company_id: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Return a balanced, randomized aptitude assessment without leaking answer keys."""
    db = await get_database()
    company_name = None
    company_industry = None
    if company_id:
        comp = await db["companies"].find_one({"id": company_id})
        if comp:
            company_name = comp["name"]
            company_industry = comp.get("industry")

    # Merge normalized question_bank (Aptitude) + legacy aptitude_questions without duplicates
    qb_docs = await db["question_bank"].find({"recruitment_round": "Aptitude"}).to_list(length=2000)
    legacy_docs = await db["aptitude_questions"].find({}).to_list(length=2000)
    merged_map: dict[str, dict[str, Any]] = {}
    for q in legacy_docs + qb_docs:
        qid = q["id"]
        # Filter industry-specific items if company known
        inds = q.get("applicable_industries") or []
        if company_industry and inds and "*" not in inds and company_industry not in inds and q.get("company_id") != company_id:
            continue
        merged_map[qid] = q

    all_questions = list(merged_map.values())
    if not all_questions:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question bank is empty.")

    target_count = min(max(count, 10), len(all_questions))

    diff_filter = difficulty.strip() if difficulty and difficulty.strip() != "All" else None
    if diff_filter:
        diff_matches = [q for q in all_questions if q.get("difficulty", "").lower() == diff_filter.lower()]
        other_diffs = [q for q in all_questions if q.get("difficulty", "").lower() != diff_filter.lower()]
        # Use exact difficulty match; supplement only if fewer than target_count
        working_pool = diff_matches + (other_diffs[: max(0, target_count - len(diff_matches))] if len(diff_matches) < target_count else [])
    else:
        working_pool = all_questions

    def _is_company_match(q: dict[str, Any]) -> bool:
        if not company_id:
            return False
        return (
            q.get("company_id") == company_id
            or company_id in (q.get("company_tags") or [])
            or company_id in (q.get("applicable_company_ids") or [])
        )

    by_cat: dict[str, list[dict[str, Any]]] = {}
    for q in working_pool:
        by_cat.setdefault(q["category"], []).append(q)

    selected: list[dict[str, Any]] = []
    per_cat = max(1, target_count // max(1, len(by_cat)))
    leftovers: list[dict[str, Any]] = []

    for cat in sorted(by_cat.keys()):
        pool = by_cat[cat][:]
        if company_id:
            tagged = [q for q in pool if _is_company_match(q)]
            others = [q for q in pool if not _is_company_match(q)]
            random.shuffle(tagged)
            random.shuffle(others)
            pool = tagged + others
        else:
            random.shuffle(pool)
        selected.extend(pool[:per_cat])
        leftovers.extend(pool[per_cat:])

    if len(selected) < target_count:
        if company_id:
            tagged_left = [q for q in leftovers if _is_company_match(q)]
            other_left = [q for q in leftovers if not _is_company_match(q)]
            random.shuffle(tagged_left)
            random.shuffle(other_left)
            leftovers = tagged_left + other_left
        else:
            random.shuffle(leftovers)
        selected.extend(leftovers[: target_count - len(selected)])

    selected = selected[:target_count]
    random.shuffle(selected)

    sanitized_questions = [
        {
            "id": q["id"],
            "index": idx + 1,
            "category": q["category"],
            "topic": q.get("topic", q["category"]),
            "difficulty": q.get("difficulty", "Medium"),
            "source_label": q.get("source_label", "Role-Specific Preparation"),
            "question": q["question"],
            "options": q["options"],
        }
        for idx, q in enumerate(selected)
    ]

    return {
        "test_id": f"test-{uuid.uuid4().hex[:10]}",
        "title": f"Round 1: {company_name} Aptitude Assessment ({len(sanitized_questions)} MCQs)" if company_name else f"Full Placement Aptitude Test ({len(sanitized_questions)} MCQs)",
        "company_id": company_id,
        "company_name": company_name,
        "role": role,
        "difficulty_filter": diff_filter or "All",
        "total_questions": len(sanitized_questions),
        "duration_seconds": max(15 * 60, len(sanitized_questions) * 60),
        "questions": sanitized_questions,
    }


@router.post("/submit")
async def submit_aptitude_test(
    payload: SubmitAptitudeRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if not payload.answers:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No answers submitted.")

    db = await get_database()
    legacy_questions = await db["aptitude_questions"].find({}).to_list(length=2000)
    qb_questions = await db["question_bank"].find({"recruitment_round": "Aptitude"}).to_list(length=2000)
    question_map = {q["id"]: q for q in legacy_questions + qb_questions}

    correct_count = 0
    incorrect_count = 0
    unanswered_count = 0
    category_stats: dict[str, dict[str, int]] = {}
    evaluated_answers = []

    for item in payload.answers:
        q = question_map.get(item.question_id)
        if not q:
            continue
        cat = q["category"]
        category_stats.setdefault(cat, {"correct": 0, "total": 0})
        category_stats[cat]["total"] += 1

        is_unanswered = item.selected_index is None
        is_correct = (not is_unanswered) and (item.selected_index == q["correct_index"])

        if is_unanswered:
            unanswered_count += 1
        elif is_correct:
            correct_count += 1
            category_stats[cat]["correct"] += 1
        else:
            incorrect_count += 1

        evaluated_answers.append({
            "question_id": q["id"],
            "category": cat,
            "difficulty": q.get("difficulty", "Medium"),
            "question": q["question"],
            "options": q["options"],
            "selected_index": item.selected_index,
            "correct_index": q["correct_index"],
            "is_correct": is_correct,
            "marked_for_review": item.marked_for_review,
            "explanation": q.get("explanation", ""),
        })

    total_questions = len(evaluated_answers)
    if total_questions == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Valid questions not found.")

    score_percentage = round((correct_count / total_questions) * 100, 1)
    category_breakdown = [
        {
            "category": cat,
            "correct": vals["correct"],
            "total": vals["total"],
            "percentage": round((vals["correct"] / vals["total"]) * 100, 1) if vals["total"] else 0.0,
        }
        for cat, vals in category_stats.items()
    ]

    now = datetime.now(timezone.utc).isoformat()
    attempt_doc = {
        "id": f"attempt-{uuid.uuid4().hex[:10]}",
        "user_id": current_user["id"],
        "title": payload.title,
        "company_id": payload.company_id,
        "company_name": payload.company_name,
        "total_questions": total_questions,
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "unanswered_count": unanswered_count,
        "score_percentage": score_percentage,
        "time_taken_seconds": payload.time_taken_seconds,
        "category_breakdown": category_breakdown,
        "answers": evaluated_answers,
        "created_at": now,
    }
    await db["aptitude_attempts"].insert_one(attempt_doc)

    study_minutes = max(10, round(payload.time_taken_seconds / 60) or 30)
    await log_activity(
        db,
        current_user["id"],
        "aptitude",
        f"Completed {payload.title} ({score_percentage}%)",
        study_minutes,
    )
    await sync_journey_auto_milestones(db, current_user["id"])

    return {"attempt": {k: v for k, v in attempt_doc.items() if k != "_id"}}


@router.get("/history")
async def get_aptitude_history(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    db = await get_database()
    attempts = await db["aptitude_attempts"].find({"user_id": current_user["id"]}).to_list(length=100)
    attempts.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    summary_list = [
        {
            "id": a["id"],
            "title": a.get("title", "Aptitude Test"),
            "total_questions": a.get("total_questions", 40),
            "correct_count": a.get("correct_count", 0),
            "incorrect_count": a.get("incorrect_count", 0),
            "unanswered_count": a.get("unanswered_count", 0),
            "score_percentage": a.get("score_percentage", 0),
            "time_taken_seconds": a.get("time_taken_seconds", 0),
            "category_breakdown": a.get("category_breakdown", []),
            "created_at": a.get("created_at"),
        }
        for a in attempts
    ]
    return {"attempts": summary_list}


@router.get("/attempts/{attempt_id}")
async def get_aptitude_attempt_detail(
    attempt_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    attempt = await db["aptitude_attempts"].find_one({
        "id": attempt_id,
        "user_id": current_user["id"],
    })
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test attempt not found.")

    all_questions = await db["aptitude_questions"].find({}).to_list(length=500)
    q_map = {q["id"]: q for q in all_questions}

    # Ensure seeded attempts also include full question text/options/explanations on review
    enriched_answers = []
    for ans in attempt.get("answers", []):
        q = q_map.get(ans["question_id"], {})
        enriched_answers.append({
            "question_id": ans["question_id"],
            "category": ans.get("category") or q.get("category", "General"),
            "difficulty": ans.get("difficulty") or q.get("difficulty", "Medium"),
            "question": ans.get("question") or q.get("question", ""),
            "options": ans.get("options") or q.get("options", []),
            "selected_index": ans.get("selected_index"),
            "correct_index": ans.get("correct_index", q.get("correct_index", 0)),
            "is_correct": ans.get("is_correct", False),
            "marked_for_review": ans.get("marked_for_review", False),
            "explanation": ans.get("explanation") or q.get("explanation", ""),
        })

    clean_attempt = {k: v for k, v in attempt.items() if k != "_id"}
    clean_attempt["answers"] = enriched_answers
    return {"attempt": clean_attempt}
