import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  Flame,
  MessageSquare,
  Mic,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '../components/AppShell';
import {
  EmptyState,
  ErrorAlert,
  PageSkeleton,
  ProgressBar,
  StatCard,
  StatusBadge,
  StudentAvatar,
} from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedStage, setExpandedStage] = useState('aptitude');
  const [updatingTask, setUpdatingTask] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await apiRequest('/api/analytics/dashboard');
      setData(res);
      // Expand first incomplete stage by default
      const nextStage = res.journey?.stages?.find((s) => s.completion_percentage < 100);
      if (nextStage) {
        setExpandedStage((prev) => prev || nextStage.id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/analytics/dashboard')
      .then((res) => {
        if (!active) return;
        setData(res);
        setError('');
        const nextStage = res.journey?.stages?.find((s) => s.completion_percentage < 100);
        if (nextStage) {
          setExpandedStage((prev) => prev || nextStage.id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard analytics.');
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
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not update milestone.');
    } finally {
      setUpdatingTask('');
    }
  };

  const levelVariant =
    data?.preparation_level === 'Placement Ready'
      ? 'emerald'
      : data?.preparation_level === 'Interview Contender'
      ? 'cyan'
      : data?.preparation_level === 'Building Momentum'
      ? 'blue'
      : 'amber';

  return (
    <AppShell
      title="Student Dashboard"
      subtitle="Track your placement readiness, journey milestones, and practice history"
      streakDays={data?.streak?.current_streak || 0}
    >
      {loading ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorAlert message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} onRetry={loadDashboard} />

          {/* Welcome Section */}
          <section className="navy-card rounded-3xl p-6 sm:p-7 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-4">
                <StudentAvatar name={user?.full_name} color={user?.avatar_color} size="lg" />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl sm:text-2xl font-bold text-white">
                      Welcome back, {user?.full_name?.split(' ')[0] || 'Student'}!
                    </h2>
                    <StatusBadge label={`Level: ${data.preparation_level}`} variant={levelVariant} />
                  </div>
                  <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                    {data.motivational_message}
                  </p>
                  <p className="text-xs text-slate-400">
                    {user?.college || 'College'} • {user?.branch || 'Engineering'} • Batch of {user?.graduation_year || 2027}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/aptitude"
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-500/35 bg-blue-950/50 px-4 py-2.5 text-sm font-semibold text-sky-200 hover:bg-blue-900/50 transition"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Take 40-MCQ Test
                </Link>
                <Link
                  to="/interview"
                  className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <Mic className="h-4 w-4" />
                  Start AI Interview
                </Link>
              </div>
            </div>
          </section>

          {/* 6 Dashboard Statistics Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              icon={Award}
              label="Overall Preparation Score"
              value={`${data.stats.overall_score}%`}
              sublabel={`${data.stats.ready_companies_count} target companies marked Ready`}
              badge={{ label: data.preparation_level, variant: levelVariant }}
              accent="blue"
            />
            <StatCard
              icon={ClipboardCheck}
              label="Aptitude Test Performance"
              value={`${data.stats.aptitude_score}%`}
              sublabel={`${data.stats.tests_completed_count} mock test${data.stats.tests_completed_count === 1 ? '' : 's'} completed`}
              badge={{ label: '40-MCQ Engine', variant: 'cyan' }}
              accent="cyan"
            />
            <StatCard
              icon={Code2}
              label="Technical Preparation Score"
              value={`${data.stats.technical_score}%`}
              sublabel={`${user?.skills?.length || 0} verified skills on profile`}
              badge={{ label: 'DSA & CS Core', variant: 'blue' }}
              accent="indigo"
            />
            <StatCard
              icon={MessageSquare}
              label="Communication Skills Score"
              value={`${data.stats.communication_score}%`}
              sublabel={`${data.stats.interviews_completed_count} AI interview${data.stats.interviews_completed_count === 1 ? '' : 's'} evaluated`}
              badge={{ label: 'Voice & Clarity', variant: 'emerald' }}
              accent="emerald"
            />
            <StatCard
              icon={Clock}
              label="Weekly Learning Activity"
              value={`${data.stats.weekly_learning_hours} hrs`}
              sublabel={`${data.stats.weekly_learning_minutes} minutes logged in last 7 days`}
              badge={{ label: `${data.streak.current_streak}d Streak`, variant: 'amber' }}
              accent="amber"
            />
            <StatCard
              icon={Target}
              label="Completed Milestones"
              value={`${data.stats.completed_milestones} / ${data.stats.total_milestones}`}
              sublabel={`${data.journey.overall_completion}% of placement roadmap complete`}
              badge={{ label: '6 Stages', variant: 'sky' }}
              accent="sky"
            />
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 navy-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-sky-400" />
                    Weekly Learning Activity
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Daily study minutes across tests, interviews & milestones</p>
                </div>
                <StatusBadge label={`${data.stats.weekly_learning_minutes} mins`} variant="cyan" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.weekly_activity} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weeklyBlueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b1224',
                        borderColor: 'rgba(56,189,248,0.35)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      name="Minutes"
                      stroke="#38bdf8"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#weeklyBlueGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 navy-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-400" />
                    Readiness Skill Radar
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Balanced view across placement dimensions</p>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={data.skill_radar}>
                    <PolarGrid stroke="rgba(148,163,184,0.18)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="Readiness %"
                      dataKey="score"
                      stroke="#38bdf8"
                      fill="#3b82f6"
                      fillOpacity={0.35}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b1224',
                        borderColor: 'rgba(59,130,246,0.35)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Preparation Journey (6 Stages + Upcoming Tasks) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 navy-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white">Placement Preparation Journey</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Click any stage to check off milestones and update your live score
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-sky-400">{data.journey.overall_completion}%</span>
                  <span className="text-xs text-slate-400">Overall</span>
                </div>
              </div>

              <ProgressBar value={data.journey.overall_completion} height="h-2.5" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {data.journey.stages.map((stage) => {
                  const isOpen = expandedStage === stage.id;
                  const stageBadge =
                    stage.status === 'completed'
                      ? { label: 'Completed', variant: 'emerald' }
                      : stage.status === 'in_progress'
                      ? { label: 'In Progress', variant: 'cyan' }
                      : { label: 'Not Started', variant: 'slate' };

                  return (
                    <div
                      key={stage.id}
                      className={`rounded-2xl border p-4 transition-all ${
                        isOpen
                          ? 'border-blue-500/40 bg-[#0d1833]/90'
                          : 'border-slate-800/90 bg-[#081024]/80 hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedStage(isOpen ? '' : stage.id)}
                        className="w-full text-left space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                            Stage {stage.order}
                          </span>
                          <StatusBadge label={stageBadge.label} variant={stageBadge.variant} />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-white">{stage.title}</h4>
                          <span className="text-xs font-semibold text-slate-300">
                            {stage.completion_percentage}%
                          </span>
                        </div>
                        <ProgressBar value={stage.completion_percentage} height="h-1.5" />
                      </button>

                      {isOpen && (
                        <div className="mt-3.5 pt-3 border-t border-slate-800/80 space-y-2">
                          <p className="text-xs text-slate-400">{stage.description}</p>
                          {stage.tasks.map((task) => (
                            <button
                              key={task.id}
                              type="button"
                              disabled={updatingTask === task.id}
                              onClick={() => handleToggleTask(stage.id, task.id, task.completed)}
                              className="flex w-full items-start gap-2.5 rounded-xl bg-slate-900/60 px-3 py-2 text-left text-xs hover:bg-slate-800/70 transition disabled:opacity-50"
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
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Upcoming Tasks & Streak Card */}
            <div className="lg:col-span-4 space-y-6">
              <div className="navy-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Flame className="h-4 w-4 text-amber-400" />
                    Streak & Weekly Calendar
                  </h3>
                  <StatusBadge label={`Best: ${data.streak.longest_streak}d`} variant="amber" />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#080f22] border border-slate-800 p-3.5">
                  <div>
                    <div className="text-2xl font-extrabold text-amber-300">{data.streak.current_streak} Days</div>
                    <div className="text-xs text-slate-400">
                      {data.streak.active_today ? 'Active today — streak protected!' : 'Complete an activity today'}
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
                          ? 'border-blue-500/40 bg-blue-600/20 text-white'
                          : 'border-slate-800 bg-slate-900/50 text-slate-500'
                      }`}
                      title={`${d.date}: ${d.minutes} mins`}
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
                  <p className="text-xs text-emerald-300">
                    All placement milestones completed! You are ready for campus drives.
                  </p>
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
          </section>

          {/* Activity Tracker: Completed Tests, Interview History, Daily Activity */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Completed Tests */}
            <div className="navy-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Completed Tests</h3>
                <Link to="/aptitude" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  Take Test →
                </Link>
              </div>
              {data.completed_tests.length === 0 ? (
                <EmptyState
                  icon={ClipboardCheck}
                  title="No tests completed yet"
                  description="Attempt your first 40-question timed aptitude test to see your accuracy breakdown."
                />
              ) : (
                <div className="space-y-2.5">
                  {data.completed_tests.map((test) => (
                    <Link
                      key={test.id}
                      to={test.kind === 'technical' ? `/technical?attemptId=${test.id}` : `/aptitude?attemptId=${test.id}`}
                      className="block rounded-xl border border-slate-800 bg-[#080f22] p-3 hover:border-blue-500/40 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">{test.title}</span>
                        <StatusBadge
                          label={`${test.score_percentage}%`}
                          variant={test.score_percentage >= 75 ? 'emerald' : 'cyan'}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{test.correct_count}/{test.total_questions} correct</span>
                        <span>Review Answers →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Interview Practice History */}
            <div className="navy-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Interview Practice History</h3>
                <Link to="/interview" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  Practice →
                </Link>
              </div>
              {data.interview_history.length === 0 ? (
                <EmptyState
                  icon={Mic}
                  title="No mock interviews yet"
                  description="Start an AI mock interview for a target company using text or microphone."
                />
              ) : (
                <div className="space-y-2.5">
                  {data.interview_history.map((iv) => (
                    <Link
                      key={iv.id}
                      to="/interview"
                      className="block rounded-xl border border-slate-800 bg-[#080f22] p-3 hover:border-blue-500/40 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {iv.company_name} • {iv.job_role}
                        </span>
                        <StatusBadge label={`${iv.overall_score}%`} variant="blue" />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Difficulty: {iv.difficulty}</span>
                        <span>Comm {iv.scores?.communication || 0}% • Tech {iv.scores?.technical_accuracy || 0}%</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Daily Learning Activity */}
            <div className="navy-card rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-white">Daily Learning Activity</h3>
              {data.recent_logs.length === 0 ? (
                <p className="text-xs text-slate-400">Activity will appear here as you practice.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.recent_logs.slice(0, 6).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2.5"
                    >
                      <div className="mt-1 h-2 w-2 rounded-full bg-sky-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-200 truncate">{log.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {log.date} • {log.minutes} mins
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
