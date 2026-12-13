import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gauge, ShieldCheck } from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, PageSkeleton, ProgressBar, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

export default function PlacementReadinessPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/analytics/dashboard'), apiRequest('/api/companies')])
      .then(([dash, comp]) => {
        if (!active) return;
        setAnalytics(dash);
        setCompanies(comp.companies || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to compute placement readiness.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cgpa = Number(user?.cgpa || 0);
  const eligibleCompanies = companies.filter((c) => cgpa >= (c.min_cgpa || 0));

  return (
    <AppShell
      title="Placement Readiness"
      breadcrumb="Placement Readiness"
      subtitle="Overall placement readiness index, pillar weights, and target company eligibility"
      streakDays={analytics?.streak?.current_streak || 0}
    >
      {loading ? (
        <PageSkeleton />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />

          {analytics && (
            <>
              <section className="navy-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <StatusBadge label={`Current Tier: ${analytics.preparation_level}`} variant="cyan" />
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Overall Readiness Index: {analytics.stats.overall_score}%
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">{analytics.motivational_message}</p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      to="/aptitude"
                      className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                    >
                      Improve Aptitude <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to="/interview?mode=voice"
                      className="inline-flex items-center gap-2 rounded-xl border border-violet-500/35 bg-violet-500/15 px-4 py-2.5 text-xs font-bold text-violet-200 hover:bg-violet-500/25"
                    >
                      Practice AI Voice <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#080f22] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Readiness Pillars</span>
                    <Gauge className="h-4 w-4 text-violet-400" />
                  </div>
                  {[
                    { label: 'Aptitude (30% weight)', value: analytics.stats.aptitude_score },
                    { label: 'Technical (30% weight)', value: analytics.stats.technical_score },
                    { label: 'Communication (25% weight)', value: analytics.stats.communication_score },
                    { label: 'Journey & Resume (15% weight)', value: analytics.journey.overall_completion },
                  ].map((p) => (
                    <div key={p.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">{p.label}</span>
                        <span className="font-bold text-white">{p.value}%</span>
                      </div>
                      <ProgressBar value={p.value} height="h-1.5" />
                    </div>
                  ))}
                </div>
              </section>

              <section className="navy-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Company Eligibility & Readiness Matrix
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Eligible for {eligibleCompanies.length} of {companies.length} companies based on your CGPA ({cgpa})
                    </p>
                  </div>
                  <Link to="/profile" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                    Update CGPA →
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {companies.map((c) => {
                    const isEligible = cgpa >= (c.min_cgpa || 0);
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-slate-800 bg-[#080f22] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-white">{c.name}</span>
                            <StatusBadge
                              label={isEligible ? 'CGPA Eligible' : `Need ${c.min_cgpa}+`}
                              variant={isEligible ? 'emerald' : 'amber'}
                            />
                          </div>
                          <div className="text-xs text-slate-400 mt-1">
                            {c.role} • Skill Match {c.skill_match_percentage}%
                          </div>
                        </div>
                        <Link
                          to={`/company-roadmap?companyId=${encodeURIComponent(c.id)}`}
                          className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-white"
                        >
                          <CheckCircle2 className="h-4 w-4 text-sky-400" />
                          Roadmap
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
