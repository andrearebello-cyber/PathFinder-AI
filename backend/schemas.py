"""
schemas.py — Pydantic v2 request/response schemas for PathFinder AI
"""
from __future__ import annotations
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime


# ── Skill ──────────────────────────────────────────────────────────────────
class SkillItem(BaseModel):
    name: str
    proficiency: str  # beginner / intermediate / advanced


# ── Profile ────────────────────────────────────────────────────────────────
class ProfileCreate(BaseModel):
    name: str
    email: str
    degree: str
    major: str
    current_year: int
    graduation_year: int
    skills: List[SkillItem] = []
    interests: List[str] = []
    target_role: str = "Not Sure"
    weekly_hours: int = 10
    target_weeks: int = 12
    resume_text: Optional[str] = None


class ProfileUpdate(BaseModel):
    skills: Optional[List[SkillItem]] = None
    interests: Optional[List[str]] = None
    target_role: Optional[str] = None
    weekly_hours: Optional[int] = None
    target_weeks: Optional[int] = None
    selected_career_path: Optional[str] = None
    readiness_score: Optional[float] = None
    streak_days: Optional[int] = None
    total_hours_logged: Optional[float] = None


class ProfileResponse(BaseModel):
    id: int
    name: str
    email: str
    degree: str
    major: str
    current_year: int
    graduation_year: int
    skills: List[Any] = []
    interests: List[str] = []
    target_role: str
    weekly_hours: int
    target_weeks: int
    resume_text: Optional[str] = None
    selected_career_path: Optional[str] = None
    career_paths_data: Optional[Any] = None
    assessment_data: Optional[Any] = None
    skill_gap_data: Optional[Any] = None
    readiness_score: float
    streak_days: int
    total_hours_logged: float
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ── Career Path ─────────────────────────────────────────────────────────────
class CareerPathRequest(BaseModel):
    profile_id: int


class CareerPathResponse(BaseModel):
    paths: List[Any]


class SelectCareerPathRequest(BaseModel):
    profile_id: int
    career_path: str


# ── Assessment ──────────────────────────────────────────────────────────────
class AssessmentRequest(BaseModel):
    profile_id: int


class AssessmentQuestion(BaseModel):
    id: int
    question: str
    options: List[str]
    correct_index: int
    explanation: str
    skill_area: str


class AssessmentResponse(BaseModel):
    assessment_id: int
    questions: List[AssessmentQuestion]


class SubmitAssessmentRequest(BaseModel):
    assessment_id: int
    user_answers: List[int]  # index of chosen option per question


class SubmitAssessmentResponse(BaseModel):
    score: float
    total: int
    correct: int
    skill_gap: Any
    radar_data: List[Any]


# ── Roadmap ──────────────────────────────────────────────────────────────────
class RoadmapRequest(BaseModel):
    profile_id: int


class TaskItem(BaseModel):
    id: str
    title: str
    completed: bool = False


class RoadmapItemResponse(BaseModel):
    id: int
    week_number: int
    phase_title: str
    focus_topic: str
    estimated_hours: float
    tasks: List[Any]
    resources: List[Any]
    is_completed: bool

    model_config = {"from_attributes": True}


class UpdateTaskRequest(BaseModel):
    roadmap_item_id: int
    task_id: str
    completed: bool


class RecalibrateRoadmapRequest(BaseModel):
    profile_id: int
    new_weekly_hours: Optional[int] = None


# ── Projects ─────────────────────────────────────────────────────────────────
class ProjectsRequest(BaseModel):
    profile_id: int


class ProjectResponse(BaseModel):
    id: int
    tier: str
    title: str
    problem_statement: str
    tech_stack: List[str]
    skills_practiced: List[str]
    architecture_steps: List[str]
    resume_bullet: str
    status: str

    model_config = {"from_attributes": True}


class UpdateProjectStatusRequest(BaseModel):
    project_id: int
    status: str  # not_started / in_progress / completed


# ── Interview ────────────────────────────────────────────────────────────────
class InterviewRequest(BaseModel):
    profile_id: int


class InterviewQuestionResponse(BaseModel):
    session_id: int
    questions: List[Any]


class SubmitAnswerRequest(BaseModel):
    session_id: int
    question_index: int
    user_answer: str


class SubmitAnswerResponse(BaseModel):
    critique: str
    score: int
    ideal_answer: str


# ── Resume Bullets ────────────────────────────────────────────────────────────
class ResumeBulletsRequest(BaseModel):
    profile_id: int


class ResumeBulletsResponse(BaseModel):
    bullets: List[str]


# ── Skill Extractor ────────────────────────────────────────────────────────────
class ExtractSkillsRequest(BaseModel):
    resume_text: str


class ExtractSkillsResponse(BaseModel):
    skills: List[SkillItem]


# ── Dashboard ────────────────────────────────────────────────────────────────
class DashboardResponse(BaseModel):
    profile: ProfileResponse
    readiness_score: float
    completed_tasks: int
    total_tasks: int
    completed_projects: int
    total_projects: int
    current_week_items: List[Any]
    streak_days: int
    total_hours_logged: float
    radar_data: List[Any]
