import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Save, Settings, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, checkBackendHealth } from '../api/client';

export default function ProfileSettingsPage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    college: user?.college || '',
    branch: user?.branch || '',
    target_role: user?.target_role || '',
    skillsText: (user?.skills || []).join(', '),
    bio: user?.bio || '',
  });
  const [health, setHealth] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    checkBackendHealth()
      .then((res) => setHealth(res))
      .catch(() => {});
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const skills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await authApi.updateProfile({
        name: form.name,
        college: form.college,
        branch: form.branch,
        target_role: form.target_role,
        skills,
        bio: form.bio,
      });
      updateUser(updated);
      setNotice('Profile saved and synced to your placement account.');
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  const previewSkills = form.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <span className="pill">
            <Settings size={14} /> Account Preferences
          </span>
          <h1>Profile and Settings</h1>
          <p className="dashboard-sub">
            Keep your academic details, target job role, and technical skills up to date.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
          <CheckCircle2 size={17} />
          <span>{notice}</span>
        </div>
      )}

      <div className="dash-grid-2">
        <form className="card auth-form" onSubmit={handleSubmit}>
          <div className="widget-title-row">
            <h2>
              <User size={18} color="#818cf8" /> Student Profile
            </h2>
          </div>

          <div className="form-group">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="prof-college">College / University</label>
              <input
                id="prof-college"
                placeholder="e.g., RV College of Engineering"
                value={form.college}
                onChange={(e) => setForm((p) => ({ ...p, college: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-branch">Branch / Department</label>
              <input
                id="prof-branch"
                placeholder="e.g., Computer Science"
                value={form.branch}
                onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="prof-role">Target Job Role</label>
            <input
              id="prof-role"
              placeholder="e.g., Software Development Engineer"
              value={form.target_role}
              onChange={(e) => setForm((p) => ({ ...p, target_role: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-skills">Technical Skills (comma separated)</label>
            <input
              id="prof-skills"
              placeholder="Python, React, FastAPI, SQL, DSA"
              value={form.skillsText}
              onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))}
            />
            {previewSkills.length > 0 && (
              <div className="skills-chip-list">
                {previewSkills.map((skill) => (
                  <span key={skill} className="skill-tag">
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="prof-bio">Preparation Goal / Bio</label>
            <textarea
              id="prof-bio"
              rows={3}
              className="interview-textarea"
              placeholder="Share your placement target or focus areas..."
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        <section className="card">
          <div className="widget-title-row">
            <h2>
              <Shield size={18} color="#34d399" /> Account &amp; System Details
            </h2>
          </div>

          <div className="breakdown-list">
            <div className="breakdown-item">
              <div className="table-sub">Registered Email</div>
              <strong>{user?.email}</strong>
            </div>
            <div className="breakdown-item">
              <div className="table-sub">Account Role</div>
              <strong style={{ textTransform: 'capitalize' }}>{user?.role} (JWT Authenticated)</strong>
            </div>
            <div className="breakdown-item">
              <div className="table-sub">Member Since</div>
              <strong>
                {user?.created_at
                  ? new Date(user.created_at).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—'}
              </strong>
            </div>
            {health && (
              <div className="breakdown-item">
                <div className="table-sub">Backend Platform Status</div>
                <strong>
                  v{health.version} •{' '}
                  {health.database_mode === 'mongodb_atlas' ? 'MongoDB Atlas' : 'In-Memory Store'} •{' '}
                  {health.ai_mode === 'gemini_api' ? 'Gemini AI' : 'Local Evaluator'}
                </strong>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
