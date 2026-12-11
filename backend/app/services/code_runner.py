"""
Safe subprocess-based Python code evaluator for coding assessment problems.

Each submission executes in a fresh short-lived Python subprocess with a strict
timeout so infinite loops or syntax errors cannot hang or crash the API server.
"""

import json
import subprocess
import sys
from typing import Dict, List

_RUNNER_SCRIPT = r"""
import json
import sys

payload = json.loads(sys.stdin.read())
code = payload["code"]
fn_name = payload["function_name"]
cases = payload["cases"]

namespace = {}
results = []

try:
    exec(compile(code, "<student_submission>", "exec"), namespace)
except Exception as exc:
    for idx, case in enumerate(cases, start=1):
        results.append({
            "case_number": idx,
            "is_sample": case.get("is_sample", True),
            "passed": False,
            "args": case["args"],
            "expected": case["expected"],
            "actual": None,
            "error": f"Syntax/Compile Error: {type(exc).__name__}: {exc}",
        })
    print(json.dumps({"results": results}))
    sys.exit(0)

fn = namespace.get(fn_name)
if not callable(fn):
    for idx, case in enumerate(cases, start=1):
        results.append({
            "case_number": idx,
            "is_sample": case.get("is_sample", True),
            "passed": False,
            "args": case["args"],
            "expected": case["expected"],
            "actual": None,
            "error": f"Function '{fn_name}' not found. Please keep the starter function signature.",
        })
    print(json.dumps({"results": results}))
    sys.exit(0)

for idx, case in enumerate(cases, start=1):
    args = case["args"]
    expected = case["expected"]
    try:
        actual = fn(*args)
        passed = actual == expected
        results.append({
            "case_number": idx,
            "is_sample": case.get("is_sample", True),
            "passed": bool(passed),
            "args": args,
            "expected": expected,
            "actual": actual,
            "error": None if passed else None,
        })
    except Exception as exc:
        results.append({
            "case_number": idx,
            "is_sample": case.get("is_sample", True),
            "passed": False,
            "args": args,
            "expected": expected,
            "actual": None,
            "error": f"{type(exc).__name__}: {exc}",
        })

print(json.dumps({"results": results}))
"""


def evaluate_python_submission(
    *,
    problem: dict,
    code: str,
    include_hidden: bool = True,
    timeout_seconds: float = 2.5,
) -> dict:
    """Run a student's Python function against sample (and optionally hidden) test cases."""
    raw_cases: List[dict] = []
    for case in problem["sample_cases"]:
        raw_cases.append(
            {"args": case["args"], "expected": case["expected"], "is_sample": True}
        )
    if include_hidden:
        for case in problem["hidden_cases"]:
            raw_cases.append(
                {"args": case["args"], "expected": case["expected"], "is_sample": False}
            )

    if not code or not code.strip():
        empty_results = [
            {
                "case_number": idx,
                "is_sample": c["is_sample"],
                "passed": False,
                "args": c["args"],
                "expected": c["expected"],
                "actual": None,
                "error": "No code submitted.",
            }
            for idx, c in enumerate(raw_cases, start=1)
        ]
        return {
            "problem_id": problem["id"],
            "title": problem["title"],
            "passed_count": 0,
            "total_count": len(empty_results),
            "score_percent": 0.0,
            "cases": empty_results,
        }

    stdin_payload = json.dumps(
        {
            "code": code,
            "function_name": problem["function_name"],
            "cases": raw_cases,
        }
    )

    try:
        completed = subprocess.run(
            [sys.executable, "-c", _RUNNER_SCRIPT],
            input=stdin_payload,
            capture_output=True,
            text=True,
            timeout=timeout_seconds,
        )
        if completed.returncode != 0:
            raise RuntimeError(completed.stderr.strip() or "Execution failed.")
        parsed = json.loads(completed.stdout)
        results: List[Dict] = parsed["results"]
    except subprocess.TimeoutExpired:
        results = [
            {
                "case_number": idx,
                "is_sample": c["is_sample"],
                "passed": False,
                "args": c["args"],
                "expected": c["expected"],
                "actual": None,
                "error": "Time Limit Exceeded (2.5s). Check for infinite loops.",
            }
            for idx, c in enumerate(raw_cases, start=1)
        ]
    except Exception as exc:
        results = [
            {
                "case_number": idx,
                "is_sample": c["is_sample"],
                "passed": False,
                "args": c["args"],
                "expected": c["expected"],
                "actual": None,
                "error": f"Runner Error: {exc}",
            }
            for idx, c in enumerate(raw_cases, start=1)
        ]

    passed_count = sum(1 for r in results if r["passed"])
    total_count = len(results)
    score_percent = round((passed_count / total_count) * 100, 1) if total_count else 0.0

    return {
        "problem_id": problem["id"],
        "title": problem["title"],
        "passed_count": passed_count,
        "total_count": total_count,
        "score_percent": score_percent,
        "cases": results,
    }
