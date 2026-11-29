import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Sliders, ChevronRight } from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { generateRoadmap, getRoadmap, recalibrateRoadmap } from '../services/api';
import type { RoadmapItem } from '../types';
import RoadmapTimeline from '../components/RoadmapTimeline';

export default function Roadmap() {
  const { profile, profileId, refreshProfile } = useProfile();
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [recalibrating, setRecalibrating] = useState(false);
  const [showRecalibrate, setShowRecalibrate] = useState(false);
  const [newHours, setNewHours] = useState(profile?.weekly_hours || 10);

  const fetchRoadmap = async () => {
    if (!profileId) return;
    try {
      const { roadmap } = await getRoadmap(profileId);
      if (roadmap.length > 0) {
        setItems(roadmap);
        return;
      }
    } catch {}
    // generate if empty
    await handleGenerate();
  };

  const handleGenerate = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const { roadmap } = await generateRoadmap(profileId);
      setItems(roadmap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRecalibrate = async () => {
    if (!profileId) return;
    setRecalibrating(true);
    try {
      const { roadmap } = await recalibrateRoadmap(profileId, newHours);
      setItems(roadmap);
      await refreshProfile();
      setShowRecalibrate(false);
    } catch (err) {
      console.error(err);
    } finally {
      setRecalibrating(false);
    }
  };

  useEffect(() => { fetchRoadmap(); }, [profileId]);

  const totalTasks = items.reduce((acc, r) => acc + r.tasks.length, 0);
  const completedTasks = items.reduce((acc, r) => acc + r.tasks.filter(t => t.completed).length, 0);
  const completedWeeks = items.filter(r => r.is_completed).length;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Learning Roadmap</h1>
            <p className="text-zinc-400">
              Personalized {profile?.target_weeks}-week plan · {profile?.weekly_hours}h/week
              {profile?.selected_career_path && (
                <> · targeting <span className="text-indigo-400">{profile.selected_career_path}</span></>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowRecalibrate(!showRecalibrate)} className="btn-secondary">
              <Sliders className="w-4 h-4" />
              Adapt Roadmap
            </button>
            <button onClick={handleGenerate} disabled={loading} className="btn-secondary">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
          </div>
        </div>

        {/* Stats */}
        {items.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mt-6">
            {[
              { label: 'Total Weeks', value: items.length, color: 'text-zinc-100' },
              { label: 'Weeks Done', value: completedWeeks, color: 'text-emerald-400' },
              { label: 'Tasks Done', value: `${completedTasks}/${totalTasks}`, color: 'text-indigo-400' },
              { label: 'Progress', value: `${totalTasks > 0 ? Math.round(completedTasks/totalTasks*100) : 0}%`, color: 'text-amber-400' },
            ].map(stat => (
              <div key={stat.label} className="card text-center py-4">
                <div className={`text-2xl font-bold font-mono ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-zinc-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Recalibrate panel */}
        {showRecalibrate && (
          <div className="card mt-4 border-indigo-500/30 bg-indigo-500/5">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              Recalibrate Roadmap
            </h3>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="text-xs text-zinc-400 mb-1 block">
                  New Weekly Hours: <span className="text-indigo-400 font-mono font-bold">{newHours}h</span>
                </label>
                <input
                  type="range" min={3} max={40} step={1}
                  value={newHours}
                  onChange={e => setNewHours(parseInt(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
              <button onClick={handleRecalibrate} disabled={recalibrating} className="btn-primary flex-shrink-0">
                {recalibrating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                {recalibrating ? 'Adapting...' : 'Apply'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="card text-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-4" />
          <p className="text-zinc-300 font-medium mb-2">AI is generating your personalized roadmap...</p>
          <p className="text-zinc-500 text-sm">Calibrating {profile?.target_weeks} weeks to {profile?.weekly_hours}h/week</p>
          <div className="mt-6 space-y-3 max-w-sm mx-auto">
            {[1,2,3,4].map(i => (
              <div key={i} className="card py-4">
                <div className="shimmer h-4 w-24 rounded mb-2" />
                <div className="shimmer h-3 w-full rounded mb-1" />
                <div className="shimmer h-3 w-3/4 rounded" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      {!loading && items.length > 0 && (
        <RoadmapTimeline items={items} onTaskToggle={refreshProfile} />
      )}

      {!loading && items.length === 0 && (
        <div className="card text-center py-16">
          <p className="text-zinc-500 mb-4">No roadmap generated yet.</p>
          <button onClick={handleGenerate} className="btn-primary mx-auto">
            Generate Roadmap
          </button>
        </div>
      )}
    </div>
  );
}
