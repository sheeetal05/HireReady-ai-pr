"""
AI Interviewer service for HireReady AI.

Uses the Gemini API when GEMINI_API_KEY is configured in `.env`, and
automatically falls back to a deterministic concept-aware local evaluator
so the platform works smoothly even without external keys.
"""

import json
from typing import Dict, List, Optional

import httpx

from app.core.config import settings


def get_ai_mode() -> str:
    """Return the active AI engine mode for health/status reporting."""
    return "gemini_api" if settings.GEMINI_API_KEY else "local_evaluator"


def _call_gemini_json(prompt_text: str) -> Optional[dict]:
    """Call Gemini generateContent API expecting a JSON response; return None on error."""
    if not settings.GEMINI_API_KEY:
        return None

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    )
    body = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.4,
        },
    }

    try:
        response = httpx.post(url, json=body, timeout=15.0)
        response.raise_for_status()
        data = response.json()
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(raw_text)
    except Exception:
        return None


def _generate_local_questions(company: dict) -> List[dict]:
    """Fallback deterministic interview questions tailored to the target company."""
    company_name = company["name"]
    role_title = company["role_title"]
    tags = company.get("tags", ["Problem Solving", "CS Fundamentals"])
    primary_skill = tags[0] if tags else "Data Structures"
    secondary_skill = tags[1] if len(tags) > 1 else "Databases & APIs"

    return [
        {
            "id": "int-q1",
            "topic": "Introduction & Project Depth",
            "prompt": (
                f"Welcome to your {company_name} interview for the {role_title} role. "
                "Tell me about yourself and walk me through one technical project you built, "
                "including the architecture and your specific contribution."
            ),
            "expected_concepts": [
                "project",
                "built",
                "backend",
                "frontend",
                "database",
                "api",
                "architecture",
                "challenge",
            ],
        },
        {
            "id": "int-q2",
            "topic": f"Core Skill: {primary_skill}",
            "prompt": (
                f"At {company_name}, {primary_skill} is essential. Explain how you approach "
                f"optimizing a solution for time and space complexity, and give an example "
                "of choosing the right data structure."
            ),
            "expected_concepts": [
                "complexity",
                "time",
                "space",
                "hash",
                "array",
                "tree",
                "optimize",
                "tradeoff",
            ],
        },
        {
            "id": "int-q3",
            "topic": f"Applied Engineering: {secondary_skill}",
            "prompt": (
                f"Suppose a feature involving {secondary_skill} suddenly slows down in production. "
                "How would you debug, isolate the bottleneck, and prevent it from happening again?"
            ),
            "expected_concepts": [
                "logs",
                "debug",
                "database",
                "index",
                "cache",
                "latency",
                "monitor",
                "test",
            ],
        },
        {
            "id": "int-q4",
            "topic": "Behavioral & Role Fit",
            "prompt": (
                f"Why do you want to join {company_name} as a {role_title}, and tell me about a "
                "time you resolved a disagreement or tight deadline in a team."
            ),
            "expected_concepts": [
                "team",
                "communication",
                "deadline",
                "learn",
                "collaborate",
                "ownership",
                "impact",
                "feedback",
            ],
        },
    ]


def generate_company_questions(company: dict) -> List[dict]:
    """Generate 4 structured interview questions using Gemini API or local fallback."""
    if settings.GEMINI_API_KEY:
        prompt = (
            f"You are a technical interviewer at {company['name']} hiring for {company['role_title']}. "
            f"Key skills: {', '.join(company.get('tags', []))}. "
            "Return JSON with key 'questions' containing exactly 4 objects, each with keys: "
            "'id' ('int-q1'..'int-q4'), 'topic', 'prompt', and 'expected_concepts' (list of 5 keywords)."
        )
        ai_data = _call_gemini_json(prompt)
        if ai_data and isinstance(ai_data.get("questions"), list) and len(ai_data["questions"]) == 4:
            return ai_data["questions"]

    return _generate_local_questions(company)


def _evaluate_local_answer(question: dict, answer_text: str, company: dict) -> dict:
    cleaned = " ".join(answer_text.strip().split())
    lower = cleaned.lower()
    word_count = len(cleaned.split())
    matched = [kw for kw in question.get("expected_concepts", []) if kw in lower]

    if word_count >= 45:
        depth_score = 45
    elif word_count >= 25:
        depth_score = 36
    elif word_count >= 12:
        depth_score = 25
    else:
        depth_score = 12

    concept_score = min(40, len(matched) * 10)
    structure_markers = ("because", "for example", "first", "then", "result", "learned", "therefore")
    structure_hits = sum(1 for m in structure_markers if m in lower)
    structure_score = min(15, 5 + structure_hits * 5) if word_count >= 12 else 0

    total = round(min(100.0, float(depth_score + concept_score + structure_score)), 1)

    if total >= 80:
        feedback = (
            f"Strong, well-structured response for {company['name']}. You covered key ideas "
            f"({', '.join(matched[:3]) if matched else 'clear explanation'}) with good detail."
        )
    elif total >= 60:
        feedback = (
            "Good foundation. Adding a concrete example or quantifying the outcome will make "
            "this answer even more compelling."
        )
    else:
        feedback = (
            "Your answer was brief. Try using the STAR method (Situation, Task, Action, Result) "
            "and mentioning specific technical terms or tradeoffs."
        )

    return {
        "question_id": question["id"],
        "topic": question["topic"],
        "question_prompt": question["prompt"],
        "answer_text": cleaned,
        "score": total,
        "feedback": feedback,
        "matched_concepts": matched,
    }


def evaluate_interview_answer(question: dict, answer_text: str, company: dict) -> dict:
    """Score a candidate's response using Gemini API or local fallback."""
    cleaned = " ".join(answer_text.strip().split())
    if settings.GEMINI_API_KEY:
        prompt = (
            f"Evaluate this candidate answer for {company['name']} ({company['role_title']}).\n"
            f"Question ({question['topic']}): {question['prompt']}\n"
            f"Candidate Answer: {cleaned}\n"
            "Return JSON with keys: 'score' (number 0-100), 'feedback' (2 concise sentences), "
            "and 'matched_concepts' (list of covered technical/behavioral concepts)."
        )
        ai_data = _call_gemini_json(prompt)
        if ai_data and isinstance(ai_data.get("score"), (int, float)):
            return {
                "question_id": question["id"],
                "topic": question["topic"],
                "question_prompt": question["prompt"],
                "answer_text": cleaned,
                "score": round(max(0.0, min(100.0, float(ai_data["score"]))), 1),
                "feedback": str(ai_data.get("feedback", "Response evaluated.")),
                "matched_concepts": list(ai_data.get("matched_concepts", [])),
            }

    return _evaluate_local_answer(question, answer_text, company)


def summarize_interview(turns: List[dict], company: dict) -> Dict[str, object]:
    """Aggregate turn scores into an overall interview score, strengths, and improvements."""
    if not turns:
        return {
            "score": 0.0,
            "strengths": [],
            "improvements": ["No interview responses were submitted."],
        }

    avg_score = round(sum(t["score"] for t in turns) / len(turns), 1)

    if settings.GEMINI_API_KEY:
        transcript = "\n".join(
            f"- {t['topic']} (Score {t['score']}%): {t['answer_text']}" for t in turns
        )
        prompt = (
            f"Summarize this mock interview for {company['name']} ({company['role_title']}).\n"
            f"{transcript}\n"
            "Return JSON with keys: 'strengths' (2 concise bullet strings) and "
            "'improvements' (2 concise bullet strings)."
        )
        ai_data = _call_gemini_json(prompt)
        if ai_data and isinstance(ai_data.get("strengths"), list) and isinstance(ai_data.get("improvements"), list):
            return {
                "score": avg_score,
                "strengths": [str(s) for s in ai_data["strengths"][:3]],
                "improvements": [str(i) for i in ai_data["improvements"][:3]],
            }

    strengths: List[str] = []
    improvements: List[str] = []
    sorted_turns = sorted(turns, key=lambda t: t["score"], reverse=True)
    best = sorted_turns[0]
    weakest = sorted_turns[-1]

    if best["score"] >= 70:
        strengths.append(f"Strongest area: {best['topic']} ({best['score']}%).")
    if sum(len(t["answer_text"].split()) for t in turns) / len(turns) >= 30:
        strengths.append("Provided detailed, articulate explanations across questions.")
    if not strengths:
        strengths.append(f"Completed all {len(turns)} interview stages for {company['name']}.")

    if weakest["score"] < 70:
        improvements.append(
            f"Deepen answers in '{weakest['topic']}' ({weakest['score']}%) with concrete examples."
        )
    if avg_score < company["interview_cutoff"]:
        improvements.append(
            "Practice structuring responses with clear problem -> approach -> impact steps."
        )
    if not improvements:
        improvements.append("Maintain this clarity and back answers with metrics in final HR rounds.")

    return {
        "score": avg_score,
        "strengths": strengths,
        "improvements": improvements,
    }
