import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Bot,
  CheckCircle2,
  History,
  Mic,
  MicOff,
  Play,
  Send,
  Sparkles,
  User,
  Volume2,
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

const JOB_ROLES = [
  'Software Development Engineer',
  'Full Stack Engineer',
  'Backend Engineer',
  'Frontend Developer',
  'Data Analyst',
];

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Hard'];

export default function MockInterviewPage() {
  const [searchParams] = useSearchParams();
  const initialCompanyId = searchParams.get('companyId') || '';
  const initialRole = searchParams.get('role') || 'Software Development Engineer';

  const [companies, setCompanies] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Setup state
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompanyId);
  const [jobRole, setJobRole] = useState(initialRole);
  const [difficulty, setDifficulty] = useState('Intermediate');

  // Active session state
  const [activeSession, setActiveSession] = useState(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [answerMode, setAnswerMode] = useState('text'); // 'text' | 'voice'
  const [submitting, setSubmitting] = useState(false);

  // Microphone / SpeechRecognition & Voice Auto-Speak state
  const [isRecording, setIsRecording] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const recognitionRef = useRef(null);

  const loadInitialData = useCallback(async () => {
    try {
      setError('');
      const [compData, histData] = await Promise.all([
        apiRequest('/api/companies'),
        apiRequest('/api/interviews/history'),
      ]);
      const compList = compData.companies || [];
      setCompanies(compList);
      setHistory(histData.sessions || []);
      if (!selectedCompanyId && compList.length > 0) {
        setSelectedCompanyId(compList[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load interview module.');
    } finally {
      setLoading(false);
    }
  }, [selectedCompanyId]);

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/companies'), apiRequest('/api/interviews/history')])
      .then(([compData, histData]) => {
        if (!active) return;
        const compList = compData.companies || [];
        setCompanies(compList);
        setHistory(histData.sessions || []);
        setError('');
        if (!selectedCompanyId && compList.length > 0) {
          setSelectedCompanyId(compList[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load interview module.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCompanyId]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const speakQuestion = (text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const toggleMicrophone = () => {
    if (!speechSupported) {
      setError('Microphone speech-to-text is not supported in this browser. Please type your response below.');
      return;
    }

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    setError('');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = answerText ? `${answerText.trim()} ` : '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += `${transcript} `;
        } else {
          interim += transcript;
        }
      }
      setAnswerText(`${finalTranscript}${interim}`.trim());
      setAnswerMode('voice');
    };

    recognition.onerror = (ev) => {
      setIsRecording(false);
      if (ev.error === 'not-allowed') {
        setError('Microphone access was denied. Allow mic permission or type your answer.');
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
    setAnswerMode('voice');
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedCompanyId) {
      setError('Please select a target company.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiRequest('/api/interviews/start', {
        method: 'POST',
        body: JSON.stringify({
          company_id: selectedCompanyId,
          job_role: jobRole,
          difficulty,
        }),
      });
      setActiveSession(res.session);
      setCurrentQIdx(0);
      setAnswerText('');
      setAnswerMode('text');
    } catch (err) {
      setError(err.message || 'Could not start mock interview.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendAnswer = async (e) => {
    e.preventDefault();
    if (!activeSession || submitting) return;
    if (answerText.trim().length < 5) {
      setError('Please provide a slightly more detailed answer (at least 5 characters).');
      return;
    }

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }

    try {
      setError('');
      setSubmitting(true);
      const res = await apiRequest(`/api/interviews/${activeSession.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          question_index: currentQIdx,
          answer: answerText.trim(),
          answer_mode: answerMode,
        }),
      });
      const updatedSession = res.session;
      setActiveSession(updatedSession);
      setAnswerText('');
      setAnswerMode('text');

      if (!res.is_completed && currentQIdx + 1 < (updatedSession.questions?.length || 0)) {
        setCurrentQIdx(currentQIdx + 1);
      }
      if (res.is_completed) {
        loadInitialData();
      }
    } catch (err) {
      setError(err.message || 'Could not submit interview answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishEarly = async () => {
    if (!activeSession) return;
    try {
      setSubmitting(true);
      const res = await apiRequest(`/api/interviews/${activeSession.id}/complete`, {
        method: 'POST',
      });
      setActiveSession(res.session);
      loadInitialData();
    } catch (err) {
      setError(err.message || 'Could not finalize interview.');
    } finally {
      setSubmitting(false);
    }
  };

  const questions = activeSession?.questions || [];
  const turns = activeSession?.turns || [];
  const isCompleted = activeSession?.status === 'completed';
  const currentQuestionObj = questions[currentQIdx];

  useEffect(() => {
    if (!autoSpeak || !activeSession || isCompleted || !currentQuestionObj?.question) return undefined;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const id = setTimeout(() => {
      speakQuestion(currentQuestionObj.question);
    }, 250);
    return () => {
      clearTimeout(id);
    };
  }, [autoSpeak, activeSession, isCompleted, currentQuestionObj]);

  const evaluationChartData = activeSession?.scores
    ? [
        { metric: 'Communication', score: activeSession.scores.communication },
        { metric: 'Confidence', score: activeSession.scores.confidence },
        { metric: 'Technical', score: activeSession.scores.technical_accuracy },
        { metric: 'Answer Quality', score: activeSession.scores.answer_quality },
      ]
    : [];

  return (
    <AppShell
      title="Round 3: AI Voice Interview"
      subtitle="Voice-enabled company interviewer with microphone dictation, AI read-aloud, and rubric scoring"
    >
      <div className="space-y-6">
        <ErrorAlert message={error} />

        {loading ? (
          <LoadingSpinner label="Loading AI Interview studio..." />
        ) : !activeSession ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Configure Interview */}
            <form onSubmit={handleStartInterview} className="lg:col-span-7 navy-card rounded-3xl p-6 sm:p-7 space-y-5">
              <div>
                <StatusBadge label="Round 3 of 3 • Voice & Text Enabled" variant="cyan" />
                <h2 className="text-xl sm:text-2xl font-bold text-white mt-2">
                  Configure Round 3: AI Voice Interview
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Select a target company, role, and difficulty. Our AI interviewer conducts a 5-question simulation and scores communication, confidence, technical accuracy, and answer quality.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Target Company
                  </label>
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.role} ({c.difficulty})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Job Role
                  </label>
                  <select
                    value={JOB_ROLES.includes(jobRole) ? jobRole : 'custom'}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') setJobRole(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {JOB_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                    {!JOB_ROLES.includes(jobRole) && <option value="custom">{jobRole}</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                    Interview Difficulty
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {DIFFICULTIES.map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setDifficulty(diff)}
                        className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                          difficulty === diff
                            ? 'border-sky-400 bg-blue-600/25 text-white'
                            : 'border-slate-800 bg-[#080f22] text-slate-400 hover:text-white'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="blue-gradient-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white"
              >
                <Play className="h-4 w-4" />
                {submitting ? 'Starting Interview...' : 'Start AI Interview Session'}
              </button>
            </form>

            {/* Past Interview History */}
            <div className="lg:col-span-5 navy-card rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <History className="h-4 w-4 text-sky-400" />
                Past Interview Sessions
              </h3>

              {history.length === 0 ? (
                <EmptyState
                  icon={Mic}
                  title="No interview history yet"
                  description="Start your first AI mock interview to receive detailed scores and recommendations."
                />
              ) : (
                <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
                  {history.map((sess) => (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => {
                        setActiveSession(sess);
                        setCurrentQIdx(Math.min(sess.turns?.length || 0, Math.max(0, (sess.questions?.length || 1) - 1)));
                      }}
                      className="w-full text-left rounded-2xl border border-slate-800 bg-[#080f22] p-4 hover:border-blue-500/40 transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {sess.company_name} • {sess.job_role}
                        </span>
                        <StatusBadge
                          label={sess.status === 'completed' ? `${sess.overall_score}%` : 'In Progress'}
                          variant={sess.status === 'completed' ? 'emerald' : 'amber'}
                        />
                      </div>
                      <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Difficulty: {sess.difficulty}</span>
                        <span>View Feedback →</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Active Interview Conversation OR Completed Evaluation */
          <div className="space-y-6">
            {/* Top Session Bar */}
            <div className="navy-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    {activeSession.company_name} — {activeSession.job_role}
                  </span>
                  <StatusBadge label={activeSession.difficulty} variant="cyan" />
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {turns.length} of {questions.length || turns.length} questions answered
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {!isCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !autoSpeak;
                      setAutoSpeak(next);
                      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      autoSpeak
                        ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-400'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {autoSpeak ? 'AI Voice: On' : 'AI Voice: Off'}
                  </button>
                )}
                {!isCompleted && turns.length > 0 && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleFinishEarly}
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                  >
                    Finish & View Score
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSession(null)}
                  className="rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  New Session / History
                </button>
              </div>
            </div>

            {isCompleted ? (
              /* Final Evaluation Dashboard */
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 navy-card rounded-3xl p-6 flex flex-col justify-between gap-4">
                    <div>
                      <StatusBadge label="Interview Completed" variant="emerald" />
                      <h2 className="text-2xl font-extrabold text-white mt-3">
                        Overall Interview Score
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Aggregated across communication, confidence, technical accuracy & answer quality
                      </p>
                    </div>

                    <div className="flex items-center gap-4 py-2">
                      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-cyan-400 text-2xl font-extrabold text-white shadow-xl">
                        {activeSession.overall_score}%
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-white flex items-center gap-1.5">
                          <Award className="h-4 w-4 text-sky-400" />
                          {activeSession.overall_score >= 80
                            ? 'Strong Hire Signal'
                            : activeSession.overall_score >= 60
                            ? 'Promising Contender'
                            : 'Needs Targeted Practice'}
                        </div>
                        <p className="text-xs text-slate-300">
                          {turns.length} responses evaluated for {activeSession.company_name}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-800">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        Improvement Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {(activeSession.recommendations || []).map((rec, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-200">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="lg:col-span-7 navy-card rounded-3xl p-6 space-y-5">
                    <h3 className="text-base font-bold text-white">Rubric Score Breakdown</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {evaluationChartData.map((m) => (
                        <div key={m.metric} className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-2">
                          <div className="text-xs text-slate-400">{m.metric}</div>
                          <div className="text-xl font-extrabold text-white">{m.score}%</div>
                          <ProgressBar value={m.score} height="h-1.5" />
                        </div>
                      ))}
                    </div>

                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={evaluationChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                          <XAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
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
                          <Bar dataKey="score" name="Score %" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Turn-by-turn Transcript */}
                <div className="navy-card rounded-3xl p-6 space-y-4">
                  <h3 className="text-base font-bold text-white">Interview Conversation & Question Feedback</h3>
                  <div className="space-y-4">
                    {turns.map((t, idx) => (
                      <div key={idx} className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-400">Question {idx + 1}</span>
                          <StatusBadge label={`Quality: ${t.feedback?.answer_quality || 0}%`} variant="cyan" />
                        </div>
                        <p className="text-sm font-semibold text-white">{t.question}</p>
                        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs text-slate-300">
                          <span className="font-semibold text-slate-200">Your Answer ({t.answer_mode}): </span>
                          {t.answer}
                        </div>
                        <div className="rounded-xl bg-blue-950/35 border border-blue-500/20 p-3 text-xs text-sky-100">
                          <span className="font-semibold text-sky-300">AI Interviewer Feedback: </span>
                          {t.feedback?.summary}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Conversational Interview Interface */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 navy-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5 min-h-[520px]">
                  {/* Conversation Thread */}
                  <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                    {turns.map((turn, idx) => (
                      <div key={idx} className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600/25 border border-blue-500/40 text-sky-300">
                            <Bot className="h-4 w-4" />
                          </div>
                          <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-[#080f22] p-3.5 text-sm text-slate-100">
                            <div className="text-[11px] font-bold text-sky-400 mb-1">
                              AI Interviewer • Q{idx + 1}
                            </div>
                            {turn.question}
                          </div>
                        </div>

                        <div className="flex items-start justify-end gap-3">
                          <div className="rounded-2xl rounded-tr-sm border border-blue-500/30 bg-blue-950/45 p-3.5 text-sm text-slate-100 max-w-[85%]">
                            <div className="text-[11px] font-semibold text-blue-300 mb-1">
                              Your Response ({turn.answer_mode})
                            </div>
                            {turn.answer}
                          </div>
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-200">
                            <User className="h-4 w-4" />
                          </div>
                        </div>

                        <div className="ml-11 rounded-xl border border-emerald-500/25 bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-200">
                          <span className="font-semibold">Instant Rubric:</span> Comm {turn.feedback.communication}% • Confidence {turn.feedback.confidence}% • Tech {turn.feedback.technical_accuracy}% — {turn.feedback.summary}
                        </div>
                      </div>
                    ))}

                    {/* Current Question Prompt */}
                    {currentQuestionObj && (
                      <div className="flex items-start gap-3 pt-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white shadow-lg">
                          <Bot className="h-4 w-4" />
                        </div>
                        <div className="flex-1 rounded-2xl rounded-tl-sm border border-sky-500/35 bg-[#0c1836] p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                              Question {currentQIdx + 1} of {questions.length} • {currentQuestionObj.topic}
                            </span>
                            <button
                              type="button"
                              onClick={() => speakQuestion(currentQuestionObj.question)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-blue-500/25"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              Read Aloud
                            </button>
                          </div>
                          <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                            {currentQuestionObj.question}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Answer Input Form (Text or Microphone) */}
                  <form onSubmit={handleSendAnswer} className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        Respond by typing below or click the microphone to dictate your answer
                      </span>
                      <button
                        type="button"
                        onClick={toggleMicrophone}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          isRecording
                            ? 'border-rose-500 bg-rose-500/20 text-rose-200 animate-pulse'
                            : 'border-sky-500/35 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'
                        }`}
                      >
                        {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {isRecording ? 'Stop Recording' : 'Answer with Microphone'}
                      </button>
                    </div>

                    <textarea
                      rows={3}
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder={
                        isRecording
                          ? 'Listening... speak clearly into your microphone...'
                          : 'Type your structured response here (mention mechanisms, complexity, or STAR examples)...'
                      }
                      className="w-full rounded-2xl border border-slate-700/80 bg-[#080f22] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-400">
                        {speechSupported ? 'Voice dictation supported in this browser' : 'Voice dictation unavailable in this browser — text input ready'}
                      </span>
                      <button
                        type="submit"
                        disabled={submitting || !answerText.trim()}
                        className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {submitting ? 'Evaluating...' : 'Submit Answer'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Live Rubric Sidebar */}
                <div className="lg:col-span-4 navy-card rounded-3xl p-5 space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-white">Live Interview Progress</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Real-time scoring updates after each response
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Questions Completed</span>
                      <span className="font-bold text-sky-400">
                        {turns.length}/{questions.length}
                      </span>
                    </div>
                    <ProgressBar value={(turns.length / Math.max(1, questions.length)) * 100} height="h-2" />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    <div className="text-xs font-semibold text-slate-300">Current Session Averages</div>
                    {evaluationChartData.map((m) => (
                      <div key={m.metric} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">{m.metric}</span>
                          <span className="font-semibold text-white">{m.score}%</span>
                        </div>
                        <ProgressBar value={m.score} height="h-1.5" />
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-blue-500/20 bg-blue-950/30 p-4 text-xs text-slate-300 space-y-1.5">
                    <div className="font-semibold text-sky-300">Interview Tips</div>
                    <p>• Explain time & space complexity on technical questions.</p>
                    <p>• Use Situation → Task → Action → Result for behavioral prompts.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
