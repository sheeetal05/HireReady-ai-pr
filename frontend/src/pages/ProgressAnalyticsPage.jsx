import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Lightbulb,
  Trophy,
} from 'lucide-react';
import { studentApi } from '../api/client';

export default function ProgressAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .getAnalytics()
      .then((res) => {
        if (active) setAnalytics(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="card placeholder-wrap">Loading Progress Analytics...</div>;
  }

  if (error || !analytics) {
    return (
      <div className="card">
        <div className="alert alert-error">
          <AlertCircle size={17} />
          <span>{error || 'Analytics unavailable.'}</span>
        </div>
      </div>
    );
  }

  const roundComparison = [
    { label: 'Aptitude Round', score: analytics.average_aptitude },
    { label: 'Technical & Coding', score: analytics.average_technical },
    { label: 'AI Mock Interview', score: analytics.average_interview },
  ];

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <span className="pill">
            <BarChart3 size={14} /> Performance Insights
          </span>
          <h1>Progress Analytics</h1>
          <p className="dashboard-sub">
            Aggregated scores, topic accuracy, strengths, and drive reports across all your
            attempts.
          </p>
        </div>
        <Link to="/leaderboard" className="btn btn-secondary">
          <Trophy size={16} /> View Leaderboard
        </Link>
      </div>

      <div className="dash-kpi-grid">
        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Total Drives</span>
          </div>
          <strong>{analytics.total_drives}</strong>
          <span className="dash-kpi-sub">Placement simulations started</span>
        </div>

        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Drives Cleared</span>
          </div>
          <strong>{analytics.selected_drives}</strong>
          <span className="dash-kpi-sub">All 3 rounds passed</span>
        </div>

        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Overall Average</span>
          </div>
          <strong>{analytics.overall_average !== null ? `${analytics.overall_average}%` : '—'}</strong>
          <span className="dash-kpi-sub">Across scored rounds</span>
        </div>

        <div className="dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Topics Evaluated</span>
          </div>
          <strong>{analytics.category_accuracy.length}</strong>
          <span className="dash-kpi-sub">Unique skill categories</span>
        </div>
      </div>

      <div className="dash-grid-2">
        <section className="card">
          <div className="widget-title-row">
            <h2>Round-by-Round Average</h2>
          </div>
          <div className="breakdown-list">
            {roundComparison.map((r) => (
              <div key={r.label} className="breakdown-item">
                <div className="feedback-top">
                  <strong>{r.label}</strong>
                  <span className="mode-badge">
                    {r.score !== null ? `${r.score}%` : 'No attempts yet'}
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${r.score ?? 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="widget-title-row">
            <h2>Topic Accuracy</h2>
          </div>
          {analytics.category_accuracy.length === 0 ? (
            <p className="dashboard-sub">
              Submit an Aptitude or Technical assessment to unlock topic-by-topic accuracy charts.
            </p>
          ) : (
            <div className="breakdown-list">
              {analytics.category_accuracy.slice(0, 6).map((cat) => (
                <div key={cat.category} className="breakdown-item">
                  <div className="feedback-top">
                    <strong>{cat.category}</strong>
                    <span
                      className={`round-badge ${cat.accuracy_percent >= 70 ? 'passed' : 'failed'}`}
                    >
                      {cat.correct}/{cat.total} ({cat.accuracy_percent}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${cat.accuracy_percent < 70 ? 'bad' : ''}`}
                      style={{ width: `${cat.accuracy_percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {(analytics.strengths.length > 0 || analytics.improvements.length > 0) && (
        <div className="report-two-col" style={{ marginBottom: '1.25rem' }}>
          <div className="card">
            <h3 className="report-heading">
              <CheckCircle2 size={18} color="#34d399" /> Verified Strengths
            </h3>
            <ul className="analytics-list">
              {analytics.strengths.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 className="report-heading">
              <Lightbulb size={18} color="#f59e0b" /> Focus Areas
            </h3>
            <ul className="analytics-list">
              {analytics.improvements.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <section className="card" style={{ overflowX: 'auto' }}>
        <div className="widget-title-row">
          <h2>Drive History &amp; Detailed Reports</h2>
        </div>
        {analytics.drives.length === 0 ? (
          <p className="dashboard-sub">
            No placement drives started yet. Visit{' '}
            <Link to="/student/companies" style={{ color: '#818cf8' }}>
              Target Companies
            </Link>{' '}
            to begin!
          </p>
        ) : (
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Aptitude</th>
                <th>Technical</th>
                <th>Interview</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {analytics.drives.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong>{d.company_name}</strong>
                    <div className="table-sub">{d.role_title}</div>
                  </td>
                  <td>{d.scores.aptitude !== null ? `${d.scores.aptitude}%` : '—'}</td>
                  <td>{d.scores.technical !== null ? `${d.scores.technical}%` : '—'}</td>
                  <td>{d.scores.interview !== null ? `${d.scores.interview}%` : '—'}</td>
                  <td>
                    <span className={`drive-status ${d.status}`}>{d.status.replace('_', ' ')}</span>
                  </td>
                  <td>
                    <Link to={`/drive/${d.id}/results`} className="btn btn-secondary btn-sm">
                      Full Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
