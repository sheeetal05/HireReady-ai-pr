import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, Plus, Printer, Save, Trash2, Upload } from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, LoadingSpinner } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

export default function ResumeBuilderPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [resumeData, setResumeData] = useState({
    headline: '',
    summary: '',
    phone: '',
    github_url: '',
    linkedin_url: '',
    projects: [],
    experience: [],
    certifications: [],
  });

  const [certInput, setCertInput] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/portal/resume-builder')
      .then((res) => {
        if (active && res.resume_builder) {
          setResumeData(res.resume_builder);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load resume builder.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setSaving(true);
      await apiRequest('/api/portal/resume-builder', {
        method: 'PUT',
        body: JSON.stringify(resumeData),
      });
      setSuccess('Resume builder changes saved to database.');
    } catch (err) {
      setError(err.message || 'Could not save resume builder.');
    } finally {
      setSaving(false);
    }
  };

  const addProject = () => {
    setResumeData((p) => ({
      ...p,
      projects: [...p.projects, { title: 'New Project', tech_stack: 'React, FastAPI', impact: '' }],
    }));
  };

  const updateProject = (idx, field, val) => {
    setResumeData((p) => ({
      ...p,
      projects: p.projects.map((proj, i) => (i === idx ? { ...proj, [field]: val } : proj)),
    }));
  };

  const removeProject = (idx) => {
    setResumeData((p) => ({
      ...p,
      projects: p.projects.filter((_, i) => i !== idx),
    }));
  };

  const addCert = () => {
    const val = certInput.trim();
    if (!val) return;
    setResumeData((p) => ({ ...p, certifications: [...p.certifications, val] }));
    setCertInput('');
  };

  return (
    <AppShell
      title="Resume Builder"
      breadcrumb="Resume Builder"
      subtitle="Craft an ATS-friendly placement resume with live preview and print-to-PDF export"
    >
      {loading ? (
        <LoadingSpinner label="Loading Resume Builder..." />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />
          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 rounded-xl border border-blue-500/35 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-blue-500/20"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Existing PDF in My Profile
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-500/35 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save as PDF
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Editor */}
            <form onSubmit={handleSave} className="lg:col-span-6 navy-card rounded-3xl p-6 space-y-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-400" />
                Resume Content Editor
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Headline</label>
                  <input
                    type="text"
                    value={resumeData.headline}
                    onChange={(e) => setResumeData((p) => ({ ...p, headline: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Professional Summary</label>
                  <textarea
                    rows={3}
                    value={resumeData.summary}
                    onChange={(e) => setResumeData((p) => ({ ...p, summary: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] p-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Phone</label>
                    <input
                      type="text"
                      value={resumeData.phone}
                      onChange={(e) => setResumeData((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98..."
                      className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">GitHub URL</label>
                    <input
                      type="text"
                      value={resumeData.github_url}
                      onChange={(e) => setResumeData((p) => ({ ...p, github_url: e.target.value }))}
                      placeholder="github.com/..."
                      className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">LinkedIn URL</label>
                    <input
                      type="text"
                      value={resumeData.linkedin_url}
                      onChange={(e) => setResumeData((p) => ({ ...p, linkedin_url: e.target.value }))}
                      placeholder="linkedin.com/in/..."
                      className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Projects */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Key Projects</span>
                  <button
                    type="button"
                    onClick={addProject}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-blue-500/25"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Project
                  </button>
                </div>

                {resumeData.projects.map((proj, idx) => (
                  <div key={idx} className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => updateProject(idx, 'title', e.target.value)}
                        placeholder="Project Title"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1.5 text-xs font-semibold text-white"
                      />
                      <button type="button" onClick={() => removeProject(idx)} className="text-rose-400 hover:text-rose-300">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={proj.tech_stack}
                      onChange={(e) => updateProject(idx, 'tech_stack', e.target.value)}
                      placeholder="Tech stack (e.g., React, FastAPI, MongoDB)"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1.5 text-xs text-slate-200"
                    />
                    <textarea
                      rows={2}
                      value={proj.impact}
                      onChange={(e) => updateProject(idx, 'impact', e.target.value)}
                      placeholder="Measurable impact & architecture highlights..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-900/70 p-2 text-xs text-slate-200"
                    />
                  </div>
                ))}
              </div>

              {/* Certifications */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">Certifications</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={certInput}
                    onChange={(e) => setCertInput(e.target.value)}
                    placeholder="e.g., AWS Cloud Practitioner"
                    className="flex-1 rounded-xl border border-slate-700/80 bg-[#080f22] px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={addCert}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {resumeData.certifications.map((cert, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200">
                      {cert}
                      <button
                        type="button"
                        onClick={() =>
                          setResumeData((p) => ({
                            ...p,
                            certifications: p.certifications.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-slate-400 hover:text-white"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="blue-gradient-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving Resume...' : 'Save Resume Builder'}
              </button>
            </form>

            {/* Live ATS Resume Preview */}
            <div className="lg:col-span-6 rounded-3xl bg-white text-slate-900 p-7 sm:p-8 shadow-2xl space-y-5">
              <div className="border-b-2 border-slate-900 pb-4">
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">
                  {user?.full_name || 'Student Name'}
                </h2>
                <p className="text-xs font-semibold text-blue-700 mt-0.5">{resumeData.headline}</p>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 mt-2">
                  <span>{user?.email}</span>
                  {resumeData.phone && <span>• {resumeData.phone}</span>}
                  {resumeData.github_url && <span>• {resumeData.github_url}</span>}
                  {resumeData.linkedin_url && <span>• {resumeData.linkedin_url}</span>}
                </div>
              </div>

              {resumeData.summary && (
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                    Summary
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">{resumeData.summary}</p>
                </div>
              )}

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                  Education
                </h4>
                <div className="flex justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{user?.college || 'Engineering College'}</div>
                    <div className="text-slate-600">
                      {user?.degree || 'B.Tech'} in {user?.branch || 'CSE'} • CGPA: {user?.cgpa ?? '8.5'}
                    </div>
                  </div>
                  <div className="font-semibold text-slate-700">Batch {user?.graduation_year || 2027}</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                  Technical Skills
                </h4>
                <p className="text-xs text-slate-700">
                  {(user?.skills || []).length > 0 ? user.skills.join(' • ') : 'Add skills in My Profile'}
                </p>
              </div>

              {resumeData.projects.length > 0 && (
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
                    Projects
                  </h4>
                  <div className="space-y-2.5">
                    {resumeData.projects.map((p, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-xs font-bold text-slate-900">
                          <span>{p.title}</span>
                          <span className="text-slate-600 font-medium">{p.tech_stack}</span>
                        </div>
                        {p.impact && <p className="text-[11px] text-slate-700 mt-0.5">{p.impact}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resumeData.certifications.length > 0 && (
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                    Certifications
                  </h4>
                  <ul className="list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                    {resumeData.certifications.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
