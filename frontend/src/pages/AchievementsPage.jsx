import { useEffect, useState } from 'react';
import { Award, Lock, Sparkles } from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, PageSkeleton, ProgressBar, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

export default function AchievementsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/portal/achievements')
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load achievements.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="Achievements & Badges"
      breadcrumb="Achievements & Badges"
      subtitle="Earn XP and unlock placement milestones through consistent preparation"
    >
      {loading ? (
        <PageSkeleton />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />

          {data && (
            <>
              <section className="navy-card rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white font-extrabold text-lg shadow-lg">
                    L{data.level}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      Placement XP: {data.total_xp} XP
                      <Sparkles className="h-4 w-4 text-amber-400" />
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {data.unlocked_count} of {data.total_badges} badges unlocked
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-64 space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Badge Collection</span>
                    <span className="font-bold text-amber-300">
                      {Math.round((data.unlocked_count / Math.max(1, data.total_badges)) * 100)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={(data.unlocked_count / Math.max(1, data.total_badges)) * 100}
                    height="h-2.5"
                    colorClass="from-amber-400 to-orange-500"
                  />
                </div>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.badges.map((badge) => (
                  <article
                    key={badge.id}
                    className={`navy-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                      badge.unlocked ? 'border-amber-500/35' : 'opacity-80'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                            badge.unlocked
                              ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                              : 'border-slate-700 bg-slate-900 text-slate-500'
                          }`}
                        >
                          {badge.unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                        </div>
                        <StatusBadge
                          label={badge.unlocked ? `Unlocked • +${badge.xp} XP` : `${badge.xp} XP`}
                          variant={badge.unlocked ? 'amber' : 'slate'}
                        />
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                          {badge.category}
                        </div>
                        <h3 className="text-sm font-bold text-white mt-0.5">{badge.title}</h3>
                        <p className="text-xs text-slate-400 mt-1">{badge.description}</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Progress</span>
                        <span>{badge.progress}%</span>
                      </div>
                      <ProgressBar
                        value={badge.progress}
                        height="h-1.5"
                        colorClass={badge.unlocked ? 'from-amber-400 to-orange-500' : 'from-blue-500 to-violet-500'}
                      />
                    </div>
                  </article>
                ))}
              </section>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
