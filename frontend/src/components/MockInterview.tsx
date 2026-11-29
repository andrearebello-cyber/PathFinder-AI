import { useState } from 'react';
import { Send, ChevronRight, ChevronLeft, Mic2, Star, Lightbulb, AlertCircle } from 'lucide-react';
import type { InterviewQuestion } from '../types';
import { submitAnswer } from '../services/api';

interface FeedbackData {
  critique: string;
  score: number;
  ideal_answer: string;
}

interface Props {
  sessionId: number;
  questions: InterviewQuestion[];
}

export default function MockInterview({ sessionId, questions }: Props) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<Record<number, FeedbackData>>({});
  const [submitting, setSubmitting] = useState(false);

  const current = questions[currentIdx];
  const answer = answers[currentIdx] || '';
  const currentFeedback = feedback[currentIdx];

  const handleSubmit = async () => {
    if (!answer.trim() || submitting) return;
    setSubmitting(true);
    try {
      const result = await submitAnswer(sessionId, currentIdx, answer);
      setFeedback(prev => ({ ...prev, [currentIdx]: result }));
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const scoreColor = (score: number) => {
    if (score >= 8) return 'text-emerald-400';
    if (score >= 5) return 'text-amber-400';
    return 'text-rose-400';
  };

  const scoreBg = (score: number) => {
    if (score >= 8) return 'bg-emerald-500/10 border-emerald-500/30';
    if (score >= 5) return 'bg-amber-500/10 border-amber-500/30';
    return 'bg-rose-500/10 border-rose-500/30';
  };

  if (!current) return null;

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-3">
        {questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentIdx(i)}
            className={`w-8 h-8 rounded-full text-xs font-mono font-bold transition-all ${
              i === currentIdx
                ? 'bg-indigo-500 text-white'
                : feedback[i]
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {i + 1}
          </button>
        ))}
        <span className="text-sm text-zinc-500 ml-2">
          {Object.keys(feedback).length} / {questions.length} answered
        </span>
      </div>

      {/* Question Card */}
      <div className="card">
        <div className="flex items-start gap-4">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
            current.type === 'behavioral'
              ? 'bg-purple-500/20'
              : 'bg-indigo-500/20'
          }`}>
            {current.type === 'behavioral'
              ? <Mic2 className="w-5 h-5 text-purple-400" />
              : <AlertCircle className="w-5 h-5 text-indigo-400" />
            }
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${
                current.type === 'behavioral'
                  ? 'bg-purple-500/10 border border-purple-500/30 text-purple-400'
                  : 'bg-indigo-500/10 border border-indigo-500/30 text-indigo-400'
              }`}>
                {current.type === 'behavioral' ? '💬 Behavioral' : '⚙️ Technical'}
              </span>
              <span className="text-xs text-zinc-500 font-mono">{current.skill_area}</span>
              <span className={`text-xs px-2 py-0.5 rounded-md ${
                current.difficulty === 'hard' ? 'bg-rose-500/10 text-rose-400'
                : current.difficulty === 'medium' ? 'bg-amber-500/10 text-amber-400'
                : 'bg-emerald-500/10 text-emerald-400'
              }`}>
                {current.difficulty}
              </span>
            </div>
            <h3 className="text-lg font-medium text-zinc-100 leading-relaxed">
              Q{currentIdx + 1}. {current.question}
            </h3>
          </div>
        </div>
      </div>

      {/* Answer Input */}
      <div>
        <label className="block text-sm font-medium text-zinc-400 mb-2">Your Answer</label>
        <textarea
          value={answer}
          onChange={e => setAnswers(prev => ({ ...prev, [currentIdx]: e.target.value }))}
          disabled={!!currentFeedback}
          rows={6}
          placeholder={
            current.type === 'behavioral'
              ? "Use the STAR method: Situation, Task, Action, Result..."
              : "Explain your understanding, include examples where possible..."
          }
          className="input-field resize-none"
        />
        {!currentFeedback && (
          <button
            onClick={handleSubmit}
            disabled={!answer.trim() || submitting}
            className="btn-primary mt-3"
          >
            {submitting ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Evaluating...</>
            ) : (
              <><Send className="w-4 h-4" /> Submit Answer</>
            )}
          </button>
        )}
      </div>

      {/* Feedback */}
      {currentFeedback && (
        <div className="space-y-4">
          {/* Score */}
          <div className={`flex items-center gap-4 p-4 rounded-xl border ${scoreBg(currentFeedback.score)}`}>
            <div className="flex items-center gap-2">
              <Star className={`w-5 h-5 ${scoreColor(currentFeedback.score)}`} />
              <span className={`text-3xl font-bold font-mono ${scoreColor(currentFeedback.score)}`}>
                {currentFeedback.score}
              </span>
              <span className="text-zinc-500 text-lg">/10</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-zinc-300">
                {currentFeedback.score >= 8 ? '🎯 Excellent answer!' : currentFeedback.score >= 5 ? '👍 Good start, but room to improve' : '📚 Needs significant improvement'}
              </p>
            </div>
          </div>

          {/* Critique */}
          <div className="card">
            <h4 className="text-sm font-semibold text-zinc-400 mb-2 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              AI Critique
            </h4>
            <p className="text-sm text-zinc-300 leading-relaxed">{currentFeedback.critique}</p>
          </div>

          {/* Ideal Answer */}
          <div className="card border-indigo-500/20">
            <h4 className="text-sm font-semibold text-zinc-400 mb-2 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-indigo-400" />
              Ideal Answer
            </h4>
            <p className="text-sm text-zinc-300 leading-relaxed">{currentFeedback.ideal_answer}</p>
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <button
              onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
              disabled={currentIdx === 0}
              className="btn-secondary disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <button
              onClick={() => setCurrentIdx(Math.min(questions.length - 1, currentIdx + 1))}
              disabled={currentIdx === questions.length - 1}
              className="btn-primary"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
