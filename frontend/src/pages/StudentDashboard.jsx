import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  BrainCircuit,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Lock,
  Mic,
  Target,
  TrendingUp,
} from 'lucide-react';
import { studentApi } from '../api/client';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="card placeholder-wrap">Loading your placement dashboard...</div>;
  }

  if (error || !data) {
    return (
      <div className="card">
        <div className="alert alert-error">
          <AlertCircle size={17} />
          <span>{error || 'Dashboard data unavailable.'}</span>
        </div>
      </div>
    );
  }

  const skillTracks = [
    {
      label: 'Aptitude Skills',
      icon: BrainCircuit,
      track: data.aptitude_progress,
      route: '/student/aptitude',
    },
    {
      label: 'Technical & Coding',
      icon: ClipboardCheck,
      track: data.technical_progress,
      route: '/student/technical',
    },
    {
      label: 'AI Mock Interviews',
      icon: Mic,
      track: data.interview_progress,
      route: '/student/interviews',
    },
  ];

  return (
    <div>
      <section className="card dash-welcome-card">
        <div>
          <span className="pill">
            <Target size={14} /> Placement Readiness Overview
          </span>
          <h1 style={{ fontSize: '1.85rem', marginBottom: '0.3rem' }}>
            Welcome back, {data.student_name}
          </h1>
          <p className="dashboard-sub">
            Track your real assessment progress, active company drives, and next preparation steps.
          </p>
        </div>

        <div className="readiness-ring-box">
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Placement Readiness Score
            </div>
            <div className="readiness-score-num">
              {data.readiness_score !== null ? `${data.readiness_score}%` : '—'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#a5b4fc', fontWeight: 600 }}>
              {data.readiness_label}
            </div>
          </div>
        </div>
      </section>

      <section className="dash-kpi-grid">
        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Overall Progress</span>
            <TrendingUp size={16} color="#818cf8" />
          </div>
          <strong>{data.overall_progress_percent}%</strong>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${data.overall_progress_percent}%` }}
            />
          </div>
          <span className="dash-kpi-sub">Based on journey milestones</span>
        </div>

        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Assessments</span>
            <ClipboardCheck size={16} color="#34d399" />
          </div>
          <strong>
            {data.assessments_completed} / {data.assessments_attempted}
          </strong>
          <span className="dash-kpi-sub">Passed out of attempted rounds</span>
        </div>

        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Mock Interviews</span>
            <Mic size={16} color="#60a5fa" />
          </div>
          <strong>{data.mock_interviews_completed}</strong>
          <span className="dash-kpi-sub">AI interview sessions completed</span>
        </div>

        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Avg Score &amp; Streak</span>
            <Flame size={16} color="#f59e0b" />
          </div>
          <strong>{data.average_score !== null ? `${data.average_score}%` : '—'}</strong>
          <span className="dash-kpi-sub">
            Preparation streak: {data.streak_days} day{data.streak_days === 1 ? '' : 's'}
          </span>
        </div>
      </section>

      <div className="dash-grid-2">
        <section className="card">
          <div className="widget-title-row">
            <h2>
              <TrendingUp size={18} color="#818cf8" /> Technical &amp; Aptitude Progress
            </h2>
            <Link to="/student/analytics" className="btn btn-secondary btn-sm">
              Analytics
            </Link>
          </div>
          <div className="breakdown-list">
            {skillTracks.map((item) => {
              const Icon = item.icon;
              const t = item.track;
              return (
                <div key={item.label} className="breakdown-item">
                  <div className="feedback-top">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Icon size={16} color="#a5b4fc" />
                      <strong>{item.label}</strong>
                    </span>
                    <span className="mode-badge">
                      {t.average_score !== null ? `Avg ${t.average_score}%` : 'Not attempted'}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${t.progress_percent}%` }} />
                  </div>
                  <div className="table-sub">
                    Attempted: {t.attempted} • Cleared: {t.passed}
                    {t.best_score !== null ? ` • Best: ${t.best_score}%` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="widget-title-row">
            <h2>
              <Building2 size={18} color="#60a5fa" /> Target Companies
            </h2>
            <Link to="/student/companies" className="btn btn-primary btn-sm">
              Explore All
            </Link>
          </div>

          {data.target_companies.length === 0 ? (
            <div className="task-row">
              <div>
                <strong>No target companies started yet</strong>
                <p>Filter companies by CTC, difficulty, role, or skills to begin.</p>
              </div>
              <Link to="/student/companies" className="btn btn-secondary btn-sm">
                Select
              </Link>
            </div>
          ) : (
            <div className="task-list">
              {data.target_companies.slice(0, 4).map((comp) => (
                <div key={comp.drive_id} className="task-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <strong>{comp.company_name}</strong>
                      <span className="package-pill">{comp.package_lpa}</span>
                    </div>
                    <p>
                      {comp.role_title} • Progress: {comp.progress_percent}%
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      if (
                        comp.current_round === 'aptitude' ||
                        comp.current_round === 'technical' ||
                        comp.current_round === 'interview'
                      ) {
                        navigate(`/drive/${comp.drive_id}/${comp.current_round}`);
                      } else {
                        navigate(`/drive/${comp.drive_id}/results`);
                      }
                    }}
                  >
                    {comp.status === 'in_progress' ? 'Continue' : 'Report'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        <section className="card">
          <div className="widget-title-row">
            <h2>
              <CheckCircle2 size={18} color="#34d399" /> Recommended Next Tasks
            </h2>
          </div>
          <div className="task-list">
            {data.recommended_tasks.map((task) => (
              <div key={task.id} className="task-row">
                <div>
                  <strong>{task.title}</strong>
                  <p>{task.description}</p>
                </div>
                <Link to={task.route} className="btn btn-primary btn-sm">
                  {task.action_label} <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="widget-title-row">
            <h2>
              <Activity size={18} color="#a78bfa" /> Recent Activity
            </h2>
            <Link to="/student/journey" className="btn btn-secondary btn-sm">
              Full Timeline
            </Link>
          </div>
          {data.recent_activities.length === 0 ? (
            <p className="dashboard-sub">
              Your real-time preparation activity will appear here as you start companies and
              complete assessments.
            </p>
          ) : (
            <div className="activity-list">
              {data.recent_activities.slice(0, 5).map((act) => (
                <div key={act.id} className="task-row">
                  <div>
                    <strong>{act.title}</strong>
                    <p>{act.description}</p>
                  </div>
                  <span className="table-sub" style={{ whiteSpace: 'nowrap' }}>
                    {formatTimestamp(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <div className="widget-title-row">
          <h2>
            <Award size={18} color="#f59e0b" /> Achievements &amp; Milestones
          </h2>
          <Link to="/student/journey" className="btn btn-secondary btn-sm">
            My Journey
          </Link>
        </div>
        <div className="achievements-grid">
          {data.achievements.map((ach) => (
            <div
              key={ach.id}
              className={`achievement-pill ${ach.unlocked ? 'unlocked' : 'locked'}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {ach.unlocked ? (
                  <CheckCircle2 size={16} color="#34d399" />
                ) : (
                  <Lock size={15} color="#64748b" />
                )}
                <span className="role-tag">{ach.unlocked ? 'Unlocked' : 'Locked'}</span>
              </div>
              <strong>{ach.title}</strong>
              <span>{ach.description}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
