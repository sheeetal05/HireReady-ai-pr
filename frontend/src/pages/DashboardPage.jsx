import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Compass,
  Flame,
  Gauge,
  Mic,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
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

const QUICK_ACTIONS = [
  {
    title: 'Start Aptitude Test',
    description: '40-MCQ timed Quantitative, Logical, Verbal & DI simulation',
    to: '/aptitude',
    icon: ClipboardCheck,
    accent: 'from-blue-600/25 to-cyan-500/15 border-blue-500/35 text-sky-300',
    cta: 'Launch Test',
  },
  {
    title: 'Start Technical Assessment',
    description: '20 core CS questions on DSA, DBMS/SQL, OS/CN & Design',
    to: '/technical',
    icon: Code2,
    accent: 'from-indigo-600/25 to-blue-500/15 border-indigo-500/35 text-indigo-300',
    cta: 'Launch Technical',
  },
  {
    title: 'Start AI Voice Interview',
    description: 'Speak with the AI interviewer using microphone & audio',
    to: '/interview?mode=voice',
    icon: Volume2,
    accent: 'from-violet-600/25 to-indigo-500/15 border-violet-500/35 text-violet-300',
    cta: 'Start Voice',
  },
  {
    title: 'Start Mock Interview',
    description: 'Company & role-tailored conversational mock interview',
    to: '/interview?mode=mock',
    icon: Mic,
    accent: 'from-cyan-600/25 to-blue-500/15 border-cyan-500/35 text-cyan-300',
    cta: 'Start Mock',
  },
  {
    title: 'Continue Company Preparation',
    description: 'Follow your target company roadmap & round checklists',
    to: '/company-roadmap',
    icon: Building2,
    accent: 'from-emerald-600/20 to-teal-500/10 border-emerald-500/35 text-emerald-300',
    cta: 'Open Roadmap',
  },
  {
    title: 'View My Progress Report',
    description: 'Inspect score breakdowns, trends, and full answer reviews',
    to: '/progress-report',
    icon: BarChart3,
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/35 text-amber-300',
    cta: 'View Report',
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [achievements, setAchievements] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const [dashRes, compRes, achRes] = await Promise.all([
        apiRequest('/api/analytics/dashboard'),
        apiRequest('/api/companies'),
        apiRequest('/api/portal/achievements'),
      ]);
      setData(dashRes);
      setCompanies(compRes.companies || []);
      setAchievements(achRes);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/api/analytics/dashboard'),
      apiRequest('/api/companies'),
      apiRequest('/api/portal/achievements'),
    ])
      .then(([dashRes, compRes, achRes]) => {
        if (!active) return;
        setData(dashRes);
        setCompanies(compRes.companies || []);
        setAchievements(achRes);
        setError('');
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

  const levelVariant =
    data?.preparation_level === 'Placement Ready'
      ? 'emerald'
      : data?.preparation_level === 'Interview Contender'
      ? 'cyan'
      : data?.preparation_level === 'Building Momentum'
      ? 'blue'
      : 'amber';

  const avgPerformance = data
    ? Math.round(
        ((data.stats.aptitude_score || 0) +
          (data.stats.technical_score || 0) +
          (data.stats.communication_score || 0)) /
          3
      )
    : 0;

  const activeCompanies = companies
    .filter((c) => c.preparation_status !== 'Not Started')
    .slice(0, 4);
  const displayedCompanies = activeCompanies.length > 0 ? activeCompanies : companies.slice(0, 4);

  const unlockedBadges = (achievements?.badges || []).filter((b) => b.unlocked);

  const recommendedSteps = [];
  if (data) {
    if (data.stats.aptitude_score < 70) {
      recommendedSteps.push({
        title: 'Boost Aptitude Score Above 70%',
        desc: 'Take a 40-question timed test and review incorrect explanations.',
        to: '/aptitude',
        cta: 'Start Aptitude Test',
      });
    }
    if ((data.stats.technical_tests_count || 0) === 0 || data.stats.technical_score < 75) {
      recommendedSteps.push({
        title: 'Strengthen Core CS & DSA',
        desc: 'Attempt a 20-question Round 2 Technical Assessment to raise your technical score.',
        to: '/technical',
        cta: 'Start Technical Test',
      });
    }
    if (data.stats.interviews_completed_count < 2 || data.stats.communication_score < 75) {
      recommendedSteps.push({
        title: 'Practice AI Voice Interview',
        desc: 'Improve communication & confidence scores using spoken interview responses.',
        to: '/interview?mode=voice',
        cta: 'Start AI Voice',
      });
    }
    if (!user?.resume) {
      recommendedSteps.push({
        title: 'Finalize & Upload Your Resume',
        desc: 'Use the Resume Builder or upload your PDF to complete the Resume stage.',
        to: '/resume-builder',
        cta: 'Open Resume Builder',
      });
    }
    if (recommendedSteps.length === 0) {
      recommendedSteps.push({
        title: 'Run Target Company Readiness Check',
        desc: 'Verify skill gaps and eligibility for your dream companies.',
        to: '/placement-readiness',
        cta: 'Check Readiness',
      });
    }
  }

  return (
    <AppShell
      title="Home Dashboard"
      breadcrumb="Home Dashboard"
      subtitle="Personalized placement overview, quick actions, and live progress tracking"
      streakDays={data?.streak?.current_streak || 0}
    >
      {loading ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorAlert message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} onRetry={loadDashboard} />

          {/* Personalized Welcome Section */}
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
                  to="/placement-readiness"
                  className="inline-flex items-center gap-2 rounded-xl border border-violet-500/35 bg-violet-950/35 px-4 py-2.5 text-sm font-semibold text-violet-200 hover:bg-violet-900/40 transition"
                >
                  <Gauge className="h-4 w-4" />
                  Readiness: {data.stats.overall_score}%
                </Link>
                <Link
                  to="/preparation-journey"
                  className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <Compass className="h-4 w-4" />
                  View Journey
                </Link>
              </div>
            </div>
          </section>

          {/* Quick Actions Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  Quick Actions
                </h3>
                <p className="text-xs text-slate-400">
                  Launch assessments, AI voice & mock interviews, company prep, or progress analytics
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.title}
                    to={action.to}
                    className="group navy-card navy-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${action.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 group-hover:text-violet-300 transition">
                        {action.cta}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{action.title}</h4>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                        {action.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Key Dashboard Metrics (6 Cards) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              icon={Gauge}
              label="Placement Readiness Score"
              value={`${data.stats.overall_score}%`}
              sublabel={`${data.stats.ready_companies_count} target companies marked Ready`}
              badge={{ label: data.preparation_level, variant: levelVariant }}
              accent="blue"
            />
            <StatCard
              icon={Compass}
              label="Preparation Completion"
              value={`${data.journey.overall_completion}%`}
              sublabel={`${data.stats.completed_milestones} / ${data.stats.total_milestones} roadmap milestones done`}
              badge={{ label: '6 Stages', variant: 'cyan' }}
              accent="cyan"
            />
            <StatCard
              icon={ClipboardCheck}
              label="Assessments Completed"
              value={data.stats.tests_completed_count}
              sublabel={`Aptitude avg ${data.stats.aptitude_score}% • Technical ${data.stats.technical_score}%`}
              badge={{ label: 'Aptitude & Tech', variant: 'blue' }}
              accent="indigo"
            />
            <StatCard
              icon={Mic}
              label="Mock Interviews Completed"
              value={data.stats.interviews_completed_count}
              sublabel={`Communication score: ${data.stats.communication_score}%`}
              badge={{ label: 'AI Interviewer', variant: 'emerald' }}
              accent="emerald"
            />
            <StatCard
              icon={TrendingUp}
              label="Average Performance"
              value={`${avgPerformance}%`}
              sublabel="Combined mean across Aptitude, Tech & Communication"
              badge={{ label: 'Live Index', variant: 'sky' }}
              accent="sky"
            />
            <StatCard
              icon={Clock}
              label="Weekly Activity & Streak"
              value={`${data.stats.weekly_learning_hours} hrs`}
              sublabel={`${data.stats.weekly_learning_minutes} mins logged this week`}
              badge={{ label: `${data.streak.current_streak}d Streak`, variant: 'amber' }}
              accent="amber"
            />
          </section>

          {/* Weekly Activity Chart & Readiness Radar */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 navy-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-sky-400" />
                    Weekly Activity Chart
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Daily study minutes across tests, interviews & milestones
                  </p>
                </div>
                <StatusBadge label={`${data.stats.weekly_learning_minutes} mins`} variant="cyan" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.weekly_activity} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weeklyVioletBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b1224',
                        borderColor: 'rgba(139,92,246,0.4)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      name="Minutes"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#weeklyVioletBlue)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 navy-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-violet-400" />
                    Readiness Skill Radar
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Balance across placement pillars</p>
                </div>
                <Link to="/skill-gap" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  Skill Gap →
                </Link>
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
                      stroke="#8b5cf6"
                      fill="#3b82f6"
                      fillOpacity={0.35}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b1224',
                        borderColor: 'rgba(139,92,246,0.4)',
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

          {/* Preparation Journey Progress & Target Companies Info */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">Preparation Journey Progress</h3>
                  <p className="text-xs text-slate-400 mt-0.5">6 structured stages toward placement readiness</p>
                </div>
                <Link
                  to="/preparation-journey"
                  className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                >
                  Manage Journey →
                </Link>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Overall Roadmap Progress</span>
                  <span className="font-bold text-sky-400">{data.journey.overall_completion}%</span>
                </div>
                <ProgressBar value={data.journey.overall_completion} height="h-2.5" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {data.journey.stages.map((stage) => (
                  <Link
                    key={stage.id}
                    to="/preparation-journey"
                    className="rounded-xl border border-slate-800 bg-[#080f22] p-3.5 hover:border-violet-400/40 transition space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-400">Stage {stage.order}</span>
                      <span className="font-semibold text-slate-300">{stage.completion_percentage}%</span>
                    </div>
                    <div className="text-xs font-bold text-white">{stage.title}</div>
                    <ProgressBar value={stage.completion_percentage} height="h-1.5" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Target Company Information */}
            <div className="lg:col-span-5 navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-sky-400" />
                    Target Company Overview
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Active company preparation tracks</p>
                </div>
                <Link to="/companies" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  All Companies →
                </Link>
              </div>

              {displayedCompanies.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="No target companies yet"
                  description="Explore target companies to track eligibility and launch company prep."
                />
              ) : (
                <div className="space-y-2.5">
                  {displayedCompanies.map((comp) => (
                    <Link
                      key={comp.id}
                      to={`/company-roadmap?companyId=${encodeURIComponent(comp.id)}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080f22] p-3 hover:border-violet-400/40 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                          style={{ background: comp.brand_color || '#3B82F6' }}
                        >
                          {comp.short_code}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{comp.name}</div>
                          <div className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                            <Briefcase className="h-3 w-3 text-sky-400" />
                            {comp.role}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <StatusBadge
                          label={comp.preparation_status}
                          variant={
                            comp.preparation_status === 'Ready' || comp.preparation_status === 'Applied'
                              ? 'emerald'
                              : comp.preparation_status === 'In Progress'
                              ? 'cyan'
                              : 'slate'
                          }
                        />
                        <div className="text-[10px] text-slate-400">{comp.skill_match_percentage}% skill match</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Recommended Next Steps, Upcoming Tasks, Achievement Badges, Recent Activities */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recommended Next Steps */}
            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Target className="h-4 w-4 text-violet-400" />
                Recommended Next Steps
              </h3>
              <div className="space-y-2.5">
                {recommendedSteps.slice(0, 3).map((step) => (
                  <div
                    key={step.title}
                    className="rounded-xl border border-slate-800 bg-[#080f22] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{step.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{step.desc}</div>
                    </div>
                    <Link
                      to={step.to}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 transition"
                    >
                      {step.cta}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            {/* Achievement Badges */}
            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-400" />
                  Achievement Badges
                </h3>
                <Link to="/achievements" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  View All ({achievements?.unlocked_count || 0}/{achievements?.total_badges || 8}) →
                </Link>
              </div>

              {unlockedBadges.length === 0 ? (
                <EmptyState
                  icon={Award}
                  title="No badges unlocked yet"
                  description="Complete an aptitude test, technical assessment, or AI interview to earn your first badge."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {unlockedBadges.slice(0, 4).map((badge) => (
                    <div
                      key={badge.id}
                      className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 flex items-start gap-2.5"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
                        <Award className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{badge.title}</div>
                        <div className="text-[11px] text-amber-300 font-semibold">+{badge.xp} XP</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Upcoming Preparation Tasks & Recent Activities */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-sky-400" />
                  Upcoming Preparation Tasks
                </h3>
                <Link to="/preparation-journey" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  All Tasks →
                </Link>
              </div>

              {data.journey.upcoming_tasks.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  All preparation milestones are completed!
                </div>
              ) : (
                <div className="space-y-2.5">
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

            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-400" />
                  Recent Activities
                </h3>
                <Link to="/progress-report" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  Full Report →
                </Link>
              </div>

              {data.recent_logs.length === 0 ? (
                <p className="text-xs text-slate-400">Your daily practice logs will appear here.</p>
              ) : (
                <div className="space-y-2">
                  {data.recent_logs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2.5"
                    >
                      <div className="mt-1.5 h-2 w-2 rounded-full bg-violet-400 shrink-0" />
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
