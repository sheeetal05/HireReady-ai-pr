import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ErrorAlert } from '../components/UIPrimitives';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    college: '',
    degree: 'B.E. / B.Tech',
    branch: '',
    graduation_year: 2027,
    usn: '',
    semester: 6,
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.full_name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await register({
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        college: formData.college.trim() || 'Engineering Institute',
        degree: formData.degree,
        branch: formData.branch,
        graduation_year: Number(formData.graduation_year),
        usn: formData.usn.trim(),
        semester: Number(formData.semester),
        password: formData.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#060b18]">
      <div className="w-full max-w-xl navy-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white shadow-lg shadow-blue-600/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-white">
              HireReady<span className="text-sky-400">AI</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Create your student account</h1>
          <p className="text-sm text-slate-400">Build your personalized placement roadmap and start practicing.</p>
        </div>

        <ErrorAlert message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Aarav Sharma"
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@college.edu"
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                College / University *
              </label>
              <input
                type="text"
                name="college"
                value={formData.college}
                onChange={handleChange}
                placeholder="RV College of Engineering"
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Degree *
              </label>
              <select
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="B.E. / B.Tech">B.E. / B.Tech</option>
                <option value="M.Tech">M.Tech</option>
                <option value="MCA">MCA</option>
                <option value="BCA / B.Sc">BCA / B.Sc</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Branch *
              </label>
              <select
                name="branch"
                value={formData.branch}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select branch</option>
                <option value="CSE">Computer Science (CSE)</option>
                <option value="ISE">Information Science (ISE)</option>
                <option value="CSE Data Science">CSE - Data Science</option>
                <option value="ECE">Electronics & Comm. (ECE)</option>
                <option value="EEE">Electrical (EEE)</option>
                <option value="ME">Mechanical</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Graduation Year *
              </label>
              <select
                name="graduation_year"
                value={formData.graduation_year}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {[2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Semester
              </label>
              <select
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>Sem {sem}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              University Seat Number (USN / Roll No.)
            </label>
            <input
              type="text"
              name="usn"
              value={formData.usn}
              onChange={handleChange}
              placeholder="e.g., 1RV23CS042"
              className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Password *
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min. 8 characters"
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Confirm Password *
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repeat password"
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="blue-gradient-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white mt-2"
          >
            {submitting ? 'Creating account...' : 'Create Student Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="text-center space-y-2 pt-2 border-t border-slate-800/80 text-sm">
          <p className="text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-sky-400 hover:text-sky-300">
              Sign in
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
