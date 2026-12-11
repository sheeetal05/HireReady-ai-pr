import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    college: '',
    branch: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        college: form.college,
        branch: form.branch,
        password: form.password,
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="auth-wrapper">
        <div className="card auth-card">
          <div className="auth-header">
            <h1>Create Student Account</h1>
            <p>Join HireReady AI to simulate campus placement drives end to end.</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                placeholder="e.g., Priya Nair"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">College / Personal Email</label>
              <input
                id="reg-email"
                type="email"
                required
                placeholder="priya@college.edu"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="reg-college">College (Optional)</label>
                <input
                  id="reg-college"
                  type="text"
                  placeholder="ABC Engineering College"
                  value={form.college}
                  onChange={(e) => updateField('college', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-branch">Branch (Optional)</label>
                <input
                  id="reg-branch"
                  type="text"
                  placeholder="CSE / IT / ECE"
                  value={form.branch}
                  onChange={(e) => updateField('branch', e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="reg-password">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm">Confirm Password</label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              <UserPlus size={17} />
              {submitting ? 'Creating Account...' : 'Register & Enter Workspace'}
            </button>
          </form>

          <p className="auth-footer">
            Already registered? <Link to="/login">Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
