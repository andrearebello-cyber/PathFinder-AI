# PathFinder AI 🧭

> **AI-Powered Career Development Platform** for university students and fresh graduates — from career confusion to an actionable, industry-ready execution plan.

Built for hackathon demo: zero external DB, one-command startup, deterministic mock mode when no API key is present.

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     PathFinder AI                                 │
│                                                                    │
│  React (Vite + TS)        FastAPI (Python)       AI Engine        │
│  ┌─────────────────┐      ┌───────────────┐      ┌────────────┐   │
│  │ Onboarding Wiz  │◄────►│ /api/profile  │      │  Gemini    │   │
│  │ Career Explorer │◄────►│ /api/career-  │◄────►│  2.5 Flash │   │
│  │ Skill Gap Quiz  │      │   paths       │      │   (JSON    │   │
│  │ Roadmap View    │◄────►│ /api/roadmap  │      │   mode)    │   │
│  │ Projects Board  │◄────►│ /api/projects │      └────────────┘   │
│  │ Interview Prep  │◄────►│ /api/interview│      or Groq LLaMA    │
│  │ Dashboard       │◄────►│ /api/dashboard│      or Mock Mode     │
│  └─────────────────┘      └───────────────┘                       │
│        Tailwind                 SQLite                             │
│        Recharts              SQLAlchemy                            │
└──────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start (< 5 minutes)

### Prerequisites
- Python 3.11+
- Node.js 18+
- pnpm or npm

### 1. Clone & configure

```bash
git clone https://github.com/your-username/pathfinder-ai
cd pathfinder-ai
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (or GROQ_API_KEY)
# No key? The app runs in mock mode automatically!
```

---

## 🌐 1-Click Cloud Deployment

PathFinder AI supports zero-CORS unified deployment (FastAPI serves both API + React SPA) or decoupled deployment. See [DEPLOYMENT.md](./DEPLOYMENT.md) for full instructions:

- **Render (Free Web Service / Blueprint):** Connect GitHub repo → Click deploy (`render.yaml` or `Dockerfile` auto-detected).
- **Docker Compose:** `docker compose up -d --build` (runs full stack on `http://localhost:8000`).
- **Railway / Fly.io:** Detects `Dockerfile` out of the box.
- **Vercel + Render:** Frontend on Vercel, backend on Render.

### 2. Start the Backend

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
python seed_data.py     # Pre-populate demo profile (optional)
python main.py          # Starts on http://localhost:8000
```

### 3. Start the Frontend

```bash
cd frontend
npm install             # or: pnpm install
npm run dev             # Starts on http://localhost:5173
```

### 4. Open the app

Navigate to **http://localhost:5173**

Click **"Load Demo Persona"** on the onboarding screen to instantly experience the full AI flow!

---

## 🤖 AI Engine

| Provider | Model | Mode |
|----------|-------|------|
| Google Gemini | `gemini-2.5-flash` | JSON structured output via `response_mime_type` |
| Groq | `llama-3.3-70b-versatile` | JSON mode |
| Mock | Deterministic | Auto-activated when no API key is present |

The `llm_service.py` wrapper automatically selects the provider based on available keys and falls back to realistic mock data if neither key is set — **the UI never crashes during testing**.

---

## 📦 Repository Structure

```
pathfinder-ai/
├── backend/
│   ├── main.py           # FastAPI app, CORS, all 25+ REST endpoints
│   ├── database.py       # SQLite + SQLAlchemy (sync) setup
│   ├── models.py         # ORM models: UserProfile, RoadmapItem, Project, Assessment, InterviewSession
│   ├── schemas.py        # Pydantic v2 request/response schemas
│   ├── llm_service.py    # Gemini/Groq structured prompts + mock fallback
│   ├── seed_data.py      # Demo profile: Alex Chen (2nd Year CS → AI/ML Engineer)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx          # Sidebar with readiness progress bar
│   │   │   ├── RadarChart.tsx      # Recharts radar: current vs target skills
│   │   │   ├── RoadmapTimeline.tsx # Expandable week-by-week timeline
│   │   │   ├── ProjectCard.tsx     # Tiered project cards with status tracker
│   │   │   └── MockInterview.tsx   # Interview simulator with AI critique
│   │   ├── pages/
│   │   │   ├── Onboarding.tsx      # 4-step wizard + "Load Demo" button
│   │   │   ├── Dashboard.tsx       # Command center with KPIs + radar + tasks
│   │   │   ├── CareerExplorer.tsx  # Top 3 AI-matched career paths
│   │   │   ├── SkillGap.tsx        # MCQ quiz + visual gap matrix
│   │   │   ├── Roadmap.tsx         # Interactive week-by-week roadmap
│   │   │   ├── Projects.tsx        # Tiered portfolio project recommender
│   │   │   └── InterviewPrep.tsx   # Mock interview + resume bullet generator
│   │   ├── services/api.ts         # Typed Axios client for all endpoints
│   │   ├── hooks/useProfile.tsx    # Global profile context + persistence
│   │   └── types/index.ts          # Full TypeScript type definitions
│   ├── package.json
│   └── tailwind.config.js
├── .env.example
└── README.md
```

---

## 🎯 Platform Modules

| Module | Description |
|--------|-------------|
| **A — Smart Onboarding** | 4-step wizard: academic background, skills + proficiency sliders, interests, goals + constraints |
| **B — Career Path Discovery** | AI analyzes profile → Top 3 matched career paths with match %, demand, salary, day-in-life |
| **C — Skill Assessment** | 5 AI-generated MCQ questions → Visual radar chart gap matrix with Mastered / Needs Depth / Critical Gap badges |
| **D — Adaptive Roadmap** | Week-by-week plan calibrated to hours + timeline, with dynamic re-calibration ("Adapt Roadmap") |
| **E — Project Recommender** | 3 tiered hands-on projects (Starter → Intermediate → Capstone) with architecture blueprints and resume bullets |
| **F — Progress Dashboard** | Industry Readiness Score, streak tracker, current week tasks, skill radar, quick navigation |
| **G — Interview Prep** | AI mock interview with instant critique + score, plus ATS-optimized resume bullet generator |

---

## 🎨 Design System

- **Background:** `#09090B` (near-black)
- **Cards:** `#18181B` with `#27272A` borders
- **Primary:** `#6366F1` Indigo
- **Success:** `#10B981` Emerald
- **Warning:** `#F59E0B` Amber
- **Font:** Inter (UI) + JetBrains Mono (code/tags)
- **Mode:** Dark-first, Vercel/Linear-inspired

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/profile` | Create student profile |
| GET | `/api/profile/{id}` | Get profile |
| POST | `/api/demo-profile` | Load pre-seeded demo |
| POST | `/api/extract-skills` | AI: extract skills from resume text |
| POST | `/api/career-paths` | AI: generate top 3 career path matches |
| POST | `/api/select-career-path` | Set target career path |
| POST | `/api/assessment/generate` | AI: generate 5 MCQ questions |
| POST | `/api/assessment/submit` | Submit answers → gap analysis |
| POST | `/api/roadmap/generate` | AI: generate week-by-week roadmap |
| GET | `/api/roadmap/{id}` | Get roadmap |
| PATCH | `/api/roadmap/task` | Toggle task completion |
| POST | `/api/roadmap/recalibrate` | Adapt roadmap to new hours |
| POST | `/api/projects/generate` | AI: generate 3 tiered projects |
| GET | `/api/projects/{id}` | Get projects |
| PATCH | `/api/projects/status` | Update project status |
| GET | `/api/dashboard/{id}` | Full dashboard data |
| POST | `/api/interview/generate` | AI: generate mock interview session |
| POST | `/api/interview/submit` | Submit answer → AI critique |
| POST | `/api/resume-bullets` | AI: generate ATS resume bullets |

---

## 🏆 Hackathon Demo Flow

1. **Click "Load Demo Persona"** — Loads Alex Chen (2nd Year CS, 10h/week, AI/ML target)
2. **Dashboard** — See readiness score, current week tasks, skill radar
3. **Career Explorer** — View AI-matched paths: AI/ML (88%), Full Stack (74%), Data Engineering (68%)
4. **Skill Assessment** — Take 5 MCQ questions → see visual gap matrix
5. **Roadmap** — View 12-week plan → check off tasks → try "Adapt Roadmap"
6. **Projects** — Explore 3 AI-designed portfolio projects (Sentiment Analyzer → Stock Predictor → RAG System)
7. **Interview Prep** — Type an answer → get instant AI critique, score, and ideal response

---

## 📹 Demo Video

A full-HD 1080p demo video is generated and included in this repository:
- **Local File:** [`demo_video.mp4`](./demo_video.mp4) *(1920x1080 @ 30 FPS, 31 MB, 56-second product walkthrough)*
- **Mandatory Hackathon Submission Link:**
  > **[Google Drive Demo Video Link: https://drive.google.com/file/d/your-demo-video-id/view]** *(Upload `demo_video.mp4` to your Google Drive and replace with your shared link before submission)*

### 🎙️ Demo Video Scene Breakdown
1. **0:00 - 0:04** — Project Mission & Tech Stack Architecture Overview
2. **0:04 - 0:10** — Module A: Smart Student Onboarding & "Load Demo Persona" 1-Click Access
3. **0:10 - 0:16** — Module B: AI Career Path Discovery Engine (Top 3 Matched Tech Roles)
4. **0:16 - 0:23** — Module C: Interactive Skill Assessment & Visual Radar Gap Matrix
5. **0:23 - 0:30** — Module D: Adaptive 12-Week Personalised Learning Roadmap & Re-calibration
6. **0:30 - 0:37** — Module E: Portfolio-Grade Practical Projects (Starter, Intermediate, Capstone)
7. **0:37 - 0:44** — Module F: Central Command Center & Industry Readiness Score
8. **0:44 - 0:51** — Module G: AI Mock Interview Simulator & ATS Resume Bullet Generator
9. **0:51 - 0:56** — Outro & One-Command Local Startup Instructions

---

## 🤝 Contributing

Built as a hackathon MVP. PRs welcome for production improvements:
- PostgreSQL migration (replace SQLite)
- WebSocket progress streaming for AI generation
- LangGraph multi-agent coordination
- Mobile-responsive layout improvements

---

*Built using FastAPI, React, and Google Gemini*
