import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Code2,
  Compass,
  Info,
  Layers,
  MapPin,
  MessageSquare,
  Mic,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import {
  EmptyState,
  ErrorAlert,
  LoadingSpinner,
  ProgressBar,
  StatusBadge,
} from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

const TABS = [
  { id: 'overview', label: 'Overview & Process', icon: Layers },
  { id: 'aptitude', label: 'Aptitude Prep', icon: ClipboardCheck },
  { id: 'technical', label: 'Technical Prep', icon: Sparkles },
  { id: 'coding', label: 'Coding Practice', icon: Code2 },
  { id: 'interview', label: 'HR & Tech Interviews', icon: MessageSquare },
  { id: 'roadmap', label: 'Roadmap & Progress', icon: Compass },
];

const STATUS_VALUES = ['Not Started', 'In Progress', 'Ready', 'Applied'];
const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];

export default function CompanyDetailPage() {
  const { companyId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'overview'
  );

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [testDifficulty, setTestDifficulty] = useState('All');
  const [savingStatus, setSavingStatus] = useState(false);

  // Lazy-loaded banks per tab
  const [aptQuestions, setAptQuestions] = useState([]);
  const [techQuestions, setTechQuestions] = useState([]);
  const [codingData, setCodingData] = useState(null);
  const [interviewBank, setInterviewBank] = useState(null);
  const [roadmapData, setRoadmapData] = useState(null);
  const [tabLoading, setTabLoading] = useState(false);

  // UI toggles for answers & interview questions
  const [revealedIds, setRevealedIds] = useState({});
  const [ivFilter, setIvFilter] = useState('All'); // All | HR & Behavioral | Company Interview

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiRequest(`/api/companies/${companyId}`);
      setDetail(res);
      setSelectedRole((prev) => prev || res.company?.role || '');
    } catch (err) {
      setError(err.message || 'Could not load company details.');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/companies/${companyId}`)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setSelectedRole((prev) => prev || res.company?.role || '');
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load company details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyId]);

  useEffect(() => {
    if (!companyId) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      if (!active) return;
      setTabLoading(true);
      let req;
      if (activeTab === 'aptitude') {
        req = apiRequest(`/api/companies/${companyId}/questions?recruitment_round=Aptitude&page_size=40`).then((res) => {
          if (active) setAptQuestions(res.questions || []);
        });
      } else if (activeTab === 'technical') {
        req = apiRequest(`/api/companies/${companyId}/questions?recruitment_round=Technical&page_size=40`).then((res) => {
          if (active) setTechQuestions(res.questions || []);
        });
      } else if (activeTab === 'coding') {
        req = apiRequest(`/api/companies/${companyId}/coding-problems?page_size=30`).then((res) => {
          if (active) setCodingData(res);
        });
      } else if (activeTab === 'interview') {
        req = apiRequest(`/api/companies/${companyId}/interview-questions?page_size=50`).then((res) => {
          if (active) setInterviewBank(res);
        });
      } else if (activeTab === 'roadmap') {
        req = apiRequest(`/api/companies/${companyId}/roadmap`).then((res) => {
          if (active) setRoadmapData(res);
        });
      } else {
        setTabLoading(false);
        return;
      }
      req
        .catch((err) => {
          if (active) setError(err.message || 'Failed to load preparation dataset.');
        })
        .finally(() => {
          if (active) setTabLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [companyId, activeTab]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  const handleStatusChange = async (newStatus) => {
    if (!detail?.company) return;
    try {
      setSavingStatus(true);
      await apiRequest(`/api/companies/${detail.company.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setDetail((prev) =>
        prev ? { ...prev, company: { ...prev.company, preparation_status: newStatus } } : prev
      );
    } catch (err) {
      setError(err.message || 'Could not update status.');
    } finally {
      setSavingStatus(false);
    }
  };

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const comp = detail?.company;
  const counts = detail?.dataset_counts || {};
  const userSkillsLower = new Set((user?.skills || []).map((s) => s.toLowerCase()));
  const studentCgpa = Number(user?.cgpa || 0);

  const visibleInterviews = (interviewBank?.questions || []).filter((q) => {
    if (ivFilter === 'All') return true;
    return q.recruitment_round === ivFilter;
  });

  const buildQuery = (extra = {}) => {
    const p = new URLSearchParams();
    p.set('companyId', comp?.id || companyId);
    if (selectedRole) p.set('role', selectedRole);
    if (testDifficulty && testDifficulty !== 'All') p.set('difficulty', testDifficulty);
    Object.entries(extra).forEach(([k, v]) => {
      if (v) p.set(k, String(v));
    });
    return p.toString();
  };

  return (
    <AppShell
      title={comp ? `${comp.name} Preparation Hub` : 'Company Preparation'}
      breadcrumb={comp ? `${comp.name}` : 'Company Detail'}
      subtitle={
        comp
          ? `${comp.industry} • ${comp.package_ctc} • Complete multi-round preparation workspace`
          : 'Dedicated multi-round recruitment preparation'
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading company dataset..." />
      ) : !comp ? (
        <div className="space-y-4">
          <ErrorAlert message={error} onRetry={loadDetail} />
          <Link to="/companies" className="text-sm text-sky-400 hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Back to Target Companies
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />

          {/* Back link */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/companies"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-sky-300 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to All Target Companies
            </Link>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Prep Status:</label>
              <select
                value={comp.preparation_status}
                disabled={savingStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-lg border border-slate-700 bg-[#080f22] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
              >
                {STATUS_VALUES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Company Header Card */}
          <section className="navy-card rounded-3xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-lg"
                  style={{ background: comp.brand_color || '#3B82F6' }}
                >
                  {comp.short_code}
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-extrabold text-white">{comp.name}</h1>
                    <StatusBadge label={comp.industry} variant="blue" />
                    <StatusBadge
                      label={comp.difficulty}
                      variant={comp.difficulty === 'Hard' ? 'rose' : comp.difficulty === 'Medium' ? 'amber' : 'emerald'}
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                    {comp.overview || comp.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                      <Briefcase className="h-3.5 w-3.5" />
                      {comp.package_ctc}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-sky-400" />
                      {comp.location}
                    </span>
                    <span className="text-slate-400">
                      {comp.coding_available ? 'Coding Track Included' : 'Domain / Case / Non-Coding Track'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Dataset Counts Quick Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0 lg:w-64">
                <div className="rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2 text-center">
                  <div className="text-base font-extrabold text-sky-300">{counts.aptitude ?? 0}</div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Aptitude Qs</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2 text-center">
                  <div className="text-base font-extrabold text-indigo-300">{counts.technical ?? 0}</div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Technical Qs</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2 text-center">
                  <div className="text-base font-extrabold text-emerald-300">
                    {comp.coding_available ? counts.coding ?? 0 : 'N/A'}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Coding Labs</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080f22] px-3 py-2 text-center">
                  <div className="text-base font-extrabold text-violet-300">
                    {(counts.hr_behavioral ?? 0) + (counts.company_interview ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Interview Qs</div>
                </div>
              </div>
            </div>

            {/* Indicative Disclaimer Banner */}
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200/90">
              <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{comp.disclaimer}</span>
            </div>

            {/* Role Selection & Difficulty Bar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
              <div className="md:col-span-8">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Select Target Entry-Level Role
                </label>
                <div className="flex flex-wrap gap-2">
                  {(comp.entry_roles || [comp.role]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSelectedRole(r)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        selectedRole === r
                          ? 'border-blue-500 bg-blue-600/25 text-white shadow'
                          : 'border-slate-700/80 bg-[#080f22] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Assessment Difficulty Filter
                </label>
                <select
                  value={testDifficulty}
                  onChange={(e) => setTestDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      Difficulty: {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Interactive Tabs Navigation */}
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isAct = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                    isAct
                      ? 'border-violet-400/60 bg-gradient-to-r from-blue-600/30 to-violet-600/30 text-white shadow'
                      : 'border-slate-800 bg-[#0b132b] text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-sky-400" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: OVERVIEW & RECRUITMENT PROCESS */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 navy-card rounded-2xl p-6 space-y-5">
                <h2 className="text-lg font-bold text-white">Indicative Recruitment Process</h2>
                <div className="space-y-3">
                  {(detail.recruitment_rounds || comp.recruitment_stages || []).map((st, idx) => (
                    <div
                      key={st.id || idx}
                      className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-bold text-white">
                          Stage {st.round_number || idx + 1}: {st.name?.replace(/^Indicative Stage \d+:\s*/i, '')}
                        </div>
                        <StatusBadge label={`${st.duration_minutes || 40} mins • ${st.round_type || 'Round'}`} variant="cyan" />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(st.topics || []).map((tp) => (
                          <span
                            key={tp}
                            className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-0.5 text-[11px] text-slate-300"
                          >
                            {tp}
                          </span>
                        ))}
                      </div>
                      {st.note && <p className="text-[11px] text-slate-400">{st.note}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5">
                {/* Student Progress Strip */}
                <div className="navy-card rounded-2xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-white">Your Progress for {comp.name}</h2>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3">
                      <div className="text-slate-400">Aptitude Best</div>
                      <div className="text-lg font-bold text-sky-300 mt-0.5">
                        {comp.rounds?.aptitude?.best_score != null ? `${comp.rounds.aptitude.best_score}%` : 'Not attempted'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3">
                      <div className="text-slate-400">Technical Best</div>
                      <div className="text-lg font-bold text-indigo-300 mt-0.5">
                        {comp.rounds?.technical?.best_score != null ? `${comp.rounds.technical.best_score}%` : 'Not attempted'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3">
                      <div className="text-slate-400">Coding Best</div>
                      <div className="text-lg font-bold text-emerald-300 mt-0.5">
                        {!comp.coding_available
                          ? 'Non-Coding'
                          : comp.rounds?.coding?.best_score != null
                          ? `${comp.rounds.coding.best_score}%`
                          : 'Not attempted'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3">
                      <div className="text-slate-400">Mock Interview</div>
                      <div className="text-lg font-bold text-violet-300 mt-0.5">
                        {comp.rounds?.interview?.best_score != null ? `${comp.rounds.interview.best_score}%` : 'Not attempted'}
                      </div>
                    </div>
                  </div>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/aptitude?${buildQuery({ count: 25 })}`)}
                      className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Launch Aptitude Test
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/interview?${buildQuery({ mode: 'voice' })}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-2 text-xs font-bold text-violet-200 hover:bg-violet-500/25 transition"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      Start AI Interview
                    </button>
                  </div>
                </div>

                {/* Eligibility & Skill Check */}
                <div className="navy-card rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-bold text-white">Indicative Eligibility</h3>
                        <p className="text-xs text-slate-300 mt-0.5">{comp.eligibility_criteria}</p>
                      </div>
                    </div>
                    <StatusBadge
                      label={studentCgpa >= (comp.min_cgpa || 0) ? `CGPA ${studentCgpa} OK` : `Min ${comp.min_cgpa}`}
                      variant={studentCgpa >= (comp.min_cgpa || 0) ? 'emerald' : 'amber'}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">Profile Skill Match</span>
                      <span className="text-sky-400">{comp.skill_match_percentage}%</span>
                    </div>
                    <ProgressBar value={comp.skill_match_percentage} height="h-2" />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {comp.required_skills.map((skill) => {
                        const has = userSkillsLower.has(skill.toLowerCase());
                        return (
                          <span
                            key={skill}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                              has
                                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                : 'border-slate-700 bg-slate-900/70 text-slate-300'
                            }`}
                          >
                            {has && <CheckCircle2 className="h-3 w-3" />}
                            {skill}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: APTITUDE PREP */}
          {activeTab === 'aptitude' && (
            <div className="navy-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">{comp.name} Aptitude Preparation Bank</h2>
                  <p className="text-xs text-slate-400">
                    Quantitative, Logical, Verbal, Analytical & Data Interpretation questions ({aptQuestions.length} loaded).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/aptitude?${buildQuery({ count: 25 })}`)}
                  className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Timed Aptitude Test ({testDifficulty})
                </button>
              </div>

              {tabLoading ? (
                <LoadingSpinner label="Loading aptitude questions..." />
              ) : (
                <div className="space-y-3">
                  {aptQuestions.slice(0, 25).map((q, idx) => {
                    const shown = Boolean(revealedIds[q.id]);
                    return (
                      <div key={q.id} className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge label={`Q${idx + 1} • ${q.category}`} variant="blue" />
                            <StatusBadge label={q.difficulty} variant={q.difficulty === 'Hard' ? 'rose' : 'cyan'} />
                            <span className="text-slate-400">{q.source_label}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleReveal(q.id)}
                            className="text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            {shown ? 'Hide Answer' : 'Show Answer & Explanation'}
                            {shown ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </button>
                        </div>
                        <p className="text-sm text-white font-medium">{q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {(q.options || []).map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={`rounded-lg border px-3 py-2 ${
                                shown && oIdx === q.correct_index
                                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200 font-semibold'
                                  : 'border-slate-800 bg-slate-900/50 text-slate-300'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </div>
                          ))}
                        </div>
                        {shown && (
                          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-200">
                            <span className="font-bold">Explanation: </span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TECHNICAL PREP */}
          {activeTab === 'technical' && (
            <div className="navy-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">{comp.name} Technical & Domain Question Bank</h2>
                  <p className="text-xs text-slate-400">
                    {comp.coding_available
                      ? `DSA, OOP, DBMS, SQL, OS, Networks & Software Engineering (${techQuestions.length} loaded).`
                      : `Domain, Business Case, Analytical & Core Engineering topics (${techQuestions.length} loaded).`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/technical?${buildQuery({ count: 20 })}`)}
                  className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Technical Assessment ({testDifficulty})
                </button>
              </div>

              {tabLoading ? (
                <LoadingSpinner label="Loading technical bank..." />
              ) : (
                <div className="space-y-3">
                  {techQuestions.slice(0, 25).map((q, idx) => {
                    const shown = Boolean(revealedIds[q.id]);
                    return (
                      <div key={q.id} className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge label={`Q${idx + 1} • ${q.category}`} variant="indigo" />
                            <StatusBadge label={q.topic} variant="slate" />
                            <StatusBadge label={q.difficulty} variant={q.difficulty === 'Hard' ? 'rose' : 'cyan'} />
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleReveal(q.id)}
                            className="text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            {shown ? 'Hide Answer' : 'Show Solution'}
                            {shown ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </button>
                        </div>
                        <p className="text-sm text-white font-medium">{q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {(q.options || []).map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={`rounded-lg border px-3 py-2 ${
                                shown && oIdx === q.correct_index
                                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200 font-semibold'
                                  : 'border-slate-800 bg-slate-900/50 text-slate-300'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </div>
                          ))}
                        </div>
                        {shown && (
                          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-200">
                            <span className="font-bold">Explanation: </span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CODING PRACTICE */}
          {activeTab === 'coding' && (
            <div className="navy-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">{comp.name} Coding Assessment Lab</h2>
                  <p className="text-xs text-slate-400">
                    {comp.coding_note || 'Beginner, Intermediate, and Advanced coding problems with verifiable test cases.'}
                  </p>
                </div>
                {comp.coding_available && (
                  <button
                    type="button"
                    onClick={() => navigate(`/coding?${buildQuery()}`)}
                    className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                  >
                    <Code2 className="h-4 w-4" />
                    Open Interactive Coding Workspace
                  </button>
                )}
              </div>

              {tabLoading ? (
                <LoadingSpinner label="Loading coding problems..." />
              ) : !comp.coding_available ? (
                <EmptyState
                  icon={Target}
                  title="Non-Coding Domain & Analytical Track"
                  description={
                    comp.coding_note ||
                    `${comp.name} entry-level preparation emphasizes Aptitude, Business/Domain Knowledge, SQL Analytics, and Case/HR Interviews rather than algorithmic coding rounds.`
                  }
                  action={
                    <button
                      type="button"
                      onClick={() => switchTab('technical')}
                      className="blue-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold text-white"
                    >
                      Practice Domain & Analytical Questions
                    </button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(codingData?.problems || []).map((prob) => (
                    <div
                      key={prob.id}
                      className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <StatusBadge
                            label={prob.difficulty}
                            variant={prob.difficulty === 'Advanced' ? 'rose' : prob.difficulty === 'Intermediate' ? 'amber' : 'emerald'}
                          />
                          <span className="text-[11px] text-slate-400">{prob.time_complexity} • {prob.marks} pts</span>
                        </div>
                        <h3 className="text-sm font-bold text-white">{prob.title}</h3>
                        <p className="text-xs text-slate-300 line-clamp-2">{prob.problem_statement}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(prob.skills_tested || []).map((sk) => (
                            <span key={sk} className="rounded-md bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] text-slate-300">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/coding?companyId=${encodeURIComponent(comp.id)}&problemId=${encodeURIComponent(prob.id)}&role=${encodeURIComponent(selectedRole)}`)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2 text-xs font-bold text-sky-300 hover:bg-blue-500/20 transition"
                      >
                        Solve Problem <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: HR & COMPANY-SPECIFIC INTERVIEWS */}
          {activeTab === 'interview' && (
            <div className="navy-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {comp.name} HR, Behavioral & Technical Interview Bank
                  </h2>
                  <p className="text-xs text-slate-400">
                    {interviewBank?.hr_behavioral_count ?? 0} HR & Behavioral +{' '}
                    {interviewBank?.company_technical_count ?? 0} Company-Inspired Technical Prompts.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {['All', 'HR & Behavioral', 'Company Interview'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setIvFilter(f)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        ivFilter === f
                          ? 'border-blue-500 bg-blue-600/25 text-white'
                          : 'border-slate-700 bg-[#080f22] text-slate-300'
                      }`}
                    >
                      {f === 'All' ? 'All Prompts' : f}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => navigate(`/interview?${buildQuery({ mode: 'voice' })}`)}
                    className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    Start {comp.name} AI Mock Interview
                  </button>
                </div>
              </div>

              {tabLoading ? (
                <LoadingSpinner label="Loading interview question bank..." />
              ) : (
                <div className="space-y-3">
                  {visibleInterviews.map((q) => {
                    const expanded = Boolean(revealedIds[q.id]);
                    return (
                      <div key={q.id} className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                              label={q.recruitment_round}
                              variant={q.recruitment_round === 'HR & Behavioral' ? 'emerald' : 'violet'}
                            />
                            <StatusBadge label={q.topic} variant="slate" />
                            <span className="text-sky-300/90 font-medium">{q.source_label}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleReveal(q.id)}
                            className="text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            {expanded ? 'Hide Rubric & Follow-ups' : 'View Expected Points & Rubric'}
                            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </button>
                        </div>

                        <p className="text-sm font-semibold text-white">{q.question}</p>

                        <div className="flex flex-wrap gap-1.5">
                          {(q.skills_assessed || []).map((sk) => (
                            <span key={sk} className="rounded-md border border-slate-700/80 bg-slate-900/70 px-2 py-0.5 text-[10px] text-slate-300">
                              <Users className="inline h-2.5 w-2.5 mr-1 text-sky-400" />
                              {sk}
                            </span>
                          ))}
                        </div>

                        {expanded && (
                          <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-3.5 space-y-2.5 text-xs">
                            <div>
                              <div className="font-bold text-emerald-300 mb-1">Expected Answer Points:</div>
                              <ul className="list-disc pl-4 space-y-1 text-slate-200">
                                {(q.expected_answer_points || []).map((pt, i) => (
                                  <li key={i}>{pt}</li>
                                ))}
                              </ul>
                            </div>
                            {(q.follow_up_questions || []).length > 0 && (
                              <div>
                                <div className="font-bold text-sky-300 mb-1">Likely Follow-Ups:</div>
                                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                                  {q.follow_up_questions.map((fu, i) => (
                                    <li key={i}>{fu}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {q.evaluation_rubric && (
                              <div className="text-slate-400">
                                <span className="font-bold text-slate-200">Rubric: </span>
                                {q.evaluation_rubric}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ROADMAP & LEARNING RESOURCES */}
          {activeTab === 'roadmap' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 navy-card rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">{comp.name} Preparation Roadmap</h2>
                    <p className="text-xs text-slate-400">
                      Stages auto-update when you complete assessments and interviews for {comp.name}.
                    </p>
                  </div>
                  <StatusBadge
                    label={`${roadmapData?.completed_stages ?? 0}/${roadmapData?.total_stages ?? 4} Stages Done (${roadmapData?.completion_percentage ?? 0}%)`}
                    variant="cyan"
                  />
                </div>
                <ProgressBar value={roadmapData?.completion_percentage ?? 0} height="h-2.5" />

                <div className="space-y-3">
                  {(roadmapData?.stages || comp.preparation_roadmap || []).map((st) => (
                    <div
                      key={st.stage}
                      className={`rounded-2xl border p-4 space-y-2 ${
                        st.completed
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-slate-800 bg-[#080f22]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className={`h-4 w-4 ${st.completed ? 'text-emerald-400' : 'text-slate-600'}`}
                          />
                          <h3 className="text-sm font-bold text-white">
                            Phase {st.stage}: {st.title}
                          </h3>
                        </div>
                        <StatusBadge
                          label={`${st.duration_weeks} week${st.duration_weeks > 1 ? 's' : ''}`}
                          variant={st.completed ? 'emerald' : 'slate'}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(st.focus_topics || []).map((tp) => (
                          <span key={tp} className="rounded-md bg-slate-900 border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                            {tp}
                          </span>
                        ))}
                      </div>
                      <ul className="list-disc pl-5 text-xs text-slate-300 space-y-1">
                        {(st.milestones || []).map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 navy-card rounded-2xl p-6 space-y-4 h-fit">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-sky-400" />
                  Company Learning Resources
                </h2>
                <div className="space-y-3">
                  {(roadmapData?.learning_resources || comp.learning_resources || []).map((res, idx) => (
                    <Link
                      key={idx}
                      to={`${res.route}?companyId=${encodeURIComponent(comp.id)}&role=${encodeURIComponent(selectedRole)}`}
                      className="block rounded-xl border border-slate-800 bg-[#080f22] p-3.5 hover:border-blue-500/40 transition"
                    >
                      <div className="flex items-center justify-between text-[11px] text-sky-400 font-semibold">
                        <span>{res.resource_type}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                      <div className="text-xs font-bold text-white mt-1">{res.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{res.topic}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
