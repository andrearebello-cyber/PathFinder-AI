import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Copy, Check, FileText, Mic2 } from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { generateInterview, getResumeBullets } from '../services/api';
import type { InterviewQuestion } from '../types';
import MockInterview from '../components/MockInterview';

export default function InterviewPrep() {
  const { profile, profileId } = useProfile();
  const [tab, setTab] = useState<'interview' | 'resume'>('interview');
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [bullets, setBullets] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [bulletsLoading, setBulletsLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  const startSession = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const { session_id, questions: q } = await generateInterview(profileId);
      setSessionId(session_id);
      setQuestions(q);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBullets = async () => {
    if (!profileId) return;
    setBulletsLoading(true);
    try {
      const { bullets: b } = await getResumeBullets(profileId);
      setBullets(b);
    } catch (err) {
      console.error(err);
    } finally {
      setBulletsLoading(false);
    }
  };

  useEffect(() => { startSession(); }, [profileId]);
  useEffect(() => { if (tab === 'resume' && bullets.length === 0) fetchBullets(); }, [tab]);

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Interview & Opportunity Prep</h1>
        <p className="text-zinc-400">
          Targeted practice for <span className="text-indigo-400">{profile?.selected_career_path || profile?.target_role}</span>
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-zinc-900 border border-border rounded-xl mb-6 w-fit">
        <button
          onClick={() => setTab('interview')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'interview' ? 'bg-indigo-500 text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Mic2 className="w-4 h-4" />
          Mock Interview
        </button>
        <button
          onClick={() => setTab('resume')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'resume' ? 'bg-indigo-500 text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          Resume Bullets
        </button>
      </div>

      {/* Interview Tab */}
      {tab === 'interview' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white">Technical & Behavioral Mock Interview</h2>
              <p className="text-sm text-zinc-500">AI evaluates your answers targeting your weakest skill gaps</p>
            </div>
            <button onClick={startSession} disabled={loading} className="btn-secondary">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              New Session
            </button>
          </div>

          {loading && (
            <div className="card text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-4" />
              <p className="text-zinc-400">Generating personalized interview questions...</p>
            </div>
          )}

          {!loading && sessionId && questions.length > 0 && (
            <MockInterview sessionId={sessionId} questions={questions} />
          )}
        </div>
      )}

      {/* Resume Bullets Tab */}
      {tab === 'resume' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white">ATS-Optimized Resume Bullets</h2>
              <p className="text-sm text-zinc-500">AI-generated bullet points from your skills and completed projects</p>
            </div>
            <button onClick={fetchBullets} disabled={bulletsLoading} className="btn-secondary">
              <RefreshCw className={`w-4 h-4 ${bulletsLoading ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
          </div>

          {bulletsLoading && (
            <div className="card text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-4" />
              <p className="text-zinc-400">Generating ATS-optimized bullet points...</p>
            </div>
          )}

          {!bulletsLoading && bullets.length > 0 && (
            <div className="space-y-3">
              <div className="card bg-zinc-900/50 border-dashed border-zinc-700 mb-4">
                <p className="text-xs text-zinc-500">
                  💡 These bullets are ATS-optimized for <strong className="text-zinc-300">{profile?.selected_career_path || profile?.target_role}</strong> roles.
                  Click any bullet to copy it.
                </p>
              </div>
              {bullets.map((bullet, i) => (
                <div
                  key={i}
                  onClick={() => handleCopy(bullet, i)}
                  className="group flex items-start gap-3 p-4 rounded-xl border border-border hover:border-indigo-500/30 bg-surface hover:bg-indigo-500/5 cursor-pointer transition-all"
                >
                  <span className="text-indigo-400 font-bold mt-0.5 flex-shrink-0">•</span>
                  <p className="text-sm text-zinc-300 font-mono leading-relaxed flex-1">{bullet}</p>
                  <div className={`flex-shrink-0 transition-all ${copied === i ? 'text-emerald-400' : 'text-zinc-600 group-hover:text-zinc-400'}`}>
                    {copied === i ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
