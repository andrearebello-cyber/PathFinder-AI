import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, AlertTriangle, Loader2, ChevronRight, BarChart3, ArrowRight } from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { generateAssessment, submitAssessment } from '../services/api';
import type { AssessmentQuestion, SkillGapData } from '../types';
import SkillRadarChart from '../components/RadarChart';

const statusConfig = {
  mastered: { label: 'Mastered', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: CheckCircle },
  needs_depth: { label: 'Needs Depth', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: AlertTriangle },
  critical_gap: { label: 'Critical Gap', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30', icon: XCircle },
};

export default function SkillGap() {
  const { profile, profileId, refreshProfile } = useProfile();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'quiz' | 'results'>(
    profile?.skill_gap_data ? 'results' : 'quiz'
  );
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [assessmentId, setAssessmentId] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showExplanation, setShowExplanation] = useState<Record<number, boolean>>({});
  const [gapData, setGapData] = useState<SkillGapData | null>(profile?.skill_gap_data || null);
  const [score, setScore] = useState<{ score: number; correct: number; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const startAssessment = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const { assessment_id, questions: q } = await generateAssessment(profileId);
      setAssessmentId(assessment_id);
      setQuestions(q);
      setAnswers({});
      setPhase('quiz');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!assessmentId || Object.keys(answers).length < questions.length) return;
    setSubmitting(true);
    try {
      const userAnswers = questions.map((_, i) => answers[i] ?? 0);
      const result = await submitAssessment(assessmentId, userAnswers);
      setGapData(result.skill_gap);
      setScore({ score: result.score, correct: result.correct, total: result.total });
      setShowExplanation(Object.fromEntries(questions.map((_, i) => [i, true])));
      setPhase('results');
      await refreshProfile();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (profile?.skill_gap_data) {
      setGapData(profile.skill_gap_data);
      setPhase('results');
    } else if (questions.length === 0) {
      startAssessment();
    }
  }, [profileId]);

  const allAnswered = questions.length > 0 && Object.keys(answers).length === questions.length;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Skill Assessment & Gap Analysis</h1>
        <p className="text-zinc-400">
          Validating your proficiency for <span className="text-indigo-400">{profile?.selected_career_path || profile?.target_role || 'your target role'}</span>
        </p>
      </div>

      {/* Quiz Phase */}
      {phase === 'quiz' && (
        <div className="space-y-5">
          {loading && (
            <div className="card text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-4" />
              <p className="text-zinc-400">AI is generating personalized assessment questions...</p>
              <div className="mt-4 space-y-2 max-w-xs mx-auto">
                {[1,2,3].map(i => <div key={i} className="shimmer h-3 rounded" style={{width:`${60+i*10}%`}} />)}
              </div>
            </div>
          )}

          {!loading && questions.map((q, i) => (
            <div key={q.id} className={`card border transition-all ${
              answers[i] !== undefined ? 'border-indigo-500/20' : ''
            }`}>
              <div className="flex items-start gap-3 mb-4">
                <span className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-sm font-bold font-mono flex-shrink-0">
                  {i + 1}
                </span>
                <div>
                  <span className="text-xs text-zinc-500 font-mono mb-1 block">{q.skill_area}</span>
                  <p className="text-zinc-100 font-medium leading-relaxed">{q.question}</p>
                </div>
              </div>

              <div className="space-y-2 ml-10">
                {q.options.map((option, optIdx) => {
                  const selected = answers[i] === optIdx;
                  const revealed = showExplanation[i];
                  const isCorrect = optIdx === q.correct_index;

                  let cls = 'border-border hover:border-zinc-500 text-zinc-300';
                  if (selected && !revealed) cls = 'border-indigo-500/50 bg-indigo-500/10 text-indigo-200';
                  if (revealed && isCorrect) cls = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200';
                  if (revealed && selected && !isCorrect) cls = 'border-rose-500/50 bg-rose-500/10 text-rose-200 line-through';

                  return (
                    <button
                      key={optIdx}
                      onClick={() => !revealed && setAnswers(prev => ({ ...prev, [i]: optIdx }))}
                      disabled={revealed}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all ${cls}`}
                    >
                      <span className="font-mono text-xs text-zinc-500 mr-2">{String.fromCharCode(65 + optIdx)}.</span>
                      {option}
                    </button>
                  );
                })}
              </div>

              {showExplanation[i] && (
                <div className="ml-10 mt-3 p-3 bg-zinc-900 rounded-lg border border-zinc-700">
                  <p className="text-xs font-semibold text-zinc-500 mb-1">💡 Explanation</p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{q.explanation}</p>
                </div>
              )}
            </div>
          ))}

          {!loading && questions.length > 0 && (
            <button
              onClick={handleSubmit}
              disabled={!allAnswered || submitting}
              className="btn-primary w-full justify-center py-3"
            >
              {submitting ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Analyzing skill gaps...</>
              ) : (
                <><BarChart3 className="w-5 h-5" /> Submit & Analyze Skill Gaps ({Object.keys(answers).length}/{questions.length} answered)</>
              )}
            </button>
          )}
        </div>
      )}

      {/* Results Phase */}
      {phase === 'results' && gapData && (
        <div className="space-y-6">
          {/* Score banner */}
          {score && (
            <div className="card border-indigo-500/20 bg-indigo-500/5">
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <div className="text-4xl font-bold font-mono text-white">
                    {score.correct}/{score.total}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Quiz Score</div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-zinc-400">Assessment Score</span>
                    <span className="text-sm font-mono text-white">{(score.score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all"
                      style={{ width: `${score.score * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Summary */}
          <div className="card border-amber-500/20 bg-amber-500/5">
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">🎯 Key Bottleneck</p>
            <p className="text-zinc-300 leading-relaxed">{gapData.bottleneck}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Radar Chart */}
            <div className="card">
              <h3 className="text-sm font-semibold text-zinc-400 mb-4 uppercase tracking-wider">Skill Radar</h3>
              <SkillRadarChart data={gapData.radar_data} height={280} />
            </div>

            {/* Skill categories */}
            <div className="card">
              <h3 className="text-sm font-semibold text-zinc-400 mb-4 uppercase tracking-wider">Gap Categories</h3>
              <div className="space-y-3">
                {gapData.skill_categories.map(cat => {
                  const cfg = statusConfig[cat.status];
                  const StatusIcon = cfg.icon;
                  return (
                    <div key={cat.name} className="flex items-center gap-3">
                      <StatusIcon className={`w-4 h-4 flex-shrink-0 ${cfg.color}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-zinc-200 font-medium">{cat.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${cfg.color} ${cfg.bg} ${cfg.border}`}>
                            {cfg.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                cat.status === 'mastered' ? 'bg-emerald-500'
                                : cat.status === 'needs_depth' ? 'bg-amber-500'
                                : 'bg-rose-500'
                              }`}
                              style={{ width: `${cat.current}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-zinc-500">{cat.current}→{cat.target}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Summary text */}
          <div className="card">
            <p className="text-sm text-zinc-300 leading-relaxed">{gapData.summary}</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button onClick={startAssessment} className="btn-secondary">
              Retake Assessment
            </button>
            <button onClick={() => navigate('/roadmap')} className="btn-primary flex-1 justify-center">
              Generate My Learning Roadmap <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
