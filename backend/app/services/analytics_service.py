from datetime import date, datetime, timedelta, timezone
from typing import Any
import uuid

from app.seed import default_journey_stages


async def log_activity(
    db: Any,
    user_id: str,
    activity_type: str,
    title: str,
    minutes: int = 20,
) -> None:
    now = datetime.now(timezone.utc)
    await db["activity_logs"].insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": activity_type,
        "title": title,
        "minutes": minutes,
        "date": now.date().isoformat(),
        "created_at": now.isoformat(),
    })


async def get_or_create_journey(db: Any, user_id: str) -> dict[str, Any]:
    doc = await db["journey_progress"].find_one({"user_id": user_id})
    if not doc:
        doc = {
            "id": f"journey-{user_id}",
            "user_id": user_id,
            "stages": default_journey_stages(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        await db["journey_progress"].insert_one(doc)
    return doc


async def sync_journey_auto_milestones(db: Any, user_id: str) -> None:
    """Auto-complete data-backed milestones when student hits real thresholds."""
    journey = await get_or_create_journey(db, user_id)
    user = await db["users"].find_one({"id": user_id}) or {}
    attempts = await db["aptitude_attempts"].find({"user_id": user_id}).to_list(length=100)
    tech_attempts = await db["technical_attempts"].find({"user_id": user_id}).to_list(length=100)
    interviews = await db["interview_sessions"].find({"user_id": user_id, "status": "completed"}).to_list(length=100)
    comp_prog = await db["company_progress"].find({"user_id": user_id, "status": "Ready"}).to_list(length=100)

    has_70_apt = any(a.get("score_percentage", 0) >= 70 for a in attempts)
    has_65_tech = any(t.get("score_percentage", 0) >= 65 for t in tech_attempts)
    has_75_comm = any(iv.get("scores", {}).get("communication", 0) >= 75 for iv in interviews)
    has_resume = bool(user.get("resume"))
    has_intermediate_iv = any(iv.get("difficulty") in ("Intermediate", "Hard") for iv in interviews)
    has_hard_iv = any(iv.get("difficulty") == "Hard" for iv in interviews)
    has_two_ready = len(comp_prog) >= 2

    updates = {
        "apt-2": has_70_apt,
        "tech-1": has_65_tech,
        "comm-3": has_75_comm,
        "res-2": has_resume,
        "mock-1": has_intermediate_iv,
        "mock-2": has_hard_iv,
        "ready-1": has_two_ready,
    }

    changed = False
    for stage in journey.get("stages", []):
        for task in stage.get("tasks", []):
            tid = task.get("id")
            if tid in updates and updates[tid] and not task.get("completed"):
                task["completed"] = True
                changed = True

    if changed:
        journey["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db["journey_progress"].update_one(
            {"user_id": user_id},
            {"$set": {"stages": journey["stages"], "updated_at": journey["updated_at"]}},
        )


def compute_streaks(activity_dates: list[str]) -> dict[str, Any]:
    if not activity_dates:
        return {"current_streak": 0, "longest_streak": 0, "active_today": False}

    unique_days = sorted({date.fromisoformat(d) for d in activity_dates if d})
    if not unique_days:
        return {"current_streak": 0, "longest_streak": 0, "active_today": False}

    today = datetime.now(timezone.utc).date()
    day_set = set(unique_days)
    active_today = today in day_set

    # Current streak: consecutive days ending today or yesterday
    current_streak = 0
    cursor = today if active_today else (today - timedelta(days=1))
    while cursor in day_set:
        current_streak += 1
        cursor -= timedelta(days=1)

    # Longest streak across history
    longest_streak = 0
    run = 0
    prev: date | None = None
    for d in unique_days:
        if prev is not None and (d - prev).days == 1:
            run += 1
        else:
            run = 1
        longest_streak = max(longest_streak, run)
        prev = d

    return {
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "active_today": active_today,
    }


def compute_journey_summary(stages: list[dict[str, Any]]) -> dict[str, Any]:
    enriched_stages = []
    total_tasks = 0
    completed_tasks = 0
    upcoming_tasks = []

    for stage in sorted(stages, key=lambda s: s.get("order", 0)):
        tasks = stage.get("tasks", [])
        st_total = len(tasks)
        st_done = sum(1 for t in tasks if t.get("completed"))
        pct = round((st_done / st_total) * 100) if st_total else 0
        total_tasks += st_total
        completed_tasks += st_done

        for t in tasks:
            if not t.get("completed") and len(upcoming_tasks) < 5:
                upcoming_tasks.append({
                    "id": t["id"],
                    "title": t["title"],
                    "stage_id": stage["id"],
                    "stage_title": stage["title"],
                    "due_label": t.get("due_label", "Upcoming"),
                })

        status = "completed" if pct == 100 else ("in_progress" if pct > 0 else "not_started")
        enriched_stages.append({
            **stage,
            "completed_count": st_done,
            "total_count": st_total,
            "completion_percentage": pct,
            "status": status,
        })

    overall_pct = round((completed_tasks / total_tasks) * 100) if total_tasks else 0
    return {
        "stages": enriched_stages,
        "completed_milestones": completed_tasks,
        "total_milestones": total_tasks,
        "overall_completion": overall_pct,
        "upcoming_tasks": upcoming_tasks,
    }


async def compute_dashboard_analytics(db: Any, user: dict[str, Any]) -> dict[str, Any]:
    user_id = user["id"]
    await sync_journey_auto_milestones(db, user_id)

    attempts = await db["aptitude_attempts"].find({"user_id": user_id}).to_list(length=200)
    attempts.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    tech_attempts = await db["technical_attempts"].find({"user_id": user_id}).to_list(length=200)
    tech_attempts.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    coding_attempts = await db["coding_attempts"].find({"user_id": user_id}).to_list(length=200)
    coding_attempts.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    interviews = await db["interview_sessions"].find({"user_id": user_id, "status": "completed"}).to_list(length=200)
    interviews.sort(key=lambda x: x.get("completed_at") or x.get("created_at", ""), reverse=True)

    journey_doc = await get_or_create_journey(db, user_id)
    journey_summary = compute_journey_summary(journey_doc.get("stages", []))

    logs = await db["activity_logs"].find({"user_id": user_id}).to_list(length=500)
    logs.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    # Aptitude score
    if attempts:
        aptitude_score = round(sum(a.get("score_percentage", 0) for a in attempts) / len(attempts), 1)
    else:
        aptitude_score = 0.0

    # Technical score: blend Round 2 Technical Assessments, Technical & DI aptitude questions, technical interview accuracy, stage tasks, skills
    tech_attempt_scores = [t.get("score_percentage", 0) for t in tech_attempts]
    coding_scores = [c.get("score_percentage", 0) for c in coding_attempts]
    tech_cat_scores = []
    for a in attempts:
        for cat in a.get("category_breakdown", []):
            if "Technical" in cat.get("category", ""):
                tech_cat_scores.append(cat.get("percentage", 0))
    evaluated_interviews = [iv for iv in interviews if iv.get("has_evaluated_scores", True) and iv.get("overall_score", 0) > 0]
    iv_tech_scores = [iv.get("scores", {}).get("technical_accuracy", 0) for iv in evaluated_interviews if iv.get("scores")]
    tech_stage = next((s for s in journey_summary["stages"] if s["id"] == "technical"), None)
    tech_stage_pct = tech_stage["completion_percentage"] if tech_stage else 0
    skills_bonus = min(len(user.get("skills", [])) * 8, 100)

    tech_components = []
    if tech_attempt_scores:
        # Weight dedicated Round 2 Technical Assessments strongly
        avg_tech_test = sum(tech_attempt_scores) / len(tech_attempt_scores)
        tech_components.extend([avg_tech_test, avg_tech_test])
    if coding_scores:
        tech_components.append(sum(coding_scores) / len(coding_scores))
    if tech_cat_scores:
        tech_components.append(sum(tech_cat_scores) / len(tech_cat_scores))
    if iv_tech_scores:
        tech_components.append(sum(iv_tech_scores) / len(iv_tech_scores))
    if tech_stage_pct > 0:
        tech_components.append(tech_stage_pct)
    if skills_bonus > 0 and (attempts or tech_attempts or interviews or tech_stage_pct > 0):
        tech_components.append(skills_bonus)
    technical_score = round(sum(tech_components) / len(tech_components), 1) if tech_components else 0.0

    # Communication score: blend interview communication + confidence + communication stage progress
    comm_scores = [iv.get("scores", {}).get("communication", 0) for iv in evaluated_interviews if iv.get("scores")]
    conf_scores = [iv.get("scores", {}).get("confidence", 0) for iv in evaluated_interviews if iv.get("scores")]
    comm_stage = next((s for s in journey_summary["stages"] if s["id"] == "communication"), None)
    comm_stage_pct = comm_stage["completion_percentage"] if comm_stage else 0

    comm_components = []
    if comm_scores:
        comm_components.append(sum(comm_scores) / len(comm_scores))
    if conf_scores:
        comm_components.append(sum(conf_scores) / len(conf_scores))
    if comm_stage_pct > 0:
        comm_components.append(comm_stage_pct)
    communication_score = round(sum(comm_components) / len(comm_components), 1) if comm_components else 0.0

    # Overall preparation score
    journey_pct = journey_summary["overall_completion"]
    resume_bonus = 100 if user.get("resume") else 35 if user.get("skills") else 0
    if attempts or tech_attempts or interviews or journey_pct > 0:
        overall_score = round(
            0.30 * aptitude_score
            + 0.30 * technical_score
            + 0.25 * communication_score
            + 0.15 * ((journey_pct + resume_bonus) / 2),
            1,
        )
    else:
        overall_score = 0.0

    if overall_score >= 80:
        prep_level = "Placement Ready"
        motivational_msg = "Outstanding momentum! Your scores put you in prime position for top-tier company rounds."
    elif overall_score >= 60:
        prep_level = "Interview Contender"
        motivational_msg = "Strong progress across rounds! A few more timed drills and hard mock interviews will lock in top offers."
    elif overall_score >= 30:
        prep_level = "Building Momentum"
        motivational_msg = "You're building solid consistency. Complete your next mock interview and aptitude set to cross 60%."
    else:
        prep_level = "Foundation"
        motivational_msg = "Every offer starts with day one! Take your first 40-question aptitude test or AI mock interview today."

    # Weekly activity (last 7 days)
    today = datetime.now(timezone.utc).date()
    logs_by_day: dict[str, list[dict[str, Any]]] = {}
    for log in logs:
        d = log.get("date")
        if d:
            logs_by_day.setdefault(d, []).append(log)

    weekly_activity = []
    weekly_minutes_total = 0
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        iso = d.isoformat()
        day_logs = logs_by_day.get(iso, [])
        mins = sum(item.get("minutes", 0) for item in day_logs)
        weekly_minutes_total += mins
        weekly_activity.append({
            "date": iso,
            "day": d.strftime("%a"),
            "minutes": mins,
            "activities_count": len(day_logs),
            "active": mins > 0,
        })

    streak = compute_streaks([log.get("date", "") for log in logs])

    resume_stage = next((s for s in journey_summary["stages"] if s["id"] == "resume"), None)
    mock_stage = next((s for s in journey_summary["stages"] if s["id"] == "mock_interviews"), None)
    skill_radar = [
        {"subject": "Aptitude", "score": round(aptitude_score), "fullMark": 100},
        {"subject": "Technical", "score": round(technical_score), "fullMark": 100},
        {"subject": "Communication", "score": round(communication_score), "fullMark": 100},
        {"subject": "Resume", "score": resume_stage["completion_percentage"] if resume_stage else (100 if user.get("resume") else 25), "fullMark": 100},
        {"subject": "Interviews", "score": round(sum(iv.get("overall_score", 0) for iv in evaluated_interviews) / len(evaluated_interviews)) if evaluated_interviews else (mock_stage["completion_percentage"] if mock_stage else 0), "fullMark": 100},
    ]

    # Recent completed tests & interviews (clean summary)
    combined_tests = [
        {
            "id": a["id"],
            "kind": "aptitude",
            "title": a.get("title", "Aptitude Mock Test"),
            "score_percentage": a.get("score_percentage", 0),
            "correct_count": a.get("correct_count", 0),
            "total_questions": a.get("total_questions", 40),
            "time_taken_seconds": a.get("time_taken_seconds", 0),
            "created_at": a.get("created_at"),
        }
        for a in attempts
    ] + [
        {
            "id": t["id"],
            "kind": "technical",
            "title": t.get("title", "Technical Assessment"),
            "score_percentage": t.get("score_percentage", 0),
            "correct_count": t.get("correct_count", 0),
            "total_questions": t.get("total_questions", 20),
            "time_taken_seconds": t.get("time_taken_seconds", 0),
            "created_at": t.get("created_at"),
        }
        for t in tech_attempts
    ]
    combined_tests.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    completed_tests = combined_tests[:6]

    # 3-Round Placement Simulation progress
    r1_done = len(attempts) > 0
    r2_done = len(tech_attempts) > 0
    r3_done = len(interviews) > 0
    r1_best = max((a.get("score_percentage", 0) for a in attempts), default=0)
    r2_best = max((t.get("score_percentage", 0) for t in tech_attempts), default=0)
    r3_best = max((iv.get("overall_score", 0) for iv in interviews), default=0)

    rounds_progress = [
        {
            "round_number": 1,
            "id": "aptitude",
            "title": "Round 1: Aptitude Assessment",
            "subtitle": "40 MCQs • Quant, Logical, Verbal & DI",
            "route": "/aptitude",
            "attempts_count": len(attempts),
            "best_score": r1_best,
            "latest_score": attempts[0].get("score_percentage", 0) if attempts else 0,
            "status": "completed" if r1_done else "current",
        },
        {
            "round_number": 2,
            "id": "technical",
            "title": "Round 2: Technical Assessment",
            "subtitle": "20 Questions • DSA, DBMS/SQL, OS/CN & System Design",
            "route": "/technical",
            "attempts_count": len(tech_attempts),
            "best_score": r2_best,
            "latest_score": tech_attempts[0].get("score_percentage", 0) if tech_attempts else 0,
            "status": "completed" if r2_done else ("current" if r1_done else "upcoming"),
        },
        {
            "round_number": 3,
            "id": "interview",
            "title": "Round 3: AI Voice Interview",
            "subtitle": "Interactive Voice/Text Interviewer & Rubric Feedback",
            "route": "/interview",
            "attempts_count": len(interviews),
            "best_score": r3_best,
            "latest_score": interviews[0].get("overall_score", 0) if interviews else 0,
            "status": "completed" if r3_done else ("current" if (r1_done and r2_done) else "upcoming"),
        },
    ]

    interview_history = [
        {
            "id": iv["id"],
            "company_name": iv.get("company_name", "General"),
            "job_role": iv.get("job_role", "Software Engineer"),
            "difficulty": iv.get("difficulty", "Intermediate"),
            "overall_score": iv.get("overall_score", 0),
            "scores": iv.get("scores", {}),
            "created_at": iv.get("completed_at") or iv.get("created_at"),
        }
        for iv in interviews[:6]
    ]

    # Target companies summary count
    comp_progress = await db["company_progress"].find({"user_id": user_id}).to_list(length=500)
    ready_companies_count = sum(1 for c in comp_progress if c.get("status") == "Ready")

    return {
        "stats": {
            "overall_score": overall_score,
            "aptitude_score": aptitude_score,
            "technical_score": technical_score,
            "communication_score": communication_score,
            "weekly_learning_minutes": weekly_minutes_total,
            "weekly_learning_hours": round(weekly_minutes_total / 60, 1),
            "completed_milestones": journey_summary["completed_milestones"],
            "total_milestones": journey_summary["total_milestones"],
            "tests_completed_count": len(attempts) + len(tech_attempts) + len(coding_attempts),
            "technical_tests_count": len(tech_attempts),
            "coding_attempts_count": len(coding_attempts),
            "interviews_completed_count": len(interviews),
            "ready_companies_count": ready_companies_count,
        },
        "rounds_progress": rounds_progress,
        "preparation_level": prep_level,
        "motivational_message": motivational_msg,
        "journey": journey_summary,
        "weekly_activity": weekly_activity,
        "streak": streak,
        "skill_radar": skill_radar,
        "completed_tests": completed_tests,
        "interview_history": interview_history,
        "recent_logs": [
            {
                "id": l["id"],
                "type": l.get("type"),
                "title": l.get("title"),
                "minutes": l.get("minutes", 0),
                "date": l.get("date"),
                "created_at": l.get("created_at"),
            }
            for l in logs[:10]
        ],
    }
