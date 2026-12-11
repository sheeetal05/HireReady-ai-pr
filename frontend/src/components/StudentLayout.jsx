import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BrainCircuit,
  Building2,
  Code2,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Route as RouteIcon,
  Settings,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STUDENT_NAV_ITEMS = [
  { to: '/student', label: 'Home Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/journey', label: 'My Preparation Journey', icon: RouteIcon },
  { to: '/student/aptitude', label: 'Aptitude Tests', icon: BrainCircuit },
  { to: '/student/technical', label: 'Technical Assessments', icon: Code2 },
  { to: '/student/interviews', label: 'AI Mock Interviews', icon: Mic },
  { to: '/student/companies', label: 'Target Companies', icon: Building2 },
  { to: '/student/analytics', label: 'Progress Analytics', icon: BarChart3 },
  { to: '/student/profile', label: 'Profile and Settings', icon: Settings },
];

export default function StudentLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = (user?.name || 'ST')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="saas-shell">
      <aside className={`saas-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <Link to="/student" className="brand" onClick={() => setSidebarOpen(false)}>
            <div className="brand-icon">
              <Sparkles size={19} />
            </div>
            <div>
              <span>HireReady AI</span>
              <div className="sidebar-subbrand">Placement Suite</div>
            </div>
          </Link>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Student portal navigation">
          <div className="sidebar-section-label">Preparation</div>
          {STUDENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="sidebar-section-label" style={{ marginTop: '0.85rem' }}>
            Community
          </div>
          <NavLink
            to="/leaderboard"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Trophy size={17} />
            <span>Student Leaderboard</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="avatar-circle">{initials}</div>
            <div className="sidebar-user-info">
              <strong>{user?.name}</strong>
              <span>{user?.target_role || user?.branch || 'Placement Candidate'}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-secondary btn-full btn-sm"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="saas-main">
        <header className="saas-mobile-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={18} />
          </button>
          <span className="brand" style={{ fontSize: '1rem' }}>
            HireReady AI
          </span>
          <Link to="/student/companies" className="btn btn-primary btn-sm">
            Companies
          </Link>
        </header>

        <main className="saas-content">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}
