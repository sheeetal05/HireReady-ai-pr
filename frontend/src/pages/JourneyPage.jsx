import { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Circle,
  Flame,
  Route as RouteIcon,
} from 'lucide-react';
import { studentApi } from '../api/client';

function formatDateTime(isoString) {
  if (!isoString) return 'Not completed yet';
  try {
    return new Date(isoString).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export default function JourneyPage() {
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getJourney()
      .then((res) => {
        if (active) setJourney(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load preparation journey.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="card placeholder-wrap">Loading Preparation Journey...</div>;
  }

  if (error || !journey) {
    return (
      <div className="card">
        <div className="alert alert-error">
          <AlertCircle size={17} />
          <span>{error || 'Journey data unavailable.'}</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <span className="pill">
            <RouteIcon size={14} /> Preparation Timeline
          </span>
          <h1>My Preparation Journey</h1>
          <p className="dashboard-sub">
            Verified milestones tracked automatically from your real registrations, assessments,
            and interviews.
          </p>
        </div>

        <div className="readiness-ring-box">
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Milestones Completed
            </div>
            <div className="readiness-score-num">
              {journey.completed_count} / {journey.total_milestones}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#a5b4fc' }}>
              <Flame size={13} style={{ verticalAlign: 'middle' }} /> {journey.streak_days}-day
              streak • {journey.overall_journey_percent}%
            </div>
          </div>
        </div>
      </div>

      <div className="dash-grid-2">
        <section className="card">
          <div className="widget-title-row">
            <h2>Milestone Timeline</h2>
            <span className="mode-badge">{journey.overall_journey_percent}% Complete</span>
          </div>

          <div className="timeline-list">
            {journey.milestones.map((ms) => (
              <div key={ms.id} className="timeline-item">
                <div className={`timeline-marker ${ms.status}`}>
                  {ms.status === 'completed' ? (
                    <CheckCircle2 size={17} />
                  ) : ms.status === 'in_progress' ? (
                    <Clock size={17} />
                  ) : (
                    <Circle size={15} />
                  )}
                </div>

                <div className={`timeline-card ${ms.status}`}>
                  <div className="feedback-top">
                    <strong>{ms.title}</strong>
                    <span
                      className={`round-badge ${
                        ms.status === 'completed'
                          ? 'passed'
                          : ms.status === 'in_progress'
                          ? 'unlocked'
                          : 'locked'
                      }`}
                    >
                      {ms.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="dashboard-sub" style={{ fontSize: '0.86rem', marginTop: '0.25rem' }}>
                    {ms.description}
                  </p>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${ms.progress_percent}%` }} />
                  </div>
                  <div className="timeline-meta-row">
                    <span>{ms.detail}</span>
                    <span>
                      {ms.completed_at ? `Completed: ${formatDateTime(ms.completed_at)}` : 'Pending'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="widget-title-row">
            <h2>
              <Activity size={18} color="#818cf8" /> Recorded Activity Log
            </h2>
            <span className="mode-badge">{journey.activities.length} Events</span>
          </div>

          {journey.activities.length === 0 ? (
            <p className="dashboard-sub">
              No assessment or company events logged yet. Start a company drive or attempt an
              assessment to begin recording your timeline!
            </p>
          ) : (
            <div className="activity-list">
              {journey.activities.map((act) => (
                <div key={act.id} className="task-row">
                  <div>
                    <strong>{act.title}</strong>
                    <p>{act.description}</p>
                    <span className="table-sub">{formatDateTime(act.timestamp)}</span>
                  </div>
                  {act.score_percent !== null && act.score_percent !== undefined && (
                    <span className="package-pill">{act.score_percent}%</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
