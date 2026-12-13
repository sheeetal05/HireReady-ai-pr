import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Flag,
  History,
  Mic,
  Play,
  RotateCcw,
  XCircle,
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
  LoadingSpinner,
  ProgressBar,
  StatusBadge,
} from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

function formatClock(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TechnicalTestPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const attemptParam = searchParams.get('attemptId');
  const companyParam = searchParams.get('companyId') || '';
  const roleParam = searchParams.get('role') || '';
  const difficultyParam = searchParams.get('difficulty') || 'All';

  const [mode, setMode] = useState('lobby'); // 'lobby' | 'testing' | 'result'
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(companyParam);
  const [selectedDifficulty, setSelectedDifficulty] = useState(difficultyParam);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active test state
  const [testMeta, setTestMeta] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [markedMap, setMarkedMap] = useState({});
  const [visitedMap, setVisitedMap] = useState({ 0: true });
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [totalDuration, setTotalDuration] = useState(30 * 60);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [resultAttempt, setResultAttempt] = useState(null);
  const [reviewFilter, setReviewFilter] = useState('all');

  const refreshHistory = useCallback(async () => {
    try {
      const data = await apiRequest('/api/technical/history');
      setHistory(data.attempts || []);
    } catch {
      // handled in UI
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/technical/history'), apiRequest('/api/companies')])
      .then(([histData, compData]) => {
        if (!active) return;
        setHistory(histData.attempts || []);
        setCompanies(compData.companies || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load technical assessment.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!attemptParam) return undefined;
    let active = true;
    apiRequest(`/api/technical/attempts/${attemptParam}`)
      .then((data) => {
        if (active) {
          setResultAttempt(data.attempt);
          setMode('result');
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load technical attempt details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attemptParam]);

  const loadAttemptResult = async (attemptId) => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest(`/api/technical/attempts/${attemptId}`);
      setResultAttempt(data.attempt);
      setMode('result');
    } catch (err) {
      setError(err.message || 'Failed to load technical attempt details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitTest = useCallback(async () => {
    if (submitting || !questions.length) return;
    try {
      setSubmitting(true);
      setShowConfirmModal(false);
      const timeTaken = Math.max(1, totalDuration - secondsLeft);
      const res = await apiRequest('/api/technical/submit', {
        method: 'POST',
        body: JSON.stringify({
          title: testMeta?.title || 'Round 2: Technical Assessment',
          company_id: testMeta?.company_id || selectedCompanyId || null,
          company_name: testMeta?.company_name || 'General SDE Track',
          time_taken_seconds: timeTaken,
          answers: questions.map((q) => ({
            question_id: q.id,
            selected_index: answersMap[q.id] ?? null,
            marked_for_review: Boolean(markedMap[q.id]),
          })),
        }),
      });
      setResultAttempt(res.attempt);
      setMode('result');
      const nextParams = { attemptId: res.attempt.id };
      if (selectedCompanyId) nextParams.companyId = selectedCompanyId;
      if (roleParam) nextParams.role = roleParam;
      setSearchParams(nextParams);
      refreshHistory();
    } catch (err) {
      setError(err.message || 'Could not submit technical assessment.');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, questions, totalDuration, secondsLeft, testMeta, selectedCompanyId, roleParam, answersMap, markedMap, setSearchParams, refreshHistory]);

  useEffect(() => {
    if (mode !== 'testing') return undefined;
    if (secondsLeft <= 0) {
      const timeoutId = setTimeout(() => {
        handleSubmitTest();
      }, 0);
      return () => clearTimeout(timeoutId);
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, secondsLeft, handleSubmitTest]);

  const startTechnicalTest = async () => {
    try {
      setLoading(true);
      setError('');
      const tParams = new URLSearchParams();
      tParams.set('count', '20');
      if (selectedCompanyId) tParams.set('company_id', selectedCompanyId);
      if (selectedDifficulty && selectedDifficulty !== 'All') tParams.set('difficulty', selectedDifficulty);
      if (roleParam) tParams.set('role', roleParam);
      const data = await apiRequest(`/api/technical/questions?${tParams.toString()}`);
      setTestMeta({
        test_id: data.test_id,
        title: data.title,
        company_id: data.company_id || selectedCompanyId || null,
        company_name: data.company_name,
      });
      setQuestions(data.questions || []);
      setCurrentIdx(0);
      setAnswersMap({});
      setMarkedMap({});
      setVisitedMap({ 0: true });
      setSecondsLeft(data.duration_seconds || 1800);
      setTotalDuration(data.duration_seconds || 1800);
      setSearchParams({});
      setMode('testing');
    } catch (err) {
      setError(err.message || 'Unable to start Round 2 Technical Assessment.');
    } finally {
      setLoading(false);
    }
  };

  const goToQuestion = (idx) => {
    setCurrentIdx(idx);
    setVisitedMap((prev) => ({ ...prev, [idx]: true }));
  };

  const currentQuestion = questions[currentIdx];

  const statsCounts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    questions.forEach((q) => {
      if (answersMap[q.id] !== undefined && answersMap[q.id] !== null) answered += 1;
      if (markedMap[q.id]) marked += 1;
    });
    return {
      answered,
      unanswered: questions.length - answered,
      marked,
    };
  }, [questions, answersMap, markedMap]);

  const filteredReviewAnswers = useMemo(() => {
    if (!resultAttempt?.answers) return [];
    return resultAttempt.answers.filter((a) => {
      if (reviewFilter === 'correct') return a.is_correct;
      if (reviewFilter === 'incorrect') return a.selected_index !== null && !a.is_correct;
      if (reviewFilter === 'unanswered') return a.selected_index === null;
      return true;
    });
  }, [resultAttempt, reviewFilter]);

  return (
    <AppShell
      title="Round 2: Technical Assessment"
      breadcrumb="Technical Assessment"
      subtitle="Core CS, DSA, SQL/DBMS, OS & System Design evaluation before Round 3 AI Voice Interview"
    >
      <div className="space-y-6">
        <ErrorAlert message={error} />

        {loading ? (
          <LoadingSpinner label="Preparing Round 2 Technical Assessment..." />
        ) : mode === 'lobby' ? (
          <div className="space-y-6">
            <section className="navy-card rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label="Round 2 of 3" variant="blue" />
                  <StatusBadge label="20 Technical Questions • 30 Minutes" variant="cyan" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Technical & Core CS Simulation
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Evaluate your mastery of Data Structures & Algorithms, DBMS & SQL, Operating Systems & Networks, and OOP & System Design. Your score updates your dashboard Technical Preparation metric and prepares you for Round 3: AI Voice Interview.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                  {['DSA & Algorithms (5)', 'DBMS & SQL (5)', 'OS & Networks (5)', 'OOP & Design (5)'].map((s) => (
                    <div key={s} className="rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2 font-semibold text-slate-200">
                      {s}
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-full lg:w-72 shrink-0 space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Company Track (Optional)
                  </label>
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2.5 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">General SDE Technical Track</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Difficulty Filter
                  </label>
                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                  >
                    {['All', 'Easy', 'Medium', 'Hard'].map((d) => (
                      <option key={d} value={d}>
                        Difficulty: {d}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={startTechnicalTest}
                  className="blue-gradient-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4" />
                  Start Round 2 Technical
                </button>
              </div>
            </section>

            {/* History */}
            <section className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <History className="h-4 w-4 text-sky-400" />
                  Previous Technical Assessments
                </h3>
                <span className="text-xs text-slate-400">{history.length} total attempts</span>
              </div>

              {history.length === 0 ? (
                <EmptyState
                  icon={Code2}
                  title="No technical assessments completed yet"
                  description="Start Round 2 Technical above to benchmark your DSA, SQL, OS, and System Design readiness."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {history.map((att) => (
                    <div
                      key={att.id}
                      className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 flex items-center justify-between gap-4 hover:border-blue-500/35 transition"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-bold text-white truncate">{att.title}</div>
                        <div className="text-xs text-slate-400">
                          Score: <span className="text-sky-300 font-semibold">{att.score_percentage}%</span> ({att.correct_count}/{att.total_questions}) • {formatClock(att.time_taken_seconds)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchParams({ attemptId: att.id });
                          loadAttemptResult(att.id);
                        }}
                        className="shrink-0 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-blue-500/20 transition"
                      >
                        View Result
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : mode === 'testing' && currentQuestion ? (
          <div className="space-y-5">
            {/* Timer & Top Progress */}
            <div className="navy-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-[200px] flex-1">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold">
                    Technical Question {currentIdx + 1} of {questions.length}
                  </span>
                  <span>{statsCounts.answered} answered • {statsCounts.marked} marked</span>
                </div>
                <ProgressBar value={(statsCounts.answered / questions.length) * 100} height="h-2" />
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold tabular-nums ${
                    secondsLeft < 300
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : 'border-blue-500/35 bg-blue-950/60 text-sky-300'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {formatClock(secondsLeft)}
                </div>

                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="blue-gradient-btn rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  Submit Round 2
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Question Card */}
              <div className="lg:col-span-8 navy-card rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge label={currentQuestion.category} variant="blue" />
                      <StatusBadge
                        label={currentQuestion.difficulty}
                        variant={
                          currentQuestion.difficulty === 'Hard'
                            ? 'rose'
                            : currentQuestion.difficulty === 'Medium'
                            ? 'amber'
                            : 'emerald'
                        }
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setMarkedMap((prev) => ({
                          ...prev,
                          [currentQuestion.id]: !prev[currentQuestion.id],
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        markedMap[currentQuestion.id]
                          ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                          : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-amber-400/40'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      {markedMap[currentQuestion.id] ? 'Marked for Review' : 'Mark for Review'}
                    </button>
                  </div>

                  <h3 className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                    {currentIdx + 1}. {currentQuestion.question}
                  </h3>

                  {currentQuestion.code_snippet && (
                    <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#050914] p-4 text-xs font-mono text-sky-200 leading-relaxed">
                      <code>{currentQuestion.code_snippet}</code>
                    </pre>
                  )}

                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt, optIdx) => {
                      const isSelected = answersMap[currentQuestion.id] === optIdx;
                      const letter = String.fromCharCode(65 + optIdx);
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswersMap((prev) => ({
                              ...prev,
                              [currentQuestion.id]: optIdx,
                            }))
                          }
                          className={`flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left text-sm transition ${
                            isSelected
                              ? 'border-sky-400 bg-blue-600/20 text-white shadow-sm'
                              : 'border-slate-800 bg-[#080f22] text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              isSelected ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {letter}
                          </span>
                          <span className="flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => goToQuestion(currentIdx - 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setAnswersMap((prev) => {
                        const copy = { ...prev };
                        delete copy[currentQuestion.id];
                        return copy;
                      })
                    }
                    className="text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Clear Selection
                  </button>

                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToQuestion(currentIdx + 1)}
                      className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      Review & Submit
                    </button>
                  )}
                </div>
              </div>

              {/* Palette */}
              <div className="lg:col-span-4 navy-card rounded-2xl p-5 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-white">Technical Question Palette</h4>
                  <p className="text-xs text-slate-400 mt-0.5">20 technical questions across 4 domains</p>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const isCurrent = idx === currentIdx;
                    const isAnswered = answersMap[q.id] !== undefined && answersMap[q.id] !== null;
                    const isMarked = Boolean(markedMap[q.id]);
                    const isVisited = Boolean(visitedMap[idx]);

                    let cls = 'border-slate-700/80 bg-slate-900/60 text-slate-400';
                    if (isAnswered && isMarked) {
                      cls = 'border-indigo-400 bg-indigo-500/25 text-indigo-200';
                    } else if (isMarked) {
                      cls = 'border-amber-400/70 bg-amber-500/20 text-amber-200';
                    } else if (isAnswered) {
                      cls = 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200';
                    } else if (isVisited) {
                      cls = 'border-slate-600 bg-slate-800/80 text-slate-200';
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => goToQuestion(idx)}
                        className={`h-9 rounded-lg border text-xs font-bold transition ${cls} ${
                          isCurrent ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-[#0b1224]' : ''
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-800 grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-emerald-500/40 border border-emerald-500" />
                    Answered ({statsCounts.answered})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-amber-500/30 border border-amber-400" />
                    Marked ({statsCounts.marked})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-slate-800 border border-slate-600" />
                    Unanswered ({statsCounts.unanswered})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded ring-2 ring-sky-400" />
                    Current
                  </div>
                </div>
              </div>
            </div>

            {/* Confirm Modal */}
            {showConfirmModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                <div className="w-full max-w-md navy-card rounded-3xl p-6 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">Submit Round 2 Technical?</h3>
                      <p className="text-xs text-slate-400">Your technical score will be saved and unlock your Round 3 summary.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-[#080f22] border border-slate-800 p-3">
                      <div className="text-lg font-bold text-emerald-400">{statsCounts.answered}</div>
                      <div className="text-[11px] text-slate-400">Answered</div>
                    </div>
                    <div className="rounded-xl bg-[#080f22] border border-slate-800 p-3">
                      <div className="text-lg font-bold text-slate-300">{statsCounts.unanswered}</div>
                      <div className="text-[11px] text-slate-400">Unanswered</div>
                    </div>
                    <div className="rounded-xl bg-[#080f22] border border-slate-800 p-3">
                      <div className="text-lg font-bold text-amber-300">{statsCounts.marked}</div>
                      <div className="text-[11px] text-slate-400">Marked</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(false)}
                      className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                    >
                      Continue Test
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitTest}
                      className="blue-gradient-btn rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                    >
                      {submitting ? 'Submitting...' : 'Confirm & Submit'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Result Dashboard */
          resultAttempt && (
            <div className="space-y-6">
              <div className="navy-card rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <StatusBadge label="Round 2 Technical Evaluated" variant="emerald" />
                  <h2 className="text-2xl font-extrabold text-white">{resultAttempt.title}</h2>
                  <p className="text-sm text-slate-300">
                    Completed in {formatClock(resultAttempt.time_taken_seconds)} • {resultAttempt.correct_count} correct out of {resultAttempt.total_questions} technical questions.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchParams({});
                      setMode('lobby');
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    Back to Technical Lobby
                  </button>
                  <button
                    type="button"
                    onClick={startTechnicalTest}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-500/35 bg-blue-500/10 px-4 py-2.5 text-xs font-bold text-sky-200 hover:bg-blue-500/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake Round 2
                  </button>
                  <Link
                    to={
                      selectedCompanyId || resultAttempt?.company_id
                        ? `/interview?companyId=${encodeURIComponent(selectedCompanyId || resultAttempt.company_id)}${
                            roleParam ? `&role=${encodeURIComponent(roleParam)}` : ''
                          }`
                        : '/interview'
                    }
                    className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    Proceed to Round 3: AI Voice Interview
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="navy-card rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Technical Score</span>
                    <Award className="h-4 w-4 text-sky-400" />
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-white">
                    {resultAttempt.score_percentage}%
                  </div>
                </div>
                <div className="navy-card rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Correct</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-emerald-400">
                    {resultAttempt.correct_count}
                  </div>
                </div>
                <div className="navy-card rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Incorrect</span>
                    <XCircle className="h-4 w-4 text-rose-400" />
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-rose-400">
                    {resultAttempt.incorrect_count}
                  </div>
                </div>
                <div className="navy-card rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Unanswered</span>
                    <Clock className="h-4 w-4 text-amber-400" />
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-amber-300">
                    {resultAttempt.unanswered_count}
                  </div>
                </div>
              </div>

              <div className="navy-card rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-bold text-white mb-4">Technical Domain Breakdown</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={resultAttempt.category_breakdown || []} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0b1224',
                          borderColor: 'rgba(56,189,248,0.35)',
                          borderRadius: '12px',
                          color: '#f8fafc',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="percentage" name="Accuracy %" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-white">Technical Answer Review</h3>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'correct', label: 'Correct' },
                      { id: 'incorrect', label: 'Incorrect' },
                      { id: 'unanswered', label: 'Unanswered' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReviewFilter(tab.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          reviewFilter === tab.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3.5">
                  {filteredReviewAnswers.map((ans, i) => (
                    <div
                      key={`${ans.question_id}-${i}`}
                      className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-400">{ans.category}</span>
                        {ans.is_correct ? (
                          <StatusBadge label="Correct" variant="emerald" />
                        ) : ans.selected_index === null ? (
                          <StatusBadge label="Unanswered" variant="amber" />
                        ) : (
                          <StatusBadge label="Incorrect" variant="rose" />
                        )}
                      </div>

                      <p className="text-sm font-semibold text-white">{ans.question}</p>

                      {ans.code_snippet && (
                        <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050914] p-3 text-xs font-mono text-sky-200">
                          <code>{ans.code_snippet}</code>
                        </pre>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {ans.options.map((opt, idx) => {
                          const isCorrectOpt = idx === ans.correct_index;
                          const isUserOpt = idx === ans.selected_index;
                          let optCls = 'border-slate-800 bg-slate-900/50 text-slate-300';
                          if (isCorrectOpt) {
                            optCls = 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200';
                          } else if (isUserOpt && !isCorrectOpt) {
                            optCls = 'border-rose-500/50 bg-rose-500/15 text-rose-200';
                          }
                          return (
                            <div key={idx} className={`rounded-xl border px-3 py-2 ${optCls}`}>
                              <span className="font-bold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                              {opt}
                              {isCorrectOpt && <span className="ml-2 text-[10px] font-bold uppercase">(Correct)</span>}
                              {isUserOpt && !isCorrectOpt && (
                                <span className="ml-2 text-[10px] font-bold uppercase">(Your Answer)</span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {ans.explanation && (
                        <div className="rounded-xl bg-blue-950/35 border border-blue-500/20 px-3.5 py-2.5 text-xs text-slate-300">
                          <span className="font-semibold text-sky-300">Explanation: </span>
                          {ans.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </AppShell>
  );
}
