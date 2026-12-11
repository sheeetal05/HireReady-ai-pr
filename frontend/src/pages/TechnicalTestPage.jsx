import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Code2,
  ListChecks,
  Play,
  Send,
  XCircle,
} from 'lucide-react';
import { assessmentsApi } from '../api/client';
import CountdownTimer from '../components/CountdownTimer';
import RoundProgressReport from '../components/RoundProgressReport';

export default function TechnicalTestPage() {
  const { driveId } = useParams();
  const navigate = useNavigate();

  const [testData, setTestData] = useState(null);
  const [section, setSection] = useState('mcqs');
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [codeMap, setCodeMap] = useState({});
  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [sampleRunOutput, setSampleRunOutput] = useState({});
  const [runningCode, setRunningCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    assessmentsApi
      .getTechnical(driveId)
      .then((data) => {
        if (!active) return;
        setTestData(data);
        const initialCode = {};
        data.coding_problems.forEach((p) => {
          initialCode[p.id] = p.starter_code;
        });
        setCodeMap(initialCode);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load Technical round.');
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
      const response = await assessmentsApi.submitTechnical(driveId, mcqAnswers, codeMap);
      setResult(response);
    } catch (err) {
      setError(err.message || 'Failed to submit Technical round.');
    } finally {
      setSubmitting(false);
    }
  }, [codeMap, driveId, mcqAnswers, result, submitting]);

  async function handleRunSample(problemId) {
    setRunningCode(true);
    setError('');
    try {
      const res = await assessmentsApi.runCode(problemId, codeMap[problemId] || '');
      setSampleRunOutput((prev) => ({ ...prev, [problemId]: res }));
    } catch (err) {
      setError(err.message || 'Unable to run sample tests.');
    } finally {
      setRunningCode(false);
    }
  }

  function handleEditorKeyDown(event, problemId) {
    if (event.key === 'Tab') {
      event.preventDefault();
      const { selectionStart, selectionEnd, value } = event.target;
      const updated = `${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`;
      setCodeMap((prev) => ({ ...prev, [problemId]: updated }));
      requestAnimationFrame(() => {
        event.target.selectionStart = event.target.selectionEnd = selectionStart + 4;
      });
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">Loading Technical &amp; Coding Round...</div>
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
          <h1>{result.passed ? 'Round 2 Cleared!' : 'Round 2 Not Cleared'}</h1>
          <p className="dashboard-sub">{result.summary}</p>

          <div className="result-stats">
            <div className="stat-box">
              <span>MCQ Score (50%)</span>
              <strong>{result.mcq_score_percent}%</strong>
            </div>
            <div className="stat-box">
              <span>Coding Score (50%)</span>
              <strong>{result.coding_score_percent}%</strong>
            </div>
            <div className="stat-box">
              <span>Combined vs Cutoff</span>
              <strong>
                {result.score_percent}% / {result.cutoff}%
              </strong>
            </div>
          </div>

          <div className="result-actions">
            {result.passed && (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => navigate(`/drive/${driveId}/interview`)}
              >
                Proceed to Round 3: AI Interview
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => navigate(`/drive/${driveId}/results`)}
            >
              View Drive Analytics
            </button>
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
          <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Coding Test-Case Results</h2>
          <div className="feedback-list">
            {result.coding_feedback.map((prob) => (
              <div
                key={prob.problem_id}
                className={`feedback-item ${prob.passed_count === prob.total_count ? 'ok' : 'bad'}`}
              >
                <div className="feedback-top">
                  <strong>{prob.title}</strong>
                  <span className="mode-badge">
                    {prob.passed_count} / {prob.total_count} Test Cases Passed ({prob.score_percent}%)
                  </span>
                </div>
                {prob.cases
                  .filter((c) => !c.passed)
                  .slice(0, 2)
                  .map((c) => (
                    <p key={c.case_number} className="feedback-exp">
                      Failed {c.is_sample ? 'Sample' : 'Hidden'} Case #{c.case_number}:{' '}
                      {c.error
                        ? c.error
                        : `Expected ${JSON.stringify(c.expected)}, Got ${JSON.stringify(c.actual)}`}
                    </p>
                  ))}
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Technical MCQ Review</h2>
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

  const mcqs = testData.mcqs;
  const problems = testData.coding_problems;
  const activeProblem = problems[activeProblemIdx];
  const activeRun = activeProblem ? sampleRunOutput[activeProblem.id] : null;

  return (
    <div className="container">
      <div className="card test-topbar">
        <div>
          <span className="stepper-num">Round 2 — {testData.drive.company_name}</span>
          <h1>Technical &amp; Coding Assessment</h1>
          <p className="dashboard-sub">
            Cutoff: <strong>{testData.drive.cutoffs.technical}%</strong> (50% Technical MCQs + 50%
            Python Coding)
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
            {submitting ? 'Evaluating...' : 'Submit Round 2'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="section-tabs">
        <button
          type="button"
          className={`role-tab ${section === 'mcqs' ? 'active' : ''}`}
          onClick={() => setSection('mcqs')}
        >
          <ListChecks size={17} /> Part A: Technical MCQs ({Object.keys(mcqAnswers).length}/
          {mcqs.length})
        </button>
        <button
          type="button"
          className={`role-tab ${section === 'coding' ? 'active' : ''}`}
          onClick={() => setSection('coding')}
        >
          <Code2 size={17} /> Part B: Coding Challenges ({problems.length})
        </button>
      </div>

      {section === 'mcqs' ? (
        <div className="tech-mcq-list">
          {mcqs.map((q, idx) => (
            <div key={q.id} className="card question-card">
              <div className="question-meta">
                <span className="mode-badge">{q.category}</span>
                <span className={`diff-badge ${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
              </div>
              <h2 className="question-prompt">
                Q{idx + 1}. {q.prompt}
              </h2>
              <div className="options-list">
                {q.options.map((opt, optIdx) => {
                  const selected = mcqAnswers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      className={`option-card ${selected ? 'selected' : ''}`}
                      onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                    >
                      <span className="option-letter">{String.fromCharCode(65 + optIdx)}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="coding-layout">
          <div className="card coding-problem-panel">
            <div className="problem-tabs">
              {problems.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  className={`filter-pill ${idx === activeProblemIdx ? 'active' : ''}`}
                  onClick={() => setActiveProblemIdx(idx)}
                >
                  {idx + 1}. {p.title}
                </button>
              ))}
            </div>

            <div className="question-meta" style={{ marginTop: '1rem' }}>
              <span className={`diff-badge ${activeProblem.difficulty.toLowerCase()}`}>
                {activeProblem.difficulty}
              </span>
              <span className="mode-badge">Python 3 • {activeProblem.function_name}()</span>
            </div>

            <h2 style={{ margin: '0.65rem 0 0.5rem' }}>{activeProblem.title}</h2>
            <p className="company-desc">{activeProblem.description}</p>

            <h3 style={{ marginTop: '1.25rem', fontSize: '0.95rem' }}>Sample Test Cases</h3>
            <div className="sample-cases">
              {activeProblem.sample_cases.map((tc, idx) => (
                <div key={idx} className="sample-case-box">
                  <div>
                    <strong>Input:</strong> <code>{JSON.stringify(tc.args)}</code>
                  </div>
                  <div>
                    <strong>Expected:</strong> <code>{JSON.stringify(tc.expected)}</code>
                  </div>
                  {tc.explanation && <div className="sample-exp">{tc.explanation}</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="card coding-editor-panel">
            <div className="editor-header">
              <span>solution.py</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={runningCode}
                onClick={() => handleRunSample(activeProblem.id)}
              >
                <Play size={14} />
                {runningCode ? 'Running...' : 'Run Sample Tests'}
              </button>
            </div>

            <textarea
              className="code-editor"
              spellCheck={false}
              value={codeMap[activeProblem.id] || ''}
              onChange={(e) =>
                setCodeMap((prev) => ({ ...prev, [activeProblem.id]: e.target.value }))
              }
              onKeyDown={(e) => handleEditorKeyDown(e, activeProblem.id)}
            />

            {activeRun && (
              <div className="run-output">
                <div className="run-summary">
                  <strong>
                    Sample Result: {activeRun.passed_count}/{activeRun.total_count} Passed
                  </strong>
                </div>
                {activeRun.cases.map((c) => (
                  <div key={c.case_number} className={`run-case ${c.passed ? 'ok' : 'bad'}`}>
                    <span>
                      Case {c.case_number}: {c.passed ? 'PASSED' : 'FAILED'}
                    </span>
                    {c.error ? (
                      <code>{c.error}</code>
                    ) : (
                      <code>
                        Expected {JSON.stringify(c.expected)}, Got {JSON.stringify(c.actual)}
                      </code>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
