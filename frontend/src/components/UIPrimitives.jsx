import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
      <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-32 rounded-2xl bg-slate-800/50 border border-slate-800" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-800/40 border border-slate-800/80" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-2xl bg-slate-800/40 border border-slate-800/80" />
        <div className="h-72 rounded-2xl bg-slate-800/40 border border-slate-800/80" />
      </div>
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="navy-card rounded-2xl p-8 text-center flex flex-col items-center justify-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value = 0, height = 'h-2', colorClass = 'from-blue-500 to-cyan-400' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-800/90 ${height}`}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function StatusBadge({ label, variant = 'blue' }) {
  const styles = {
    blue: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    slate: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[variant] || styles.blue}`}
    >
      {label}
    </span>
  );
}

export function StatCard({ icon: Icon, label, value, sublabel, badge, accent = 'blue' }) {
  const iconStyles = {
    blue: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
    sky: 'bg-sky-500/15 text-sky-400 border-sky-500/25',
  };

  return (
    <div className="navy-card navy-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${iconStyles[accent] || iconStyles.blue}`}>
          <Icon className="h-5 w-5" />
        </div>
        {badge && <StatusBadge label={badge.label} variant={badge.variant || 'blue'} />}
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight text-white">{value}</div>
        <div className="mt-0.5 text-sm font-medium text-slate-300">{label}</div>
        {sublabel && <div className="mt-1 text-xs text-slate-400">{sublabel}</div>}
      </div>
    </div>
  );
}

export function StudentAvatar({ name = 'Student', color = '#3B82F6', size = 'md' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'HR';

  const sizeMap = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-16 w-16 text-xl',
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl font-bold text-white shadow-lg ring-2 ring-white/10 ${sizeMap[size] || sizeMap.md}`}
      style={{
        background: `linear-gradient(135deg, ${color || '#3B82F6'} 0%, #0ea5e9 100%)`,
      }}
    >
      {initials}
    </div>
  );
}
