"""
main.py — PathFinder AI FastAPI application
All REST endpoints, CORS configuration, and application lifecycle.
"""
from __future__ import annotations
import os
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv(usecwd=True))

from database import get_db, init_db
from models import UserProfile, RoadmapItem, Project, Assessment, InterviewSession
import schemas
import llm_service

app = FastAPI(
    title="PathFinder AI API",
    description="AI-Powered Career Development Platform for University Students",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    init_db()
    print("✅ PathFinder AI backend started. DB initialized.")


@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0", "ai_mode": "mock" if llm_service.USE_MOCK else "live"}


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE A: Onboarding / Profile
# ═══════════════════════════════════════════════════════════════════════════════

@app.post("/api/profile", response_model=schemas.ProfileResponse)
def create_profile(body: schemas.ProfileCreate, db: Session = Depends(get_db)):
    existing = db.query(UserProfile).filter_by(email=body.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered. Use PUT /api/profile/{id} to update.")

    profile = UserProfile(
        name=body.name,
        email=body.email,
        degree=body.degree,
        major=body.major,
        current_year=body.current_year,
        graduation_year=body.graduation_year,
        skills=[s.model_dump() for s in body.skills],
        interests=body.interests,
        target_role=body.target_role,
        weekly_hours=body.weekly_hours,
        target_weeks=body.target_weeks,
        resume_text=body.resume_text,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)

    # Auto-extract skills from resume if provided
    if body.resume_text and not body.skills:
        extracted = llm_service.extract_skills_from_resume(body.resume_text)
        profile.skills = extracted
        db.commit()
        db.refresh(profile)

    return profile


@app.get("/api/profile/{profile_id}", response_model=schemas.ProfileResponse)
def get_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@app.put("/api/profile/{profile_id}", response_model=schemas.ProfileResponse)
def update_profile(profile_id: int, body: schemas.ProfileUpdate, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    for field, value in body.model_dump(exclude_none=True).items():
        if field == "skills" and value is not None:
            value = [s if isinstance(s, dict) else s.model_dump() for s in value]
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile


@app.get("/api/profiles", response_model=list[schemas.ProfileResponse])
def list_profiles(db: Session = Depends(get_db)):
    return db.query(UserProfile).all()


@app.post("/api/extract-skills", response_model=schemas.ExtractSkillsResponse)
def extract_skills(body: schemas.ExtractSkillsRequest):
    skills = llm_service.extract_skills_from_resume(body.resume_text)
    return {"skills": skills}


@app.post("/api/demo-profile", response_model=schemas.ProfileResponse)
def load_demo_profile(db: Session = Depends(get_db)):
    """Load or return the pre-seeded demo profile instantly."""
    from seed_data import DEMO_PROFILE, seed
    existing = db.query(UserProfile).filter_by(email=DEMO_PROFILE["email"]).first()
    if not existing:
        seed()
        existing = db.query(UserProfile).filter_by(email=DEMO_PROFILE["email"]).first()
    return existing


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE B: Career Path Discovery
# ═══════════════════════════════════════════════════════════════════════════════

@app.post("/api/career-paths", response_model=schemas.CareerPathResponse)
def get_career_paths(body: schemas.CareerPathRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    profile_dict = {
        "degree": profile.degree,
        "major": profile.major,
        "current_year": profile.current_year,
        "graduation_year": profile.graduation_year,
        "skills": profile.skills or [],
        "interests": profile.interests or [],
        "weekly_hours": profile.weekly_hours,
        "target_weeks": profile.target_weeks,
    }
    paths = llm_service.generate_career_paths(profile_dict)
    profile.career_paths_data = paths
    db.commit()
    return {"paths": paths}


@app.post("/api/select-career-path", response_model=schemas.ProfileResponse)
def select_career_path(body: schemas.SelectCareerPathRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    profile.selected_career_path = body.career_path
    profile.target_role = body.career_path
    db.commit()
    db.refresh(profile)
    return profile


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE C: Skill Assessment & Gap Analysis
# ═══════════════════════════════════════════════════════════════════════════════

@app.post("/api/assessment/generate", response_model=schemas.AssessmentResponse)
def generate_assessment(body: schemas.AssessmentRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    career = profile.selected_career_path or profile.target_role or "Software Developer"
    profile_dict = {"skills": profile.skills or []}
    questions = llm_service.generate_assessment_questions(profile_dict, career)

    assessment = Assessment(
        user_id=body.profile_id,
        questions=questions,
        user_answers=[],
        completed=False,
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return {"assessment_id": assessment.id, "questions": questions}


@app.post("/api/assessment/submit", response_model=schemas.SubmitAssessmentResponse)
def submit_assessment(body: schemas.SubmitAssessmentRequest, db: Session = Depends(get_db)):
    assessment = db.query(Assessment).filter_by(id=body.assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    questions = assessment.questions
    correct = sum(
        1 for i, q in enumerate(questions)
        if i < len(body.user_answers) and body.user_answers[i] == q["correct_index"]
    )
    score = correct / len(questions) if questions else 0
    assessment.user_answers = body.user_answers
    assessment.score = score
    assessment.completed = True

    # Run gap analysis
    profile = db.query(UserProfile).filter_by(id=assessment.user_id).first()
    career = (profile.selected_career_path or profile.target_role or "Software Developer") if profile else "Software Developer"
    profile_dict = {"skills": profile.skills or []} if profile else {"skills": []}
    gap_data = llm_service.analyze_skill_gap(profile_dict, career, score)

    if profile:
        profile.skill_gap_data = gap_data
        profile.assessment_data = {"questions": questions, "user_answers": body.user_answers, "score": score}
        db.commit()

    db.commit()
    return {
        "score": score,
        "total": len(questions),
        "correct": correct,
        "skill_gap": gap_data,
        "radar_data": gap_data.get("radar_data", []),
    }


@app.get("/api/assessment/gap/{profile_id}")
def get_skill_gap(profile_id: int, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {"skill_gap": profile.skill_gap_data}


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE D: Adaptive Learning Roadmap
# ═══════════════════════════════════════════════════════════════════════════════

@app.post("/api/roadmap/generate")
def generate_roadmap(body: schemas.RoadmapRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Clear existing roadmap
    db.query(RoadmapItem).filter_by(user_id=body.profile_id).delete()

    profile_dict = {
        "degree": profile.degree,
        "major": profile.major,
        "skills": profile.skills or [],
        "interests": profile.interests or [],
        "target_role": profile.target_role,
        "selected_career_path": profile.selected_career_path,
        "weekly_hours": profile.weekly_hours,
        "target_weeks": profile.target_weeks,
        "name": profile.name,
    }
    skill_gap = profile.skill_gap_data or {}
    items = llm_service.generate_roadmap(profile_dict, skill_gap)

    roadmap_items = []
    for item in items:
        ri = RoadmapItem(
            user_id=body.profile_id,
            week_number=item["week_number"],
            phase_title=item["phase_title"],
            focus_topic=item["focus_topic"],
            estimated_hours=item.get("estimated_hours", profile.weekly_hours),
            tasks=item.get("tasks", []),
            resources=item.get("resources", []),
        )
        db.add(ri)
        roadmap_items.append(ri)

    db.commit()
    for ri in roadmap_items:
        db.refresh(ri)

    return {"roadmap": [schemas.RoadmapItemResponse.model_validate(r).model_dump() for r in roadmap_items]}


@app.get("/api/roadmap/{profile_id}")
def get_roadmap(profile_id: int, db: Session = Depends(get_db)):
    items = db.query(RoadmapItem).filter_by(user_id=profile_id).order_by(RoadmapItem.week_number).all()
    return {"roadmap": [schemas.RoadmapItemResponse.model_validate(r).model_dump() for r in items]}


@app.patch("/api/roadmap/task")
def update_task(body: schemas.UpdateTaskRequest, db: Session = Depends(get_db)):
    item = db.query(RoadmapItem).filter_by(id=body.roadmap_item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Roadmap item not found")

    tasks = item.tasks or []
    for task in tasks:
        if task.get("id") == body.task_id:
            task["completed"] = body.completed
            break

    item.tasks = tasks
    # Check if all tasks done
    item.is_completed = all(t.get("completed", False) for t in tasks)
    db.commit()

    # Update readiness score
    profile = db.query(UserProfile).filter_by(id=item.user_id).first()
    if profile:
        _recalculate_readiness(profile, db)

    return {"success": True, "is_completed": item.is_completed}


@app.post("/api/roadmap/recalibrate")
def recalibrate_roadmap(body: schemas.RecalibrateRoadmapRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    if body.new_weekly_hours:
        profile.weekly_hours = body.new_weekly_hours

    # Keep completed items, regenerate remaining
    completed_weeks = {r.week_number for r in db.query(RoadmapItem).filter_by(user_id=body.profile_id, is_completed=True).all()}
    db.query(RoadmapItem).filter(
        RoadmapItem.user_id == body.profile_id,
        RoadmapItem.is_completed == False,
    ).delete()

    profile_dict = {
        "skills": profile.skills or [],
        "interests": profile.interests or [],
        "target_role": profile.target_role,
        "selected_career_path": profile.selected_career_path,
        "weekly_hours": profile.weekly_hours,
        "target_weeks": profile.target_weeks,
        "name": profile.name,
    }
    skill_gap = profile.skill_gap_data or {}
    items = llm_service.generate_roadmap(profile_dict, skill_gap)

    new_items = []
    for item in items:
        if item["week_number"] not in completed_weeks:
            ri = RoadmapItem(
                user_id=body.profile_id,
                week_number=item["week_number"],
                phase_title=item["phase_title"],
                focus_topic=item["focus_topic"],
                estimated_hours=item.get("estimated_hours", profile.weekly_hours),
                tasks=item.get("tasks", []),
                resources=item.get("resources", []),
            )
            db.add(ri)
            new_items.append(ri)

    db.commit()
    for ri in new_items:
        db.refresh(ri)

    all_items = db.query(RoadmapItem).filter_by(user_id=body.profile_id).order_by(RoadmapItem.week_number).all()
    return {"roadmap": [schemas.RoadmapItemResponse.model_validate(r).model_dump() for r in all_items]}


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE E: Project Recommender
# ═══════════════════════════════════════════════════════════════════════════════

@app.post("/api/projects/generate")
def generate_projects(body: schemas.ProjectsRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    db.query(Project).filter_by(user_id=body.profile_id).delete()

    profile_dict = {
        "skills": profile.skills or [],
        "interests": profile.interests or [],
        "target_role": profile.target_role,
        "selected_career_path": profile.selected_career_path,
        "name": profile.name,
    }
    skill_gap = profile.skill_gap_data or {}
    projects_data = llm_service.generate_projects(profile_dict, skill_gap)

    projects = []
    for p_data in projects_data:
        proj = Project(
            user_id=body.profile_id,
            tier=p_data.get("tier", "starter"),
            title=p_data.get("title", ""),
            problem_statement=p_data.get("problem_statement", ""),
            tech_stack=p_data.get("tech_stack", []),
            skills_practiced=p_data.get("skills_practiced", []),
            architecture_steps=p_data.get("architecture_steps", []),
            resume_bullet=p_data.get("resume_bullet", ""),
            status=p_data.get("status", "not_started"),
        )
        db.add(proj)
        projects.append(proj)

    db.commit()
    for p in projects:
        db.refresh(p)

    return {"projects": [schemas.ProjectResponse.model_validate(p).model_dump() for p in projects]}


@app.get("/api/projects/{profile_id}")
def get_projects(profile_id: int, db: Session = Depends(get_db)):
    projects = db.query(Project).filter_by(user_id=profile_id).all()
    return {"projects": [schemas.ProjectResponse.model_validate(p).model_dump() for p in projects]}


@app.patch("/api/projects/status")
def update_project_status(body: schemas.UpdateProjectStatusRequest, db: Session = Depends(get_db)):
    project = db.query(Project).filter_by(id=body.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project.status = body.status
    db.commit()

    profile = db.query(UserProfile).filter_by(id=project.user_id).first()
    if profile:
        _recalculate_readiness(profile, db)

    return {"success": True}


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE F: Dashboard
# ═══════════════════════════════════════════════════════════════════════════════

@app.get("/api/dashboard/{profile_id}", response_model=schemas.DashboardResponse)
def get_dashboard(profile_id: int, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    roadmap = db.query(RoadmapItem).filter_by(user_id=profile_id).order_by(RoadmapItem.week_number).all()
    projects = db.query(Project).filter_by(user_id=profile_id).all()

    all_tasks = [t for r in roadmap for t in (r.tasks or [])]
    completed_tasks = sum(1 for t in all_tasks if t.get("completed"))
    completed_projects = sum(1 for p in projects if p.status == "completed")

    # Current week items (find first incomplete week)
    current_week = next((r for r in roadmap if not r.is_completed), roadmap[0] if roadmap else None)
    current_week_items = [schemas.RoadmapItemResponse.model_validate(current_week).model_dump()] if current_week else []

    skill_gap = profile.skill_gap_data or {}
    radar_data = skill_gap.get("radar_data", [])

    return {
        "profile": schemas.ProfileResponse.model_validate(profile),
        "readiness_score": profile.readiness_score or 0.0,
        "completed_tasks": completed_tasks,
        "total_tasks": len(all_tasks),
        "completed_projects": completed_projects,
        "total_projects": len(projects),
        "current_week_items": current_week_items,
        "streak_days": profile.streak_days or 0,
        "total_hours_logged": profile.total_hours_logged or 0.0,
        "radar_data": radar_data,
    }


# ═══════════════════════════════════════════════════════════════════════════════
# MODULE G: Interview Prep + Resume Bullets
# ═══════════════════════════════════════════════════════════════════════════════

@app.post("/api/interview/generate", response_model=schemas.InterviewQuestionResponse)
def generate_interview(body: schemas.InterviewRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    profile_dict = {
        "skills": profile.skills or [],
        "target_role": profile.target_role,
        "selected_career_path": profile.selected_career_path,
        "skill_gap_data": profile.skill_gap_data,
    }
    questions = llm_service.generate_interview_questions(profile_dict)

    session = InterviewSession(
        user_id=body.profile_id,
        questions=questions,
        responses=[],
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session.id, "questions": questions}


@app.post("/api/interview/submit", response_model=schemas.SubmitAnswerResponse)
def submit_interview_answer(body: schemas.SubmitAnswerRequest, db: Session = Depends(get_db)):
    session = db.query(InterviewSession).filter_by(id=body.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    questions = session.questions
    if body.question_index >= len(questions):
        raise HTTPException(status_code=400, detail="Invalid question index")

    q = questions[body.question_index]
    result = llm_service.evaluate_interview_answer(
        question=q["question"],
        user_answer=body.user_answer,
        skill_area=q.get("skill_area", "General"),
    )

    responses = list(session.responses or [])
    # Update or append
    existing = next((r for r in responses if r.get("question_index") == body.question_index), None)
    entry = {
        "question_index": body.question_index,
        "user_answer": body.user_answer,
        "ai_critique": result.get("critique", ""),
        "score": result.get("score", 5),
        "ideal_answer": result.get("ideal_answer", ""),
    }
    if existing:
        responses[responses.index(existing)] = entry
    else:
        responses.append(entry)
    session.responses = responses
    db.commit()

    return {
        "critique": result.get("critique", ""),
        "score": result.get("score", 5),
        "ideal_answer": result.get("ideal_answer", ""),
    }


@app.get("/api/interview/session/{session_id}")
def get_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(InterviewSession).filter_by(id=session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"session_id": session.id, "questions": session.questions, "responses": session.responses}


@app.post("/api/resume-bullets", response_model=schemas.ResumeBulletsResponse)
def get_resume_bullets(body: schemas.ResumeBulletsRequest, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter_by(id=body.profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    projects = db.query(Project).filter_by(user_id=body.profile_id, status="completed").all()
    all_projects = db.query(Project).filter_by(user_id=body.profile_id).all()

    profile_dict = {
        "skills": profile.skills or [],
        "target_role": profile.target_role,
        "selected_career_path": profile.selected_career_path,
        "name": profile.name,
    }
    completed = [{"title": p.title, "resume_bullet": p.resume_bullet} for p in projects]
    if not completed:
        completed = [{"title": p.title, "resume_bullet": p.resume_bullet} for p in all_projects]

    bullets = llm_service.generate_resume_bullets(profile_dict, completed)
    return {"bullets": bullets}


# ═══════════════════════════════════════════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════════════════════════════════════════

def _recalculate_readiness(profile: UserProfile, db: Session):
    """Dynamically recalculate readiness score from verified data."""
    roadmap = db.query(RoadmapItem).filter_by(user_id=profile.id).all()
    projects = db.query(Project).filter_by(user_id=profile.id).all()

    total_tasks = sum(len(r.tasks or []) for r in roadmap)
    done_tasks = sum(sum(1 for t in (r.tasks or []) if t.get("completed")) for r in roadmap)
    completed_projects = sum(1 for p in projects if p.status == "completed")
    total_projects = len(projects)

    task_score = (done_tasks / total_tasks * 50) if total_tasks else 0
    project_score = (completed_projects / total_projects * 30) if total_projects else 0

    # Skill base score from assessment
    assessments = db.query(Assessment).filter_by(user_id=profile.id, completed=True).all()
    assessment_score = (max(a.score for a in assessments) * 20) if assessments else 0

    profile.readiness_score = round(task_score + project_score + assessment_score, 1)
    db.commit()


# ═══════════════════════════════════════════════════════════════════════════════
# SPA STATIC ASSETS & FALLBACK (Serves unified React bundle when dist exists)
# ═══════════════════════════════════════════════════════════════════════════════

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))

if os.path.exists(DIST_DIR):
    assets_dir = os.path.join(DIST_DIR, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        # Don't intercept API or docs routes
        if full_path.startswith("api/") or full_path in ("docs", "redoc", "openapi.json", "health"):
            raise HTTPException(status_code=404, detail="Not found")
        file_path = os.path.join(DIST_DIR, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
