import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useState } from 'react';

export default function LandingPage() {
  const { isAuthenticated, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);

  const handleDemoAccess = async () => {
    try {
      setDemoLoading(true);
      await demoLogin();
      navigate('/dashboard');
    } catch {
      navigate('/login');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b18] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060b18]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white shadow-lg shadow-blue-600/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-white">
              HireReady<span className="text-sky-400">AI</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#journey" className="hover:text-white transition">Preparation Journey</a>
            <a href="#companies" className="hover:text-white transition">Target Companies</a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800/70 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="blue-gradient-btn rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Placement Preparation Suite
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Crack Your Dream Campus Offer with{' '}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
              Confidence.
            </span>
          </h1>

          <p className="max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
            Practice full-length 40-question timed aptitude tests, simulate company-specific AI voice and text interviews, track your 6-stage placement journey, and benchmark readiness for top engineering employers.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white"
            >
              Start Preparing Free
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={handleDemoAccess}
              disabled={demoLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-500/35 bg-blue-950/40 px-5 py-3.5 text-sm font-semibold text-sky-200 hover:bg-blue-900/40 transition"
            >
              {demoLoading ? 'Launching Demo...' : 'Try Demo Student Account'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-800/80 max-w-lg">
            <div>
              <div className="text-2xl font-extrabold text-white">40 MCQs</div>
              <div className="text-xs text-slate-400 mt-1">Timed Aptitude Engine</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-sky-400">AI Voice</div>
              <div className="text-xs text-slate-400 mt-1">Text & Mic Interviews</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-white">6 Stages</div>
              <div className="text-xs text-slate-400 mt-1">Placement Roadmap</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="navy-card rounded-3xl p-6 sm:p-7 space-y-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-sky-400">
                  Live Readiness Preview
                </p>
                <h2 className="text-xl font-bold text-white mt-1">Placement Journey Tracker</h2>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>

            <div className="space-y-3">
              {[
                { step: '01', title: 'Aptitude Assessment', desc: '40 MCQs across Quant, Logic, Verbal & DI', status: 'Round 1' },
                { step: '02', title: 'Technical Assessment', desc: 'DSA, DBMS/SQL, OS/CN & System Design', status: 'Round 2' },
                { step: '03', title: 'AI Voice Interview', desc: 'Voice & text interviewer with rubric feedback', status: 'Round 3' },
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-[#080f22]/90 p-3.5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 border border-blue-500/30 text-xs font-bold text-sky-300">
                    {item.step}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <div className="text-xs text-slate-400 truncate">{item.desc}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                <span>Demo Credentials Ready</span>
                <span className="font-semibold text-sky-400">student@hireready.ai</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 lg:px-8 border-t border-slate-800/70">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="navy-card navy-card-hover rounded-2xl p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-500/25 text-blue-400">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">40-Question Aptitude Engine</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Full palette navigation, mark-for-review flags, countdown timer, section breakdown charts, and detailed answer explanations.
            </p>
          </div>

          <div className="navy-card navy-card-hover rounded-2xl p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/25 text-cyan-400">
              <Mic className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Interactive AI Mock Interview</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Choose company, role, and difficulty. Answer by typing or speaking with your mic and receive scored communication, confidence, and technical feedback.
            </p>
          </div>

          <div className="navy-card navy-card-hover rounded-2xl p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Target Company Readiness</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Inspect eligibility criteria, required skills, difficulty tiers, and track your preparation status across top recruiters.
            </p>
          </div>
        </div>
      </section>

      {/* Journey & Companies Strip */}
      <section id="journey" className="mx-auto max-w-7xl w-full px-4 py-10 sm:px-6 lg:px-8">
        <div className="navy-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">6-Stage Placement Roadmap</h2>
              <p className="text-sm text-slate-400 mt-1">Structured milestones from foundation to Placement Ready.</p>
            </div>
            <Link to="/register" className="text-sm font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1">
              Create your roadmap <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              'Aptitude Preparation',
              'Technical Skills',
              'Communication Skills',
              'Resume Preparation',
              'Mock Interviews',
              'Placement Ready',
            ].map((stage, i) => (
              <div key={stage} className="rounded-xl border border-slate-800 bg-[#080f22] p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-sky-400 mb-2">
                  <span>Stage {i + 1}</span>
                  <CheckCircle2 className="h-4 w-4 text-blue-400/70" />
                </div>
                <div className="text-sm font-semibold text-slate-100">{stage}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="companies" className="mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8 border-t border-slate-800/70 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 mb-5">
          Prepare for Leading Engineering Recruiters
        </p>
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-sm sm:text-base font-bold text-slate-300">
          {['Google', 'Microsoft', 'Amazon', 'Atlassian', 'Goldman Sachs', 'Flipkart', 'Razorpay', 'Adobe'].map((c) => (
            <span key={c} className="px-3 py-1 rounded-lg bg-slate-900/60 border border-slate-800/80">
              {c}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
