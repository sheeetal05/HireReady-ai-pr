import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ErrorAlert } from '../components/UIPrimitives';

export default function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    try {
      setDemoLoading(true);
      await demoLogin();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign in with demo account.');
    } finally {
      setDemoLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('student@hireready.ai');
    setPassword('Student@123');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#060b18]">
      <div className="w-full max-w-md navy-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white shadow-lg shadow-blue-600/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-white">
              HireReady<span className="text-sky-400">AI</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Welcome back</h1>
          <p className="text-sm text-slate-400">Sign in to continue your placement preparation.</p>
        </div>

        <ErrorAlert message={error} />

        {/* One-Click Demo Student Login */}
        <div className="rounded-2xl border border-blue-500/25 bg-blue-950/30 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-sky-300">Demo Student Account</span>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="text-slate-300 hover:text-white underline underline-offset-2"
            >
              Fill credentials
            </button>
          </div>
          <div className="text-xs text-slate-400 space-y-0.5">
            <div>Email: <code className="text-slate-200">student@hireready.ai</code></div>
            <div>Password: <code className="text-slate-200">Student@123</code></div>
          </div>
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={demoLoading || submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-200 hover:bg-sky-500/25 transition disabled:opacity-60"
          >
            <UserCheck className="h-4 w-4" />
            {demoLoading ? 'Signing in...' : 'One-Click Demo Student Login'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-medium text-sky-400 hover:text-sky-300">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] pl-10 pr-11 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || demoLoading}
            className="blue-gradient-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          >
            {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="text-center space-y-2 pt-2 border-t border-slate-800/80 text-sm">
          <p className="text-slate-400">
            New to HireReady AI?{' '}
            <Link to="/register" className="font-semibold text-sky-400 hover:text-sky-300">
              Create student account
            </Link>
          </p>
          <Link to="/" className="inline-block text-xs text-slate-500 hover:text-slate-300">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
