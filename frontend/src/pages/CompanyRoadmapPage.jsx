import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Map,
  Mic,
  ShieldCheck,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import { EmptyState, ErrorAlert, LoadingSpinner, ProgressBar, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

export default function CompanyRoadmapPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('companyId') || '';

  const [companies, setCompanies] = useState([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/companies')
      .then((res) => {
        if (!active) return;
        const list = res.companies || [];
        setCompanies(list);
        if (!initialId && list.length > 0) {
          setSelectedId(list[0].id);
        }
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load company roadmap.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialId]);

  const activeCompany = companies.find((c) => c.id === selectedId) || companies[0];
  const userSkillsLower = new Set((user?.skills || []).map((s) => s.toLowerCase()));
  const studentCgpa = Number(user?.cgpa || 0);

  return (
    <AppShell
      title="Company Preparation Roadmap"
      breadcrumb="Company Preparation Roadmap"
      subtitle="Step-by-step hiring rounds, eligibility verification, and round launchers per company"
    >
      {loading ? (
        <LoadingSpinner label="Loading company roadmap..." />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />

          {companies.length === 0 ? (
            <EmptyState
              icon={Map}
              title="No companies available"
              description="Target companies will appear here once configured."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Company Selector List */}
              <div className="lg:col-span-4 navy-card rounded-2xl p-4 space-y-2.5 max-h-[650px] overflow-y-auto">
                <div className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Select Target Company
                </div>
                {companies.map((c) => {
                  const selected = activeCompany?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(c.id);
                        setSearchParams({ companyId: c.id });
                      }}
                      className={`w-full text-left rounded-xl border p-3 flex items-center justify-between gap-3 transition ${
                        selected
                          ? 'border-violet-400/60 bg-gradient-to-r from-blue-600/20 to-violet-600/20'
                          : 'border-slate-800 bg-[#080f22] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                          style={{ background: c.brand_color || '#3B82F6' }}
                        >
                          {c.short_code}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{c.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{c.role}</div>
                        </div>
                      </div>
                      <StatusBadge label={c.difficulty} variant={c.difficulty === 'Hard' ? 'rose' : c.difficulty === 'Medium' ? 'amber' : 'emerald'} />
                    </button>
                  );
                })}
              </div>

              {/* Roadmap Detail */}
              {activeCompany && (
                <div className="lg:col-span-8 space-y-6">
                  <div className="navy-card rounded-3xl p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-14 w-14 items-center justify-center rounded-2xl text-base font-extrabold text-white shadow-lg"
                          style={{ background: activeCompany.brand_color || '#3B82F6' }}
                        >
                          {activeCompany.short_code}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-bold text-white">{activeCompany.name}</h2>
                            {activeCompany.industry && (
                              <StatusBadge label={activeCompany.industry} variant="blue" />
                            )}
                          </div>
                          <p className="text-sm text-slate-300">{activeCompany.role} • {activeCompany.package_ctc}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge label={`Status: ${activeCompany.preparation_status}`} variant="cyan" />
                        <Link
                          to={`/companies/${encodeURIComponent(activeCompany.id)}`}
                          className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          Open Company Hub <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">{activeCompany.description}</p>

                    {/* Eligibility Check */}
                    <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-white">Eligibility Criteria</div>
                          <div className="text-xs text-slate-300 mt-0.5">{activeCompany.eligibility_criteria}</div>
                        </div>
                      </div>
                      <StatusBadge
                        label={
                          studentCgpa >= (activeCompany.min_cgpa || 0)
                            ? `Eligible (CGPA ${studentCgpa})`
                            : `Target CGPA >= ${activeCompany.min_cgpa}`
                        }
                        variant={studentCgpa >= (activeCompany.min_cgpa || 0) ? 'emerald' : 'amber'}
                      />
                    </div>

                    {/* Skill Match */}
                    <div className="space-y-2.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">Required Skills Checklist</span>
                        <span className="text-sky-400">{activeCompany.skill_match_percentage}% match</span>
                      </div>
                      <ProgressBar value={activeCompany.skill_match_percentage} height="h-2" />
                      <div className="flex flex-wrap gap-2 pt-1">
                        {activeCompany.required_skills.map((skill) => {
                          const has = userSkillsLower.has(skill.toLowerCase());
                          return (
                            <span
                              key={skill}
                              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1 text-xs font-medium ${
                                has
                                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900/70 text-slate-300'
                              }`}
                            >
                              {has && <CheckCircle2 className="h-3.5 w-3.5" />}
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Official Hiring Rounds & Practice Links */}
                  <div className="navy-card rounded-3xl p-6 space-y-4">
                    <h3 className="text-base font-bold text-white">3-Stage Preparation Roadmap</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        {
                          step: 'Round 1',
                          title: 'Aptitude Screening',
                          desc: '40 timed MCQs across Quant, Logic, Verbal & DI',
                          icon: ClipboardCheck,
                          to: `/aptitude?companyId=${encodeURIComponent(activeCompany.id)}&role=${encodeURIComponent(activeCompany.role)}`,
                          info: activeCompany.rounds?.aptitude,
                        },
                        {
                          step: 'Round 2',
                          title: 'Technical Round',
                          desc: '20 core CS, DSA, SQL, OS & System Design problems',
                          icon: Code2,
                          to: `/technical?companyId=${encodeURIComponent(activeCompany.id)}&role=${encodeURIComponent(activeCompany.role)}`,
                          info: activeCompany.rounds?.technical,
                        },
                        {
                          step: 'Round 3',
                          title: 'AI Voice Interview',
                          desc: `Simulated ${activeCompany.name} behavioral & technical interview`,
                          icon: Mic,
                          to: `/interview?companyId=${encodeURIComponent(activeCompany.id)}&role=${encodeURIComponent(activeCompany.role)}`,
                          info: activeCompany.rounds?.interview,
                        },
                      ].map((r) => {
                        const Icon = r.icon;
                        const done = Boolean(r.info?.completed);
                        return (
                          <div
                            key={r.step}
                            className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 flex flex-col justify-between gap-4"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-violet-300">{r.step}</span>
                                <Icon className="h-4 w-4 text-sky-400" />
                              </div>
                              <div className="text-sm font-bold text-white">{r.title}</div>
                              <p className="text-xs text-slate-400">{r.desc}</p>
                            </div>
                            <Link
                              to={r.to}
                              className="inline-flex items-center justify-between rounded-xl border border-blue-500/35 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-blue-500/20 transition"
                            >
                              <span>{done ? `Best ${r.info.best_score}% • Retake` : `Start ${r.step}`}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        );
                      })}
                    </div>

                    {activeCompany.interview_rounds?.length > 0 && (
                      <div className="pt-3 border-t border-slate-800">
                        <div className="text-xs font-semibold text-slate-300 mb-2">
                          Typical {activeCompany.name} Interview Process
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeCompany.interview_rounds.map((roundName, idx) => (
                            <span
                              key={roundName}
                              className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-200"
                            >
                              {idx + 1}. {roundName}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
