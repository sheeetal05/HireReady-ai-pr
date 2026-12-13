import os
import sys
from pathlib import Path

import pytest
import tempfile
from fastapi.testclient import TestClient

# Ensure backend directory is on sys.path and use clean embedded test snapshot
BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))
os.environ["USE_EMBEDDED_DB"] = "true"

import app.db as db_module  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_module.SNAPSHOT_PATH = Path(tmpdir) / "test_snapshot.json"
        with TestClient(app) as c:
            yield c


def test_health_and_demo_login(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    login_res = client.post(
        "/api/auth/login",
        json={"email": "student@hireready.ai", "password": "Student@123"},
    )
    assert login_res.status_code == 200
    data = login_res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "student@hireready.ai"


def test_register_aptitude_interview_profile_flow(client: TestClient):
    # Register a new student
    email = "teststudent_flow@hireready.ai"
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Priya Nair",
            "email": email,
            "password": "Password@123",
            "college": "NIT Surathkal",
            "degree": "B.Tech",
            "branch": "CSE",
            "graduation_year": 2027,
            "usn": "23CS101",
            "semester": 7,
        },
    )
    if reg.status_code == 409:
        reg = client.post("/api/auth/login", json={"email": email, "password": "Password@123"})
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Start 40-question aptitude test
    q_res = client.get("/api/aptitude/questions?count=40", headers=headers)
    assert q_res.status_code == 200
    questions = q_res.json()["questions"]
    assert len(questions) == 40

    # Submit answers
    submit_res = client.post(
        "/api/aptitude/submit",
        headers=headers,
        json={
            "title": "Verification 40-MCQ Test",
            "time_taken_seconds": 900,
            "answers": [
                {"question_id": q["id"], "selected_index": 1, "marked_for_review": i % 5 == 0}
                for i, q in enumerate(questions)
            ],
        },
    )
    assert submit_res.status_code == 200
    attempt = submit_res.json()["attempt"]
    assert attempt["total_questions"] == 40
    assert 0 <= attempt["score_percentage"] <= 100

    # Round 2: Technical Assessment (20 questions)
    tech_q_res = client.get("/api/technical/questions?count=20&company_id=comp-google", headers=headers)
    assert tech_q_res.status_code == 200
    tech_questions = tech_q_res.json()["questions"]
    assert len(tech_questions) == 20

    tech_sub = client.post(
        "/api/technical/submit",
        headers=headers,
        json={
            "title": "Round 2: Google Technical Assessment",
            "company_name": "Google",
            "time_taken_seconds": 750,
            "answers": [
                {"question_id": tq["id"], "selected_index": 1, "marked_for_review": i % 4 == 0}
                for i, tq in enumerate(tech_questions)
            ],
        },
    )
    assert tech_sub.status_code == 200
    tech_attempt = tech_sub.json()["attempt"]
    assert tech_attempt["total_questions"] == 20
    assert len(client.get("/api/technical/history", headers=headers).json()["attempts"]) >= 1
    assert client.get(f"/api/technical/attempts/{tech_attempt['id']}", headers=headers).status_code == 200

    # Start & submit an interview turn
    iv_start = client.post(
        "/api/interviews/start",
        headers=headers,
        json={"company_id": "comp-google", "job_role": "Software Development Engineer", "difficulty": "Intermediate"},
    )
    assert iv_start.status_code == 201
    session_id = iv_start.json()["session"]["id"]

    iv_ans = client.post(
        f"/api/interviews/{session_id}/answer",
        headers=headers,
        json={
            "question_index": 0,
            "answer": "I built a scalable React and FastAPI placement analytics platform using indexed MongoDB queries and Redis caching to reduce latency by 45 percent.",
            "answer_mode": "text",
        },
    )
    assert iv_ans.status_code == 200
    assert iv_ans.json()["turn_feedback"]["technical_accuracy"] > 30

    iv_done = client.post(f"/api/interviews/{session_id}/complete", headers=headers)
    assert iv_done.status_code == 200
    assert iv_done.json()["session"]["status"] == "completed"

    # Update company status & check analytics
    comp_res = client.patch("/api/companies/comp-google/status", headers=headers, json={"status": "Ready"})
    assert comp_res.status_code == 200

    dash_res = client.get("/api/analytics/dashboard", headers=headers)
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert dash["stats"]["tests_completed_count"] >= 2
    assert dash["stats"]["technical_tests_count"] >= 1
    assert dash["stats"]["interviews_completed_count"] >= 1
    assert dash["stats"]["overall_score"] > 0
    assert len(dash["rounds_progress"]) == 3
    assert all(r["status"] == "completed" for r in dash["rounds_progress"])

    # Journey milestone toggle
    j_res = client.patch(
        "/api/journey/stages/technical/tasks/tech-1",
        headers=headers,
        json={"completed": True},
    )
    assert j_res.status_code == 200
    assert j_res.json()["journey"]["completed_milestones"] >= 1

    # Profile update & resume upload
    prof_res = client.put(
        "/api/profile",
        headers=headers,
        json={
            "full_name": "Priya Nair",
            "college": "NIT Surathkal",
            "degree": "B.Tech",
            "branch": "CSE",
            "graduation_year": 2027,
            "usn": "23CS101",
            "semester": 7,
            "cgpa": 8.9,
            "skills": ["Python", "React", "MongoDB"],
            "avatar_color": "#0EA5E9",
            "preparation_goals": {
                "target_role": "Backend Engineer",
                "target_companies": ["Google"],
                "daily_study_hours": 3,
                "target_date": "2027-03-01",
                "notes": "Focus on DSA",
            },
        },
    )
    assert prof_res.status_code == 200
    assert "MongoDB" in prof_res.json()["profile"]["skills"]

    up_res = client.post(
        "/api/profile/resume",
        headers=headers,
        files={"file": ("resume.pdf", b"%PDF-1.4 dummy resume content", "application/pdf")},
    )
    assert up_res.status_code == 200
    assert up_res.json()["resume"]["filename"] == "resume.pdf"

    # Admin overview check
    adm_login = client.post(
        "/api/auth/login",
        json={"email": "admin@hireready.ai", "password": "Admin@123"},
    )
    assert adm_login.status_code == 200
    adm_token = adm_login.json()["access_token"]
    adm_ov = client.get("/api/analytics/admin/overview", headers={"Authorization": f"Bearer {adm_token}"})
    assert adm_ov.status_code == 200
    assert adm_ov.json()["total_companies"] >= 10
