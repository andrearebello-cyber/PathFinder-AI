import axios from 'axios';
import type {
  UserProfile, CareerPath, AssessmentQuestion, SkillGapData,
  RoadmapItem, Project, InterviewQuestion, InterviewResponse, DashboardData, SkillItem
} from '../types';

const BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ── Profile ─────────────────────────────────────────────────────────────────
export const createProfile = (data: Partial<UserProfile>) =>
  api.post<UserProfile>('/profile', data).then(r => r.data);

export const getProfile = (id: number) =>
  api.get<UserProfile>(`/profile/${id}`).then(r => r.data);

export const updateProfile = (id: number, data: Partial<UserProfile>) =>
  api.put<UserProfile>(`/profile/${id}`, data).then(r => r.data);

export const listProfiles = () =>
  api.get<UserProfile[]>('/profiles').then(r => r.data);

export const loadDemoProfile = () =>
  api.post<UserProfile>('/demo-profile').then(r => r.data);

export const extractSkills = (resume_text: string) =>
  api.post<{ skills: SkillItem[] }>('/extract-skills', { resume_text }).then(r => r.data);

// ── Career Paths ─────────────────────────────────────────────────────────────
export const getCareerPaths = (profile_id: number) =>
  api.post<{ paths: CareerPath[] }>('/career-paths', { profile_id }).then(r => r.data);

export const selectCareerPath = (profile_id: number, career_path: string) =>
  api.post<UserProfile>('/select-career-path', { profile_id, career_path }).then(r => r.data);

// ── Assessment ───────────────────────────────────────────────────────────────
export const generateAssessment = (profile_id: number) =>
  api.post<{ assessment_id: number; questions: AssessmentQuestion[] }>('/assessment/generate', { profile_id }).then(r => r.data);

export const submitAssessment = (assessment_id: number, user_answers: number[]) =>
  api.post<{ score: number; total: number; correct: number; skill_gap: SkillGapData; radar_data: any[] }>(
    '/assessment/submit', { assessment_id, user_answers }
  ).then(r => r.data);

export const getSkillGap = (profile_id: number) =>
  api.get<{ skill_gap: SkillGapData }>(`/assessment/gap/${profile_id}`).then(r => r.data);

// ── Roadmap ──────────────────────────────────────────────────────────────────
export const generateRoadmap = (profile_id: number) =>
  api.post<{ roadmap: RoadmapItem[] }>('/roadmap/generate', { profile_id }).then(r => r.data);

export const getRoadmap = (profile_id: number) =>
  api.get<{ roadmap: RoadmapItem[] }>(`/roadmap/${profile_id}`).then(r => r.data);

export const updateTask = (roadmap_item_id: number, task_id: string, completed: boolean) =>
  api.patch('/roadmap/task', { roadmap_item_id, task_id, completed }).then(r => r.data);

export const recalibrateRoadmap = (profile_id: number, new_weekly_hours?: number) =>
  api.post<{ roadmap: RoadmapItem[] }>('/roadmap/recalibrate', { profile_id, new_weekly_hours }).then(r => r.data);

// ── Projects ─────────────────────────────────────────────────────────────────
export const generateProjects = (profile_id: number) =>
  api.post<{ projects: Project[] }>('/projects/generate', { profile_id }).then(r => r.data);

export const getProjects = (profile_id: number) =>
  api.get<{ projects: Project[] }>(`/projects/${profile_id}`).then(r => r.data);

export const updateProjectStatus = (project_id: number, status: string) =>
  api.patch('/projects/status', { project_id, status }).then(r => r.data);

// ── Dashboard ────────────────────────────────────────────────────────────────
export const getDashboard = (profile_id: number) =>
  api.get<DashboardData>(`/dashboard/${profile_id}`).then(r => r.data);

// ── Interview ────────────────────────────────────────────────────────────────
export const generateInterview = (profile_id: number) =>
  api.post<{ session_id: number; questions: InterviewQuestion[] }>('/interview/generate', { profile_id }).then(r => r.data);

export const submitAnswer = (session_id: number, question_index: number, user_answer: string) =>
  api.post<{ critique: string; score: number; ideal_answer: string }>(
    '/interview/submit', { session_id, question_index, user_answer }
  ).then(r => r.data);

export const getSession = (session_id: number) =>
  api.get<{ session_id: number; questions: InterviewQuestion[]; responses: InterviewResponse[] }>(
    `/interview/session/${session_id}`
  ).then(r => r.data);

// ── Resume Bullets ────────────────────────────────────────────────────────────
export const getResumeBullets = (profile_id: number) =>
  api.post<{ bullets: string[] }>('/resume-bullets', { profile_id }).then(r => r.data);

// ── Health ────────────────────────────────────────────────────────────────────
export const checkHealth = () =>
  api.get<{ status: string; ai_mode: string }>('/health').then(r => r.data);
