import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Filter,
  MapPin,
  Mic,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import {
  EmptyState,
  ErrorAlert,
  LoadingSpinner,
  ProgressBar,
  StatusBadge,
} from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];
const STATUS_OPTIONS = ['All', 'Not Started', 'In Progress', 'Ready', 'Applied'];
const STATUS_VALUES = ['Not Started', 'In Progress', 'Ready', 'Applied'];

export default function CompaniesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [prepStatus, setPrepStatus] = useState('All');
  const [savingId, setSavingId] = useState('');

  const fetchCompanies = useCallback(async () => {
    try {
      setError('');
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (difficulty !== 'All') params.set('difficulty', difficulty);
      if (prepStatus !== 'All') params.set('prep_status', prepStatus);
      const data = await apiRequest(`/api/companies?${params.toString()}`);
      setCompanies(data.companies || []);
    } catch (err) {
      setError(err.message || 'Failed to load target companies.');
    } finally {
      setLoading(false);
    }
  }, [search, difficulty, prepStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCompanies();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchCompanies]);

  const handleStatusChange = async (companyId, newStatus) => {
    try {
      setSavingId(companyId);
      await apiRequest(`/api/companies/${companyId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, preparation_status: newStatus } : c))
      );
    } catch (err) {
      setError(err.message || 'Could not update company preparation status.');
    } finally {
      setSavingId('');
    }
  };

  const userSkillsLower = new Set((user?.skills || []).map((s) => s.toLowerCase()));

  const difficultyVariant = (diff) => {
    if (diff === 'Hard') return 'rose';
    if (diff === 'Medium') return 'amber';
    return 'emerald';
  };

  const statusVariant = (st) => {
    if (st === 'Ready' || st === 'Applied') return 'emerald';
    if (st === 'In Progress') return 'cyan';
    return 'slate';
  };

  const getNextRoundUrl = (comp) => {
    const query = `companyId=${encodeURIComponent(comp.id)}&role=${encodeURIComponent(comp.role)}`;
    if (!comp.rounds?.aptitude?.completed) return `/aptitude?${query}`;
    if (!comp.rounds?.technical?.completed) return `/technical?${query}`;
    return `/interview?${query}`;
  };

  const getNextRoundLabel = (comp) => {
    if (!comp.rounds?.aptitude?.completed) return 'Start Round 1';
    if (!comp.rounds?.technical?.completed) return 'Next: Round 2 Tech';
    if (!comp.rounds?.interview?.completed) return 'Next: Round 3 Voice';
    return 'Practice Again';
  };

  return (
    <AppShell
      title="Target Companies"
      subtitle="Explore eligibility, required skills, and launch the 3-round recruitment flow per company"
    >
      <div className="space-y-6">
        <ErrorAlert message={error} onRetry={fetchCompanies} />

        {/* Search & Filter Bar */}
        <div className="navy-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by company, role, location, or skill (e.g., React, DSA)..."
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                aria-label="Filter by difficulty"
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    Difficulty: {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={prepStatus}
                onChange={(e) => setPrepStatus(e.target.value)}
                aria-label="Filter by preparation status"
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    Status: {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Showing {companies.length} target companies</span>
            <span>
              Each company includes 3 simulation rounds: Aptitude → Technical → AI Voice Interview
            </span>
          </div>
        </div>

        {/* Company Cards Grid */}
        {loading ? (
          <LoadingSpinner label="Loading target companies..." />
        ) : companies.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No matching companies found"
            description="Try clearing your search query or adjusting the difficulty and status filters."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDifficulty('All');
                  setPrepStatus('All');
                }}
                className="blue-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {companies.map((comp) => {
              const query = `companyId=${encodeURIComponent(comp.id)}&role=${encodeURIComponent(comp.role)}`;
              const roundSteps = [
                {
                  num: '01',
                  label: 'Aptitude',
                  icon: ClipboardCheck,
                  info: comp.rounds?.aptitude,
                  to: `/aptitude?${query}`,
                },
                {
                  num: '02',
                  label: 'Technical',
                  icon: Code2,
                  info: comp.rounds?.technical,
                  to: `/technical?${query}`,
                },
                {
                  num: '03',
                  label: 'AI Voice',
                  icon: Mic,
                  info: comp.rounds?.interview,
                  to: `/interview?${query}`,
                },
              ];

              return (
                <article
                  key={comp.id}
                  className="navy-card navy-card-hover rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-extrabold text-white shadow-lg text-sm"
                          style={{
                            background: `linear-gradient(135deg, ${comp.brand_color} 0%, #1e3a8a 100%)`,
                          }}
                        >
                          {comp.short_code}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg font-bold text-white truncate">{comp.name}</h3>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Briefcase className="h-3.5 w-3.5 text-sky-400" />
                              {comp.role}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <StatusBadge label={comp.difficulty} variant={difficultyVariant(comp.difficulty)} />
                        <StatusBadge
                          label={comp.preparation_status}
                          variant={statusVariant(comp.preparation_status)}
                        />
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {comp.description}
                    </p>

                    {/* Meta */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-[#080f22] border border-slate-800 px-3 py-2">
                        <span className="text-slate-400 block">Compensation & Location</span>
                        <span className="font-semibold text-white mt-0.5 inline-flex items-center gap-1.5">
                          {comp.package_ctc} • <MapPin className="h-3 w-3 text-sky-400" /> {comp.location}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#080f22] border border-slate-800 px-3 py-2">
                        <span className="text-slate-400 block">Eligibility Criteria</span>
                        <span className="font-medium text-slate-200 mt-0.5 block">
                          {comp.eligibility_criteria}
                        </span>
                      </div>
                    </div>

                    {/* Required Skills */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                          Required Skills
                        </span>
                        <span className="text-sky-400 font-semibold">
                          {comp.skill_match_percentage}% profile match
                        </span>
                      </div>
                      <ProgressBar value={comp.skill_match_percentage} height="h-1.5" />
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {comp.required_skills.map((skill) => {
                          const hasSkill = userSkillsLower.has(skill.toLowerCase());
                          return (
                            <span
                              key={skill}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                                hasSkill
                                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                  : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
                              }`}
                            >
                              {hasSkill && <CheckCircle2 className="h-3 w-3" />}
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3-Round Simulation Strip inside Target Company */}
                    <div className="rounded-2xl border border-blue-500/20 bg-[#080f22]/95 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-sky-400">
                          3 Recruitment Rounds
                        </span>
                        <span className="text-slate-400">Aptitude → Technical → AI Voice</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {roundSteps.map((step) => {
                          const Icon = step.icon;
                          const done = Boolean(step.info?.completed);
                          return (
                            <button
                              key={step.num}
                              type="button"
                              onClick={() => navigate(step.to)}
                              className={`rounded-xl border p-2.5 text-left transition ${
                                done
                                  ? 'border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400'
                                  : 'border-slate-800 bg-slate-900/70 hover:border-sky-400/50'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold">
                                <span className={done ? 'text-emerald-300' : 'text-sky-400'}>
                                  R{step.num}
                                </span>
                                <Icon className={`h-3.5 w-3.5 ${done ? 'text-emerald-400' : 'text-slate-400'}`} />
                              </div>
                              <div className="mt-1 text-xs font-bold text-white truncate">{step.label}</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {done && step.info?.best_score != null ? `Best ${step.info.best_score}%` : 'Start →'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Footer Controls */}
                  <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-medium text-slate-400">Prep Status:</label>
                      <select
                        value={comp.preparation_status}
                        disabled={savingId === comp.id}
                        onChange={(e) => handleStatusChange(comp.id, e.target.value)}
                        className="rounded-lg border border-slate-700 bg-[#080f22] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      >
                        {STATUS_VALUES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(getNextRoundUrl(comp))}
                      className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {getNextRoundLabel(comp)}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
