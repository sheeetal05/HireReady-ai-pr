import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  Code2,
  Mic,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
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
} from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

export default function ProgressReportPage() {
  const [analytics, setAnalytics] = useState(null);
  const [aptHistory, setAptHistory] = useState([]);
  const [techHistory, setTechHistory] = useState([]);
  const [ivHistory, setIvHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    try {
      setError('');
      const [dash, apt, tech, iv] = await Promise.all([
        apiRequest('/api/analytics/dashboard'),
        apiRequest('/api/aptitude/history'),
        apiRequest('/api/technical/history'),
        apiRequest('/api/interviews/history'),
      ]);
      setAnalytics(dash);
      setAptHistory(apt.attempts || []);
      setTechHistory(tech.attempts || []);
      setIvHistory(iv.sessions || []);
    } catch (err) {
      setError(err.message || 'Failed to load progress report.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/api/analytics/dashboard'),
      apiRequest('/api/aptitude/history'),
      apiRequest('/api/technical/history'),
      apiRequest('/api/interviews/history'),
    ])
      .then(([dash, apt, tech, iv]) => {
        if (!active) return;
        setAnalytics(dash);
        setAptHistory(apt.attempts || []);
        setTechHistory(tech.attempts || []);
        setIvHistory(iv.sessions || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load progress report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pillarData = analytics
    ? [
        { pillar: 'Aptitude', score: analytics.stats.aptitude_score },
        { pillar: 'Technical', score: analytics.stats.technical_score },
        { pillar: 'Communication', score: analytics.stats.communication_score },
        { pillar: 'Journey', score: analytics.journey.overall_completion },
        { pillar: 'Overall', score: analytics.stats.overall_score },
      ]
    : [];

  return (
    <AppShell
      title="My Progress Report"
      breadcrumb="My Progress Report"
      subtitle="Comprehensive score breakdown across aptitude, technical assessments, and interviews"
      streakDays={analytics?.streak?.current_streak || 0}
    >
      {loading ? (
        <PageSkeleton />
      ) : error && !analytics ? (
        <ErrorAlert message={error} onRetry={loadAll} />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} onRetry={loadAll} />

          {/* Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Award}
              label="Overall Readiness"
              value={`${analytics.stats.overall_score}%`}
              sublabel={analytics.preparation_level}
              accent="blue"
            />
            <StatCard
              icon={ClipboardCheck}
              label="Aptitude Average"
              value={`${analytics.stats.aptitude_score}%`}
              sublabel={`${aptHistory.length} test${aptHistory.length === 1 ? '' : 's'} logged`}
              accent="cyan"
            />
            <StatCard
              icon={Code2}
              label="Technical Score"
              value={`${analytics.stats.technical_score}%`}
              sublabel={`${techHistory.length} technical assessment${techHistory.length === 1 ? '' : 's'}`}
              accent="indigo"
            />
            <StatCard
              icon={Mic}
              label="Communication Score"
              value={`${analytics.stats.communication_score}%`}
              sublabel={`${ivHistory.length} interview session${ivHistory.length === 1 ? '' : 's'}`}
              accent="emerald"
            />
          </div>

          {/* Pillar Comparison Chart */}
          <div className="navy-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-violet-400" />
                  Performance Across Pillars
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Live weighted scores computed from your MongoDB history</p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pillarData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="pillar" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b1224',
                      borderColor: 'rgba(139,92,246,0.4)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="score" name="Score %" fill="#6366f1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Detailed Histories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Aptitude & Technical Attempts */}
            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-sky-400" />
                  Assessment History
                </h3>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <Link to="/aptitude" className="text-sky-400 hover:text-sky-300">
                    New Aptitude
                  </Link>
                  <Link to="/technical" className="text-violet-400 hover:text-violet-300">
                    New Technical
                  </Link>
                </div>
              </div>

              {aptHistory.length === 0 && techHistory.length === 0 ? (
                <EmptyState
                  icon={ClipboardCheck}
                  title="No assessments recorded yet"
                  description="Start an Aptitude or Technical assessment from the Home Dashboard Quick Actions."
                />
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {aptHistory.map((a) => (
                    <Link
                      key={a.id}
                      to={`/aptitude?attemptId=${a.id}`}
                      className="block rounded-xl border border-slate-800 bg-[#080f22] p-3.5 hover:border-blue-500/40 transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">{a.title}</span>
                        <StatusBadge label={`${a.score_percentage}%`} variant={a.score_percentage >= 75 ? 'emerald' : 'cyan'} />
                      </div>
                      <ProgressBar value={a.score_percentage} height="h-1.5" />
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>{a.correct_count}/{a.total_questions} correct</span>
                        <span>Review Answers →</span>
                      </div>
                    </Link>
                  ))}
                  {techHistory.map((t) => (
                    <Link
                      key={t.id}
                      to={`/technical?attemptId=${t.id}`}
                      className="block rounded-xl border border-slate-800 bg-[#080f22] p-3.5 hover:border-violet-500/40 transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">{t.title}</span>
                        <StatusBadge label={`${t.score_percentage}%`} variant={t.score_percentage >= 75 ? 'emerald' : 'blue'} />
                      </div>
                      <ProgressBar value={t.score_percentage} height="h-1.5" />
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>{t.correct_count}/{t.total_questions} correct</span>
                        <span>Review Answers →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Interview Evaluations */}
            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Mic className="h-4 w-4 text-violet-400" />
                  AI Interview History
                </h3>
                <Link to="/interview" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  Practice Interview →
                </Link>
              </div>

              {ivHistory.length === 0 ? (
                <EmptyState
                  icon={Mic}
                  title="No mock interviews completed"
                  description="Complete an AI Voice or Mock interview to see communication, confidence, and technical scores."
                />
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {ivHistory.map((iv) => (
                    <Link
                      key={iv.id}
                      to="/interview"
                      className="block rounded-xl border border-slate-800 bg-[#080f22] p-3.5 hover:border-violet-500/40 transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {iv.company_name} • {iv.job_role}
                        </span>
                        <StatusBadge
                          label={iv.status === 'completed' ? `${iv.overall_score}%` : 'In Progress'}
                          variant={iv.status === 'completed' ? 'emerald' : 'amber'}
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-[11px] text-slate-400">
                        <span>Comm: {iv.scores?.communication || 0}%</span>
                        <span>Conf: {iv.scores?.confidence || 0}%</span>
                        <span>Tech: {iv.scores?.technical_accuracy || 0}%</span>
                        <span>Qual: {iv.scores?.answer_quality || 0}%</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
