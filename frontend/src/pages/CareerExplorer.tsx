import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Users, ArrowRight, Loader2, RefreshCw, CheckCircle } from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { getCareerPaths, selectCareerPath } from '../services/api';
import type { CareerPath } from '../types';

const demandColor = (demand: string) => {
  if (demand === 'Very High') return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  if (demand === 'High') return 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30';
  return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
};

export default function CareerExplorer() {
  const { profile, profileId, refreshProfile } = useProfile();
  const navigate = useNavigate();
  const [paths, setPaths] = useState<CareerPath[]>([]);
  const [loading, setLoading] = useState(false);
  const [selecting, setSelecting] = useState<string | null>(null);

  const fetchPaths = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const { paths: p } = await getCareerPaths(profileId);
      setPaths(p);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.career_paths_data?.length) {
      setPaths(profile.career_paths_data);
    } else {
      fetchPaths();
    }
  }, [profileId]);

  const handleSelect = async (path: CareerPath) => {
    if (!profileId) return;
    setSelecting(path.title);
    try {
      await selectCareerPath(profileId, path.title);
      await refreshProfile();
      navigate('/skill-gap');
    } catch (err) {
      console.error(err);
    } finally {
      setSelecting(null);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Career Path Explorer</h1>
            <p className="text-zinc-400">
              AI-analyzed top career matches for <span className="text-indigo-400">{profile?.name}</span> based on your skills and interests
            </p>
          </div>
          <button onClick={fetchPaths} disabled={loading} className="btn-secondary">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {profile?.selected_career_path && (
          <div className="mt-4 flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg w-fit">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-emerald-300">
              Current target: <strong>{profile.selected_career_path}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-4">
          {[1,2,3].map(i => (
            <div key={i} className="card">
              <div className="shimmer h-6 w-48 rounded mb-3" />
              <div className="shimmer h-4 w-full rounded mb-2" />
              <div className="shimmer h-4 w-3/4 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Paths */}
      {!loading && paths.length > 0 && (
        <div className="space-y-5">
          {paths.map((path, idx) => (
            <div key={path.title} className={`card border transition-all hover:border-indigo-500/30 ${
              profile?.selected_career_path === path.title ? 'border-emerald-500/50 bg-emerald-500/5' : ''
            }`}>
              <div className="flex items-start justify-between gap-6">
                {/* Left */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-3 flex-wrap">
                    <span className="text-xs text-zinc-500 font-mono">#{idx + 1}</span>
                    <h2 className="text-xl font-bold text-white">{path.title}</h2>
                    <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${demandColor(path.market_demand)}`}>
                      <TrendingUp className="w-3 h-3 inline mr-1" />
                      {path.market_demand} Demand
                    </span>
                  </div>

                  {/* Match score */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-500">Match Score</span>
                      <div className="flex items-center gap-1.5">
                        <div className="w-24 h-2 bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full"
                            style={{ width: `${path.match_score}%` }}
                          />
                        </div>
                        <span className="text-sm font-bold font-mono text-white">{path.match_score}%</span>
                      </div>
                    </div>
                    <span className="text-xs text-zinc-600">•</span>
                    <span className="text-xs text-zinc-400">{path.avg_salary}/yr</span>
                    <span className="text-xs text-zinc-600">•</span>
                    <span className="text-xs text-zinc-400">Job-ready in {path.time_to_job_ready}</span>
                  </div>

                  {/* Why it fits */}
                  <div className="bg-zinc-900 rounded-lg p-3 mb-4">
                    <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Why It Fits You</p>
                    <p className="text-sm text-zinc-300 leading-relaxed">{path.why_it_fits}</p>
                  </div>

                  {/* Core stack */}
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Core Tech Stack</p>
                    <div className="flex flex-wrap gap-1.5">
                      {path.core_stack.map(tech => (
                        <span key={tech} className="skill-tag-indigo font-mono">{tech}</span>
                      ))}
                    </div>
                  </div>

                  {/* Day in life */}
                  <div className="flex items-start gap-2">
                    <Users className="w-4 h-4 text-zinc-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-zinc-400 leading-relaxed">{path.day_in_life}</p>
                  </div>
                </div>

                {/* Select button */}
                <div className="flex-shrink-0">
                  {profile?.selected_career_path === path.title ? (
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30 text-sm font-medium">
                      <CheckCircle className="w-4 h-4" /> Selected
                    </div>
                  ) : (
                    <button
                      onClick={() => handleSelect(path)}
                      disabled={!!selecting}
                      className="btn-primary"
                    >
                      {selecting === path.title
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <ArrowRight className="w-4 h-4" />
                      }
                      {selecting === path.title ? 'Setting...' : 'Select Path'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && paths.length === 0 && (
        <div className="card text-center py-16">
          <p className="text-zinc-500 mb-4">No career paths generated yet.</p>
          <button onClick={fetchPaths} className="btn-primary mx-auto">
            <RefreshCw className="w-4 h-4" /> Generate Career Paths
          </button>
        </div>
      )}
    </div>
  );
}
