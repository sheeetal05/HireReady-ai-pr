import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { ErrorAlert } from '../components/UIPrimitives';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('request'); // 'request' | 'reset' | 'done'
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [demoCodeBanner, setDemoCodeBanner] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      setLoading(true);
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setInfo(data.message);
      if (data.demo_reset_code) {
        setDemoCodeBanner(data.demo_reset_code);
        setResetCode(data.demo_reset_code);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message || 'Could not process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          reset_code: resetCode.trim(),
          new_password: newPassword,
        }),
      });
      setInfo(data.message);
      setStep('done');
    } catch (err) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#060b18]">
      <div className="w-full max-w-md navy-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-2xl font-extrabold text-white">
              HireReady<span className="text-sky-400">AI</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Reset your password</h1>
          <p className="text-sm text-slate-400">
            {step === 'request'
              ? 'Enter your registered email to receive a 6-digit verification code.'
              : step === 'reset'
              ? 'Enter the verification code and choose a new password.'
              : 'Your password has been updated.'}
          </p>
        </div>

        <ErrorAlert message={error} />

        {info && step !== 'done' && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-950/40 p-3.5 text-xs text-sky-200 space-y-1">
            <div>{info}</div>
            {demoCodeBanner && (
              <div className="font-semibold text-white">
                Local verification code: <span className="text-sky-300 tracking-widest">{demoCodeBanner}</span>
              </div>
            )}
          </div>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@hireready.ai"
                  required
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="blue-gradient-btn w-full rounded-xl py-3 text-sm font-semibold text-white"
            >
              {loading ? 'Sending code...' : 'Send Verification Code'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Verification Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="6-digit code"
                  required
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] pl-10 pr-4 py-3 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 characters"
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-4 py-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-4 py-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="blue-gradient-btn w-full rounded-xl py-3 text-sm font-semibold text-white"
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <p className="text-sm text-slate-300">{info}</p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="blue-gradient-btn w-full rounded-xl py-3 text-sm font-semibold text-white"
            >
              Return to Login
            </button>
          </div>
        )}

        <div className="text-center pt-2 border-t border-slate-800/80">
          <Link to="/login" className="text-sm font-medium text-sky-400 hover:text-sky-300">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
