"""
llm_service.py — Gemini / Groq structured output prompts & deterministic mock fallback
"""
from __future__ import annotations
import os
import json
import random
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv(usecwd=True))

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")

USE_MOCK = not GEMINI_API_KEY and not GROQ_API_KEY

# ── Gemini client (lazy) ──────────────────────────────────────────────────────
_gemini_client = None


def _get_gemini():
    global _gemini_client
    if _gemini_client is None:
        from google import genai
        _gemini_client = genai.Client(api_key=GEMINI_API_KEY)
    return _gemini_client


def _call_gemini(prompt: str, system: str = "") -> str:
    client = _get_gemini()
    full_prompt = f"{system}\n\n{prompt}" if system else prompt
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=full_prompt,
        config={
            "response_mime_type": "application/json",
            "temperature": 0.7,
        },
    )
    return response.text


def _call_groq(prompt: str, system: str = "") -> str:
    import httpx
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})
    body = {
        "model": "llama-3.3-70b-versatile",
        "messages": messages,
        "response_format": {"type": "json_object"},
        "temperature": 0.7,
    }
    r = httpx.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=body, timeout=60)
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"]


def _llm_call(prompt: str, system: str = "") -> Dict[str, Any]:
    if USE_MOCK:
        return {}  # caller must handle mock path
    try:
        if GEMINI_API_KEY:
            raw = _call_gemini(prompt, system)
        else:
            raw = _call_groq(prompt, system)
        # strip markdown fences if present
        raw = raw.strip()
        if raw.startswith("```"):
            raw = "\n".join(raw.split("\n")[1:])
            if raw.endswith("```"):
                raw = raw[: raw.rfind("```")]
        return json.loads(raw)
    except Exception as e:
        print(f"[LLM ERROR] {e}")
        return {}


# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

def extract_skills_from_resume(resume_text: str) -> List[Dict]:
    """Extract skills and proficiency from raw resume text."""
    if USE_MOCK:
        return _mock_extract_skills()

    system = "You are a resume parsing AI. Return strictly valid JSON only."
    prompt = f"""
Extract all technical and professional skills from the following resume text.
Return JSON in this exact format:
{{
  "skills": [
    {{"name": "Python", "proficiency": "advanced"}},
    {{"name": "React", "proficiency": "intermediate"}}
  ]
}}
Proficiency levels: beginner, intermediate, advanced.
Resume text:
{resume_text[:3000]}
"""
    result = _llm_call(prompt, system)
    return result.get("skills", _mock_extract_skills())


def generate_career_paths(profile: Dict) -> List[Dict]:
    """Return top 3 matched tech career paths for the student's profile."""
    if USE_MOCK:
        return _mock_career_paths(profile)

    system = "You are an expert career counsellor for tech students. Return strictly valid JSON only."
    skills_str = ", ".join([f"{s['name']} ({s['proficiency']})" for s in profile.get("skills", [])])
    interests_str = ", ".join(profile.get("interests", []))
    prompt = f"""
Given a university student profile, suggest the TOP 3 most suitable tech career paths.

Student profile:
- Degree/Major: {profile.get('degree')} in {profile.get('major')}
- Year: {profile.get('current_year')} (graduating {profile.get('graduation_year')})
- Skills: {skills_str or 'None listed'}
- Interests: {interests_str or 'General tech'}
- Weekly available hours: {profile.get('weekly_hours', 10)}
- Target timeline: {profile.get('target_weeks', 12)} weeks

Return JSON in EXACTLY this format:
{{
  "paths": [
    {{
      "title": "Full Stack Developer",
      "match_score": 87,
      "market_demand": "Very High",
      "why_it_fits": "Your Python and interest in web systems align perfectly with full-stack roles...",
      "core_stack": ["React", "Node.js", "PostgreSQL", "REST APIs", "Git"],
      "day_in_life": "Build and maintain web features, review PRs, debug production issues...",
      "avg_salary": "$95,000",
      "time_to_job_ready": "3-6 months"
    }}
  ]
}}
"""
    result = _llm_call(prompt, system)
    return result.get("paths", _mock_career_paths(profile))


def generate_assessment_questions(profile: Dict, career_path: str) -> List[Dict]:
    """Generate 5 tailored MCQ questions to assess actual skill level."""
    if USE_MOCK:
        return _mock_assessment_questions(career_path)

    system = "You are a technical interviewer generating skill-assessment questions. Return strictly valid JSON only."
    skills_str = ", ".join([s["name"] for s in profile.get("skills", [])])
    prompt = f"""
Generate exactly 5 multiple-choice scenario or technical questions to assess a student targeting: {career_path}
Their claimed skills: {skills_str}

Questions should:
- Be realistic scenario-based or conceptual
- Vary across different skill areas required for {career_path}
- Not be trivial — moderate difficulty

Return JSON in EXACTLY this format:
{{
  "questions": [
    {{
      "id": 1,
      "question": "You need to store user sessions server-side. Which approach is most scalable?",
      "options": ["localStorage", "JWT stored in DB", "Redis session store", "Browser cookies only"],
      "correct_index": 2,
      "explanation": "Redis provides fast in-memory session storage with TTL support, ideal for distributed systems.",
      "skill_area": "Backend Architecture"
    }}
  ]
}}
"""
    result = _llm_call(prompt, system)
    questions = result.get("questions", _mock_assessment_questions(career_path))
    # ensure IDs are set
    for i, q in enumerate(questions):
        q["id"] = i + 1
    return questions[:5]


def analyze_skill_gap(profile: Dict, career_path: str, assessment_score: float) -> Dict:
    """Return structured skill gap analysis and radar chart data."""
    if USE_MOCK:
        return _mock_skill_gap(career_path, assessment_score)

    system = "You are a career skills analyst. Return strictly valid JSON only."
    skills_str = ", ".join([f"{s['name']} ({s['proficiency']})" for s in profile.get("skills", [])])
    prompt = f"""
Analyze the skill gaps for a student targeting: {career_path}
Current skills: {skills_str}
Assessment score: {assessment_score:.0%}

Return JSON in EXACTLY this format:
{{
  "summary": "Strong frontend basics but missing backend fundamentals...",
  "radar_data": [
    {{"skill": "Frontend", "current": 70, "target": 85}},
    {{"skill": "Backend", "current": 20, "target": 90}},
    {{"skill": "Databases", "current": 15, "target": 80}},
    {{"skill": "DevOps/Git", "current": 30, "target": 75}},
    {{"skill": "System Design", "current": 10, "target": 70}},
    {{"skill": "Testing", "current": 20, "target": 65}}
  ],
  "skill_categories": [
    {{"name": "React", "status": "mastered", "current": 80, "target": 85}},
    {{"name": "REST APIs", "status": "critical_gap", "current": 10, "target": 90}},
    {{"name": "SQL", "status": "critical_gap", "current": 5, "target": 85}},
    {{"name": "Git", "status": "needs_depth", "current": 40, "target": 80}}
  ],
  "bottleneck": "Missing REST API design and relational database skills are your critical gaps."
}}
"""
    result = _llm_call(prompt, system)
    if not result:
        return _mock_skill_gap(career_path, assessment_score)
    return result


def generate_roadmap(profile: Dict, skill_gap: Dict) -> List[Dict]:
    """Generate week-by-week learning roadmap calibrated to hours & timeline."""
    if USE_MOCK:
        return _mock_roadmap(profile)

    system = "You are a learning path designer for tech careers. Return strictly valid JSON only."
    target_weeks = profile.get("target_weeks", 12)
    weekly_hours = profile.get("weekly_hours", 10)
    career = profile.get("selected_career_path") or profile.get("target_role", "Software Developer")
    bottleneck = skill_gap.get("bottleneck", "Various skill gaps identified")

    prompt = f"""
Create a week-by-week learning roadmap for a student targeting: {career}
- Total weeks: {target_weeks}
- Weekly hours available: {weekly_hours}
- Key gaps to address: {bottleneck}

Group weeks into phases (e.g. Weeks 1-3, Weeks 4-6...).
Each week should be realistic given {weekly_hours} hours.

Return JSON in EXACTLY this format:
{{
  "roadmap": [
    {{
      "week_number": 1,
      "phase_title": "Foundation Sprint",
      "focus_topic": "Python & Git Fundamentals",
      "estimated_hours": {weekly_hours},
      "tasks": [
        {{"id": "1-1", "title": "Complete Python basics refresher (functions, OOP)", "completed": false}},
        {{"id": "1-2", "title": "Set up GitHub account and push first repo", "completed": false}},
        {{"id": "1-3", "title": "Learn Git branching workflow (branch, merge, PR)", "completed": false}}
      ],
      "resources": [
        {{"title": "Python Official Tutorial", "url": "https://docs.python.org/3/tutorial/", "type": "docs"}},
        {{"title": "Git Branching Interactive", "url": "https://learngitbranching.js.org/", "type": "interactive"}}
      ]
    }}
  ]
}}
Generate exactly {target_weeks} week entries.
"""
    result = _llm_call(prompt, system)
    items = result.get("roadmap", _mock_roadmap(profile))
    # ensure week_number sequence
    for i, item in enumerate(items):
        item["week_number"] = i + 1
    return items[:target_weeks]


def generate_projects(profile: Dict, skill_gap: Dict) -> List[Dict]:
    """Generate 3 tiered projects (starter, intermediate, capstone) targeting skill gaps."""
    if USE_MOCK:
        return _mock_projects(profile)

    system = "You are a senior software engineer designing student portfolio projects. Return strictly valid JSON only."
    career = profile.get("selected_career_path") or profile.get("target_role", "Software Developer")
    gaps = [s["name"] for s in skill_gap.get("skill_categories", []) if s.get("status") == "critical_gap"]
    gaps_str = ", ".join(gaps) if gaps else "core skills"

    prompt = f"""
Design 3 portfolio projects for a student targeting: {career}
Critical skill gaps to address: {gaps_str}

Projects must be specific, real-world (NOT generic todo apps or calculators).

Return JSON in EXACTLY this format:
{{
  "projects": [
    {{
      "tier": "starter",
      "title": "Job Application Tracker CLI",
      "problem_statement": "Build a command-line tool to track job applications, statuses, and interview notes stored in SQLite.",
      "tech_stack": ["Python", "SQLite", "Click CLI", "Rich library"],
      "skills_practiced": ["Python OOP", "SQL CRUD", "CLI design", "File I/O"],
      "architecture_steps": [
        "Design SQLite schema for applications table",
        "Implement CRUD operations using sqlite3",
        "Build CLI interface with Click commands",
        "Add color-coded output with Rich library",
        "Write unit tests for core functions"
      ],
      "resume_bullet": "Built a Python CLI job-tracker with SQLite persistence, supporting full CRUD operations across 50+ application records with color-coded status reporting"
    }},
    {{
      "tier": "intermediate",
      "title": "...",
      ...
    }},
    {{
      "tier": "capstone",
      "title": "...",
      ...
    }}
  ]
}}
"""
    result = _llm_call(prompt, system)
    return result.get("projects", _mock_projects(profile))


def generate_interview_questions(profile: Dict) -> List[Dict]:
    """Generate targeted mock interview questions based on weakest gaps."""
    if USE_MOCK:
        return _mock_interview_questions(profile)

    system = "You are a senior technical interviewer. Return strictly valid JSON only."
    career = profile.get("selected_career_path") or profile.get("target_role", "Software Developer")
    skill_gap = profile.get("skill_gap_data") or {}
    weak = [s["name"] for s in skill_gap.get("skill_categories", []) if s.get("status") in ("critical_gap", "needs_depth")]
    weak_str = ", ".join(weak[:5]) if weak else "general concepts"

    prompt = f"""
Generate 6 interview questions for a {career} candidate targeting their weakest areas: {weak_str}
Mix: 4 technical questions + 2 behavioral questions.

Return JSON in EXACTLY this format:
{{
  "questions": [
    {{
      "id": 1,
      "question": "Explain the difference between REST and GraphQL APIs. When would you choose one over the other?",
      "type": "technical",
      "skill_area": "REST APIs",
      "difficulty": "medium"
    }}
  ]
}}
"""
    result = _llm_call(prompt, system)
    questions = result.get("questions", _mock_interview_questions(profile))
    for i, q in enumerate(questions):
        q["id"] = i + 1
    return questions[:6]


def evaluate_interview_answer(question: str, user_answer: str, skill_area: str) -> Dict:
    """Evaluate a user's interview answer and provide critique + ideal response."""
    if USE_MOCK:
        return _mock_interview_critique(user_answer)

    system = "You are a senior technical interviewer providing detailed feedback. Return strictly valid JSON only."
    prompt = f"""
Evaluate this interview answer:

Question: {question}
Skill Area: {skill_area}
Candidate's Answer: {user_answer}

Return JSON in EXACTLY this format:
{{
  "score": 7,
  "critique": "Good understanding of the concept but missed mentioning HTTP methods and statelessness. The comparison with GraphQL was superficial.",
  "ideal_answer": "REST (Representational State Transfer) uses standard HTTP methods (GET, POST, PUT, DELETE) and is stateless... GraphQL allows clients to request exactly the data they need..."
}}
Score is out of 10.
"""
    result = _llm_call(prompt, system)
    if not result:
        return _mock_interview_critique(user_answer)
    return result


def generate_resume_bullets(profile: Dict, completed_projects: List[Dict]) -> List[str]:
    """Generate ATS-friendly resume bullet points from skills and projects."""
    if USE_MOCK:
        return _mock_resume_bullets(profile)

    system = "You are a professional resume writer specialising in tech roles. Return strictly valid JSON only."
    skills_str = ", ".join([s["name"] for s in profile.get("skills", [])])
    projects_str = "\n".join([f"- {p['title']}: {p.get('resume_bullet', '')}" for p in completed_projects])
    career = profile.get("selected_career_path") or profile.get("target_role", "Software Developer")

    prompt = f"""
Generate 6-8 ATS-optimized resume bullet points for a {career} candidate.
Skills: {skills_str}
Completed projects:
{projects_str}

Bullets should:
- Start with strong action verbs
- Include quantified results where possible
- Be ATS-friendly (keyword-rich but natural)
- Target {career} job descriptions

Return JSON in this format:
{{
  "bullets": [
    "Engineered a full-stack job tracking CLI with Python + SQLite, reducing manual tracking overhead by 40%",
    "..."
  ]
}}
"""
    result = _llm_call(prompt, system)
    return result.get("bullets", _mock_resume_bullets(profile))


# ═══════════════════════════════════════════════════════════════════════════════
# DETERMINISTIC MOCK DATA (used when no API key is present)
# ═══════════════════════════════════════════════════════════════════════════════

def _mock_extract_skills():
    return [
        {"name": "Python", "proficiency": "intermediate"},
        {"name": "JavaScript", "proficiency": "beginner"},
        {"name": "Data Analysis", "proficiency": "beginner"},
    ]


def _mock_career_paths(profile: Dict) -> List[Dict]:
    return [
        {
            "title": "AI/ML Engineer",
            "match_score": 88,
            "market_demand": "Very High",
            "why_it_fits": "Your Python foundation and interest in AI/ML align directly with this high-growth role requiring data processing, model building, and experimentation skills.",
            "core_stack": ["Python", "PyTorch/TensorFlow", "Scikit-learn", "SQL", "Jupyter", "Git"],
            "day_in_life": "Train and evaluate ML models, clean datasets, write feature engineering pipelines, collaborate with data engineers, and deploy models to production APIs.",
            "avg_salary": "$120,000",
            "time_to_job_ready": "4-6 months",
        },
        {
            "title": "Full Stack Developer",
            "match_score": 74,
            "market_demand": "High",
            "why_it_fits": "Your web interest and Python background give you a head start. Full stack roles offer diverse work across frontend UIs and backend APIs.",
            "core_stack": ["React", "Node.js / FastAPI", "PostgreSQL", "REST APIs", "Git", "Docker"],
            "day_in_life": "Build new product features end-to-end, design REST APIs, debug UI issues, write tests, and participate in code reviews.",
            "avg_salary": "$95,000",
            "time_to_job_ready": "3-5 months",
        },
        {
            "title": "Data Engineer",
            "match_score": 68,
            "market_demand": "High",
            "why_it_fits": "Your analytical mindset and Python skills are core to data engineering. This role bridges raw data and analytics, with strong market demand.",
            "core_stack": ["Python", "Apache Spark", "SQL", "dbt", "Airflow", "AWS/GCP"],
            "day_in_life": "Build and maintain data pipelines, optimize SQL queries, work with large-scale datasets, and collaborate with data scientists.",
            "avg_salary": "$110,000",
            "time_to_job_ready": "4-6 months",
        },
    ]


def _mock_assessment_questions(career_path: str) -> List[Dict]:
    return [
        {
            "id": 1,
            "question": "In a REST API, which HTTP method should be used to partially update a resource?",
            "options": ["GET", "POST", "PUT", "PATCH"],
            "correct_index": 3,
            "explanation": "PATCH is used for partial updates. PUT replaces the entire resource, while PATCH only updates specified fields.",
            "skill_area": "REST APIs",
        },
        {
            "id": 2,
            "question": "What is the main purpose of a database index?",
            "options": [
                "To enforce data types on columns",
                "To speed up data retrieval queries",
                "To encrypt sensitive data",
                "To create relationships between tables",
            ],
            "correct_index": 1,
            "explanation": "Indexes create a data structure that allows the database engine to find rows quickly without scanning the entire table.",
            "skill_area": "Databases",
        },
        {
            "id": 3,
            "question": "In Git, what does `git rebase main` do when run on a feature branch?",
            "options": [
                "Merges main into the feature branch",
                "Creates a new branch from main",
                "Replays feature branch commits on top of main's latest commit",
                "Deletes the feature branch",
            ],
            "correct_index": 2,
            "explanation": "Rebase moves or combines commits from the feature branch to appear as if they were built on top of the latest main branch commit, creating a linear history.",
            "skill_area": "Git Workflows",
        },
        {
            "id": 4,
            "question": "Which of these is an example of O(log n) time complexity?",
            "options": [
                "Linear search through an unsorted array",
                "Binary search in a sorted array",
                "Bubble sort on an array",
                "Traversing all nodes in a tree",
            ],
            "correct_index": 1,
            "explanation": "Binary search halves the search space at each step, giving O(log n) complexity — the classic example of logarithmic time.",
            "skill_area": "Algorithms",
        },
        {
            "id": 5,
            "question": "In Python, what is the difference between a list and a tuple?",
            "options": [
                "Lists are ordered; tuples are unordered",
                "Lists are mutable; tuples are immutable",
                "Tuples can hold more items than lists",
                "Lists can only hold strings; tuples can hold any type",
            ],
            "correct_index": 1,
            "explanation": "The key distinction is mutability: lists can be modified after creation (append, remove, etc.) while tuples cannot be changed once created.",
            "skill_area": "Python Fundamentals",
        },
    ]


def _mock_skill_gap(career_path: str, assessment_score: float) -> Dict:
    return {
        "summary": f"You show solid Python fundamentals and basic algorithmic thinking. However, your {career_path} journey requires strengthening backend API design, database skills, and DevOps practices.",
        "radar_data": [
            {"skill": "Programming", "current": 65, "target": 85},
            {"skill": "Backend/APIs", "current": 20, "target": 90},
            {"skill": "Databases", "current": 15, "target": 80},
            {"skill": "DevOps/Git", "current": 35, "target": 75},
            {"skill": "System Design", "current": 10, "target": 70},
            {"skill": "Testing", "current": 20, "target": 65},
        ],
        "skill_categories": [
            {"name": "Python", "status": "mastered", "current": 65, "target": 85},
            {"name": "Algorithms", "status": "needs_depth", "current": 45, "target": 80},
            {"name": "REST APIs", "status": "critical_gap", "current": 15, "target": 90},
            {"name": "SQL / Databases", "status": "critical_gap", "current": 10, "target": 85},
            {"name": "Git Workflows", "status": "needs_depth", "current": 35, "target": 80},
            {"name": "Docker / Deployment", "status": "critical_gap", "current": 5, "target": 70},
            {"name": "Testing", "status": "critical_gap", "current": 10, "target": 70},
        ],
        "bottleneck": "Critical gaps in REST API design, SQL databases, and Docker/deployment are the primary blockers to being job-ready. Address these first.",
    }


def _mock_roadmap(profile: Dict) -> List[Dict]:
    weekly_hours = profile.get("weekly_hours", 10)
    target_weeks = profile.get("target_weeks", 12)
    phases = [
        ("Foundation Sprint", "Python OOP, Git & CLI Tooling", [
            {"id": "w1-1", "title": "Complete Python OOP deep-dive (classes, inheritance, decorators)", "completed": False},
            {"id": "w1-2", "title": "Set up GitHub, push 3 practice repos with proper README", "completed": False},
            {"id": "w1-3", "title": "Master Git branching: feature branches, PRs, merge vs rebase", "completed": False},
        ], [
            {"title": "Real Python OOP Guide", "url": "https://realpython.com/python3-object-oriented-programming/", "type": "article"},
            {"title": "Learn Git Branching", "url": "https://learngitbranching.js.org/", "type": "interactive"},
        ]),
        ("Foundation Sprint", "SQL & Relational Databases", [
            {"id": "w2-1", "title": "Master SQL: SELECT, JOIN, GROUP BY, subqueries on real datasets", "completed": False},
            {"id": "w2-2", "title": "Design a 3-table normalized database schema from scratch", "completed": False},
            {"id": "w2-3", "title": "Connect SQLite to a Python script using sqlite3 module", "completed": False},
        ], [
            {"title": "SQLZoo Interactive Tutorials", "url": "https://sqlzoo.net/", "type": "interactive"},
            {"title": "SQLite Python Tutorial", "url": "https://docs.python.org/3/library/sqlite3.html", "type": "docs"},
        ]),
        ("Foundation Sprint", "REST APIs with FastAPI", [
            {"id": "w3-1", "title": "Build a CRUD REST API with FastAPI + SQLite in 2 hours", "completed": False},
            {"id": "w3-2", "title": "Implement authentication with JWT tokens", "completed": False},
            {"id": "w3-3", "title": "Test API endpoints with Postman + write 5 pytest tests", "completed": False},
        ], [
            {"title": "FastAPI Official Docs", "url": "https://fastapi.tiangolo.com/tutorial/", "type": "docs"},
            {"title": "JWT Authentication Guide", "url": "https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/", "type": "docs"},
        ]),
        ("Intermediate Build", "Frontend Integration & React", [
            {"id": "w4-1", "title": "Build React app that consumes your FastAPI backend", "completed": False},
            {"id": "w4-2", "title": "Implement React Router with 3+ pages + protected routes", "completed": False},
            {"id": "w4-3", "title": "Add global state management (Context API or Zustand)", "completed": False},
        ], [
            {"title": "React Beta Docs", "url": "https://react.dev/learn", "type": "docs"},
            {"title": "React Router Tutorial", "url": "https://reactrouter.com/en/main/start/tutorial", "type": "docs"},
        ]),
        ("Intermediate Build", "Docker, CI/CD & Deployment", [
            {"id": "w5-1", "title": "Containerize your FastAPI app with Docker", "completed": False},
            {"id": "w5-2", "title": "Set up GitHub Actions CI for linting + tests", "completed": False},
            {"id": "w5-3", "title": "Deploy to Railway or Render (free tier)", "completed": False},
        ], [
            {"title": "Docker Getting Started", "url": "https://docs.docker.com/get-started/", "type": "docs"},
            {"title": "GitHub Actions Quickstart", "url": "https://docs.github.com/en/actions/quickstart", "type": "docs"},
        ]),
        ("Intermediate Build", "Testing & Code Quality", [
            {"id": "w6-1", "title": "Write 15+ pytest unit tests with fixtures and mocks", "completed": False},
            {"id": "w6-2", "title": "Add integration tests for all API endpoints", "completed": False},
            {"id": "w6-3", "title": "Set up pre-commit hooks with Black, isort, flake8", "completed": False},
        ], [
            {"title": "pytest Documentation", "url": "https://docs.pytest.org/en/stable/", "type": "docs"},
            {"title": "Python Testing 101", "url": "https://realpython.com/python-testing/", "type": "article"},
        ]),
        ("Portfolio Projects", "Starter Project Build", [
            {"id": "w7-1", "title": "Scope and plan your Starter project (design schema, API routes)", "completed": False},
            {"id": "w7-2", "title": "Implement backend: models, CRUD endpoints, auth", "completed": False},
            {"id": "w7-3", "title": "Build frontend UI: 3 pages minimum, responsive design", "completed": False},
        ], []),
        ("Portfolio Projects", "Starter Project — Polish & Ship", [
            {"id": "w8-1", "title": "Add error handling, loading states, and form validation", "completed": False},
            {"id": "w8-2", "title": "Write README with screenshots and live demo link", "completed": False},
            {"id": "w8-3", "title": "Deploy to Vercel (frontend) + Render (backend)", "completed": False},
        ], [
            {"title": "Vercel Deployment Guide", "url": "https://vercel.com/docs", "type": "docs"},
        ]),
        ("Portfolio Projects", "Intermediate Project Build", [
            {"id": "w9-1", "title": "Define intermediate project: more complex data model, auth", "completed": False},
            {"id": "w9-2", "title": "Implement core backend features with proper error handling", "completed": False},
            {"id": "w9-3", "title": "Integrate an external API or AI service", "completed": False},
        ], []),
        ("Capstone & Job Prep", "Capstone Project Sprint", [
            {"id": "w10-1", "title": "Build capstone feature: real-time, complex architecture", "completed": False},
            {"id": "w10-2", "title": "Implement system design patterns (caching, queues)", "completed": False},
            {"id": "w10-3", "title": "Write comprehensive technical documentation", "completed": False},
        ], []),
        ("Capstone & Job Prep", "Interview & Application Prep", [
            {"id": "w11-1", "title": "Solve 20 LeetCode problems (arrays, strings, hashmaps)", "completed": False},
            {"id": "w11-2", "title": "Practice 10 behavioral questions using STAR method", "completed": False},
            {"id": "w11-3", "title": "Update LinkedIn, refine resume with quantified bullets", "completed": False},
        ], [
            {"title": "NeetCode 150", "url": "https://neetcode.io/", "type": "interactive"},
            {"title": "STAR Method Guide", "url": "https://www.themuse.com/advice/star-interview-method", "type": "article"},
        ]),
        ("Capstone & Job Prep", "Apply & Network", [
            {"id": "w12-1", "title": "Apply to 15+ target companies via LinkedIn, AngelList, Handshake", "completed": False},
            {"id": "w12-2", "title": "Reach out to 5 professionals for informational interviews", "completed": False},
            {"id": "w12-3", "title": "Attend 1 local tech meetup or virtual hackathon", "completed": False},
        ], []),
    ]
    items = []
    for i in range(min(target_weeks, 12)):
        if i < len(phases):
            ph = phases[i]
        else:
            ph = (phases[-1][0], f"Week {i+1} Focus", phases[-1][2][:2], [])
        items.append({
            "week_number": i + 1,
            "phase_title": ph[0],
            "focus_topic": ph[1],
            "estimated_hours": weekly_hours,
            "tasks": ph[2],
            "resources": ph[3],
        })
    return items


def _mock_projects(profile: Dict) -> List[Dict]:
    career = profile.get("selected_career_path") or profile.get("target_role", "Software Developer")
    return [
        {
            "tier": "starter",
            "title": "Smart Job Application Tracker",
            "problem_statement": "Build a full-stack web app to track job applications with statuses, interview dates, notes, and analytics on your job search pipeline.",
            "tech_stack": ["Python", "FastAPI", "SQLite", "React", "Tailwind CSS"],
            "skills_practiced": ["REST API design", "SQL CRUD", "React state management", "Form handling", "Data visualization"],
            "architecture_steps": [
                "Design SQLite schema: jobs table (company, role, status, applied_date, notes)",
                "Build FastAPI CRUD endpoints: POST /jobs, GET /jobs, PATCH /jobs/{id}, DELETE /jobs/{id}",
                "Create React frontend with JobList, AddJobForm, and StatusFilter components",
                "Add Recharts bar chart showing applications by status (applied/screening/interview/offer)",
                "Deploy backend to Render, frontend to Vercel",
            ],
            "resume_bullet": "Built full-stack job application tracker with FastAPI + React, featuring real-time status updates and pipeline analytics dashboard tracking 50+ applications",
            "status": "not_started",
        },
        {
            "tier": "intermediate",
            "title": "AI-Powered Study Group Finder",
            "problem_statement": "Platform where university students can find study partners for courses, schedule sessions, share resources, and get AI-generated study plans for a given topic.",
            "tech_stack": ["Python", "FastAPI", "PostgreSQL", "React", "WebSockets", "Gemini API"],
            "skills_practiced": ["WebSocket real-time chat", "Advanced SQL queries", "AI API integration", "JWT authentication", "File uploads"],
            "architecture_steps": [
                "Design multi-table schema: users, courses, study_groups, sessions, messages",
                "Implement JWT auth with refresh tokens",
                "Build real-time chat with WebSockets (FastAPI WebSocket endpoint)",
                "Integrate Gemini API to generate 7-day study plans from a topic + hours input",
                "Build React UI: group discovery feed, chat view, AI plan generator modal",
                "Add file upload for sharing study materials (PDFs stored in cloud storage)",
            ],
            "resume_bullet": "Engineered AI-powered study group platform serving 200+ beta users, featuring real-time WebSocket chat, JWT auth, and Gemini-generated personalized study plans",
            "status": "not_started",
        },
        {
            "tier": "capstone",
            "title": "DevMetrics — Developer Productivity Analytics Dashboard",
            "problem_statement": "A SaaS-style dashboard that integrates with GitHub to analyze a developer's coding patterns, PR velocity, commit streaks, language usage, and generates AI-powered weekly reports with actionable productivity insights.",
            "tech_stack": ["Python", "FastAPI", "PostgreSQL", "Redis", "React", "Recharts", "GitHub OAuth", "Celery", "Gemini API"],
            "skills_practiced": ["OAuth 2.0 integration", "Background task queues (Celery)", "Redis caching", "Third-party API integration", "Advanced data visualization", "System design", "SaaS architecture"],
            "architecture_steps": [
                "Implement GitHub OAuth 2.0 login flow + store encrypted tokens",
                "Build GitHub data ingestion: fetch commits, PRs, repos via GitHub REST API",
                "Process and store aggregated metrics in PostgreSQL with time-series design",
                "Use Redis to cache expensive GitHub API responses (rate limiting)",
                "Schedule weekly Celery tasks to generate AI productivity summaries via Gemini",
                "Build interactive Recharts dashboard: commit heatmap, language breakdown radar, PR timeline",
                "Add team comparison mode: invite teammates, compare velocity metrics",
                "Deploy with Docker Compose (FastAPI + Celery + Redis + PostgreSQL)",
            ],
            "resume_bullet": "Architected and shipped developer analytics SaaS with GitHub OAuth, Celery async processing, Redis caching, and AI-generated weekly reports; onboarded 50+ developers during beta",
            "status": "not_started",
        },
    ]


def _mock_interview_questions(profile: Dict) -> List[Dict]:
    return [
        {"id": 1, "question": "Explain the difference between REST and GraphQL APIs. When would you choose one over the other?", "type": "technical", "skill_area": "REST APIs", "difficulty": "medium"},
        {"id": 2, "question": "What happens when you type a URL into a browser and hit Enter? Walk me through the full journey.", "type": "technical", "skill_area": "System Design", "difficulty": "medium"},
        {"id": 3, "question": "What is the N+1 query problem in databases and how do you solve it?", "type": "technical", "skill_area": "SQL / Databases", "difficulty": "medium"},
        {"id": 4, "question": "Explain the difference between authentication and authorization. How would you implement both in a FastAPI app?", "type": "technical", "skill_area": "Backend Security", "difficulty": "medium"},
        {"id": 5, "question": "Tell me about a time you had to debug a complex problem. Walk me through your process.", "type": "behavioral", "skill_area": "Problem Solving", "difficulty": "medium"},
        {"id": 6, "question": "Describe a project you are most proud of. What technical decisions did you make and what would you do differently?", "type": "behavioral", "skill_area": "Communication", "difficulty": "easy"},
    ]


def _mock_interview_critique(user_answer: str) -> Dict:
    score = min(10, max(3, 5 + len(user_answer) // 80))
    return {
        "score": score,
        "critique": f"Your answer covers the basics {'well' if score >= 7 else 'but needs more depth'}. {'Good use of specific examples.' if score >= 7 else 'Try to include concrete examples or real-world scenarios.'} {'Strong technical vocabulary.' if score >= 8 else 'Consider using more precise technical terminology.'}",
        "ideal_answer": "An ideal answer would: (1) Start with a clear definition, (2) Explain the key distinction with a concrete example, (3) Discuss trade-offs and when to use each approach, (4) Reference real-world usage patterns or personal experience with the concept.",
    }


def _mock_resume_bullets(profile: Dict) -> List[str]:
    career = profile.get("selected_career_path") or profile.get("target_role", "Software Developer")
    name = profile.get("name", "Student")
    return [
        f"Engineered full-stack job tracking application using Python/FastAPI + React, reducing manual tracking effort by 40% for 50+ applications",
        f"Architected RESTful API with FastAPI serving 15+ endpoints with JWT authentication, rate limiting, and comprehensive pytest test coverage (90%+)",
        "Designed and optimized PostgreSQL database schema with complex JOIN queries, achieving 3x query performance improvement through strategic indexing",
        "Developed real-time WebSocket-based study group platform with AI-generated study plans, onboarding 200+ beta users during university launch",
        "Containerized multi-service application with Docker Compose (FastAPI + PostgreSQL + Redis), enabling one-command local setup and production parity",
        "Implemented GitHub Actions CI/CD pipeline with automated testing, linting, and deployment to Render/Vercel, reducing deployment friction by 60%",
        "Integrated Google Gemini AI API to generate personalized learning plans, processing 500+ weekly requests with structured JSON output validation",
    ]
