import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Lightbulb,
  Trophy,
  XCircle,
} from 'lucide-react';
import { analyticsApi } from '../api/client';

export default function ResultsPage() {
  const { driveId } = useParams();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    analyticsApi
      .getDriveAnalytics(driveId)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load drive analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [driveId]);

  if (loading) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">Generating Performance Analytics...</div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">
          <div className="alert alert-error">
            <AlertCircle size={17} />
            <span>{error || 'Report not found.'}</span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/student')}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const { drive } = report;
  const isSelected = drive.status === 'selected';

  return (
    <div className="container">
      <div className="card result-hero">
        <div className={`result-icon ${isSelected ? 'passed' : 'failed'}`}>
          {isSelected ? <Award size={32} /> : <XCircle size={32} />}
        </div>
        <span className="pill" style={{ marginBottom: '0.6rem' }}>
          {report.readiness_band}
        </span>
        <h1>
          {drive.company_name} — {isSelected ? 'Placement Offer Simulated!' : drive.status.toUpperCase()}
        </h1>
        <p className="dashboard-sub">{drive.role_title}</p>

        <div className="result-stats">
          <div className="stat-box">
            <span>Overall Score</span>
            <strong>{report.overall_score}%</strong>
          </div>
          <div className="stat-box">
            <span>Drive Outcome</span>
            <strong style={{ textTransform: 'capitalize' }}>{drive.status.replace('_', ' ')}</strong>
          </div>
          <div className="stat-box">
            <span>Readiness Band</span>
            <strong>{report.readiness_band}</strong>
          </div>
        </div>

        <div className="result-actions">
          <Link to="/leaderboard" className="btn btn-primary">
            <Trophy size={16} /> View Leaderboard
          </Link>
          <Link to="/student" className="btn btn-secondary">
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Round-by-Round Breakdown</h2>
        <div className="breakdown-list">
          {report.rounds.map((round) => {
            const pct = round.score ?? 0;
            return (
              <div key={round.round_name} className="breakdown-item">
                <div className="feedback-top">
                  <strong>{round.label}</strong>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span className="mode-badge">Cutoff: {round.cutoff}%</span>
                    <span className={`round-badge ${round.status === 'passed' ? 'passed' : round.status === 'failed' ? 'failed' : 'locked'}`}>
                      {round.score !== null ? `${round.score}%` : round.status}
                    </span>
                  </div>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${round.status === 'failed' ? 'bad' : ''}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <p className="feedback-exp">{round.feedback}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="analytics-grid">
        <div className="card">
          <h3 className="analytics-heading">
            <CheckCircle2 size={18} color="#34d399" /> Key Strengths
          </h3>
          <ul className="analytics-list">
            {report.strengths.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3 className="analytics-heading">
            <AlertCircle size={18} color="#f59e0b" /> Areas to Improve
          </h3>
          <ul className="analytics-list">
            {report.weaknesses.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3 className="analytics-heading">
            <Lightbulb size={18} color="#a5b4fc" /> Recommendations
          </h3>
          <ul className="analytics-list">
            {report.recommendations.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {report.interview_turns.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>AI Interview Transcript &amp; Review</h2>
          <div className="feedback-list">
            {report.interview_turns.map((turn, idx) => (
              <div key={turn.question_id} className="feedback-item ok">
                <div className="feedback-top">
                  <strong>
                    Q{idx + 1}. {turn.topic}
                  </strong>
                  <span className="round-badge passed">{turn.score}%</span>
                </div>
                <p className="feedback-exp">
                  <strong>Prompt:</strong> {turn.question_prompt}
                </p>
                <p className="feedback-exp">
                  <strong>Your Answer:</strong> {turn.answer_text}
                </p>
                <p className="feedback-exp">
                  <strong>Feedback:</strong> {turn.feedback}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
