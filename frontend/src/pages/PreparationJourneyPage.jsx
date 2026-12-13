import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Compass, Flame } from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, PageSkeleton, ProgressBar, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

export default function PreparationJourneyPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingTask, setUpdatingTask] = useState('');

  const refreshJourney = useCallback(async () => {
    try {
      setError('');
      const res = await apiRequest('/api/analytics/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load preparation journey.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/analytics/dashboard')
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load preparation journey.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleTask = async (stageId, taskId, currentVal) => {
    try {
      setUpdatingTask(taskId);
      await apiRequest(`/api/journey/stages/${stageId}/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !currentVal }),
      });
      await refreshJourney();
    } catch (err) {
      setError(err.message || 'Could not update milestone task.');
    } finally {
      setUpdatingTask('');
    }
  };

  return (
    <AppShell
      title="My Preparation Journey"
      breadcrumb="My Preparation Journey"
      subtitle="6-stage milestone tracker with interactive checklists, streak calendar, and upcoming tasks"
      streakDays={data?.streak?.current_streak || 0}
    >
      {loading ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorAlert message={error} onRetry={refreshJourney} />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} onRetry={refreshJourney} />

          {/* Overall Progress Header */}
          <section className="navy-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Compass className="h-5 w-5 text-violet-400" />
                  6-Stage Placement Roadmap
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Check off milestones as you progress — data-backed milestones also complete automatically when you hit test, interview, and resume targets.
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold text-sky-400">{data.journey.overall_completion}%</div>
                <div className="text-xs text-slate-400">
                  {data.journey.completed_milestones} / {data.journey.total_milestones} milestones
                </div>
              </div>
            </div>
            <ProgressBar value={data.journey.overall_completion} height="h-3" />
          </section>

          {/* 6 Stages Grid + Streak Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.journey.stages.map((stage) => {
                const badge =
                  stage.status === 'completed'
                    ? { label: 'Completed', variant: 'emerald' }
                    : stage.status === 'in_progress'
                    ? { label: 'In Progress', variant: 'cyan' }
                    : { label: 'Not Started', variant: 'slate' };

                return (
                  <div
                    key={stage.id}
                    className="navy-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-violet-300">
                          Stage 0{stage.order}
                        </span>
                        <StatusBadge label={badge.label} variant={badge.variant} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">{stage.title}</h3>
                        <p className="text-xs text-slate-400 mt-1">{stage.description}</p>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-300">
                          <span>Completion</span>
                          <span className="font-bold text-sky-400">{stage.completion_percentage}%</span>
                        </div>
                        <ProgressBar value={stage.completion_percentage} height="h-2" />
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-800/80">
                      {stage.tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          disabled={updatingTask === task.id}
                          onClick={() => handleToggleTask(stage.id, task.id, task.completed)}
                          className="flex w-full items-start gap-2.5 rounded-xl bg-[#080f22] border border-slate-800/80 px-3 py-2.5 text-left text-xs hover:border-violet-400/40 transition disabled:opacity-50"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
                          )}
                          <span className={`flex-1 ${task.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {task.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-slate-400">{task.due_label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="navy-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Flame className="h-4 w-4 text-amber-400" />
                    Weekly Streak Calendar
                  </h3>
                  <StatusBadge label={`Best: ${data.streak.longest_streak}d`} variant="amber" />
                </div>

                <div className="rounded-xl bg-[#080f22] border border-slate-800 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-extrabold text-amber-300">{data.streak.current_streak} Days</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {data.streak.active_today ? 'Active today!' : 'Log an activity today to keep streak'}
                    </div>
                  </div>
                  <Flame className="h-9 w-9 text-amber-400/80" />
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {data.weekly_activity.map((d) => (
                    <div
                      key={d.date}
                      className={`rounded-xl p-2 text-center border ${
                        d.active
                          ? 'border-violet-500/40 bg-violet-600/20 text-white'
                          : 'border-slate-800 bg-slate-900/50 text-slate-500'
                      }`}
                    >
                      <div className="text-[10px] font-semibold uppercase">{d.day}</div>
                      <div className="mt-1 text-xs font-bold">{d.minutes}m</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="navy-card rounded-2xl p-5 space-y-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-sky-400" />
                  Upcoming Tasks
                </h3>
                {data.journey.upcoming_tasks.length === 0 ? (
                  <p className="text-xs text-emerald-300">All preparation tasks completed!</p>
                ) : (
                  <div className="space-y-2">
                    {data.journey.upcoming_tasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-xl border border-slate-800 bg-[#080f22] px-3.5 py-2.5 flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-200">{task.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{task.stage_title}</div>
                        </div>
                        <span className="shrink-0 rounded-md bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                          {task.due_label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
