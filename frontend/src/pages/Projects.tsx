import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { generateProjects, getProjects } from '../services/api';
import type { Project } from '../types';
import ProjectCard from '../components/ProjectCard';

export default function Projects() {
  const { profile, profileId, refreshProfile } = useProfile();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchProjects = async () => {
    if (!profileId) return;
    try {
      const { projects: p } = await getProjects(profileId);
      if (p.length > 0) { setProjects(p); return; }
    } catch {}
    await handleGenerate();
  };

  const handleGenerate = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const { projects: p } = await generateProjects(profileId);
      setProjects(p);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProjects(); }, [profileId]);

  const stats = {
    total: projects.length,
    inProgress: projects.filter(p => p.status === 'in_progress').length,
    completed: projects.filter(p => p.status === 'completed').length,
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Portfolio Projects</h1>
            <p className="text-zinc-400">
              3 tiered projects designed to close your skill gaps for{' '}
              <span className="text-indigo-400">{profile?.selected_career_path || profile?.target_role}</span>
            </p>
          </div>
          <button onClick={handleGenerate} disabled={loading} className="btn-secondary">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Regenerate
          </button>
        </div>

        {projects.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="card text-center py-4">
              <div className="text-2xl font-bold font-mono text-zinc-100">{stats.total}</div>
              <div className="text-xs text-zinc-500 mt-1">Total Projects</div>
            </div>
            <div className="card text-center py-4">
              <div className="text-2xl font-bold font-mono text-indigo-400">{stats.inProgress}</div>
              <div className="text-xs text-zinc-500 mt-1">In Progress</div>
            </div>
            <div className="card text-center py-4">
              <div className="text-2xl font-bold font-mono text-emerald-400">{stats.completed}</div>
              <div className="text-xs text-zinc-500 mt-1">Completed</div>
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="card text-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-4" />
          <p className="text-zinc-300 font-medium mb-2">AI is designing portfolio projects...</p>
          <p className="text-zinc-500 text-sm">Tailoring projects to your specific skill gaps</p>
        </div>
      )}

      {!loading && projects.length > 0 && (
        <ProjectCard projects={projects} onStatusChange={refreshProfile} />
      )}

      {!loading && projects.length === 0 && (
        <div className="card text-center py-16">
          <p className="text-zinc-500 mb-4">No projects generated yet.</p>
          <button onClick={handleGenerate} className="btn-primary mx-auto">Generate Projects</button>
        </div>
      )}
    </div>
  );
}
