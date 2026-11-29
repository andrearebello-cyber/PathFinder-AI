"""
models.py — SQLAlchemy ORM models for PathFinder AI
"""
from sqlalchemy import Column, Integer, String, Float, Boolean, Text, DateTime, JSON
from sqlalchemy.sql import func
from database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    degree = Column(String(200))
    major = Column(String(200))
    current_year = Column(Integer)
    graduation_year = Column(Integer)
    # JSON fields
    skills = Column(JSON, default=list)          # [{name, proficiency}]
    interests = Column(JSON, default=list)       # ["AI/ML", "Web", ...]
    target_role = Column(String(300))            # or "Not Sure"
    weekly_hours = Column(Integer, default=10)
    target_weeks = Column(Integer, default=12)
    resume_text = Column(Text, nullable=True)
    # Career path chosen
    selected_career_path = Column(String(300), nullable=True)
    career_paths_data = Column(JSON, nullable=True)  # AI-generated paths
    # Skill assessment
    assessment_data = Column(JSON, nullable=True)    # quiz questions + answers
    skill_gap_data = Column(JSON, nullable=True)     # gap analysis result
    # Readiness
    readiness_score = Column(Float, default=0.0)
    streak_days = Column(Integer, default=0)
    total_hours_logged = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class RoadmapItem(Base):
    __tablename__ = "roadmap_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    week_number = Column(Integer)
    phase_title = Column(String(300))
    focus_topic = Column(String(400))
    estimated_hours = Column(Float)
    tasks = Column(JSON, default=list)       # [{id, title, completed}]
    resources = Column(JSON, default=list)   # [{title, url, type}]
    is_completed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    tier = Column(String(50))               # starter / intermediate / capstone
    title = Column(String(400))
    problem_statement = Column(Text)
    tech_stack = Column(JSON, default=list)
    skills_practiced = Column(JSON, default=list)
    architecture_steps = Column(JSON, default=list)
    resume_bullet = Column(Text)
    status = Column(String(50), default="not_started")  # not_started / in_progress / completed
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    questions = Column(JSON, default=list)   # [{question, options, correct_index, explanation}]
    user_answers = Column(JSON, default=list)
    score = Column(Float, nullable=True)
    completed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    questions = Column(JSON, default=list)   # [{question, type, skill_area}]
    responses = Column(JSON, default=list)   # [{question_id, user_answer, ai_critique, score, ideal_answer}]
    created_at = Column(DateTime(timezone=True), server_default=func.now())
