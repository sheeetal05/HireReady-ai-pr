import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ShieldCheck, LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [roleTab, setRoleTab] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, logout } = useAuth();
  const navigate = useNavigate();

  function fillDemoCredentials(role) {
    setRoleTab(role);
    setError('');
    if (role === 'admin') {
      setEmail('admin@hireready.ai');
      setPassword('Admin@123');
    } else {
      setEmail('student@hireready.ai');
      setPassword('Student@123');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login(email, password);
      if (user.role !== roleTab) {
        logout();
        setError(
          `This account is registered as ${user.role}. Please switch to the ${
            user.role === 'admin' ? 'Admin' : 'Student'
          } tab.`
        );
        return;
      }

      navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="auth-wrapper">
        <div className="card auth-card">
          <div className="auth-header">
            <h1>Welcome Back</h1>
            <p>Sign in to continue your placement preparation or manage drives.</p>
          </div>

          <div className="role-tabs" role="tablist" aria-label="Account role">
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'student'}
              className={`role-tab ${roleTab === 'student' ? 'active' : ''}`}
              onClick={() => {
                setRoleTab('student');
                setError('');
              }}
            >
              <GraduationCap size={17} /> Student Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'admin'}
              className={`role-tab ${roleTab === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setRoleTab('admin');
                setError('');
              }}
            >
              <ShieldCheck size={17} /> Admin Login
            </button>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                required
                placeholder={roleTab === 'admin' ? 'admin@hireready.ai' : 'student@hireready.ai'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              <LogIn size={17} />
              {submitting ? 'Signing In...' : `Sign In as ${roleTab === 'admin' ? 'Admin' : 'Student'}`}
            </button>
          </form>

          <div className="demo-box">
            <span>Quick demo fill for capstone testing:</span>
            <div className="demo-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoCredentials('student')}
              >
                Use Demo Student
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoCredentials('admin')}
              >
                Use Demo Admin
              </button>
            </div>
          </div>

          <p className="auth-footer">
            New student? <Link to="/register">Create a free student account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
