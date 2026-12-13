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

    # Portal APIs: notifications, achievements, skill-gap, resume-builder, settings
    notif_res = client.get("/api/portal/notifications", headers=headers)
    assert notif_res.status_code == 200
    assert notif_res.json()["unread_count"] >= 1
    first_notif_id = notif_res.json()["notifications"][0]["id"]
    read_res = client.patch(f"/api/portal/notifications/{first_notif_id}/read", headers=headers)
    assert read_res.status_code == 200

    ach_res = client.get("/api/portal/achievements", headers=headers)
    assert ach_res.status_code == 200
    assert ach_res.json()["unlocked_count"] >= 1

    sg_res = client.get("/api/portal/skill-gap", headers=headers)
    assert sg_res.status_code == 200
    assert len(sg_res.json()["company_gaps"]) >= 10

    rb_res = client.put(
        "/api/portal/resume-builder",
        headers=headers,
        json={
            "headline": "CSE Senior | Backend & Systems",
            "summary": "Building scalable APIs",
            "phone": "9999999999",
            "github_url": "github.com/test",
            "linkedin_url": "linkedin.com/in/test",
            "projects": [{"title": "HireReady", "tech_stack": "React, FastAPI", "impact": "Sub-50ms responses"}],
            "experience": [],
            "certifications": ["AWS CCP"],
        },
    )
    assert rb_res.status_code == 200
    assert rb_res.json()["resume_builder"]["headline"] == "CSE Senior | Backend & Systems"

    set_res = client.put(
        "/api/portal/settings",
        headers=headers,
        json={
            "email_notifications": True,
            "daily_study_reminder": True,
            "reminder_time": "20:00",
            "preferred_interview_mode": "voice",
            "auto_speak_ai": True,
            "weekly_goal_hours": 15,
        },
    )
    assert set_res.status_code == 200
    assert set_res.json()["settings"]["weekly_goal_hours"] == 15

    # Admin overview check
    adm_login = client.post(
        "/api/auth/login",
        json={"email": "admin@hireready.ai", "password": "Admin@123"},
    )
    assert adm_login.status_code == 200
    adm_token = adm_login.json()["access_token"]
    adm_ov = client.get("/api/analytics/admin/overview", headers={"Authorization": f"Bearer {adm_token}"})
    assert adm_ov.status_code == 200
    assert adm_ov.json()["total_companies"] >= 20


def test_voice_audio_interview_and_integrity_report(client: TestClient):
    demo_login = client.post(
        "/api/auth/login",
        json={"email": "student@hireready.ai", "password": "Student@123"},
    )
    assert demo_login.status_code == 200
    token = demo_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    cap = client.get("/api/interviews/capabilities", headers=headers)
    assert cap.status_code == 200
    assert "direct_audio_ai_enabled" in cap.json()

    start_res = client.post(
        "/api/interviews/start",
        headers=headers,
        json={
            "company_id": "comp-google",
            "job_role": "Software Development Engineer",
            "difficulty": "Intermediate",
            "response_mode": "voice_audio",
            "camera_consent": True,
            "mic_consent": True,
        },
    )
    assert start_res.status_code == 201
    session_id = start_res.json()["session"]["id"]

    # Submit MediaRecorder audio blob
    audio_res = client.post(
        f"/api/interviews/{session_id}/audio-answer",
        headers=headers,
        data={"question_index": "0", "duration_seconds": "14.5"},
        files={"audio": ("q1.webm", b"WEBM_DUMMY_AUDIO_BYTES_FOR_TEST", "audio/webm")},
    )
    assert audio_res.status_code == 200
    turn = audio_res.json()["session"]["turns"][0]
    assert turn["answer_mode"] == "voice_audio"
    assert turn["audio"]["duration_seconds"] == 14.5

    # Playback audio endpoint works for owner
    play_res = client.get(f"/api/interviews/{session_id}/audio/0", headers=headers)
    assert play_res.status_code == 200
    assert play_res.content == b"WEBM_DUMMY_AUDIO_BYTES_FOR_TEST"

    # Log 1 attention anomaly + 3 tab/focus incidents -> session flagged for review
    att_res = client.post(
        f"/api/interviews/{session_id}/integrity-event",
        headers=headers,
        json={"event_type": "sustained_gaze_deviation", "detail": "Sustained head orientation away", "warning_number": 1},
    )
    assert att_res.status_code == 200
    assert att_res.json()["integrity"]["attention_anomaly_count"] == 1

    for idx in range(1, 4):
        f_res = client.post(
            f"/api/interviews/{session_id}/integrity-event",
            headers=headers,
            json={"event_type": "tab_switch", "detail": f"Focus warning {idx}", "warning_number": idx},
        )
        assert f_res.status_code == 200

    done_res = client.post(f"/api/interviews/{session_id}/complete", headers=headers)
    assert done_res.status_code == 200
    integ = done_res.json()["session"]["integrity"]
    assert integ["focus_warning_count"] == 3
    assert integ["flagged_for_review"] is True
    assert integ["status"] == "FLAGGED_FOR_REVIEW"

    # Second student cannot access first student's session or audio
    other_reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Other Student",
            "email": "other_isolation@hireready.ai",
            "password": "Password@123",
            "college": "Test College",
            "degree": "B.Tech",
            "branch": "CSE",
            "graduation_year": 2027,
        },
    )
    assert other_reg.status_code in (200, 201)
    other_headers = {"Authorization": f"Bearer {other_reg.json()['access_token']}"}
    assert client.get(f"/api/interviews/{session_id}", headers=other_headers).status_code == 404
    assert client.get(f"/api/interviews/{session_id}/audio/0", headers=other_headers).status_code == 404


def test_multi_company_dataset_and_tailored_tracks(client: TestClient):
    login = client.post(
        "/api/auth/login",
        json={"email": "student@hireready.ai", "password": "Student@123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    comp_res = client.get("/api/companies", headers=headers)
    assert comp_res.status_code == 200
    companies = comp_res.json()["companies"]
    assert len(companies) >= 20
    ids = {c["id"] for c in companies}
    for expected in ("comp-nvidia", "comp-uber", "comp-goldman", "comp-zomato", "comp-phonepe", "comp-oracle"):
        assert expected in ids

    apt_res = client.get("/api/aptitude/questions?count=40&company_id=comp-goldman", headers=headers)
    assert apt_res.status_code == 200
    assert len(apt_res.json()["questions"]) == 40
    assert apt_res.json()["company_name"] == "Goldman Sachs"

    tech_res = client.get("/api/technical/questions?count=20&company_id=comp-nvidia", headers=headers)
    assert tech_res.status_code == 200
    assert len(tech_res.json()["questions"]) == 20
    assert tech_res.json()["company_name"] == "NVIDIA"

    nv_int = client.post(
        "/api/interviews/start",
        headers=headers,
        json={"company_id": "comp-nvidia", "job_role": "System Software Engineer", "difficulty": "Hard"},
    )
    assert nv_int.status_code == 201
    nv_qs = nv_int.json()["session"]["questions"]
    assert len(nv_qs) == 5
    assert "GPU" in nv_qs[0]["question"]

    ub_int = client.post(
        "/api/interviews/start",
        headers=headers,
        json={"company_id": "comp-uber", "job_role": "Backend Systems Engineer", "difficulty": "Hard"},
    )
    assert ub_int.status_code == 201
    ub_qs = ub_int.json()["session"]["questions"]
    assert len(ub_qs) == 5
    assert "[Uber" in ub_qs[0]["question"]


def test_comprehensive_80plus_dataset_coding_and_filters(client: TestClient):
    login = client.post(
        "/api/auth/login",
        json={"email": "student@hireready.ai", "password": "Student@123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # 1. Verify >= 80 companies, pagination, and industry/package filters
    page1 = client.get("/api/companies?page=1&page_size=12", headers=headers)
    assert page1.status_code == 200
    p1_data = page1.json()
    assert p1_data["total"] >= 80
    assert len(p1_data["companies"]) == 12
    assert p1_data["total_pages"] >= 7
    assert len(p1_data["industries"]) >= 5

    bank_res = client.get("/api/companies?industry=Banking+%26+Finance&package_tier=18%2B+LPA", headers=headers)
    assert bank_res.status_code == 200
    assert all(c["industry"] == "Banking & Finance" for c in bank_res.json()["companies"])

    # 2. Verify dataset depth and non-duplication for representative coding & non-coding companies
    for cid in ("comp-google", "comp-tcs", "comp-bosch", "comp-jpmorgan-chase"):
        detail = client.get(f"/api/companies/{cid}", headers=headers)
        assert detail.status_code == 200
        dc = detail.json()["dataset_counts"]
        assert dc["aptitude"] >= 25
        assert dc["technical"] >= 20
        assert dc["coding"] >= 10
        assert dc["hr_behavioral"] >= 15
        assert dc["company_interview"] >= 10

        q_apt = client.get(f"/api/companies/{cid}/questions?recruitment_round=Aptitude&page_size=60", headers=headers).json()["questions"]
        assert len({q["id"] for q in q_apt}) == len(q_apt)
        assert len({q["question"] for q in q_apt}) == len(q_apt)

        iv_res = client.get(f"/api/companies/{cid}/interview-questions?page_size=60", headers=headers).json()
        assert iv_res["hr_behavioral_count"] >= 15
        assert iv_res["company_technical_count"] >= 10

    del_detail = client.get("/api/companies/comp-deloitte", headers=headers)
    assert del_detail.status_code == 200
    assert del_detail.json()["company"]["coding_available"] is False
    assert del_detail.json()["dataset_counts"]["technical"] >= 20

    # 3. Verify Python coding submission against real test cases
    code_list = client.get("/api/coding/problems?company_id=comp-google", headers=headers)
    assert code_list.status_code == 200
    probs = code_list.json()["problems"]
    assert len(probs) >= 10
    pair_prob = next(p for p in probs if p["id"] == "code-sh-01")

    code_sub = client.post(
        "/api/coding/submit",
        headers=headers,
        json={
            "problem_id": pair_prob["id"],
            "company_id": "comp-google",
            "language": "python",
            "code": pair_prob["starter_code"],
            "time_taken_seconds": 120,
        },
    )
    assert code_sub.status_code == 200
    att = code_sub.json()["attempt"]
    assert att["passed_cases"] == att["total_cases"]
    assert att["score_percentage"] == 100.0

    # 4. Verify company roadmap auto-tracks progress
    rm = client.get("/api/companies/comp-google/roadmap", headers=headers)
    assert rm.status_code == 200
    assert rm.json()["completed_stages"] >= 1
