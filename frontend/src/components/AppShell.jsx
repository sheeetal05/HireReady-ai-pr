import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  Compass,
  FileText,
  Flame,
  Gauge,
  Home,
  LogOut,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../api/client';
import { StudentAvatar } from './UIPrimitives';

const STUDENT_NAV = [
  { to: '/dashboard', label: 'Home Dashboard', icon: Home },
  { to: '/progress-report', label: 'My Progress Report', icon: BarChart3 },
  { to: '/preparation-journey', label: 'My Preparation Journey', icon: Compass },
  { to: '/companies', label: 'Target Companies', icon: Building2 },
  { to: '/company-roadmap', label: 'Company Preparation Roadmap', icon: Map },
  { to: '/skill-gap', label: 'Skill Gap Analysis', icon: Target },
  { to: '/placement-readiness', label: 'Placement Readiness', icon: Gauge },
  { to: '/resume-builder', label: 'Resume Builder', icon: FileText },
  { to: '/achievements', label: 'Achievements & Badges', icon: Award },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/profile', label: 'My Profile', icon: UserCircle2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell({
  title,
  subtitle,
  breadcrumb,
  streakDays = 0,
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('hireready_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchUnread = () => {
      apiRequest('/api/portal/notifications')
        .then((res) => {
          if (active) setUnreadCount(res.unread_count || 0);
        })
        .catch(() => {
          // ignore silent background badge refresh errors
        });
    };
    fetchUnread();

    const onUpdated = (ev) => {
      if (typeof ev.detail?.unreadCount === 'number') {
        setUnreadCount(ev.detail.unreadCount);
      } else {
        fetchUnread();
      }
    };
    window.addEventListener('hireready:notifications-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('hireready:notifications-updated', onUpdated);
    };
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hireready_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const navItems =
    user?.role === 'admin'
      ? [...STUDENT_NAV, { to: '/admin', label: 'Admin Overview', icon: ShieldCheck }]
      : STUDENT_NAV;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const currentBreadcrumb = breadcrumb || title;

  const renderSidebarContent = (isCompact = false) => (
    <div className="flex h-full flex-col justify-between p-3">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand Header */}
        <div className={`flex items-center ${isCompact ? 'justify-center' : 'justify-between px-2'} py-2 mb-4`}>
          <Link
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
            title="HireReady AI"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-600/30">
              <Sparkles className="h-5 w-5" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="text-lg font-extrabold tracking-tight text-white leading-none">
                  HireReady<span className="bg-gradient-to-r from-sky-400 to-violet-400 bg-clip-text text-transparent">AI</span>
                </div>
                <div className="text-[11px] font-medium text-slate-400 mt-0.5">Student Portal</div>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 overflow-y-auto pr-0.5 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const hasBadge = item.showBadge && unreadCount > 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={isCompact ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center ${
                    isCompact ? 'justify-center px-2' : 'justify-between px-3'
                  } rounded-xl py-2 text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/25 via-indigo-600/20 to-violet-600/20 text-white border border-violet-400/35 shadow-sm shadow-indigo-950/50'
                      : 'text-slate-400 hover:bg-slate-800/65 hover:text-slate-100 border border-transparent hover:border-slate-700/50'
                  }`
                }
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </div>

                {hasBadge && !isCompact && (
                  <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-violet-500 px-1.5 text-[10px] font-bold text-white shadow">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
                {hasBadge && isCompact && (
                  <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-violet-400 ring-2 ring-[#070d1d]" />
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer User Card & Sign Out */}
      <div className="space-y-2.5 pt-3 mt-3 border-t border-slate-800/80">
        {!isCompact ? (
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className="rounded-2xl bg-[#0b1328] border border-indigo-500/20 p-2.5 flex items-center gap-2.5 hover:border-violet-400/40 transition"
          >
            <StudentAvatar name={user?.full_name} color={user?.avatar_color} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">{user?.full_name}</div>
              <div className="truncate text-[11px] text-slate-400">
                {user?.branch || 'Student'} • {user?.graduation_year || 2027}
              </div>
            </div>
          </Link>
        ) : (
          <Link
            to="/profile"
            title={user?.full_name || 'My Profile'}
            className="flex justify-center py-1"
          >
            <StudentAvatar name={user?.full_name} color={user?.avatar_color} size="sm" />
          </Link>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={isCompact ? 'Sign Out' : undefined}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/60 ${
            isCompact ? 'px-2 py-2' : 'px-3 py-2'
          } text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:bg-rose-950/30 hover:text-rose-200 transition`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCompact && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#060b18] text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#070d1d]/95 backdrop-blur-xl z-30 transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-68'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#080f22] border-r border-slate-800">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-68'
        }`}
      >
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#060b18]/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 hover:text-white"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={toggleCollapse}
                className="hidden lg:inline-flex rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-400 hover:border-violet-500/40 hover:text-white transition"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Link to="/dashboard" className="hover:text-sky-300 transition">
                    Home Dashboard
                  </Link>
                  {currentBreadcrumb && currentBreadcrumb !== 'Home Dashboard' && (
                    <>
                      <ChevronRight className="h-3 w-3 text-slate-600" />
                      <span className="text-violet-300 truncate">{currentBreadcrumb}</span>
                    </>
                  )}
                </div>
                <h1 className="truncate text-base sm:text-lg font-bold text-white">{title}</h1>
                {subtitle && <p className="hidden sm:block truncate text-xs text-slate-400">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {streakDays > 0 && (
                <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>{streakDays}d streak</span>
                </div>
              )}

              <Link
                to="/notifications"
                className="relative inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 hover:border-violet-500/40 hover:text-white transition"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-violet-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
