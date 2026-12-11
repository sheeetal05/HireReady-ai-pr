# HireReady AI

AI-powered campus placement simulation and mock interview platform built with **React + Vite**, **Python + FastAPI**, **JWT Authentication**, **MongoDB Atlas**, and the **Gemini API**.

## Tech Stack

- **Frontend:** React 18, React Router v7, Vite 6, Lucide React, CSS3 (Dark Navy/Blue/Purple SaaS theme)
- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2
- **Authentication:** JWT (`PyJWT`) + `bcrypt` password hashing with Student/Admin role guards
- **Code Evaluation:** Isolated Python subprocess runner with timeout protection
- **Database:** MongoDB Atlas (`pymongo` + `certifi`) with automatic built-in in-memory fallback when `MONGODB_URI` is unset
- **AI Engine:** Google Gemini API (`httpx`) with automatic local evaluator fallback when `GEMINI_API_KEY` is unset
- **Browser Media:** Web Speech Synthesis (`speechSynthesis`), `MediaDevices` (`getUserMedia`), and `MediaRecorder`

## Project Folder Structure

```text
hireready-ai/
├── backend/                  # Python + FastAPI API (Procfile, requirements.txt, .env.example)
│   └── app/
│       ├── core/             # Settings & JWT/bcrypt security
│       ├── db/               # InMemoryStore, MongoStore (Atlas), and seed data
│       ├── models/           # Pydantic schemas
│       ├── routes/           # auth, student, companies, assessments, interview, analytics, admin
│       └── services/         # progression, code_runner, ai_interviewer
├── frontend/                 # React + Vite SPA (vercel.json, public/_redirects, .env.example)
│   └── src/
│       ├── api/              # REST API client
│       ├── components/       # StudentLayout sidebar, Navbar, RoundStepper, RoundProgressReport
│       ├── context/          # AuthContext
│       └── pages/            # Student Dashboard, Journey, Hubs, Target Companies, Analytics, Profile, Admin
├── render.yaml               # Render backend deployment blueprint
└── .gitignore
```

## Run Locally (Outside Antigravity)

Open two separate terminals inside the `hireready-ai` project folder.

### 1. Backend Setup & Run

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

- API Health: `http://127.0.0.1:8000/api/health`
- Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup & Run

```powershell
cd frontend
npm install
npm run dev
```

- App URL: `http://localhost:5173`

## Demo Credentials

- **Student:** `student@hireready.ai` / `Student@123` (or register any new account on `/register`)
- **Admin:** `admin@hireready.ai` / `Admin@123`

## Push to GitHub

```powershell
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/hireready-ai.git
git push -u origin main
```

## Public Deployment Guide

1. **Database & AI Keys:** Create a free cluster on [MongoDB Atlas](https://cloud.mongodb.com) (`MONGODB_URI`) and a key on [Google AI Studio](https://aistudio.google.com) (`GEMINI_API_KEY`).
2. **Deploy Backend (Render / Railway):**
   - Connect your GitHub repo to [Render](https://render.com) (using `render.yaml` or root directory `backend/`).
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
   - Set environment variables: `JWT_SECRET_KEY`, `MONGODB_URI`, `GEMINI_API_KEY`, and `FRONTEND_URL` (your deployed frontend URL).
3. **Deploy Frontend (Vercel / Netlify):**
   - Connect your GitHub repo with root directory `frontend/`, build command `npm run build`, output directory `dist`.
   - Set environment variable `VITE_API_URL` to your deployed backend URL (e.g., `https://hireready-ai-backend.onrender.com`).
   - SPA routing is already configured via `frontend/vercel.json` and `frontend/public/_redirects`.
