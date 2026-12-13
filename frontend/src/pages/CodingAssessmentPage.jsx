import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Code2,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import {
  EmptyState,
  ErrorAlert,
  LoadingSpinner,
  StatusBadge,
} from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

const LANGUAGES = [
  { id: 'python', label: 'Python (Live Test Sandbox)' },
  { id: 'javascript', label: 'JavaScript (Structural Check)' },
  { id: 'java', label: 'Java (Structural Check)' },
  { id: 'cpp', label: 'C++ (Structural Check)' },
  { id: 'pseudocode', label: 'Pseudocode / Approach' },
];

const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced'];

function formatClock(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function CodingAssessmentPage() {
  const [searchParams] = useSearchParams();
  const initialCompanyId = searchParams.get('companyId') || '';
  const initialProblemId = searchParams.get('problemId') || '';

  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompanyId);
  const [difficulty, setDifficulty] = useState('All');
  const [problemsData, setProblemsData] = useState(null);
  const [selectedProblem, setSelectedProblem] = useState(null);

  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState(null);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/companies'), apiRequest('/api/coding/history')])
      .then(([compRes, histRes]) => {
        if (!active) return;
        setCompanies(compRes.companies || []);
        setHistory(histRes.attempts || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load coding catalog.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (selectedCompanyId) params.set('company_id', selectedCompanyId);
    if (difficulty !== 'All') params.set('difficulty', difficulty);
    apiRequest(`/api/coding/problems?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProblemsData(res);
        const list = res.problems || [];
        const preferred =
          (initialProblemId && list.find((p) => p.id === initialProblemId)) || list[0] || null;
        setSelectedProblem(preferred);
        setCode(preferred?.starter_code || '# Write solve(...) in Python\n');
        setEvalResult(null);
        setElapsedSeconds(0);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load coding problems.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCompanyId, difficulty, initialProblemId]);

  const activeProblemId = selectedProblem?.id;
  // Simple coding timer
  useEffect(() => {
    if (!activeProblemId) return undefined;
    const id = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [activeProblemId]);

  const handleSelectProblem = (prob) => {
    setSelectedProblem(prob);
    setCode(
      language === 'python'
        ? prob.starter_code || 'def solve(*args):\n    pass\n'
        : `// Write your ${language.toUpperCase()} approach for ${prob.title}\n`
    );
    setEvalResult(null);
    setElapsedSeconds(0);
  };

  const handleSubmit = async () => {
    if (!selectedProblem || submitting) return;
    try {
      setSubmitting(true);
      setError('');
      const res = await apiRequest('/api/coding/submit', {
        method: 'POST',
        body: JSON.stringify({
          problem_id: selectedProblem.id,
          company_id: selectedCompanyId || null,
          language,
          code,
          time_taken_seconds: elapsedSeconds,
        }),
      });
      setEvalResult(res.attempt);
      const histRes = await apiRequest('/api/coding/history');
      setHistory(histRes.attempts || []);
    } catch (err) {
      setError(err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Coding Practice & Assessment Lab"
      breadcrumb="Coding Assessment"
      subtitle="Solve Beginner, Intermediate, and Advanced coding problems with live Python test-case evaluation"
    >
      <div className="space-y-6">
        <ErrorAlert message={error} />

        {/* Filter Bar */}
        <section className="navy-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {selectedCompanyId && (
              <Link
                to={`/companies/${encodeURIComponent(selectedCompanyId)}?tab=coding`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Company Hub
              </Link>
            )}
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Companies (General Coding Track)</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.industry})
                </option>
              ))}
            </select>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  Difficulty: {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span>{(problemsData?.problems || []).length} problems available</span>
            {selectedProblem && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 font-bold text-sky-300 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {formatClock(elapsedSeconds)}
              </span>
            )}
          </div>
        </section>

        {loading ? (
          <LoadingSpinner label="Loading coding problems..." />
        ) : problemsData && !problemsData.coding_available ? (
          <EmptyState
            icon={Code2}
            title={`${problemsData.company_name}: Non-Coding Domain Track`}
            description={
              problemsData.coding_note ||
              'This company track focuses on analytical, quantitative, domain, and behavioral assessments instead of algorithmic coding.'
            }
            action={
              <button
                type="button"
                onClick={() => setSelectedCompanyId('')}
                className="blue-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                Switch to General Coding Bank
              </button>
            }
          />
        ) : !selectedProblem ? (
          <EmptyState
            icon={Code2}
            title="No coding problems match your filter"
            description="Try selecting All difficulties or switching company track."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Problem List */}
            <aside className="lg:col-span-4 navy-card rounded-2xl p-4 space-y-2.5 max-h-[720px] overflow-y-auto">
              <div className="px-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                Coding Problems ({problemsData?.problems?.length || 0})
              </div>
              {(problemsData?.problems || []).map((prob) => {
                const isSel = selectedProblem.id === prob.id;
                const solved = history.some(
                  (h) => h.problem_id === prob.id && h.score_percentage === 100
                );
                return (
                  <button
                    key={prob.id}
                    type="button"
                    onClick={() => handleSelectProblem(prob)}
                    className={`w-full text-left rounded-xl border p-3 transition ${
                      isSel
                        ? 'border-blue-500 bg-blue-600/20'
                        : 'border-slate-800 bg-[#080f22] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{prob.title}</span>
                      {solved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                      <span>{prob.category}</span>
                      <StatusBadge
                        label={prob.difficulty}
                        variant={
                          prob.difficulty === 'Advanced'
                            ? 'rose'
                            : prob.difficulty === 'Intermediate'
                            ? 'amber'
                            : 'emerald'
                        }
                      />
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Problem Statement + Editor + Evaluation */}
            <div className="lg:col-span-8 space-y-5">
              <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <StatusBadge label={selectedProblem.difficulty} variant="cyan" />
                      <StatusBadge label={selectedProblem.topic} variant="slate" />
                      <span className="text-xs text-slate-400">{selectedProblem.marks} marks</span>
                    </div>
                    <h2 className="text-xl font-bold text-white">{selectedProblem.title}</h2>
                  </div>
                </div>

                <p className="text-sm text-slate-200 leading-relaxed">{selectedProblem.problem_statement}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3">
                    <div className="font-bold text-sky-300 mb-1">Input / Signature</div>
                    <code className="text-slate-200 break-all">{selectedProblem.input_format}</code>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3">
                    <div className="font-bold text-sky-300 mb-1">Output & Constraints</div>
                    <div className="text-slate-200">{selectedProblem.output_format}</div>
                    <div className="text-slate-400 mt-1">{selectedProblem.constraints}</div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="font-bold text-slate-300">Sample Input & Output</div>
                  {(selectedProblem.sample_inputs || []).map((sin, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-800 bg-[#050b18] p-3 font-mono text-slate-200"
                    >
                      <div>
                        <span className="text-slate-400">Input: </span>
                        {sin}
                      </div>
                      <div className="text-emerald-300 mt-0.5">
                        <span className="text-slate-400">Output: </span>
                        {(selectedProblem.sample_outputs || [])[i]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Code Editor */}
              <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Terminal className="h-4 w-4 text-sky-400" />
                    Solution Editor
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="rounded-xl border border-slate-700 bg-[#080f22] px-3 py-1.5 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setCode(selectedProblem.starter_code || '')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  </div>
                </div>

                <textarea
                  rows={11}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  className="w-full rounded-xl border border-slate-700/90 bg-[#040914] p-4 font-mono text-xs sm:text-sm text-sky-100 focus:border-blue-500 focus:outline-none leading-relaxed"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-400">
                    Python executes against all hidden test cases; other languages perform structural checks.
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {submitting ? 'Running Test Cases...' : 'Run & Submit Solution'}
                  </button>
                </div>
              </div>

              {/* Evaluation Output */}
              {evalResult && (
                <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {evalResult.score_percentage === 100 ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-amber-400" />
                      )}
                      <h3 className="text-base font-bold text-white">
                        Test Results: {evalResult.passed_cases}/{evalResult.total_cases} Passed ({evalResult.score_percentage}%)
                      </h3>
                    </div>
                    <StatusBadge
                      label={evalResult.evaluation_mode === 'python_sandbox' ? 'Live Sandbox Executed' : 'Structural Check'}
                      variant={evalResult.evaluation_mode === 'python_sandbox' ? 'emerald' : 'amber'}
                    />
                  </div>

                  {evalResult.compile_error && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 font-mono text-xs text-rose-200">
                      {evalResult.compile_error}
                    </div>
                  )}

                  {evalResult.evaluation_note && (
                    <p className="text-xs text-amber-200">{evalResult.evaluation_note}</p>
                  )}

                  <div className="space-y-2">
                    {(evalResult.test_results || []).map((tc) => (
                      <div
                        key={tc.case_number}
                        className={`rounded-xl border p-3 text-xs font-mono ${
                          tc.passed
                            ? 'border-emerald-500/35 bg-emerald-500/5 text-emerald-200'
                            : 'border-rose-500/35 bg-rose-500/5 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold mb-1">
                          <span>Test Case #{tc.case_number}</span>
                          <span className="inline-flex items-center gap-1">
                            {tc.passed ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> PASSED
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5 text-rose-400" /> FAILED
                              </>
                            )}
                          </span>
                        </div>
                        <div className="text-slate-300">Input: {tc.input}</div>
                        <div className="text-slate-300">Expected: {tc.expected}</div>
                        <div className="text-slate-200">Actual: {tc.actual}</div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-blue-500/25 bg-[#080f22] p-4 space-y-2 text-xs">
                    <div className="font-bold text-sky-300 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Expected Approach & Complexity
                    </div>
                    <p className="text-slate-200">{evalResult.expected_approach}</p>
                    <p className="text-slate-300">{evalResult.solution_explanation}</p>
                    <div className="flex flex-wrap gap-3 pt-1 text-slate-300 font-semibold">
                      <span>Time Complexity: {evalResult.time_complexity}</span>
                      <span>Space Complexity: {evalResult.space_complexity}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
