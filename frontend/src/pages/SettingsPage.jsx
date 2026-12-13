import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Save, Settings as SettingsIcon } from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, LoadingSpinner } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [prefs, setPrefs] = useState({
    email_notifications: true,
    daily_study_reminder: true,
    reminder_time: '19:00',
    preferred_interview_mode: 'voice',
    auto_speak_ai: true,
    weekly_goal_hours: 12,
  });

  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  useEffect(() => {
    let active = true;
    apiRequest('/api/portal/settings')
      .then((res) => {
        if (active && res.settings) {
          setPrefs(res.settings);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setSaving(true);
      await apiRequest('/api/portal/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...prefs,
          weekly_goal_hours: Number(prefs.weekly_goal_hours),
        }),
      });
      setSuccess('Preferences saved successfully.');
    } catch (err) {
      setError(err.message || 'Could not update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (pwForm.new_password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      setError('New passwords do not match.');
      return;
    }
    try {
      setPwSaving(true);
      const res = await apiRequest('/api/portal/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: pwForm.current_password,
          new_password: pwForm.new_password,
        }),
      });
      setSuccess(res.message || 'Password updated.');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setError(err.message || 'Could not change password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      breadcrumb="Settings"
      subtitle="Configure interview audio defaults, study reminders, and account security"
    >
      {loading ? (
        <LoadingSpinner label="Loading Settings..." />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />
          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Study & Interview Preferences */}
            <form onSubmit={handleSaveSettings} className="lg:col-span-7 navy-card rounded-3xl p-6 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <SettingsIcon className="h-4 w-4 text-violet-400" />
                Preparation & Interview Preferences
              </h3>

              <div className="space-y-3">
                <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080f22] px-4 py-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-white">Email Notifications</div>
                    <div className="text-xs text-slate-400">Receive weekly readiness digests and alerts</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.email_notifications}
                    onChange={(e) => setPrefs((p) => ({ ...p, email_notifications: e.target.checked }))}
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080f22] px-4 py-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-white">Daily Study Reminder</div>
                    <div className="text-xs text-slate-400">Keep your preparation streak active every day</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.daily_study_reminder}
                    onChange={(e) => setPrefs((p) => ({ ...p, daily_study_reminder: e.target.checked }))}
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080f22] px-4 py-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-white">AI Interview Auto-Speak</div>
                    <div className="text-xs text-slate-400">Automatically read AI interviewer questions aloud</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.auto_speak_ai}
                    onChange={(e) => setPrefs((p) => ({ ...p, auto_speak_ai: e.target.checked }))}
                    className="h-4 w-4 accent-violet-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Default Interview Mode</label>
                  <select
                    value={prefs.preferred_interview_mode}
                    onChange={(e) => setPrefs((p) => ({ ...p, preferred_interview_mode: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2.5 text-sm text-white"
                  >
                    <option value="voice">Voice Microphone</option>
                    <option value="text">Text Response</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Reminder Time</label>
                  <input
                    type="time"
                    value={prefs.reminder_time}
                    onChange={(e) => setPrefs((p) => ({ ...p, reminder_time: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Weekly Goal (hrs)</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={prefs.weekly_goal_hours}
                    onChange={(e) => setPrefs((p) => ({ ...p, weekly_goal_hours: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </form>

            {/* Change Password */}
            <form onSubmit={handleChangePassword} className="lg:col-span-5 navy-card rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="h-4 w-4 text-sky-400" />
                Account Security
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Current Password</label>
                <input
                  type="password"
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">New Password</label>
                <input
                  type="password"
                  minLength={8}
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  minLength={8}
                  value={pwForm.confirm_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirm_password: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                disabled={pwSaving}
                className="w-full rounded-xl border border-blue-500/35 bg-blue-500/15 py-2.5 text-sm font-bold text-sky-200 hover:bg-blue-500/25 transition"
              >
                {pwSaving ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
