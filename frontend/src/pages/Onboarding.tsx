import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Compass, ChevronRight, ChevronLeft, Sparkles, User, 
  GraduationCap, Brain, Target, Clock, X, Plus, Loader2
} from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { createProfile, loadDemoProfile, extractSkills } from '../services/api';
import type { SkillItem } from '../types';

const STEPS = ['Academic', 'Skills', 'Interests', 'Goals'];

const INTEREST_OPTIONS = [
  'AI/ML', 'Web Systems', 'Data Engineering', 'Cloud/DevOps',
  'Mobile Apps', 'Cybersecurity', 'Game Development', 'Blockchain',
  'Open Source', 'Startups', 'Research', 'UI/UX Design'
];

const DEGREE_OPTIONS = ['Bachelor of Science', 'Bachelor of Engineering', 'Bachelor of Arts', 'Master of Science', 'Other'];
const MAJOR_OPTIONS = ['Computer Science', 'Software Engineering', 'Information Technology', 'Data Science', 'Electrical Engineering', 'Mathematics', 'Other'];
const ROLE_OPTIONS = [
  'Not Sure — Recommend Paths',
  'AI/ML Engineer', 'Full Stack Developer', 'Data Engineer',
  'Backend Developer', 'Frontend Developer', 'DevOps/Cloud Engineer',
  'Data Scientist', 'Cybersecurity Analyst', 'Mobile Developer'
];

const POPULAR_SKILLS = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'Java', 'C++',
  'SQL', 'Git', 'Docker', 'AWS', 'Machine Learning', 'Data Analysis',
  'FastAPI', 'Django', 'TensorFlow', 'PyTorch', 'Linux', 'REST APIs'
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { setProfileId } = useProfile();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [extractingSkills, setExtractingSkills] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '', email: '',
    degree: '', major: '', current_year: 2, graduation_year: 2026,
    skills: [] as SkillItem[],
    resume_text: '',
    interests: [] as string[],
    target_role: 'Not Sure — Recommend Paths',
    weekly_hours: 10,
    target_weeks: 12,
  });

  const [skillInput, setSkillInput] = useState('');
  const [skillProficiency, setSkillProficiency] = useState<SkillItem['proficiency']>('intermediate');

  const handleDemoLoad = async () => {
    setDemoLoading(true);
    try {
      const profile = await loadDemoProfile();
      setProfileId(profile.id);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
    } finally {
      setDemoLoading(false);
    }
  };

  const addSkill = (name: string) => {
    if (!name.trim()) return;
    if (form.skills.find(s => s.name.toLowerCase() === name.toLowerCase())) return;
    setForm(f => ({ ...f, skills: [...f.skills, { name: name.trim(), proficiency: skillProficiency }] }));
    setSkillInput('');
  };

  const removeSkill = (name: string) => {
    setForm(f => ({ ...f, skills: f.skills.filter(s => s.name !== name) }));
  };

  const updateSkillProficiency = (name: string, proficiency: SkillItem['proficiency']) => {
    setForm(f => ({
      ...f,
      skills: f.skills.map(s => s.name === name ? { ...s, proficiency } : s)
    }));
  };

  const toggleInterest = (interest: string) => {
    setForm(f => ({
      ...f,
      interests: f.interests.includes(interest)
        ? f.interests.filter(i => i !== interest)
        : [...f.interests, interest]
    }));
  };

  const handleExtractSkills = async () => {
    if (!form.resume_text.trim()) return;
    setExtractingSkills(true);
    try {
      const { skills } = await extractSkills(form.resume_text);
      setForm(f => ({ ...f, skills: [...f.skills, ...skills.filter(s => !f.skills.find(e => e.name === s.name))] }));
    } catch (err) {
      console.error(err);
    } finally {
      setExtractingSkills(false);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        ...form,
        target_role: form.target_role === 'Not Sure — Recommend Paths' ? 'Not Sure' : form.target_role,
      };
      const profile = await createProfile(payload);
      setProfileId(profile.id);
      navigate('/career-explorer');
    } catch (err: any) {
      if (err?.response?.status === 409) {
        alert('Email already registered. Please use a different email.');
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const proficiencyColor = (p: string) => {
    if (p === 'advanced') return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (p === 'intermediate') return 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10';
    return 'text-zinc-400 border-zinc-600 bg-zinc-800';
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* BG decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-2xl relative">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500 flex items-center justify-center">
              <Compass className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">
            PathFinder <span className="gradient-text">AI</span>
          </h1>
          <p className="text-zinc-400 text-lg">Your AI-powered career development platform</p>
          
          {/* Demo button */}
          <button
            onClick={handleDemoLoad}
            disabled={demoLoading}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all text-sm font-medium"
          >
            {demoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Load Demo Persona — Alex Chen (2nd Year CS Student)
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-0 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                i === step ? 'bg-indigo-500 text-white'
                : i < step ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-zinc-500'
              }`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                  i < step ? 'bg-emerald-500 text-white' : ''
                }`}>
                  {i < step ? '✓' : i + 1}
                </span>
                {s}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 h-px mx-1 ${i < step ? 'bg-emerald-500/50' : 'bg-zinc-800'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="card">
          {/* Step 0: Academic */}
          {step === 0 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <GraduationCap className="w-6 h-6 text-indigo-400" />
                <div>
                  <h2 className="text-xl font-bold text-white">Academic Background</h2>
                  <p className="text-sm text-zinc-500">Tell us about your education</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Full Name</label>
                  <input
                    className="input-field"
                    placeholder="e.g. Alex Chen"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Email</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="alex@university.edu"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Degree</label>
                  <select className="input-field" value={form.degree} onChange={e => setForm(f => ({ ...f, degree: e.target.value }))}>
                    <option value="">Select degree</option>
                    {DEGREE_OPTIONS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Major</label>
                  <select className="input-field" value={form.major} onChange={e => setForm(f => ({ ...f, major: e.target.value }))}>
                    <option value="">Select major</option>
                    {MAJOR_OPTIONS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Current Year</label>
                  <select className="input-field" value={form.current_year} onChange={e => setForm(f => ({ ...f, current_year: parseInt(e.target.value) }))}>
                    {[1,2,3,4,5].map(y => <option key={y} value={y}>Year {y}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Graduation Year</label>
                  <select className="input-field" value={form.graduation_year} onChange={e => setForm(f => ({ ...f, graduation_year: parseInt(e.target.value) }))}>
                    {[2025,2026,2027,2028,2029].map(y => <option key={y}>{y}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Skills */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <Brain className="w-6 h-6 text-indigo-400" />
                <div>
                  <h2 className="text-xl font-bold text-white">Skills & Proficiency</h2>
                  <p className="text-sm text-zinc-500">Add your current technical skills</p>
                </div>
              </div>

              {/* Quick add popular */}
              <div>
                <p className="text-xs text-zinc-500 font-medium mb-2 uppercase tracking-wider">Quick Add Popular Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SKILLS.filter(s => !form.skills.find(e => e.name === s)).map(skill => (
                    <button
                      key={skill}
                      onClick={() => addSkill(skill)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 border border-border transition-all font-mono"
                    >
                      + {skill}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom skill input */}
              <div className="flex gap-2">
                <select
                  className="input-field w-36 flex-shrink-0"
                  value={skillProficiency}
                  onChange={e => setSkillProficiency(e.target.value as SkillItem['proficiency'])}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <input
                  className="input-field flex-1"
                  placeholder="Custom skill name..."
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addSkill(skillInput)}
                />
                <button onClick={() => addSkill(skillInput)} className="btn-primary flex-shrink-0">
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Resume paste */}
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">Or paste your Resume/CV (AI will extract skills)</label>
                <textarea
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Paste your resume text here..."
                  value={form.resume_text}
                  onChange={e => setForm(f => ({ ...f, resume_text: e.target.value }))}
                />
                {form.resume_text && (
                  <button onClick={handleExtractSkills} disabled={extractingSkills} className="btn-secondary mt-2 text-sm">
                    {extractingSkills ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    {extractingSkills ? 'Extracting...' : 'Extract Skills with AI'}
                  </button>
                )}
              </div>

              {/* Skills list */}
              {form.skills.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 font-medium mb-2 uppercase tracking-wider">Your Skills ({form.skills.length})</p>
                  <div className="space-y-2">
                    {form.skills.map(skill => (
                      <div key={skill.name} className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900 border border-border">
                        <span className="flex-1 text-sm font-mono text-zinc-200">{skill.name}</span>
                        <div className="flex gap-1">
                          {(['beginner', 'intermediate', 'advanced'] as const).map(p => (
                            <button
                              key={p}
                              onClick={() => updateSkillProficiency(skill.name, p)}
                              className={`text-xs px-2 py-1 rounded-md border transition-all capitalize ${
                                skill.proficiency === p ? proficiencyColor(p) : 'text-zinc-600 border-zinc-700 hover:border-zinc-500'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                        <button onClick={() => removeSkill(skill.name)} className="text-zinc-600 hover:text-rose-400 transition-colors">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Interests */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-6 h-6 text-indigo-400" />
                <div>
                  <h2 className="text-xl font-bold text-white">Interests & Work Style</h2>
                  <p className="text-sm text-zinc-500">Select all that excite you</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {INTEREST_OPTIONS.map(interest => (
                  <button
                    key={interest}
                    onClick={() => toggleInterest(interest)}
                    className={`px-3 py-3 rounded-xl border text-sm font-medium transition-all ${
                      form.interests.includes(interest)
                        ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                        : 'bg-zinc-900 border-border text-zinc-400 hover:border-zinc-500'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
              {form.interests.length > 0 && (
                <p className="text-xs text-zinc-500">
                  Selected: {form.interests.join(', ')}
                </p>
              )}
            </div>
          )}

          {/* Step 3: Goals */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <Target className="w-6 h-6 text-indigo-400" />
                <div>
                  <h2 className="text-xl font-bold text-white">Career Goals & Constraints</h2>
                  <p className="text-sm text-zinc-500">Define your target and timeline</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-2">Target Career Path</label>
                <div className="grid grid-cols-2 gap-2">
                  {ROLE_OPTIONS.map(role => (
                    <button
                      key={role}
                      onClick={() => setForm(f => ({ ...f, target_role: role }))}
                      className={`px-3 py-2.5 rounded-lg border text-sm text-left transition-all ${
                        form.target_role === role
                          ? role.includes('Not Sure')
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                          : 'bg-zinc-900 border-border text-zinc-400 hover:border-zinc-500'
                      }`}
                    >
                      {role.includes('Not Sure') && '🤔 '}
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">
                    <Clock className="w-4 h-4 inline mr-1" />
                    Weekly Available Hours: <span className="text-indigo-400 font-mono">{form.weekly_hours}h</span>
                  </label>
                  <input
                    type="range" min={3} max={40} step={1}
                    value={form.weekly_hours}
                    onChange={e => setForm(f => ({ ...f, weekly_hours: parseInt(e.target.value) }))}
                    className="w-full accent-indigo-500"
                  />
                  <div className="flex justify-between text-xs text-zinc-600 mt-1">
                    <span>3h</span><span>40h</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">
                    Target Timeline: <span className="text-indigo-400 font-mono">{form.target_weeks} weeks</span>
                  </label>
                  <input
                    type="range" min={4} max={24} step={1}
                    value={form.target_weeks}
                    onChange={e => setForm(f => ({ ...f, target_weeks: parseInt(e.target.value) }))}
                    className="w-full accent-indigo-500"
                  />
                  <div className="flex justify-between text-xs text-zinc-600 mt-1">
                    <span>4 wks</span><span>24 wks</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t border-border">
            {step > 0 ? (
              <button onClick={() => setStep(s => s - 1)} className="btn-secondary">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            ) : <div />}

            {step < STEPS.length - 1 ? (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={step === 0 && (!form.name || !form.email || !form.degree || !form.major)}
                className="btn-primary"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={loading} className="btn-primary">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loading ? 'Creating Profile...' : 'Launch My Career Plan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
