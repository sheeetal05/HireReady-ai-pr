"""
MongoDB Atlas storage adapter for HireReady AI.

Implements the exact same method signatures as InMemoryStore so all FastAPI
routes and services work identically whether backed by MongoDB Atlas or memory.
"""

from datetime import datetime, timezone
import random
import uuid
from typing import List, Optional

import certifi
from pymongo import MongoClient

from app.services.progression import build_initial_round_state


def _clean_doc(doc: Optional[dict]) -> Optional[dict]:
    if not doc:
        return None
    cleaned = dict(doc)
    cleaned.pop("_id", None)
    return cleaned


class MongoStore:
    """PyMongo-backed repository targeting MongoDB Atlas collections."""

    def __init__(self, mongodb_uri: str, db_name: str, seed_source) -> None:
        self.client = MongoClient(
            mongodb_uri,
            tlsCAFile=certifi.where(),
            serverSelectionTimeoutMS=5000,
        )
        # Verify live Atlas connectivity upfront so startup fails fast to fallback if unreachable.
        self.client.admin.command("ping")
        self.db = self.client[db_name]

        self.users = self.db["users"]
        self.companies = self.db["companies"]
        self.drives = self.db["drives"]
        self.mcqs = self.db["mcqs"]
        self.coding = self.db["coding_problems"]
        self.interviews = self.db["interviews"]
        self.activities = self.db["activities"]

        self.users.create_index("email", unique=True)
        self.users.create_index("id", unique=True)
        self.companies.create_index("id", unique=True)
        self.drives.create_index("id", unique=True)
        self.interviews.create_index("drive_id", unique=True)
        self.activities.create_index([("student_id", 1), ("timestamp", -1)])

        self._seed_if_empty(seed_source)

    def _seed_if_empty(self, seed_source) -> None:
        """Populate initial demo users, companies, questions, and sample drives once."""
        if self.users.count_documents({}) == 0:
            self.users.insert_many([dict(u) for u in seed_source.users_by_id.values()])
        if self.companies.count_documents({}) == 0:
            self.companies.insert_many([dict(c) for c in seed_source.companies_by_id.values()])
        if self.mcqs.count_documents({}) == 0:
            self.mcqs.insert_many([dict(q) for q in seed_source.mcqs_by_id.values()])
        if self.coding.count_documents({}) == 0:
            self.coding.insert_many([dict(p) for p in seed_source.coding_by_id.values()])
        if self.drives.count_documents({}) == 0:
            self.drives.insert_many([dict(d) for d in seed_source.drives_by_id.values()])

    # --- User Methods ---
    def get_user_by_email(self, email: str) -> Optional[dict]:
        return _clean_doc(self.users.find_one({"email": email.strip().lower()}))

    def get_user_by_id(self, user_id: str) -> Optional[dict]:
        return _clean_doc(self.users.find_one({"id": user_id}))

    def create_student(
        self,
        *,
        name: str,
        email: str,
        password_hash: str,
        college: str = "",
        branch: str = "",
    ) -> dict:
        user = {
            "id": f"stu-{uuid.uuid4().hex[:10]}",
            "name": name.strip(),
            "email": email.strip().lower(),
            "password_hash": password_hash,
            "role": "student",
            "college": (college or "").strip(),
            "branch": (branch or "").strip(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.users.insert_one(dict(user))
        return user

    def update_user_profile(self, user_id: str, updates: dict) -> Optional[dict]:
        self.users.update_one({"id": user_id}, {"$set": updates})
        return self.get_user_by_id(user_id)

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
        self.activities.insert_one(dict(record))
        return record

    def list_student_activities(self, student_id: str) -> List[dict]:
        cursor = self.activities.find({"student_id": student_id}).sort("timestamp", -1)
        return [_clean_doc(a) for a in cursor]

    # --- Company & Drive Methods ---
    def list_companies(self) -> List[dict]:
        return [_clean_doc(c) for c in self.companies.find()]

    def get_company_by_id(self, company_id: str) -> Optional[dict]:
        return _clean_doc(self.companies.find_one({"id": company_id}))

    def get_random_company(self) -> dict:
        companies = self.list_companies()
        return random.choice(companies)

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
        self.drives.insert_one(dict(drive))
        return drive

    def save_drive(self, drive: dict) -> dict:
        self.drives.replace_one({"id": drive["id"]}, dict(drive), upsert=True)
        return drive

    def get_drive_by_id(self, drive_id: str) -> Optional[dict]:
        return _clean_doc(self.drives.find_one({"id": drive_id}))

    def list_student_drives(self, student_id: str) -> List[dict]:
        cursor = self.drives.find({"student_id": student_id}).sort("started_at", -1)
        return [_clean_doc(d) for d in cursor]

    # --- Assessment Question Methods ---
    def list_mcqs(self, round_type: str) -> List[dict]:
        return [_clean_doc(q) for q in self.mcqs.find({"round_type": round_type})]

    def list_coding_problems(self) -> List[dict]:
        return [_clean_doc(p) for p in self.coding.find()]

    def get_coding_problem_by_id(self, problem_id: str) -> Optional[dict]:
        return _clean_doc(self.coding.find_one({"id": problem_id}))

    # --- Interview & Leaderboard Methods ---
    def get_interview_session(self, drive_id: str) -> Optional[dict]:
        return _clean_doc(self.interviews.find_one({"drive_id": drive_id}))

    def save_interview_session(self, drive_id: str, session_data: dict) -> dict:
        doc = {"drive_id": drive_id, **session_data}
        self.interviews.replace_one({"drive_id": drive_id}, doc, upsert=True)
        return session_data

    def _compute_overall_score(self, drive: dict) -> float:
        scores = [s for s in drive["scores"].values() if s is not None]
        if not scores:
            return 0.0
        return round(sum(scores) / len(scores), 1)

    def get_leaderboard(self, company_id: Optional[str] = None) -> List[dict]:
        query = {"company_id": company_id} if company_id else {}
        entries = []
        for raw_drive in self.drives.find(query):
            drive = _clean_doc(raw_drive)
            scored_values = [s for s in drive["scores"].values() if s is not None]
            if not scored_values:
                continue
            student = self.get_user_by_id(drive["student_id"]) or {}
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
                    "overall_score": self._compute_overall_score(drive),
                    "aptitude_score": drive["scores"]["aptitude"],
                    "technical_score": drive["scores"]["technical"],
                    "interview_score": drive["scores"]["interview"],
                    "status": drive["status"],
                    "updated_at": drive["updated_at"],
                }
            )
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
        total_students = self.users.count_documents({"role": "student"})
        drives = [_clean_doc(d) for d in self.drives.find()]
        selected = [d for d in drives if d["status"] == "selected"]
        scored = [
            self._compute_overall_score(d)
            for d in drives
            if any(s is not None for s in d["scores"].values())
        ]
        avg_score = round(sum(scored) / len(scored), 1) if scored else 0.0
        return {
            "total_students": total_students,
            "total_companies": self.companies.count_documents({}),
            "total_mcqs": self.mcqs.count_documents({}),
            "total_coding_problems": self.coding.count_documents({}),
            "total_drives": len(drives),
            "selected_drives": len(selected),
            "average_score": avg_score,
        }

    def create_company(self, data: dict) -> dict:
        company_id = f"comp-{uuid.uuid4().hex[:8]}"
        company = {"id": company_id, **data}
        self.companies.insert_one(dict(company))
        return company

    def update_company(self, company_id: str, updates: dict) -> Optional[dict]:
        self.companies.update_one({"id": company_id}, {"$set": updates})
        return self.get_company_by_id(company_id)

    def delete_company(self, company_id: str) -> bool:
        return self.companies.delete_one({"id": company_id}).deleted_count > 0

    def create_mcq(self, data: dict) -> dict:
        prefix = "apt" if data["round_type"] == "aptitude" else "tech"
        mcq_id = f"{prefix}-{uuid.uuid4().hex[:8]}"
        mcq = {"id": mcq_id, **data}
        self.mcqs.insert_one(dict(mcq))
        return mcq

    def delete_mcq(self, mcq_id: str) -> bool:
        return self.mcqs.delete_one({"id": mcq_id}).deleted_count > 0

    def create_coding_problem(self, data: dict) -> dict:
        prob_id = f"code-{uuid.uuid4().hex[:8]}"
        problem = {"id": prob_id, **data}
        self.coding.insert_one(dict(problem))
        return problem

    def delete_coding_problem(self, problem_id: str) -> bool:
        return self.coding.delete_one({"id": problem_id}).deleted_count > 0

    def list_all_drives_for_admin(
        self, company_id: Optional[str] = None, status_filter: Optional[str] = None
    ) -> List[dict]:
        query = {}
        if company_id:
            query["company_id"] = company_id
        if status_filter:
            query["status"] = status_filter
        rows = []
        for raw in self.drives.find(query).sort("updated_at", -1):
            drive = _clean_doc(raw)
            student = self.get_user_by_id(drive["student_id"]) or {}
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
                    "overall_score": self._compute_overall_score(drive),
                    "updated_at": drive["updated_at"],
                }
            )
        return rows
