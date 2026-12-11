import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sparkles, Trophy, ShieldCheck, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <div className="brand-icon">
            <Sparkles size={20} />
          </div>
          <span>HireReady AI</span>
          <span className="brand-badge">Capstone</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink
            to="/leaderboard"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="nav-inline">
              <Trophy size={15} /> Leaderboard
            </span>
          </NavLink>
          {isAuthenticated && (
            <NavLink
              to={isAdmin ? '/admin' : '/student'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-inline">
                {isAdmin ? <ShieldCheck size={15} /> : <LayoutDashboard size={15} />}
                {isAdmin ? 'Admin Panel' : 'Dashboard'}
              </span>
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <div className="user-pill">
                <span className={`role-dot ${user.role}`} />
                <span>{user.name}</span>
                <span className="role-tag">{user.role}</span>
              </div>
              <button type="button" onClick={handleLogout} className="btn btn-secondary">
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
