# HireReady AI — Student Placement Preparation Dashboard

HireReady AI is a full-stack, AI-powered placement preparation and mock interview platform for college students, built with **React + Vite + Tailwind CSS + Recharts + Lucide React** on the frontend and **Python FastAPI + MongoDB + JWT** on the backend.

## Features

- **JWT Student & Admin Authentication**: Student registration, login, one-click demo student login (`student@hireready.ai` / `Student@123`), password reset flow, and protected routes.
- **Personalized Student Dashboard**: Welcome card with student avatar, preparation level badge, 6 live metric cards, Recharts Weekly Learning Activity & Skill Radar charts, 6-stage interactive Placement Preparation Journey, streak tracking, weekly preparation calendar, completed tests, and interview history.
- **Target Companies**: Search and filter companies by difficulty, preparation status, role, or skill; view eligibility criteria and skill match %; persist readiness status (`Not Started`, `In Progress`, `Ready`, `Applied`); launch company-specific AI interviews.
- **40-Question Timed Aptitude Test**: Balanced 40-MCQ assessment across Quantitative Aptitude, Logical Reasoning, Verbal Ability, and Technical & Data Interpretation with countdown timer, 40-question palette, mark-for-review, submit confirmation modal, Recharts breakdown, and detailed answer review with explanations.
- **AI Mock Interview**: Select target company, role, and difficulty; answer via **text or microphone** (Web Speech API dictation) in a conversational interviewer thread; receive rubric scores for Communication, Confidence, Technical Accuracy, and Answer Quality plus tailored recommendations.
- **Student Profile & Resume Upload**: Manage academic info, skills tags, preparation goals, and upload/download/delete resume files (PDF/DOC/DOCX).

## Project Structure

```text
HIREREADY/
├── backend/                  # Python FastAPI + MongoDB backend
│   ├── app/
│   │   ├── main.py           # FastAPI app, CORS, lifespan seeding
│   │   ├── config.py         # Environment settings
│   │   ├── db.py             # MongoDB (Motor) + persistent embedded MongoDB fallback
│   │   ├── security.py       # Bcrypt password hashing & JWT auth dependencies
│   │   ├── seed.py           # Demo student/admin, 10 companies, 48 aptitude questions
│   │   ├── routers/          # auth, profile, companies, aptitude, interviews, journey, analytics
│   │   └── services/         # Analytics aggregation & AI interview evaluation engine
│   ├── tests/                # Pytest API integration tests
│   ├── requirements.txt
│   └── .env.example
└── frontend/                 # React + Vite + Tailwind CSS frontend
    ├── src/
    │   ├── api/client.js     # Fetch client with JWT header & error handling
    │   ├── context/          # AuthContext
    │   ├── components/       # AppShell, ProtectedRoute, UIPrimitives
    │   └── pages/            # Landing, Login, Register, ForgotPassword, Dashboard, Companies, Aptitude, Interview, Profile, Admin
    └── vite.config.js        # Proxies /api to http://127.0.0.1:8000
```

## Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and **npm**
- **MongoDB** (optional for local evaluation — if no local MongoDB server is running on `localhost:27017`, the backend automatically persists data via an embedded MongoDB-compatible store in `backend/data/mongodb_snapshot.json`; set `MONGODB_URI` in `backend/.env` to connect to local MongoDB or MongoDB Atlas).

## Local Setup & Run Instructions

### 1. Start the Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend health check & interactive API docs:
- Health: `http://127.0.0.1:8000/api/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (React + Vite)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Demo Credentials

- **Student Demo Account**: `student@hireready.ai` / `Student@123` (or click **One-Click Demo Student Login**)
- **Admin Account**: `admin@hireready.ai` / `Admin@123`

## Running Tests & Production Build

```powershell
# Backend API integration tests
.\backend\.venv\Scripts\pytest.exe backend\tests\test_api.py -v

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```
