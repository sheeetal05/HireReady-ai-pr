"""Student portal routes for Home Dashboard, Preparation Journey timeline, and Analytics."""

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends

from app.core.security import require_student
from app.db.store import store
from app.models.auth import UserPublic
from app.models.student import (
    AchievementBadge,
    CategoryAggregate,
    JourneyMilestone,
    RecommendedTask,
    SkillTrackProgress,
    StudentAnalyticsResponse,
    StudentDashboardResponse,
    StudentJourneyResponse,
    TargetCompanySummary,
)

router = APIRouter(prefix="/api/student", tags=["Student Portal"])


def _drive_progress_percent(drive: dict) -> float:
    """Compute a single drive's completion % across its 3 rounds."""
    passed_count = sum(
        1 for status in drive["round_statuses"].values() if status == "passed"
    )
    attempted_count = sum(
        1 for score in drive["scores"].values() if score is not None
    )
    # Passed rounds count fully (33.3% each); attempted-but-failed count half weight.
    failed_attempts = max(0, attempted_count - passed_count)
    pct = ((passed_count + 0.5 * failed_attempts) / 3.0) * 100.0
    return round(min(100.0, pct), 1)


def _compute_streak_days(activities: List[dict], drives: List[dict]) -> int:
    """Compute consecutive active UTC days ending today or yesterday from real timestamps."""
    active_dates = set()
    for act in activities:
        ts = act.get("timestamp")
        if ts:
            try:
                active_dates.add(datetime.fromisoformat(ts).date())
            except ValueError:
                pass
    for drv in drives:
        for key in ("started_at", "updated_at"):
            ts = drv.get(key)
            if ts:
                try:
                    active_dates.add(datetime.fromisoformat(ts).date())
                except ValueError:
                    pass

    if not active_dates:
        return 0

    today = datetime.now(timezone.utc).date()
    if today in active_dates:
        cursor = today
    elif (today - timedelta(days=1)) in active_dates:
        cursor = today - timedelta(days=1)
    else:
        return 0

    streak = 0
    while cursor in active_dates:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return streak


def _build_skill_progress(drives: List[dict], round_key: str) -> SkillTrackProgress:
    scores = [d["scores"][round_key] for d in drives if d["scores"].get(round_key) is not None]
    passed = sum(1 for d in drives if d["round_statuses"].get(round_key) == "passed")
    attempted = len(scores)
    avg = round(sum(scores) / attempted, 1) if attempted else None
    best = round(max(scores), 1) if attempted else None
    progress = avg if avg is not None else 0.0
    return SkillTrackProgress(
        attempted=attempted,
        passed=passed,
        average_score=avg,
        best_score=best,
        progress_percent=progress,
    )


def _earliest_event_ts(activities: List[dict], event_types: tuple) -> Optional[str]:
    matches = [a["timestamp"] for a in activities if a["event_type"] in event_types]
    return min(matches) if matches else None


def _build_milestones(student: UserPublic, drives: List[dict], activities: List[dict]) -> List[JourneyMilestone]:
    """Build factual preparation milestones from actual user, drive, and activity data."""
    has_drive = len(drives) > 0
    apt_scores = [d["scores"]["aptitude"] for d in drives if d["scores"].get("aptitude") is not None]
    tech_scores = [d["scores"]["technical"] for d in drives if d["scores"].get("technical") is not None]
    int_scores = [d["scores"]["interview"] for d in drives if d["scores"].get("interview") is not None]

    apt_passed = any(d["round_statuses"].get("aptitude") == "passed" for d in drives)
    tech_passed = any(d["round_statuses"].get("technical") == "passed" for d in drives)
    selected_drive = next((d for d in drives if d["status"] == "selected"), None)

    coding_reports = [
        d.get("round_reports", {}).get("technical", {}).get("coding_score_percent")
        for d in drives
        if d.get("round_reports", {}).get("technical", {}).get("coding_score_percent") is not None
    ]
    coding_attempted = bool(coding_reports) or bool(tech_scores)

    earliest_drive_ts = _earliest_event_ts(activities, ("drive_started",)) or (
        min((d["started_at"] for d in drives), default=None) if drives else None
    )
    earliest_assess_ts = _earliest_event_ts(
        activities, ("aptitude_completed", "technical_completed")
    )
    apt_pass_ts = next(
        (
            a["timestamp"]
            for a in sorted(activities, key=lambda x: x["timestamp"])
            if a["event_type"] == "aptitude_completed" and "Passed" in a["description"]
        ),
        None,
    )
    tech_pass_ts = next(
        (
            a["timestamp"]
            for a in sorted(activities, key=lambda x: x["timestamp"])
            if a["event_type"] == "technical_completed" and tech_passed
        ),
        None,
    )
    coding_ts = _earliest_event_ts(activities, ("coding_completed", "technical_completed"))
    first_int_ts = _earliest_event_ts(activities, ("interview_completed",))

    # Interview improvement check (requires chronological >=2 interviews with upward trend, or >=75% score)
    ordered_int_acts = sorted(
        [a for a in activities if a["event_type"] == "interview_completed" and a.get("score_percent") is not None],
        key=lambda x: x["timestamp"],
    )
    int_improved = False
    int_improved_ts = None
    if len(ordered_int_acts) >= 2 and ordered_int_acts[-1]["score_percent"] > ordered_int_acts[0]["score_percent"]:
        int_improved = True
        int_improved_ts = ordered_int_acts[-1]["timestamp"]
    elif len(int_scores) >= 1 and max(int_scores) >= 75.0:
        int_improved = True
        int_improved_ts = first_int_ts

    milestones = [
        JourneyMilestone(
            id="ms-registered",
            title="Student Registered",
            description="Created your HireReady AI account and initialized your preparation profile.",
            status="completed",
            completed_at=student.created_at,
            progress_percent=100,
            detail=f"Registered as {student.name}",
        ),
        JourneyMilestone(
            id="ms-company-selected",
            title="Target Company Selected",
            description="Selected a target company hiring track to benchmark against real cutoffs.",
            status="completed" if has_drive else "pending",
            completed_at=earliest_drive_ts,
            progress_percent=100 if has_drive else 0,
            detail=f"{len(drives)} company drive(s) started" if has_drive else "No company selected yet",
        ),
        JourneyMilestone(
            id="ms-first-assessment",
            title="First Assessment Attempted",
            description="Completed your first Aptitude or Technical assessment round.",
            status="completed" if (apt_scores or tech_scores) else ("in_progress" if has_drive else "pending"),
            completed_at=earliest_assess_ts,
            progress_percent=100 if (apt_scores or tech_scores) else (25 if has_drive else 0),
            detail="Assessment submitted" if (apt_scores or tech_scores) else "Start Round 1 on any target company",
        ),
        JourneyMilestone(
            id="ms-aptitude-completed",
            title="Aptitude Preparation Completed",
            description="Cleared a company Aptitude round cutoff across Quant, Logic, and Verbal.",
            status="completed" if apt_passed else ("in_progress" if apt_scores else "pending"),
            completed_at=apt_pass_ts,
            progress_percent=100 if apt_passed else (min(90, int(max(apt_scores))) if apt_scores else 0),
            detail=f"Best Aptitude score: {max(apt_scores)}%" if apt_scores else "Not attempted yet",
        ),
        JourneyMilestone(
            id="ms-technical-completed",
            title="Technical Assessments Completed",
            description="Cleared a company Technical round combining CS fundamentals and problem solving.",
            status="completed" if tech_passed else ("in_progress" if tech_scores else "pending"),
            completed_at=tech_pass_ts,
            progress_percent=100 if tech_passed else (min(90, int(max(tech_scores))) if tech_scores else 0),
            detail=f"Best Technical score: {max(tech_scores)}%" if tech_scores else "Unlock by clearing Round 1",
        ),
        JourneyMilestone(
            id="ms-coding-completed",
            title="Coding Assessment Completed",
            description="Submitted and evaluated Python coding solutions against hidden test cases.",
            status="completed" if coding_attempted else ("in_progress" if apt_passed else "pending"),
            completed_at=coding_ts if coding_attempted else None,
            progress_percent=100 if coding_attempted else (30 if apt_passed else 0),
            detail=f"Best Coding score: {max(coding_reports)}%" if coding_reports else ("Evaluated in Round 2" if tech_scores else "Available in Round 2"),
        ),
        JourneyMilestone(
            id="ms-first-interview",
            title="First Mock Interview Completed",
            description="Completed an AI Mock Interview session with structured feedback.",
            status="completed" if int_scores else ("in_progress" if tech_passed else "pending"),
            completed_at=first_int_ts,
            progress_percent=100 if int_scores else (35 if tech_passed else 0),
            detail=f"{len(int_scores)} interview(s) completed" if int_scores else "Unlock by clearing Round 2",
        ),
        JourneyMilestone(
            id="ms-interview-improved",
            title="Interview Performance Improved",
            description="Achieved >=75% in an AI interview or improved your score across interview attempts.",
            status="completed" if int_improved else ("in_progress" if int_scores else "pending"),
            completed_at=int_improved_ts,
            progress_percent=100 if int_improved else (int(max(int_scores)) if int_scores else 0),
            detail=f"Peak Interview score: {max(int_scores)}%" if int_scores else "Complete Round 3 to track improvement",
        ),
        JourneyMilestone(
            id="ms-placement-achieved",
            title="Placement Preparation Milestones Achieved",
            description="Cleared all 3 recruitment rounds (Aptitude, Technical, and AI Interview) for a target company.",
            status="completed" if selected_drive else ("in_progress" if drives else "pending"),
            completed_at=selected_drive["updated_at"] if selected_drive else None,
            progress_percent=100 if selected_drive else (int(max(_drive_progress_percent(d) for d in drives)) if drives else 0),
            detail=f"Cleared {selected_drive['company_name']}!" if selected_drive else "Clear all 3 rounds in a drive",
        ),
    ]
    return milestones


@router.get("/dashboard", response_model=StudentDashboardResponse)
def get_student_dashboard(student: UserPublic = Depends(require_student)):
    """Return real-time, database-backed KPIs and tasks for the Student Home Dashboard."""
    drives = store.list_student_drives(student.id)
    activities = store.list_student_activities(student.id)
    milestones = _build_milestones(student, drives, activities)

    completed_milestones = sum(1 for m in milestones if m.status == "completed")
    overall_progress = round((completed_milestones / len(milestones)) * 100, 1)

    apt_progress = _build_skill_progress(drives, "aptitude")
    tech_progress = _build_skill_progress(drives, "technical")
    int_progress = _build_skill_progress(drives, "interview")

    all_scores = [
        s
        for d in drives
        for s in d["scores"].values()
        if s is not None
    ]
    avg_score = round(sum(all_scores) / len(all_scores), 1) if all_scores else None
    readiness_score = avg_score

    if readiness_score is None:
        readiness_label = "Not Assessed Yet"
    elif readiness_score >= 75:
        readiness_label = "Hire Ready"
    elif readiness_score >= 55:
        readiness_label = "Competitive"
    else:
        readiness_label = "Building Foundations"

    # Summarize target companies (most recent drive per company)
    seen_companies = set()
    target_companies: List[TargetCompanySummary] = []
    for d in drives:
        if d["company_id"] in seen_companies:
            continue
        seen_companies.add(d["company_id"])
        comp = store.get_company_by_id(d["company_id"]) or {}
        target_companies.append(
            TargetCompanySummary(
                drive_id=d["id"],
                company_id=d["company_id"],
                company_name=d["company_name"],
                role_title=d["role_title"],
                package_lpa=comp.get("package_lpa", ""),
                difficulty=d["difficulty"],
                current_round=d["current_round"],
                status=d["status"],
                progress_percent=_drive_progress_percent(d),
                updated_at=d["updated_at"],
            )
        )

    # Dynamic recommended tasks based on actual state
    tasks: List[RecommendedTask] = []
    for d in drives:
        if d["status"] != "in_progress":
            continue
        r = d["current_round"]
        if r == "aptitude":
            tasks.append(
                RecommendedTask(
                    id=f"task-apt-{d['id']}",
                    title=f"Complete Aptitude Test — {d['company_name']}",
                    description=f"Score at least {d['cutoffs']['aptitude']}% to unlock Round 2.",
                    action_label="Start Aptitude",
                    route=f"/drive/{d['id']}/aptitude",
                    priority="high",
                )
            )
        elif r == "technical":
            tasks.append(
                RecommendedTask(
                    id=f"task-tech-{d['id']}",
                    title=f"Complete Technical & Coding — {d['company_name']}",
                    description=f"Clear {d['cutoffs']['technical']}% combined MCQ + Python coding cutoff.",
                    action_label="Open Technical",
                    route=f"/drive/{d['id']}/technical",
                    priority="high",
                )
            )
        elif r == "interview":
            tasks.append(
                RecommendedTask(
                    id=f"task-int-{d['id']}",
                    title=f"Attend AI Mock Interview — {d['company_name']}",
                    description=f"Complete Round 3 interview (cutoff {d['cutoffs']['interview']}%).",
                    action_label="Enter Interview",
                    route=f"/drive/{d['id']}/interview",
                    priority="high",
                )
            )

    if not tasks:
        tasks.append(
            RecommendedTask(
                id="task-pick-company",
                title="Select a Target Company",
                description="Choose a company track filtered by package, difficulty, or skills.",
                action_label="Browse Companies",
                route="/student/companies",
                priority="high",
            )
        )
    if not student.target_role or not student.skills:
        tasks.append(
            RecommendedTask(
                id="task-profile",
                title="Complete Your Placement Profile",
                description="Add your target role and technical skills in Profile & Settings.",
                action_label="Update Profile",
                route="/student/profile",
                priority="medium",
            )
        )

    # Factual achievements unlocked strictly from completed milestones
    achievements = [
        AchievementBadge(
            id="ach-first-drive",
            title="Placement Starter",
            description="Selected your first target company drive.",
            unlocked=len(drives) > 0,
            unlocked_at=milestones[1].completed_at,
        ),
        AchievementBadge(
            id="ach-aptitude",
            title="Aptitude Qualifier",
            description="Cleared a company Aptitude round cutoff.",
            unlocked=apt_progress.passed > 0,
            unlocked_at=milestones[3].completed_at,
        ),
        AchievementBadge(
            id="ach-technical",
            title="Tech & Code Solver",
            description="Cleared Technical MCQs & Python coding challenges.",
            unlocked=tech_progress.passed > 0,
            unlocked_at=milestones[4].completed_at,
        ),
        AchievementBadge(
            id="ach-interview",
            title="Mock Interview Finisher",
            description="Completed an AI Mock Interview round.",
            unlocked=int_progress.attempted > 0,
            unlocked_at=milestones[6].completed_at,
        ),
        AchievementBadge(
            id="ach-selected",
            title="Hire Ready Achiever",
            description="Cleared all 3 rounds in a company placement drive.",
            unlocked=any(d["status"] == "selected" for d in drives),
            unlocked_at=milestones[8].completed_at,
        ),
    ]

    return StudentDashboardResponse(
        student_name=student.name,
        overall_progress_percent=overall_progress,
        readiness_score=readiness_score,
        readiness_label=readiness_label,
        total_drives=len(drives),
        assessments_attempted=apt_progress.attempted + tech_progress.attempted,
        assessments_completed=apt_progress.passed + tech_progress.passed,
        mock_interviews_completed=int_progress.attempted,
        average_score=avg_score,
        streak_days=_compute_streak_days(activities, drives),
        aptitude_progress=apt_progress,
        technical_progress=tech_progress,
        interview_progress=int_progress,
        target_companies=target_companies,
        recommended_tasks=tasks[:4],
        recent_activities=activities[:8],
        achievements=achievements,
    )


@router.get("/journey", response_model=StudentJourneyResponse)
def get_student_journey(student: UserPublic = Depends(require_student)):
    """Return the chronological preparation journey timeline and activity log."""
    drives = store.list_student_drives(student.id)
    activities = store.list_student_activities(student.id)
    milestones = _build_milestones(student, drives, activities)

    completed_count = sum(1 for m in milestones if m.status == "completed")
    overall_pct = round((completed_count / len(milestones)) * 100, 1)

    return StudentJourneyResponse(
        completed_count=completed_count,
        total_milestones=len(milestones),
        overall_journey_percent=overall_pct,
        streak_days=_compute_streak_days(activities, drives),
        milestones=milestones,
        activities=activities,
    )


@router.get("/analytics", response_model=StudentAnalyticsResponse)
def get_student_analytics(student: UserPublic = Depends(require_student)):
    """Aggregate cross-drive performance metrics and topic accuracy for the logged-in student."""
    drives = store.list_student_drives(student.id)
    apt = _build_skill_progress(drives, "aptitude")
    tech = _build_skill_progress(drives, "technical")
    inter = _build_skill_progress(drives, "interview")

    all_scores = [s for d in drives for s in d["scores"].values() if s is not None]
    overall_avg = round(sum(all_scores) / len(all_scores), 1) if all_scores else None

    cat_totals: Dict[str, List[int]] = defaultdict(lambda: [0, 0])
    for d in drives:
        for report in d.get("round_reports", {}).values():
            for cat in report.get("category_breakdown", []):
                cat_totals[cat["category"]][0] += cat["correct"]
                cat_totals[cat["category"]][1] += cat["total"]

    category_accuracy: List[CategoryAggregate] = []
    for cat_name, (correct, total) in cat_totals.items():
        acc = round((correct / total) * 100, 1) if total else 0.0
        category_accuracy.append(
            CategoryAggregate(
                category=cat_name,
                correct=correct,
                total=total,
                accuracy_percent=acc,
            )
        )
    category_accuracy.sort(key=lambda c: c.accuracy_percent, reverse=True)

    strengths = [
        f"Strong accuracy in {c.category} ({c.accuracy_percent}%)"
        for c in category_accuracy
        if c.accuracy_percent >= 75.0
    ][:4]
    improvements = [
        f"Practice {c.category} ({c.accuracy_percent}% accuracy)"
        for c in reversed(category_accuracy)
        if c.accuracy_percent < 70.0
    ][:4]

    if not strengths and all_scores:
        strengths.append("Consistent effort across attempted rounds—review explanations to push above 75%.")
    if not improvements and all_scores:
        improvements.append("No major weak topics detected yet—challenge yourself with Hard-tier companies.")

    return StudentAnalyticsResponse(
        total_drives=len(drives),
        selected_drives=sum(1 for d in drives if d["status"] == "selected"),
        average_aptitude=apt.average_score,
        average_technical=tech.average_score,
        average_interview=inter.average_score,
        overall_average=overall_avg,
        category_accuracy=category_accuracy,
        strengths=strengths,
        improvements=improvements,
        drives=drives,
    )
