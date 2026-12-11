"""
Temporary in-memory data store for early development phases.

In Phase 7, this module will be swapped to MongoDB Atlas while keeping the
same method signatures so routes and services do not need to be rewritten.
"""

from datetime import datetime, timezone
import random
import uuid
from typing import Dict, List, Optional

import bcrypt

from app.core.config import settings
from app.db.seed_data import (
    DEFAULT_APTITUDE_MCQS,
    DEFAULT_CODING_PROBLEMS,
    DEFAULT_COMPANIES,
    DEFAULT_TECHNICAL_MCQS,
)
from app.services.progression import build_initial_round_state


def _hash_seed_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def compute_overall_score(drive: dict) -> float:
    """Compute average score across completed rounds (0-100)."""
    scores = [s for s in drive["scores"].values() if s is not None]
    if not scores:
        return 0.0
    return round(sum(scores) / len(scores), 1)


class InMemoryStore:
    """Dictionary-backed store seeded with demo users, companies, assessments, and leaderboard peers."""

    def __init__(self) -> None:
        self.users_by_id: Dict[str, dict] = {}
        self.user_ids_by_email: Dict[str, str] = {}
        self.companies_by_id: Dict[str, dict] = {}
        self.drives_by_id: Dict[str, dict] = {}
        self.mcqs_by_id: Dict[str, dict] = {}
        self.coding_by_id: Dict[str, dict] = {}
        self.interviews_by_drive: Dict[str, dict] = {}
        self.activities_by_student: Dict[str, List[dict]] = {}
        self._seed_default_users()
        self._seed_default_companies()
        self._seed_default_questions()
        self._seed_sample_leaderboard_drives()

    def _seed_default_users(self) -> None:
        now = datetime.now(timezone.utc).isoformat()
        defaults = [
            {
                "id": "admin-1",
                "name": "Placement Admin",
                "email": "admin@hireready.ai",
                "password_hash": _hash_seed_password("Admin@123"),
                "role": "admin",
                "college": "HireReady Administration",
                "branch": "Placement Cell",
                "created_at": now,
            },
            {
                "id": "student-demo-1",
                "name": "Aarav Sharma",
                "email": "student@hireready.ai",
                "password_hash": _hash_seed_password("Student@123"),
                "role": "student",
                "college": "Demo Institute of Technology",
                "branch": "Computer Science",
                "created_at": now,
            },
            {
                "id": "student-peer-1",
                "name": "Ananya Verma",
                "email": "ananya@demo.edu",
                "password_hash": _hash_seed_password("Student@123"),
                "role": "student",
                "college": "NIT Surathkal",
                "branch": "CSE",
                "created_at": now,
            },
            {
                "id": "student-peer-2",
                "name": "Rohan Kulkarni",
                "email": "rohan@demo.edu",
                "password_hash": _hash_seed_password("Student@123"),
                "role": "student",
                "college": "RV College of Engineering",
                "branch": "ISE",
                "created_at": now,
            },
            {
                "id": "student-peer-3",
                "name": "Meera Iyer",
                "email": "meera@demo.edu",
                "password_hash": _hash_seed_password("Student@123"),
                "role": "student",
                "college": "PSG Tech",
                "branch": "ECE",
                "created_at": now,
            },
        ]
        for user in defaults:
            self.users_by_id[user["id"]] = user
            self.user_ids_by_email[user["email"].lower()] = user["id"]

    def _seed_default_companies(self) -> None:
        for company in DEFAULT_COMPANIES:
            self.companies_by_id[company["id"]] = dict(company)

    def _seed_default_questions(self) -> None:
        for q in DEFAULT_APTITUDE_MCQS + DEFAULT_TECHNICAL_MCQS:
            self.mcqs_by_id[q["id"]] = dict(q)
        for prob in DEFAULT_CODING_PROBLEMS:
            self.coding_by_id[prob["id"]] = dict(prob)

    def _seed_sample_leaderboard_drives(self) -> None:
        now = datetime.now(timezone.utc).isoformat()
        sample_rows = [
            ("drv-seed-1", "student-peer-1", "comp-atlassian", {"aptitude": 83.3, "technical": 90.0, "interview": 88.5}, "selected"),
            ("drv-seed-2", "student-peer-2", "comp-razorpay", {"aptitude": 83.3, "technical": 80.0, "interview": 79.0}, "selected"),
            ("drv-seed-3", "student-peer-3", "comp-infosys-sp", {"aptitude": 66.7, "technical": 75.0, "interview": 72.0}, "selected"),
        ]
        for drive_id, student_id, company_id, scores, status in sample_rows:
            student = self.users_by_id[student_id]
            company = self.companies_by_id[company_id]
            self.drives_by_id[drive_id] = {
                "id": drive_id,
                "student_id": student["id"],
                "student_name": student["name"],
                "company_id": company["id"],
                "company_name": company["name"],
                "role_title": company["role_title"],
                "difficulty": company["difficulty"],
                "allocation_mode": "manual",
                "current_round": "completed",
                "status": status,
                "round_statuses": {"aptitude": "passed", "technical": "passed", "interview": "passed"},
                "cutoffs": {
                    "aptitude": company["aptitude_cutoff"],
                    "technical": company["technical_cutoff"],
                    "interview": company["interview_cutoff"],
                },
                "scores": scores,
                "round_feedback": {
                    "aptitude": "Strong analytical accuracy.",
                    "technical": "Clean coding and CS fundamentals.",
                    "interview": "Confident architectural explanations.",
                },
                "started_at": now,
                "updated_at": now,
            }

    # --- User Methods ---
    def get_user_by_email(self, email: str) -> Optional[dict]:
        user_id = self.user_ids_by_email.get(email.strip().lower())
        if not user_id:
            return None
        return self.users_by_id.get(user_id)

    def get_user_by_id(self, user_id: str) -> Optional[dict]:
        return self.users_by_id.get(user_id)

    def create_student(
        self,
        *,
        name: str,
        email: str,
        password_hash: str,
        college: str = "",
        branch: str = "",
    ) -> dict:
        normalized_email = email.strip().lower()
        user = {
            "id": f"stu-{uuid.uuid4().hex[:10]}",
            "name": name.strip(),
            "email": normalized_email,
            "password_hash": password_hash,
            "role": "student",
            "college": (college or "").strip(),
            "branch": (branch or "").strip(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.users_by_id[user["id"]] = user
        self.user_ids_by_email[normalized_email] = user["id"]
        return user

    def update_user_profile(self, user_id: str, updates: dict) -> Optional[dict]:
        user = self.users_by_id.get(user_id)
        if not user:
            return None
        user.update(updates)
        return user

    def record_activity(
        self,
        *,
        student_id: str,
        event_type: str,
        title: str,
        description: str,
        drive_id: Optional[str] = None,
        company_name: Optional[str] = None,
        score_percent: Optional[float] = None,
    ) -> dict:
        record = {
            "id": f"act-{uuid.uuid4().hex[:10]}",
            "student_id": student_id,
            "event_type": event_type,
            "title": title,
            "description": description,
            "drive_id": drive_id,
            "company_name": company_name,
            "score_percent": score_percent,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        self.activities_by_student.setdefault(student_id, []).append(record)
        return record

    def list_student_activities(self, student_id: str) -> List[dict]:
        events = list(self.activities_by_student.get(student_id, []))
        return sorted(events, key=lambda e: e["timestamp"], reverse=True)

    # --- Company & Drive Methods ---
    def list_companies(self) -> List[dict]:
        return list(self.companies_by_id.values())

    def get_company_by_id(self, company_id: str) -> Optional[dict]:
        return self.companies_by_id.get(company_id)

    def get_random_company(self) -> dict:
        return random.choice(list(self.companies_by_id.values()))

    def create_drive(self, *, student: dict, company: dict, allocation_mode: str) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        round_statuses, cutoffs, scores = build_initial_round_state(company)
        drive = {
            "id": f"drv-{uuid.uuid4().hex[:10]}",
            "student_id": student["id"],
            "student_name": student["name"],
            "company_id": company["id"],
            "company_name": company["name"],
            "role_title": company["role_title"],
            "difficulty": company["difficulty"],
            "allocation_mode": allocation_mode,
            "current_round": "aptitude",
            "status": "in_progress",
            "round_statuses": round_statuses,
            "cutoffs": cutoffs,
            "scores": scores,
            "round_feedback": {},
            "round_reports": {},
            "started_at": now,
            "updated_at": now,
        }
        self.drives_by_id[drive["id"]] = drive
        return drive

    def get_drive_by_id(self, drive_id: str) -> Optional[dict]:
        return self.drives_by_id.get(drive_id)

    def save_drive(self, drive: dict) -> dict:
        self.drives_by_id[drive["id"]] = drive
        return drive

    def list_student_drives(self, student_id: str) -> List[dict]:
        drives = [
            d for d in self.drives_by_id.values() if d["student_id"] == student_id
        ]
        return sorted(drives, key=lambda d: d["started_at"], reverse=True)

    # --- Assessment Question Methods ---
    def list_mcqs(self, round_type: str) -> List[dict]:
        return [q for q in self.mcqs_by_id.values() if q["round_type"] == round_type]

    def list_coding_problems(self) -> List[dict]:
        return list(self.coding_by_id.values())

    def get_coding_problem_by_id(self, problem_id: str) -> Optional[dict]:
        return self.coding_by_id.get(problem_id)

    # --- Interview & Leaderboard Methods ---
    def get_interview_session(self, drive_id: str) -> Optional[dict]:
        return self.interviews_by_drive.get(drive_id)

    def save_interview_session(self, drive_id: str, session_data: dict) -> dict:
        self.interviews_by_drive[drive_id] = session_data
        return session_data

    def get_leaderboard(self, company_id: Optional[str] = None) -> List[dict]:
        entries = []
        for drive in self.drives_by_id.values():
            if company_id and drive["company_id"] != company_id:
                continue
            scored_values = [s for s in drive["scores"].values() if s is not None]
            if not scored_values:
                continue

            student = self.users_by_id.get(drive["student_id"], {})
            entries.append(
                {
                    "drive_id": drive["id"],
                    "student_id": drive["student_id"],
                    "student_name": drive["student_name"],
                    "college": student.get("college", ""),
                    "branch": student.get("branch", ""),
                    "company_id": drive["company_id"],
                    "company_name": drive["company_name"],
                    "role_title": drive["role_title"],
                    "overall_score": compute_overall_score(drive),
                    "aptitude_score": drive["scores"]["aptitude"],
                    "technical_score": drive["scores"]["technical"],
                    "interview_score": drive["scores"]["interview"],
                    "status": drive["status"],
                    "updated_at": drive["updated_at"],
                }
            )

        # Sort selected candidates higher, then by overall_score descending
        status_priority = {"selected": 2, "in_progress": 1, "eliminated": 0}
        entries.sort(
            key=lambda e: (status_priority.get(e["status"], 0), e["overall_score"]),
            reverse=True,
        )
        for idx, entry in enumerate(entries, start=1):
            entry["rank"] = idx
        return entries

    # --- Admin Management Methods ---
    def get_admin_stats(self) -> dict:
        students = [u for u in self.users_by_id.values() if u["role"] == "student"]
        drives = list(self.drives_by_id.values())
        selected = [d for d in drives if d["status"] == "selected"]
        scored_drives = [
            compute_overall_score(d)
            for d in drives
            if any(s is not None for s in d["scores"].values())
        ]
        avg_score = (
            round(sum(scored_drives) / len(scored_drives), 1) if scored_drives else 0.0
        )
        return {
            "total_students": len(students),
            "total_companies": len(self.companies_by_id),
            "total_mcqs": len(self.mcqs_by_id),
            "total_coding_problems": len(self.coding_by_id),
            "total_drives": len(drives),
            "selected_drives": len(selected),
            "average_score": avg_score,
        }

    def create_company(self, data: dict) -> dict:
        company_id = f"comp-{uuid.uuid4().hex[:8]}"
        company = {"id": company_id, **data}
        self.companies_by_id[company_id] = company
        return company

    def update_company(self, company_id: str, updates: dict) -> Optional[dict]:
        existing = self.companies_by_id.get(company_id)
        if not existing:
            return None
        existing.update(updates)
        return existing

    def delete_company(self, company_id: str) -> bool:
        return self.companies_by_id.pop(company_id, None) is not None

    def create_mcq(self, data: dict) -> dict:
        prefix = "apt" if data["round_type"] == "aptitude" else "tech"
        mcq_id = f"{prefix}-{uuid.uuid4().hex[:8]}"
        mcq = {"id": mcq_id, **data}
        self.mcqs_by_id[mcq_id] = mcq
        return mcq

    def delete_mcq(self, mcq_id: str) -> bool:
        return self.mcqs_by_id.pop(mcq_id, None) is not None

    def create_coding_problem(self, data: dict) -> dict:
        prob_id = f"code-{uuid.uuid4().hex[:8]}"
        problem = {"id": prob_id, **data}
        self.coding_by_id[prob_id] = problem
        return problem

    def delete_coding_problem(self, problem_id: str) -> bool:
        return self.coding_by_id.pop(problem_id, None) is not None

    def list_all_drives_for_admin(
        self, company_id: Optional[str] = None, status_filter: Optional[str] = None
    ) -> List[dict]:
        rows = []
        for drive in self.drives_by_id.values():
            if company_id and drive["company_id"] != company_id:
                continue
            if status_filter and drive["status"] != status_filter:
                continue
            student = self.users_by_id.get(drive["student_id"], {})
            rows.append(
                {
                    "drive_id": drive["id"],
                    "student_id": drive["student_id"],
                    "student_name": drive["student_name"],
                    "student_email": student.get("email", ""),
                    "company_id": drive["company_id"],
                    "company_name": drive["company_name"],
                    "role_title": drive["role_title"],
                    "allocation_mode": drive["allocation_mode"],
                    "current_round": drive["current_round"],
                    "status": drive["status"],
                    "scores": drive["scores"],
                    "overall_score": compute_overall_score(drive),
                    "updated_at": drive["updated_at"],
                }
            )
        return sorted(rows, key=lambda r: r["updated_at"], reverse=True)


def create_store():
    """Return MongoDB Atlas store if MONGODB_URI is set and reachable, else InMemoryStore."""
    seed_store = InMemoryStore()
    if settings.MONGODB_URI:
        try:
            from app.db.mongo_store import MongoStore

            mongo_store = MongoStore(
                settings.MONGODB_URI,
                settings.MONGODB_DB_NAME,
                seed_source=seed_store,
            )
            return mongo_store, "mongodb_atlas"
        except Exception as exc:
            print(f"[HireReady AI] MongoDB Atlas unavailable ({exc}); using in-memory store.")
    return seed_store, "in_memory"


store, DATABASE_MODE = create_store()
