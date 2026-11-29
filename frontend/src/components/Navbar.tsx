import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Compass, LayoutDashboard, Map, FolderCode, 
  Mic2, ChevronRight, Zap, LogOut, User
} from 'lucide-react';
import { useProfile } from '../hooks/useProfile';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/career-explorer', icon: Compass, label: 'Career Explorer' },
  { path: '/skill-gap', icon: Zap, label: 'Skill Assessment' },
  { path: '/roadmap', icon: Map, label: 'Roadmap' },
  { path: '/projects', icon: FolderCode, label: 'Projects' },
  { path: '/interview-prep', icon: Mic2, label: 'Interview Prep' },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useProfile();

  const handleLogout = () => {
    localStorage.removeItem('pathfinder_profile_id');
    navigate('/');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-surface border-r border-border flex flex-col z-40">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
            <Compass className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-white text-lg leading-none">PathFinder</span>
            <span className="text-xs text-indigo-400 font-mono block">AI Career Platform</span>
          </div>
        </Link>
      </div>

      {/* Profile mini card */}
      {profile && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-100 truncate">{profile.name}</p>
              <p className="text-xs text-zinc-500 truncate">{profile.selected_career_path || profile.target_role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav links */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              className={active ? 'nav-link-active' : 'nav-link'}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="w-3 h-3" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-4 border-t border-border space-y-2">
        {profile && (
          <div className="px-3 py-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-zinc-500">Readiness</span>
              <span className="text-xs font-mono text-indigo-400">{profile.readiness_score?.toFixed(0) || 0}%</span>
            </div>
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${profile.readiness_score || 0}%` }}
              />
            </div>
          </div>
        )}
        <button onClick={handleLogout} className="nav-link w-full text-zinc-500 hover:text-rose-400">
          <LogOut className="w-4 h-4" />
          <span>Switch Profile</span>
        </button>
      </div>
    </aside>
  );
}
