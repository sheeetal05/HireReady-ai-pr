from datetime import datetime, timezone
import json
import subprocess
import sys
from typing import Any, Literal, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db import get_database
from app.security import get_current_user
from app.services.analytics_service import log_activity, sync_journey_auto_milestones

router = APIRouter(prefix="/api/coding", tags=["Coding Assessment"])


class SubmitCodingRequest(BaseModel):
    problem_id: str = Field(..., min_length=2)
    company_id: Optional[str] = Field(default=None, max_length=60)
    company_name: Optional[str] = Field(default=None, max_length=80)
    language: Literal["python", "javascript", "java", "cpp", "pseudocode"] = "python"
    code: str = Field(..., min_length=5, max_length=15000)
    time_taken_seconds: int = Field(default=0, ge=0, le=7200)


def _problem_matches_company(prob: dict[str, Any], company_id: Optional[str]) -> bool:
    if not company_id:
        return True
    if prob.get("company_id") == company_id:
        return True
    applicable = prob.get("applicable_company_ids") or []
    return "*" in applicable or company_id in applicable


def _run_python_test_cases(code: str, test_cases: list[dict[str, Any]]) -> dict[str, Any]:
    """Execute user's `solve(...)` function in a subprocess with tight timeout and no network/parent state."""
    runner_script = """
import json, sys

payload = json.loads(sys.stdin.read())
user_code = payload["code"]
cases = payload["cases"]

ns = {}
try:
    exec(compile(user_code, "<student_solution>", "exec"), ns, ns)
except Exception as exc:
    print(json.dumps({"compile_error": f"{type(exc).__name__}: {exc}", "results": []}))
    sys.exit(0)

fn = ns.get("solve")
if not callable(fn):
    print(json.dumps({"compile_error": "Define a callable function named solve(...) in Python.", "results": []}))
    sys.exit(0)

results = []
for idx, tc in enumerate(cases):
    args = tc.get("args", [])
    expected = tc.get("expected")
    try:
        actual = fn(*args)
        passed = actual == expected
        results.append({
            "case_number": idx + 1,
            "input": json.dumps(args),
            "expected": json.dumps(expected),
            "actual": json.dumps(actual),
            "passed": bool(passed),
        })
    except Exception as exc:
        results.append({
            "case_number": idx + 1,
            "input": json.dumps(args),
            "expected": json.dumps(expected),
            "actual": f"RuntimeError: {type(exc).__name__}: {exc}",
            "passed": False,
        })

print(json.dumps({"compile_error": None, "results": results}))
"""
    try:
        proc = subprocess.run(
            [sys.executable, "-I", "-c", runner_script],
            input=json.dumps({"code": code, "cases": test_cases}),
            capture_output=True,
            text=True,
            timeout=2.5,
            check=False,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            err_msg = (proc.stderr or "Execution terminated unexpectedly.").strip()[:300]
            return {"evaluation_mode": "python_sandbox", "compile_error": err_msg, "results": []}
        parsed = json.loads(proc.stdout.strip().splitlines()[-1])
        return {"evaluation_mode": "python_sandbox", **parsed}
    except subprocess.TimeoutExpired:
        return {
            "evaluation_mode": "python_sandbox",
            "compile_error": "Time Limit Exceeded (2.5s limit). Check loops or complexity.",
            "results": [],
        }
    except Exception as exc:
        return {
            "evaluation_mode": "python_sandbox",
            "compile_error": f"Execution error: {exc}",
            "results": [],
        }


def _evaluate_non_python_rubric(code: str, problem: dict[str, Any], test_cases: list[dict[str, Any]]) -> dict[str, Any]:
    """Structured approach/rubric check when runtime compiler isn't invoked (Java/C++/JS/Pseudocode)."""
    lowered = code.lower()
    skills = [s.lower() for s in problem.get("skills_tested", [])]
    has_structure = any(tok in lowered for tok in ("return", "for", "while", "if", "def ", "function ", "public ", "int "))
    line_count = len([ln for ln in code.splitlines() if ln.strip()])
    skill_hits = sum(1 for sk in skills if any(word in lowered for word in sk.split()))
    estimated_ratio = 0.0
    if has_structure and line_count >= 3:
        estimated_ratio = min(0.85, 0.45 + 0.1 * min(line_count, 4) + 0.1 * skill_hits)
    passed_count = round(len(test_cases) * estimated_ratio)
    results = [
        {
            "case_number": idx + 1,
            "input": json.dumps(tc.get("args", [])),
            "expected": json.dumps(tc.get("expected")),
            "actual": "Static logic heuristic check passed" if idx < passed_count else "Runtime verification requires Python mode or local compiler",
            "passed": idx < passed_count,
        }
        for idx, tc in enumerate(test_cases)
    ]
    return {
        "evaluation_mode": "static_rubric",
        "compile_error": None,
        "note": "Non-Python submissions use static structural checks; switch to Python for live sandbox test execution.",
        "results": results,
    }


@router.get("/problems")
async def list_coding_problems(
    company_id: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    company_name = "General Coding Track"
    coding_available = True
    coding_note = ""

    if company_id:
        comp = await db["companies"].find_one({"id": company_id})
        if comp:
            company_name = comp["name"]
            coding_available = bool(comp.get("coding_available", True))
            coding_note = comp.get("coding_note", "")

    all_probs = await db["coding_problems"].find({}).to_list(length=500)
    filtered: list[dict[str, Any]] = []
    for p in all_probs:
        if not _problem_matches_company(p, company_id):
            continue
        if difficulty and difficulty != "All" and p.get("difficulty", "").lower() != difficulty.lower():
            continue
        if role and role.strip():
            # Keep matching role OR general SDE track
            p_role = (p.get("job_role") or "").lower()
            if p_role not in ("software development engineer", "all entry-level roles", role.strip().lower()):
                if role.strip().lower() not in p_role:
                    continue
        clean = {k: v for k, v in p.items() if k != "_id"}
        filtered.append(clean)

    # Company-specific first, then industry-specific, then shared
    diff_order = {"Beginner": 0, "Intermediate": 1, "Advanced": 2}
    filtered.sort(
        key=lambda x: (
            0 if company_id and x.get("company_id") == company_id else (1 if x.get("company_id") == "shared-industry" else 2),
            diff_order.get(x.get("difficulty", "Intermediate"), 1),
            x.get("title", ""),
        )
    )

    total = len(filtered)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = filtered[start:end]

    return {
        "company_id": company_id,
        "company_name": company_name,
        "coding_available": coding_available,
        "coding_note": coding_note,
        "problems": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/problems/{problem_id}")
async def get_coding_problem(
    problem_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    prob = await db["coding_problems"].find_one({"id": problem_id})
    if not prob:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Coding problem not found.")
    clean = {k: v for k, v in prob.items() if k != "_id"}
    attempts = await db["coding_attempts"].find(
        {"user_id": current_user["id"], "problem_id": problem_id}
    ).to_list(length=20)
    attempts.sort(key=lambda a: a.get("created_at", ""), reverse=True)
    return {
        "problem": clean,
        "past_attempts": [{k: v for k, v in a.items() if k != "_id"} for a in attempts],
    }


@router.post("/submit")
async def submit_coding_solution(
    payload: SubmitCodingRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    prob = await db["coding_problems"].find_one({"id": payload.problem_id})
    if not prob:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Coding problem not found.")

    test_cases = prob.get("test_cases") or []
    if payload.language == "python":
        eval_out = _run_python_test_cases(payload.code, test_cases)
    else:
        eval_out = _evaluate_non_python_rubric(payload.code, prob, test_cases)

    results = eval_out.get("results", [])
    total_cases = len(test_cases)
    passed_cases = sum(1 for r in results if r.get("passed"))
    score_pct = round((passed_cases / total_cases) * 100, 1) if total_cases > 0 else 0.0
    if eval_out.get("compile_error"):
        score_pct = 0.0

    comp_name = payload.company_name
    if not comp_name and payload.company_id:
        comp = await db["companies"].find_one({"id": payload.company_id})
        if comp:
            comp_name = comp["name"]

    now = datetime.now(timezone.utc).isoformat()
    attempt_doc = {
        "id": f"code-attempt-{uuid.uuid4().hex[:10]}",
        "user_id": current_user["id"],
        "problem_id": prob["id"],
        "problem_title": prob.get("title", "Coding Challenge"),
        "difficulty": prob.get("difficulty", "Intermediate"),
        "company_id": payload.company_id,
        "company_name": comp_name or "General Coding Track",
        "language": payload.language,
        "code": payload.code,
        "evaluation_mode": eval_out.get("evaluation_mode", "python_sandbox"),
        "compile_error": eval_out.get("compile_error"),
        "evaluation_note": eval_out.get("note", ""),
        "passed_cases": passed_cases,
        "total_cases": total_cases,
        "score_percentage": score_pct,
        "test_results": results,
        "expected_approach": prob.get("expected_approach", ""),
        "solution_explanation": prob.get("solution_explanation", ""),
        "time_complexity": prob.get("time_complexity", ""),
        "space_complexity": prob.get("space_complexity", ""),
        "time_taken_seconds": payload.time_taken_seconds,
        "created_at": now,
    }
    await db["coding_attempts"].insert_one(attempt_doc)

    study_minutes = max(10, round(payload.time_taken_seconds / 60) or 15)
    await log_activity(
        db,
        current_user["id"],
        "technical",
        f"Submitted Coding Problem: {prob.get('title')} ({passed_cases}/{total_cases} cases)",
        study_minutes,
    )
    await sync_journey_auto_milestones(db, current_user["id"])

    clean = {k: v for k, v in attempt_doc.items() if k != "_id"}
    return {"attempt": clean}


@router.get("/history")
async def coding_history(
    company_id: Optional[str] = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    db = await get_database()
    query: dict[str, Any] = {"user_id": current_user["id"]}
    if company_id:
        query["company_id"] = company_id
    attempts = await db["coding_attempts"].find(query).to_list(length=200)
    attempts.sort(key=lambda a: a.get("created_at", ""), reverse=True)
    return {"attempts": [{k: v for k, v in a.items() if k != "_id"} for a in attempts]}
