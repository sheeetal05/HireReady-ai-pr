"""
Repeatable idempotent CLI seed script for HireReady AI multi-company dataset.

Usage (from project root):
    .\\backend\\.venv\\Scripts\\python.exe backend\\scripts\\seed_dataset.py
"""
import asyncio
import json
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from app.db import close_database, ensure_indexes, get_database, get_db_mode  # noqa: E402
from app.seed import seed_database  # noqa: E402


async def main() -> None:
    await ensure_indexes()
    stats = await seed_database()
    db = await get_database()
    live_counts = {
        "database_mode": get_db_mode(),
        "companies_in_db": await db["companies"].count_documents({}),
        "company_roles_in_db": await db["company_roles"].count_documents({}),
        "recruitment_rounds_in_db": await db["recruitment_rounds"].count_documents({}),
        "company_roadmaps_in_db": await db["company_roadmaps"].count_documents({}),
        "question_bank_in_db": await db["question_bank"].count_documents({}),
        "coding_problems_in_db": await db["coding_problems"].count_documents({}),
        "interview_questions_in_db": await db["interview_questions"].count_documents({}),
        "seed_run_summary": stats,
    }
    print(json.dumps(live_counts, indent=2))
    await close_database()


if __name__ == "__main__":
    asyncio.run(main())
