import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Plus,
  Save,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, LoadingSpinner, StatusBadge, StudentAvatar } from '../components/UIPrimitives';
import { apiRequest, downloadProtectedFile } from '../api/client';
import { useAuth } from '../hooks/useAuth';

const AVATAR_COLORS = ['#3B82F6', '#0EA5E9', '#6366F1', '#10B981', '#F59E0B', '#EC4899'];
const SUGGESTED_SKILLS = ['Python', 'Java', 'C++', 'React', 'FastAPI', 'SQL', 'MongoDB', 'Data Structures', 'System Design', 'Docker'];

export default function ProfilePage() {
  const { updateUserState } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    college: '',
    degree: 'B.E. / B.Tech',
    branch: '',
    graduation_year: 2027,
    usn: '',
    semester: 6,
    cgpa: 8.0,
    avatar_color: '#3B82F6',
    skills: [],
    resume: null,
    preparation_goals: {
      target_role: 'Software Development Engineer',
      target_companies: [],
      daily_study_hours: 3,
      target_date: '',
      notes: '',
    },
  });

  const [skillInput, setSkillInput] = useState('');
  const [targetCompanyInput, setTargetCompanyInput] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await apiRequest('/api/profile');
        const p = data.profile;
        setForm({
          full_name: p.full_name || '',
          email: p.email || '',
          college: p.college || '',
          degree: p.degree || 'B.E. / B.Tech',
          branch: p.branch || '',
          graduation_year: p.graduation_year || 2027,
          usn: p.usn || '',
          semester: p.semester || 6,
          cgpa: p.cgpa ?? 8.0,
          avatar_color: p.avatar_color || '#3B82F6',
          skills: p.skills || [],
          resume: p.resume || null,
          preparation_goals: {
            target_role: p.preparation_goals?.target_role || 'Software Development Engineer',
            target_companies: p.preparation_goals?.target_companies || [],
            daily_study_hours: p.preparation_goals?.daily_study_hours || 2,
            target_date: p.preparation_goals?.target_date || '',
            notes: p.preparation_goals?.notes || '',
          },
        });
      } catch (err) {
        setError(err.message || 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const addSkill = (val) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (form.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const addTargetCompany = () => {
    const trimmed = targetCompanyInput.trim();
    if (!trimmed) return;
    if (form.preparation_goals.target_companies.includes(trimmed)) {
      setTargetCompanyInput('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      preparation_goals: {
        ...prev.preparation_goals,
        target_companies: [...prev.preparation_goals.target_companies, trimmed],
      },
    }));
    setTargetCompanyInput('');
  };

  const removeTargetCompany = (comp) => {
    setForm((prev) => ({
      ...prev,
      preparation_goals: {
        ...prev.preparation_goals,
        target_companies: prev.preparation_goals.target_companies.filter((c) => c !== comp),
      },
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.full_name.trim().length < 2 || form.college.trim().length < 2) {
      setError('Full name and college are required.');
      return;
    }

    try {
      setSaving(true);
      const res = await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          college: form.college.trim(),
          degree: form.degree,
          branch: form.branch,
          graduation_year: Number(form.graduation_year),
          usn: form.usn.trim(),
          semester: Number(form.semester),
          cgpa: Number(form.cgpa),
          skills: form.skills,
          avatar_color: form.avatar_color,
          preparation_goals: {
            ...form.preparation_goals,
            daily_study_hours: Number(form.preparation_goals.daily_study_hours),
          },
        }),
      });
      updateUserState(res.profile);
      setSuccess('Profile & preparation goals saved to database.');
    } catch (err) {
      setError(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      const res = await apiRequest('/api/profile/resume', {
        method: 'POST',
        body: formData,
      });
      setForm((prev) => ({ ...prev, resume: res.resume }));
      updateUserState(res.profile);
      setSuccess('Resume uploaded and Resume Preparation milestone updated!');
    } catch (err) {
      setError(err.message || 'Resume upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteResume = async () => {
    try {
      setUploading(true);
      const res = await apiRequest('/api/profile/resume', { method: 'DELETE' });
      setForm((prev) => ({ ...prev, resume: null }));
      updateUserState(res.profile);
      setSuccess('Resume removed.');
    } catch (err) {
      setError(err.message || 'Could not delete resume.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell
      title="My Profile"
      breadcrumb="My Profile"
      subtitle="Manage academic details, verified skills, resume upload, and placement goals"
    >
      {loading ? (
        <LoadingSpinner label="Loading student profile..." />
      ) : (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <ErrorAlert message={error} />

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Profile Banner */}
          <div className="navy-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <StudentAvatar name={form.full_name} color={form.avatar_color} size="lg" />
              <div>
                <h2 className="text-xl font-bold text-white">{form.full_name}</h2>
                <p className="text-sm text-slate-400">{form.email}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <StatusBadge label={`${form.degree} • ${form.branch || 'Branch'}`} variant="blue" />
                  <StatusBadge label={`Class of ${form.graduation_year}`} variant="cyan" />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-400">Avatar Accent</div>
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, avatar_color: col }))}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      form.avatar_color === col ? 'border-white scale-110' : 'border-transparent opacity-75'
                    }`}
                    style={{ backgroundColor: col }}
                    aria-label={`Select color ${col}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Academic & Personal Info */}
            <div className="lg:col-span-7 navy-card rounded-3xl p-6 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-sky-400" />
                Academic & Contact Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    value={form.full_name}
                    onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                    required
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    disabled
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">College / University *</label>
                  <input
                    type="text"
                    value={form.college}
                    onChange={(e) => setForm((p) => ({ ...p, college: e.target.value }))}
                    required
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Degree *</label>
                  <select
                    value={form.degree}
                    onChange={(e) => setForm((p) => ({ ...p, degree: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="B.E. / B.Tech">B.E. / B.Tech</option>
                    <option value="M.Tech">M.Tech</option>
                    <option value="MCA">MCA</option>
                    <option value="BCA / B.Sc">BCA / B.Sc</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Branch *</label>
                  <input
                    type="text"
                    value={form.branch}
                    onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
                    required
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Grad Year</label>
                  <input
                    type="number"
                    min={2020}
                    max={2035}
                    value={form.graduation_year}
                    onChange={(e) => setForm((p) => ({ ...p, graduation_year: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    value={form.cgpa}
                    onChange={(e) => setForm((p) => ({ ...p, cgpa: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">USN / Roll No.</label>
                  <input
                    type="text"
                    value={form.usn}
                    onChange={(e) => setForm((p) => ({ ...p, usn: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Current Semester</label>
                  <select
                    value={form.semester}
                    onChange={(e) => setForm((p) => ({ ...p, semester: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Skills Section */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                <label className="block text-xs font-semibold text-slate-300">Technical & Core Skills</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(skillInput);
                      }
                    }}
                    placeholder="Add a skill (e.g., React, Python, SQL)..."
                    className="flex-1 rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addSkill(skillInput)}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-500/35 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-sky-300 hover:bg-blue-500/25"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {form.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-sky-200"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="text-sky-300 hover:text-white"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Quick add:</span>
                  {SUGGESTED_SKILLS.filter((s) => !form.skills.includes(s)).slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-0.5 text-slate-300 hover:border-blue-500/40"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Resume Upload & Preparation Goals */}
            <div className="lg:col-span-5 space-y-6">
              {/* Resume Upload Card */}
              <div className="navy-card rounded-3xl p-6 space-y-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="h-4 w-4 text-sky-400" />
                  Resume Upload
                </h3>
                <p className="text-xs text-slate-400">
                  Upload your latest placement resume (PDF, DOC, DOCX up to 5 MB). Uploading automatically updates your Resume Preparation milestone.
                </p>

                {form.resume ? (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {form.resume.filename}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {(form.resume.size_bytes / 1024).toFixed(1)} KB • Uploaded
                        </div>
                      </div>
                      <StatusBadge label="Uploaded" variant="emerald" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadProtectedFile('/api/profile/resume/download', form.resume.filename)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/35 bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-blue-500/25"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteResume}
                        disabled={uploading}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-700 bg-[#080f22] p-5 text-center text-xs text-slate-400">
                    No resume uploaded yet.
                  </div>
                )}

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 transition">
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? 'Uploading...' : form.resume ? 'Replace Resume File' : 'Choose Resume File'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Preparation Goals Card */}
              <div className="navy-card rounded-3xl p-6 space-y-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Target className="h-4 w-4 text-sky-400" />
                  Preparation Goals
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Role</label>
                  <input
                    type="text"
                    value={form.preparation_goals.target_role}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        preparation_goals: { ...p.preparation_goals, target_role: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Daily Study Hours</label>
                    <input
                      type="number"
                      min={1}
                      max={16}
                      value={form.preparation_goals.daily_study_hours}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          preparation_goals: { ...p.preparation_goals, daily_study_hours: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Date</label>
                    <input
                      type="date"
                      value={form.preparation_goals.target_date}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          preparation_goals: { ...p.preparation_goals, target_date: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-300">Dream Companies</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={targetCompanyInput}
                      onChange={(e) => setTargetCompanyInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTargetCompany();
                        }
                      }}
                      placeholder="e.g., Google"
                      className="flex-1 rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addTargetCompany}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {form.preparation_goals.target_companies.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
                      >
                        {c}
                        <button type="button" onClick={() => removeTargetCompany(c)}>
                          <X className="h-3 w-3 text-slate-400 hover:text-white" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Preparation Notes</label>
                  <textarea
                    rows={3}
                    value={form.preparation_goals.notes}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        preparation_goals: { ...p.preparation_goals, notes: e.target.value },
                      }))
                    }
                    placeholder="Weekly sprint targets, focus areas..."
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] p-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving Profile...' : 'Save Profile & Goals'}
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
