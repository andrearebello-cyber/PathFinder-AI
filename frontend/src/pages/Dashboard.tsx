import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, CheckSquare, FolderCode, Zap, 
  Flame, Clock, ArrowRight, Loader2, Trophy
} from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { getDashboard, updateTask } from '../services/api';
import type { DashboardData, RoadmapItem } from '../types';
import SkillRadarChart from '../components/RadarChart';

export default function Dashboard() {
  const { profile, profileId } = useProfile();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchDashboard = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const d = await getDashboard(profileId);
      setData(d);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, [profileId]);

  const handleTaskToggle = async (item: RoadmapItem, taskId: string, completed: boolean) => {
    if (!data) return;
    setToggling(taskId);
    try {
      await updateTask(item.id, taskId, completed);
      await fetchDashboard();
    } finally {
      setToggling(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="shimmer h-8 w-64 rounded mb-2" />
          <div className="shimmer h-5 w-96 rounded" />
        </div>
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[1,2,3,4].map(i => <div key={i} className="card shimmer h-24" />)}
        </div>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 card shimmer h-96" />
          <div className="card shimmer h-96" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const readiness = data.readiness_score;
  const taskProgress = data.total_tasks > 0 ? (data.completed_tasks / data.total_tasks) * 100 : 0;
  const projectProgress = data.total_projects > 0 ? (data.completed_projects / data.total_projects) * 100 : 0;

  const readinessColor = readiness >= 70 ? 'text-emerald-400' : readiness >= 40 ? 'text-amber-400' : 'text-indigo-400';
  const readinessLabel = readiness >= 70 ? 'Job Ready!' : readiness >= 40 ? 'Good Progress' : 'Early Stage';

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">
          Welcome back, <span className="gradient-text">{profile?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p className="text-zinc-400">
          {profile?.selected_career_path || profile?.target_role} track · 
          {profile?.weekly_hours}h/week · {profile?.target_weeks} week plan
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {/* Readiness Score */}
        <div className="card glow-indigo col-span-2 md:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Readiness Score</span>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <div className={`text-5xl font-bold font-mono ${readinessColor}`}>
            {readiness.toFixed(0)}
            <span className="text-2xl text-zinc-500">%</span>
          </div>
          <div className="mt-2 h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${readiness}%` }}
            />
          </div>
          <p className={`text-xs mt-1 font-medium ${readinessColor}`}>{readinessLabel}</p>
        </div>

        {/* Task Progress */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-zinc-500 uppercase tracking-wider">Tasks Done</span>
            <CheckSquare className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-white">
            {data.completed_tasks}
            <span className="text-lg text-zinc-500">/{data.total_tasks}</span>
          </div>
          <div className="mt-2 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${taskProgress}%` }} />
          </div>
          <p className="text-xs text-zinc-500 mt-1">{taskProgress.toFixed(0)}% complete</p>
        </div>

        {/* Projects */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-zinc-500 uppercase tracking-wider">Projects</span>
            <FolderCode className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-white">
            {data.completed_projects}
            <span className="text-lg text-zinc-500">/{data.total_projects}</span>
          </div>
          <div className="mt-2 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${projectProgress}%` }} />
          </div>
          <p className="text-xs text-zinc-500 mt-1">completed</p>
        </div>

        {/* Streak */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-zinc-500 uppercase tracking-wider">Streak</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-amber-400">
            {data.streak_days}
            <span className="text-lg text-zinc-500 ml-1">days</span>
          </div>
          <div className="flex items-center gap-1 mt-2">
            <Clock className="w-3 h-3 text-zinc-500" />
            <span className="text-xs text-zinc-500">{data.total_hours_logged}h logged total</span>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Skill Radar */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Skill Radar</h3>
            <Link to="/skill-gap" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Full Analysis <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {data.radar_data.length > 0 ? (
            <SkillRadarChart data={data.radar_data} height={260} />
          ) : (
            <div className="flex flex-col items-center justify-center h-48 text-zinc-500">
              <Zap className="w-8 h-8 mb-2 text-zinc-700" />
              <p className="text-sm">Complete the skill assessment</p>
              <Link to="/skill-gap" className="btn-primary mt-3 text-sm">
                Start Assessment
              </Link>
            </div>
          )}
        </div>

        {/* Current Week */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">This Week's Focus</h3>
            <Link to="/roadmap" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Full Roadmap <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {data.current_week_items.length > 0 ? (
            data.current_week_items.map(item => (
              <div key={item.id}>
                <div className="flex items-center gap-3 mb-4 p-3 bg-zinc-900 rounded-lg border border-border">
                  <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center font-mono text-sm font-bold text-white flex-shrink-0">
                    W{item.week_number}
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">{item.phase_title}</p>
                    <p className="font-medium text-zinc-100">{item.focus_topic}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-1 text-xs text-zinc-500">
                    <Clock className="w-3 h-3" />
                    {item.estimated_hours}h
                  </div>
                </div>

                <div className="space-y-2">
                  {item.tasks.map(task => (
                    <label key={task.id} className="flex items-center gap-3 cursor-pointer group p-2 rounded-lg hover:bg-zinc-900 transition-all">
                      <button
                        onClick={() => handleTaskToggle(item, task.id, !task.completed)}
                        disabled={toggling === task.id}
                        className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                          task.completed
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-zinc-600 group-hover:border-indigo-400'
                        }`}
                      >
                        {task.completed && (
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 12 12">
                            <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z"/>
                          </svg>
                        )}
                        {toggling === task.id && <Loader2 className="w-3 h-3 animate-spin" />}
                      </button>
                      <span className={`text-sm flex-1 ${task.completed ? 'line-through text-zinc-500' : 'text-zinc-300'}`}>
                        {task.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <TrendingUp className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-500 text-sm mb-3">No roadmap generated yet</p>
              <Link to="/roadmap" className="btn-primary mx-auto">
                Generate Roadmap
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
        {[
          { to: '/career-explorer', label: 'Explore Careers', icon: TrendingUp, color: 'text-indigo-400' },
          { to: '/skill-gap', label: 'Skill Assessment', icon: Zap, color: 'text-amber-400' },
          { to: '/projects', label: 'Portfolio Projects', icon: FolderCode, color: 'text-emerald-400' },
          { to: '/interview-prep', label: 'Mock Interview', icon: Trophy, color: 'text-purple-400' },
        ].map(({ to, label, icon: Icon, color }) => (
          <Link
            key={to}
            to={to}
            className="card hover:border-zinc-600 transition-all group flex items-center gap-3 py-4"
          >
            <Icon className={`w-5 h-5 ${color} flex-shrink-0`} />
            <span className="text-sm font-medium text-zinc-300 group-hover:text-white">{label}</span>
            <ArrowRight className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 ml-auto" />
          </Link>
        ))}
      </div>
    </div>
  );
}
