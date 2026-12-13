import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Mic,
  Play,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, LoadingSpinner, ProgressBar, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

export default function PlacementRoundsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/analytics/dashboard'), apiRequest('/api/companies')])
      .then(([dashData, compData]) => {
        if (!active) return;
        setAnalytics(dashData);
        const list = compData.companies || [];
        setCompanies(list);
        if (list.length > 0) setSelectedCompanyId(list[0].id);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load 3-Round placement simulator.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const rounds = analytics?.rounds_progress || [];
  const completedRoundsCount = rounds.filter((r) => r.status === 'completed').length;
  const pipelinePct = Math.round((completedRoundsCount / 3) * 100);

  const selectedCompany = companies.find((c) => c.id === selectedCompanyId);

  const roundIcons = {
    aptitude: ClipboardCheck,
    technical: Code2,
    interview: Mic,
  };

  const getRoundRoute = (round) => {
    if (round.id === 'technical' && selectedCompanyId) {
      return `/technical?companyId=${encodeURIComponent(selectedCompanyId)}`;
    }
    if (round.id === 'interview' && selectedCompany) {
      return `/interview?companyId=${encodeURIComponent(selectedCompany.id)}&role=${encodeURIComponent(selectedCompany.role)}`;
    }
    return round.route;
  };

  return (
    <AppShell
      title="3-Round Placement Simulation"
      subtitle="Progress sequentially through Round 1 (Aptitude), Round 2 (Technical), and Round 3 (AI Voice Interview)"
      streakDays={analytics?.streak?.current_streak || 0}
    >
      {loading ? (
        <LoadingSpinner label="Loading 3-Round Placement Pipeline..." />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />

          {/* Header Summary */}
          <section className="navy-card rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <StatusBadge label="End-to-End Recruitment Simulation" variant="cyan" />
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Your 3-Round Hiring Pipeline
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Simulate real campus recruitment in 3 structured rounds: clear the 40-MCQ Aptitude screen, prove your CS & coding fundamentals in the Technical Assessment, and ace the AI Voice Interview.
                </p>
              </div>

              <div className="w-full lg:w-80 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Target Company Simulation Track
                </label>
                <select
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.role} ({c.difficulty})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>Simulation Pipeline Progress</span>
                <span className="text-sky-400">{completedRoundsCount} / 3 Rounds Completed ({pipelinePct}%)</span>
              </div>
              <ProgressBar value={pipelinePct} height="h-2.5" />
            </div>
          </section>

          {/* 3 Rounds Cards */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {rounds.map((round) => {
              const Icon = roundIcons[round.id] || Sparkles;
              const isCompleted = round.status === 'completed';
              const isCurrent = round.status === 'current';
              const badge = isCompleted
                ? { label: 'Completed', variant: 'emerald' }
                : isCurrent
                ? { label: 'Recommended Next', variant: 'cyan' }
                : { label: 'Available Anytime', variant: 'slate' };

              return (
                <div
                  key={round.id}
                  className={`navy-card navy-card-hover rounded-3xl p-6 flex flex-col justify-between gap-6 ${
                    isCurrent ? 'ring-1 ring-sky-400/50' : ''
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/35 text-sky-300 font-extrabold text-sm">
                          0{round.round_number}
                        </div>
                        <Icon className="h-5 w-5 text-sky-400" />
                      </div>
                      <StatusBadge label={badge.label} variant={badge.variant} />
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">{round.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{round.subtitle}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-slate-400">Best Score</div>
                        <div className="text-lg font-extrabold text-white mt-0.5">
                          {round.best_score ? `${round.best_score}%` : '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Attempts</div>
                        <div className="text-lg font-extrabold text-sky-400 mt-0.5">
                          {round.attempts_count}
                        </div>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={getRoundRoute(round)}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition ${
                      isCompleted
                        ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                        : 'blue-gradient-btn text-white'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Retake Round {round.round_number}
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Start Round {round.round_number}
                      </>
                    )}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </section>

          {completedRoundsCount === 3 && (
            <section className="navy-card rounded-3xl p-6 border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">All 3 Rounds Completed!</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Overall Readiness Score: {analytics?.stats?.overall_score}% • Level: {analytics?.preparation_level}
                  </p>
                </div>
              </div>
              <Link
                to="/dashboard"
                className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shrink-0"
              >
                View Full Analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
