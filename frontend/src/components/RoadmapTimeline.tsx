import { Check, Circle, ChevronDown, ChevronUp, ExternalLink, Clock, BookOpen } from 'lucide-react';
import { useState } from 'react';
import type { RoadmapItem } from '../types';
import { updateTask } from '../services/api';

interface Props {
  items: RoadmapItem[];
  onTaskToggle?: (item: RoadmapItem) => void;
}

const phaseColors: Record<string, string> = {
  'Foundation Sprint': 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  'ML Fundamentals': 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  'Intermediate Build': 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  'Portfolio Projects': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  'Capstone & Job Prep': 'text-rose-400 bg-rose-500/10 border-rose-500/30',
};

function getPhaseColor(phase: string) {
  return phaseColors[phase] || 'text-zinc-400 bg-zinc-500/10 border-zinc-500/30';
}

export default function RoadmapTimeline({ items, onTaskToggle }: Props) {
  const [expanded, setExpanded] = useState<number | null>(items[0]?.id ?? null);
  const [localItems, setLocalItems] = useState(items);
  const [toggling, setToggling] = useState<string | null>(null);

  const handleTaskToggle = async (roadmapItem: RoadmapItem, taskId: string, completed: boolean) => {
    setToggling(taskId);
    try {
      await updateTask(roadmapItem.id, taskId, completed);
      setLocalItems(prev => prev.map(r =>
        r.id === roadmapItem.id
          ? { ...r, tasks: r.tasks.map(t => t.id === taskId ? { ...t, completed } : t) }
          : r
      ));
      onTaskToggle?.(roadmapItem);
    } catch (err) {
      console.error(err);
    } finally {
      setToggling(null);
    }
  };

  const resourceTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return '🎬';
      case 'interactive': return '🎮';
      case 'docs': return '📄';
      case 'course': return '🎓';
      default: return '📰';
    }
  };

  return (
    <div className="space-y-3">
      {localItems.map((item, idx) => {
        const isExpanded = expanded === item.id;
        const completedCount = item.tasks.filter(t => t.completed).length;
        const totalTasks = item.tasks.length;
        const progress = totalTasks > 0 ? (completedCount / totalTasks) * 100 : 0;

        return (
          <div
            key={item.id}
            className={`border rounded-xl overflow-hidden transition-all duration-200 ${
              item.is_completed
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : isExpanded
                ? 'border-indigo-500/30 bg-indigo-500/5'
                : 'border-border bg-surface'
            }`}
          >
            {/* Header */}
            <button
              className="w-full px-5 py-4 flex items-center gap-4 text-left"
              onClick={() => setExpanded(isExpanded ? null : item.id)}
            >
              {/* Week indicator */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-mono text-sm font-bold ${
                item.is_completed
                  ? 'bg-emerald-500 text-white'
                  : isExpanded
                  ? 'bg-indigo-500 text-white'
                  : 'bg-zinc-800 text-zinc-400'
              }`}>
                {item.is_completed ? <Check className="w-5 h-5" /> : `W${item.week_number}`}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${getPhaseColor(item.phase_title)}`}>
                    {item.phase_title}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-zinc-500">
                    <Clock className="w-3 h-3" />
                    {item.estimated_hours}h
                  </div>
                </div>
                <h3 className="font-medium text-zinc-100 mt-1 truncate">{item.focus_topic}</h3>
                {/* Progress bar */}
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="text-xs text-zinc-500 font-mono">{completedCount}/{totalTasks}</span>
                </div>
              </div>

              <div className="flex-shrink-0 text-zinc-500">
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {/* Expanded content */}
            {isExpanded && (
              <div className="px-5 pb-5 space-y-4 border-t border-border/50">
                {/* Tasks */}
                <div className="pt-4">
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Tasks</h4>
                  <div className="space-y-2">
                    {item.tasks.map(task => (
                      <label
                        key={task.id}
                        className="flex items-start gap-3 cursor-pointer group"
                      >
                        <button
                          onClick={() => handleTaskToggle(item, task.id, !task.completed)}
                          disabled={toggling === task.id}
                          className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                            task.completed
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-zinc-600 hover:border-indigo-400 group-hover:border-indigo-400'
                          }`}
                        >
                          {task.completed && <Check className="w-3 h-3" />}
                        </button>
                        <span className={`text-sm leading-relaxed ${
                          task.completed ? 'line-through text-zinc-500' : 'text-zinc-300'
                        }`}>
                          {task.title}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Resources */}
                {item.resources.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <BookOpen className="w-3 h-3" />
                      Resources
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {item.resources.map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-border hover:border-zinc-600 transition-all"
                        >
                          <span>{resourceTypeIcon(r.type)}</span>
                          <span>{r.title}</span>
                          <ExternalLink className="w-3 h-3 text-zinc-500" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
