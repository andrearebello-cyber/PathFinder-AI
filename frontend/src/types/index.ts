// Type definitions for PathFinder AI

export interface SkillItem {
  name: string;
  proficiency: 'beginner' | 'intermediate' | 'advanced';
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  degree: string;
  major: string;
  current_year: number;
  graduation_year: number;
  skills: SkillItem[];
  interests: string[];
  target_role: string;
  weekly_hours: number;
  target_weeks: number;
  resume_text?: string;
  selected_career_path?: string;
  career_paths_data?: CareerPath[];
  assessment_data?: AssessmentData;
  skill_gap_data?: SkillGapData;
  readiness_score: number;
  streak_days: number;
  total_hours_logged: number;
  created_at?: string;
}

export interface CareerPath {
  title: string;
  match_score: number;
  market_demand: string;
  why_it_fits: string;
  core_stack: string[];
  day_in_life: string;
  avg_salary: string;
  time_to_job_ready: string;
}

export interface AssessmentQuestion {
  id: number;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
  skill_area: string;
}

export interface AssessmentData {
  questions: AssessmentQuestion[];
  user_answers: number[];
  score: number;
}

export interface RadarDataPoint {
  skill: string;
  current: number;
  target: number;
}

export interface SkillCategory {
  name: string;
  status: 'mastered' | 'needs_depth' | 'critical_gap';
  current: number;
  target: number;
}

export interface SkillGapData {
  summary: string;
  radar_data: RadarDataPoint[];
  skill_categories: SkillCategory[];
  bottleneck: string;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface ResourceItem {
  title: string;
  url: string;
  type: 'docs' | 'video' | 'article' | 'interactive' | 'course';
}

export interface RoadmapItem {
  id: number;
  week_number: number;
  phase_title: string;
  focus_topic: string;
  estimated_hours: number;
  tasks: TaskItem[];
  resources: ResourceItem[];
  is_completed: boolean;
}

export interface Project {
  id: number;
  tier: 'starter' | 'intermediate' | 'capstone';
  title: string;
  problem_statement: string;
  tech_stack: string[];
  skills_practiced: string[];
  architecture_steps: string[];
  resume_bullet: string;
  status: 'not_started' | 'in_progress' | 'completed';
}

export interface InterviewQuestion {
  id: number;
  question: string;
  type: 'technical' | 'behavioral';
  skill_area: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface InterviewResponse {
  question_index: number;
  user_answer: string;
  ai_critique: string;
  score: number;
  ideal_answer: string;
}

export interface DashboardData {
  profile: UserProfile;
  readiness_score: number;
  completed_tasks: number;
  total_tasks: number;
  completed_projects: number;
  total_projects: number;
  current_week_items: RoadmapItem[];
  streak_days: number;
  total_hours_logged: number;
  radar_data: RadarDataPoint[];
}
