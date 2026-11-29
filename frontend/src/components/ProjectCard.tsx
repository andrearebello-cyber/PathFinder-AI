import { useState } from 'react';
import { Layers, Code2, CheckCircle, Circle, ChevronDown, ChevronUp, Zap, Trophy, Rocket } from 'lucide-react';
import type { Project } from '../types';
import { updateProjectStatus } from '../services/api';

interface Props {
  projects: Project[];
  onStatusChange?: () => void;
}

const tierConfig = {
  starter: {
    label: 'Starter',
    icon: Zap,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    badge: 'skill-tag-emerald',
  },
  intermediate: {
    label: 'Intermediate',
    icon: Layers,
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
    border: 'border-indigo-500/30',
    badge: 'skill-tag-indigo',
  },
  capstone: {
    label: 'Capstone',
    icon: Trophy,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    badge: 'skill-tag-amber',
  },
};

const statusConfig = {
  not_started: { label: 'Not Started', color: 'text-zinc-500', icon: Circle },
  in_progress: { label: 'In Progress', color: 'text-indigo-400', icon: Rocket },
  completed: { label: 'Completed', color: 'text-emerald-400', icon: CheckCircle },
};

export default function ProjectCard({ projects, onStatusChange }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [localProjects, setLocalProjects] = useState(projects);

  const handleStatusChange = async (projectId: number, newStatus: string) => {
    setUpdating(projectId);
    try {
      await updateProjectStatus(projectId, newStatus);
      setLocalProjects(prev =>
        prev.map(p => p.id === projectId ? { ...p, status: newStatus as Project['status'] } : p)
      );
      onStatusChange?.();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-4">
      {localProjects.map(project => {
        const tier = tierConfig[project.tier] || tierConfig.starter;
        const TierIcon = tier.icon;
        const status = statusConfig[project.status] || statusConfig.not_started;
        const StatusIcon = status.icon;
        const isExpanded = expanded === project.id;

        return (
          <div
            key={project.id}
            className={`border rounded-xl overflow-hidden transition-all ${
              project.status === 'completed'
                ? 'border-emerald-500/30'
                : isExpanded
                ? `${tier.border}`
                : 'border-border'
            } bg-surface`}
          >
            {/* Header */}
            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className={`w-10 h-10 rounded-lg ${tier.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <TierIcon className={`w-5 h-5 ${tier.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${tier.color} ${tier.bg} ${tier.border}`}>
                        {tier.label}
                      </span>
                      <span className={`flex items-center gap-1 text-xs ${status.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {status.label}
                      </span>
                    </div>
                    <h3 className="font-semibold text-zinc-100 text-lg leading-tight">{project.title}</h3>
                    <p className="text-sm text-zinc-400 mt-1 leading-relaxed line-clamp-2">{project.problem_statement}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button
                    onClick={() => setExpanded(isExpanded ? null : project.id)}
                    className="btn-secondary text-xs px-3 py-1.5 h-auto"
                  >
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    {isExpanded ? 'Less' : 'Details'}
                  </button>
                  {project.status !== 'completed' && (
                    <button
                      onClick={() => handleStatusChange(
                        project.id,
                        project.status === 'not_started' ? 'in_progress' : 'completed'
                      )}
                      disabled={updating === project.id}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all disabled:opacity-50 h-auto flex items-center gap-1 ${
                        project.status === 'not_started'
                          ? 'bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30'
                          : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {project.status === 'not_started' ? (
                        <><Rocket className="w-3 h-3" /> Start</>
                      ) : (
                        <><CheckCircle className="w-3 h-3" /> Complete</>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Tech stack */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {project.tech_stack.map(tech => (
                  <span key={tech} className="skill-tag-indigo font-mono">{tech}</span>
                ))}
              </div>
            </div>

            {/* Expanded */}
            {isExpanded && (
              <div className="px-5 pb-5 border-t border-border/50 space-y-5 pt-4">
                {/* Skills Practiced */}
                <div>
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Skills Practiced</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {project.skills_practiced.map(skill => (
                      <span key={skill} className="skill-tag-emerald">{skill}</span>
                    ))}
                  </div>
                </div>

                {/* Architecture */}
                <div>
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Code2 className="w-3 h-3" />
                    Architecture Blueprint
                  </h4>
                  <ol className="space-y-2">
                    {project.architecture_steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-zinc-300">
                        <span className="w-5 h-5 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-mono text-zinc-400 flex-shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Resume bullet */}
                <div className="bg-zinc-900 rounded-lg p-4 border border-dashed border-zinc-700">
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">📄 Resume Bullet (upon completion)</p>
                  <p className="text-sm text-zinc-300 font-mono leading-relaxed">• {project.resume_bullet}</p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
