import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Send,
  XCircle,
} from 'lucide-react';
import { assessmentsApi } from '../api/client';
import CountdownTimer from '../components/CountdownTimer';
import RoundProgressReport from '../components/RoundProgressReport';

export default function AptitudeTestPage() {
  const { driveId } = useParams();
  const navigate = useNavigate();

  const [testData, setTestData] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    assessmentsApi
      .getAptitude(driveId)
      .then((data) => {
        if (active) setTestData(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load Aptitude round.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [driveId]);

  const handleSubmit = useCallback(async () => {
    if (submitting || result) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await assessmentsApi.submitAptitude(driveId, answers);
      setResult(response);
    } catch (err) {
      setError(err.message || 'Failed to submit Aptitude assessment.');
    } finally {
      setSubmitting(false);
    }
  }, [answers, driveId, result, submitting]);

  if (loading) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">Loading Aptitude Assessment...</div>
      </div>
    );
  }

  if (error && !testData) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">
          <div className="alert alert-error">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/student')}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="container">
        <div className="card result-hero">
          <div className={`result-icon ${result.passed ? 'passed' : 'failed'}`}>
            {result.passed ? <CheckCircle2 size={32} /> : <XCircle size={32} />}
          </div>
          <h1>{result.passed ? 'Round 1 Cleared!' : 'Round 1 Not Cleared'}</h1>
          <p className="dashboard-sub">{result.summary}</p>

          <div className="result-stats">
            <div className="stat-box">
              <span>Your Score</span>
              <strong>{result.score_percent}%</strong>
            </div>
            <div className="stat-box">
              <span>Company Cutoff</span>
              <strong>{result.cutoff}%</strong>
            </div>
            <div className="stat-box">
              <span>Next Stage</span>
              <strong>{result.passed ? 'Technical & Coding' : 'Eliminated'}</strong>
            </div>
          </div>

          <div className="result-actions">
            {result.passed && (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => navigate(`/drive/${driveId}/technical`)}
              >
                Proceed to Round 2: Technical &amp; Coding <ArrowRight size={17} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => navigate('/student')}
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        <RoundProgressReport
          categoryBreakdown={result.category_breakdown}
          mistakesSummary={result.mistakes_summary}
          improvementSuggestions={result.improvement_suggestions}
        />

        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>
            Detailed Question Review ({result.mcq_feedback.filter((f) => f.is_correct).length}/
            {result.mcq_feedback.length} Correct)
          </h2>
          <div className="feedback-list">
            {result.mcq_feedback.map((item, idx) => {
              const selectedText =
                item.selected_index !== null && item.selected_index !== undefined
                  ? item.options[item.selected_index]
                  : 'Not answered';
              const correctText = item.options[item.correct_index];

              return (
                <div
                  key={item.question_id}
                  className={`feedback-item ${item.is_correct ? 'ok' : 'bad'}`}
                >
                  <div className="feedback-top">
                    <strong>
                      Q{idx + 1} ({item.category}). {item.prompt}
                    </strong>
                    <span className={`round-badge ${item.is_correct ? 'passed' : 'failed'}`}>
                      {item.is_correct ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  {!item.is_correct && (
                    <p className="feedback-exp">
                      <strong>Your answer:</strong> {selectedText} •{' '}
                      <strong>Correct answer:</strong> {correctText}
                    </p>
                  )}
                  <p className="feedback-exp">{item.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const questions = testData.questions;
  const activeQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="container">
      <div className="card test-topbar">
        <div>
          <span className="stepper-num">Round 1 — {testData.drive.company_name}</span>
          <h1>Aptitude Assessment ({questions.length} Questions)</h1>
          <p className="dashboard-sub">
            Cutoff required: <strong>{testData.drive.cutoffs.aptitude}%</strong> • Answered{' '}
            <strong>
              {answeredCount}/{questions.length}
            </strong>
          </p>
        </div>
        <div className="topbar-actions">
          <CountdownTimer
            durationMinutes={testData.duration_minutes}
            onExpire={handleSubmit}
            stopped={Boolean(result)}
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={handleSubmit}
          >
            <Send size={16} />
            {submitting ? 'Grading...' : 'Submit Round 1'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="test-layout">
        <aside className="card palette-card">
          <h3>
            Questions ({answeredCount}/{questions.length})
          </h3>
          <div className="palette-grid aptitude-palette">
            {questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`palette-btn ${isCurrent ? 'current' : ''} ${
                    isAnswered ? 'answered' : ''
                  }`}
                  onClick={() => setCurrentIndex(idx)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>

        <section className="card question-card">
          <div className="question-meta">
            <span className="mode-badge">{activeQuestion.category}</span>
            <span className={`diff-badge ${activeQuestion.difficulty.toLowerCase()}`}>
              {activeQuestion.difficulty}
            </span>
          </div>

          <h2 className="question-prompt">
            Question {currentIndex + 1} of {questions.length}: {activeQuestion.prompt}
          </h2>

          <div className="options-list">
            {activeQuestion.options.map((optionText, optIdx) => {
              const selected = answers[activeQuestion.id] === optIdx;
              return (
                <button
                  key={optIdx}
                  type="button"
                  className={`option-card ${selected ? 'selected' : ''}`}
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [activeQuestion.id]: optIdx }))
                  }
                >
                  <span className="option-letter">{String.fromCharCode(65 + optIdx)}</span>
                  <span>{optionText}</span>
                </button>
              );
            })}
          </div>

          <div className="question-nav">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => i - 1)}
            >
              <ArrowLeft size={16} /> Previous
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIndex === questions.length - 1}
              onClick={() => setCurrentIndex((i) => i + 1)}
            >
              Next <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
