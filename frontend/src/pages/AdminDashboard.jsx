import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  FileQuestion,
  Plus,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi, checkBackendHealth } from '../api/client';

const TABS = [
  { key: 'companies', label: 'Companies', icon: Building2 },
  { key: 'questions', label: 'Question Bank', icon: FileQuestion },
  { key: 'tests', label: 'Tests & Cutoffs', icon: SlidersHorizontal },
  { key: 'results', label: 'Student Results', icon: BarChart3 },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('companies');
  const [stats, setStats] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [questions, setQuestions] = useState({ mcqs: [], coding_problems: [] });
  const [results, setResults] = useState([]);
  const [testDrafts, setTestDrafts] = useState({});
  const [systemInfo, setSystemInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [companyForm, setCompanyForm] = useState({
    name: '',
    industry: '',
    role_title: '',
    package_lpa: '',
    difficulty: 'Medium',
    description: '',
    tagsText: '',
  });

  const [mcqForm, setMcqForm] = useState({
    round_type: 'aptitude',
    category: 'Quantitative',
    difficulty: 'Medium',
    prompt: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correct_index: 0,
    explanation: '',
  });

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [ov, compList, qBank, resList, health] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listCompanies(),
        adminApi.listQuestions(),
        adminApi.listResults(),
        checkBackendHealth().catch(() => null),
      ]);
      setStats(ov);
      setCompanies(compList);
      setQuestions(qBank);
      setResults(resList);
      setSystemInfo(health);

      const drafts = {};
      compList.forEach((c) => {
        drafts[c.id] = {
          aptitude_cutoff: c.aptitude_cutoff,
          technical_cutoff: c.technical_cutoff,
          interview_cutoff: c.interview_cutoff,
          aptitude_duration_min: c.aptitude_duration_min,
          technical_duration_min: c.technical_duration_min,
        };
      });
      setTestDrafts(drafts);
    } catch (err) {
      setError(err.message || 'Unable to load admin workspace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateCompany(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const tags = companyForm.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await adminApi.createCompany({
        name: companyForm.name,
        industry: companyForm.industry,
        role_title: companyForm.role_title,
        package_lpa: companyForm.package_lpa,
        difficulty: companyForm.difficulty,
        description: companyForm.description,
        tags,
      });
      setCompanyForm({
        name: '',
        industry: '',
        role_title: '',
        package_lpa: '',
        difficulty: 'Medium',
        description: '',
        tagsText: '',
      });
      setNotice('Company added successfully.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not create company.');
    }
  }

  async function handleDeleteCompany(companyId) {
    setError('');
    setNotice('');
    try {
      await adminApi.deleteCompany(companyId);
      setNotice('Company removed.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not delete company.');
    }
  }

  async function handleCreateMcq(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await adminApi.createMcq({
        round_type: mcqForm.round_type,
        category: mcqForm.category,
        difficulty: mcqForm.difficulty,
        prompt: mcqForm.prompt,
        options: [mcqForm.opt0, mcqForm.opt1, mcqForm.opt2, mcqForm.opt3],
        correct_index: Number(mcqForm.correct_index),
        explanation: mcqForm.explanation,
      });
      setMcqForm({
        round_type: mcqForm.round_type,
        category: 'Quantitative',
        difficulty: 'Medium',
        prompt: '',
        opt0: '',
        opt1: '',
        opt2: '',
        opt3: '',
        correct_index: 0,
        explanation: '',
      });
      setNotice('Question added to the question bank.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not add question.');
    }
  }

  async function handleDeleteMcq(id) {
    setError('');
    setNotice('');
    try {
      await adminApi.deleteMcq(id);
      setNotice('MCQ removed.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not delete MCQ.');
    }
  }

  async function handleSaveTestConfig(companyId) {
    setError('');
    setNotice('');
    try {
      const draft = testDrafts[companyId];
      await adminApi.updateTestConfig(companyId, {
        aptitude_cutoff: Number(draft.aptitude_cutoff),
        technical_cutoff: Number(draft.technical_cutoff),
        interview_cutoff: Number(draft.interview_cutoff),
        aptitude_duration_min: Number(draft.aptitude_duration_min),
        technical_duration_min: Number(draft.technical_duration_min),
      });
      setNotice('Test durations and cutoffs updated.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not update test configuration.');
    }
  }

  return (
    <div className="container">
      <div className="dashboard-header card">
        <div>
          <span className="pill">
            <ShieldCheck size={15} /> Admin Control Center
          </span>
          <h1>Placement Management Console</h1>
          <p className="dashboard-sub">
            Signed in as <strong>{user.name}</strong> ({user.email})
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {systemInfo && (
            <div className="mode-badge">
              DB: {systemInfo.database_mode === 'mongodb_atlas' ? 'MongoDB Atlas' : 'In-Memory'} •
              AI: {systemInfo.ai_mode === 'gemini_api' ? 'Gemini API' : 'Local'}
            </div>
          )}
          <div className="jwt-badge">Role: ADMIN</div>
        </div>
      </div>

      {stats && (
        <div className="kpi-grid">
          <div className="card kpi-card">
            <span>Students</span>
            <strong>{stats.total_students}</strong>
          </div>
          <div className="card kpi-card">
            <span>Companies</span>
            <strong>{stats.total_companies}</strong>
          </div>
          <div className="card kpi-card">
            <span>Question Bank</span>
            <strong>{stats.total_mcqs + stats.total_coding_problems}</strong>
          </div>
          <div className="card kpi-card">
            <span>Drives / Avg Score</span>
            <strong>
              {stats.total_drives} ({stats.average_score}%)
            </strong>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="alert alert-info" style={{ marginTop: '1rem' }}>
          <CheckCircle2 size={17} />
          <span>{notice}</span>
        </div>
      )}

      <div className="admin-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              className={`role-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="card placeholder-wrap">Loading management console...</div>
      ) : null}

      {!loading && activeTab === 'companies' && (
        <div className="admin-split">
          <form className="card auth-form" onSubmit={handleCreateCompany}>
            <h2>Add New Company</h2>
            <div className="form-group">
              <label>Company Name</label>
              <input
                required
                placeholder="e.g., Flipkart"
                value={companyForm.name}
                onChange={(e) => setCompanyForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Industry</label>
                <input
                  required
                  placeholder="E-Commerce"
                  value={companyForm.industry}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, industry: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Package</label>
                <input
                  required
                  placeholder="16.0 LPA"
                  value={companyForm.package_lpa}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, package_lpa: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Role Title</label>
                <input
                  required
                  placeholder="SDE-1"
                  value={companyForm.role_title}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, role_title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Difficulty</label>
                <select
                  className="form-select"
                  value={companyForm.difficulty}
                  onChange={(e) => setCompanyForm((p) => ({ ...p, difficulty: e.target.value }))}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <input
                required
                placeholder="Focus areas for this hiring drive"
                value={companyForm.description}
                onChange={(e) => setCompanyForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label>Skill Tags (comma separated)</label>
              <input
                placeholder="DSA, Python, System Design"
                value={companyForm.tagsText}
                onChange={(e) => setCompanyForm((p) => ({ ...p, tagsText: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> Add Company
            </button>
          </form>

          <div className="card">
            <h2 style={{ marginBottom: '1rem' }}>Configured Companies ({companies.length})</h2>
            <div className="admin-list">
              {companies.map((c) => (
                <div key={c.id} className="admin-row-card">
                  <div>
                    <strong>{c.name}</strong> — {c.role_title} ({c.package_lpa})
                    <div className="table-sub">
                      {c.difficulty} • Cutoffs: Apt {c.aptitude_cutoff}% / Tech{' '}
                      {c.technical_cutoff}% / Int {c.interview_cutoff}%
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDeleteCompany(c.id)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && activeTab === 'questions' && (
        <div className="admin-split">
          <form className="card auth-form" onSubmit={handleCreateMcq}>
            <h2>Add New MCQ</h2>
            <div className="form-row">
              <div className="form-group">
                <label>Round</label>
                <select
                  className="form-select"
                  value={mcqForm.round_type}
                  onChange={(e) => setMcqForm((p) => ({ ...p, round_type: e.target.value }))}
                >
                  <option value="aptitude">Aptitude</option>
                  <option value="technical">Technical</option>
                </select>
              </div>
              <div className="form-group">
                <label>Category</label>
                <input
                  required
                  value={mcqForm.category}
                  onChange={(e) => setMcqForm((p) => ({ ...p, category: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Question Prompt</label>
              <input
                required
                placeholder="Enter question text..."
                value={mcqForm.prompt}
                onChange={(e) => setMcqForm((p) => ({ ...p, prompt: e.target.value }))}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Option A</label>
                <input
                  required
                  value={mcqForm.opt0}
                  onChange={(e) => setMcqForm((p) => ({ ...p, opt0: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Option B</label>
                <input
                  required
                  value={mcqForm.opt1}
                  onChange={(e) => setMcqForm((p) => ({ ...p, opt1: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Option C</label>
                <input
                  required
                  value={mcqForm.opt2}
                  onChange={(e) => setMcqForm((p) => ({ ...p, opt2: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Option D</label>
                <input
                  required
                  value={mcqForm.opt3}
                  onChange={(e) => setMcqForm((p) => ({ ...p, opt3: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Correct Option</label>
                <select
                  className="form-select"
                  value={mcqForm.correct_index}
                  onChange={(e) => setMcqForm((p) => ({ ...p, correct_index: e.target.value }))}
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>
              <div className="form-group">
                <label>Difficulty</label>
                <select
                  className="form-select"
                  value={mcqForm.difficulty}
                  onChange={(e) => setMcqForm((p) => ({ ...p, difficulty: e.target.value }))}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Explanation</label>
              <input
                placeholder="Why is this option correct?"
                value={mcqForm.explanation}
                onChange={(e) => setMcqForm((p) => ({ ...p, explanation: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} /> Add Question
            </button>
          </form>

          <div className="card">
            <h2 style={{ marginBottom: '1rem' }}>
              Question Bank ({questions.mcqs.length} MCQs • {questions.coding_problems.length}{' '}
              Coding)
            </h2>
            <div className="admin-list">
              {questions.mcqs.map((q) => (
                <div key={q.id} className="admin-row-card">
                  <div>
                    <div className="drive-badges" style={{ marginBottom: '0.35rem' }}>
                      <span className="mode-badge">{q.round_type}</span>
                      <span className="mode-badge">{q.category}</span>
                    </div>
                    <strong>{q.prompt}</strong>
                    <div className="table-sub">
                      Answer: {q.options[q.correct_index]}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDeleteMcq(q.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {questions.coding_problems.map((p) => (
                <div key={p.id} className="admin-row-card">
                  <div>
                    <span className="mode-badge">coding • {p.function_name}()</span>
                    <div style={{ marginTop: '0.25rem' }}>
                      <strong>{p.title}</strong> ({p.difficulty})
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && activeTab === 'tests' && (
        <div className="card">
          <h2 style={{ marginBottom: '1rem' }}>Configure Round Cutoffs &amp; Test Durations</h2>
          <div className="admin-list">
            {companies.map((c) => {
              const draft = testDrafts[c.id] || {};
              return (
                <div key={c.id} className="test-config-row">
                  <div>
                    <strong>{c.name}</strong>
                    <div className="table-sub">{c.role_title}</div>
                  </div>
                  <div className="config-inputs">
                    <label>
                      Apt %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.aptitude_cutoff ?? 60}
                        onChange={(e) =>
                          setTestDrafts((p) => ({
                            ...p,
                            [c.id]: { ...p[c.id], aptitude_cutoff: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      Tech %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.technical_cutoff ?? 60}
                        onChange={(e) =>
                          setTestDrafts((p) => ({
                            ...p,
                            [c.id]: { ...p[c.id], technical_cutoff: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      Int %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.interview_cutoff ?? 60}
                        onChange={(e) =>
                          setTestDrafts((p) => ({
                            ...p,
                            [c.id]: { ...p[c.id], interview_cutoff: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      Apt Min
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={draft.aptitude_duration_min ?? 15}
                        onChange={(e) =>
                          setTestDrafts((p) => ({
                            ...p,
                            [c.id]: { ...p[c.id], aptitude_duration_min: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      Tech Min
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={draft.technical_duration_min ?? 30}
                        onChange={(e) =>
                          setTestDrafts((p) => ({
                            ...p,
                            [c.id]: { ...p[c.id], technical_duration_min: e.target.value },
                          }))
                        }
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSaveTestConfig(c.id)}
                  >
                    <Save size={14} /> Save
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!loading && activeTab === 'results' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h2 style={{ marginBottom: '1rem' }}>All Student Placement Results ({results.length})</h2>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Company</th>
                <th>Aptitude</th>
                <th>Technical</th>
                <th>Interview</th>
                <th>Overall</th>
                <th>Status</th>
                <th>Report</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.drive_id}>
                  <td>
                    <strong>{r.student_name}</strong>
                    <div className="table-sub">{r.student_email}</div>
                  </td>
                  <td>
                    <strong>{r.company_name}</strong>
                    <div className="table-sub">{r.allocation_mode}</div>
                  </td>
                  <td>{r.scores.aptitude !== null ? `${r.scores.aptitude}%` : '—'}</td>
                  <td>{r.scores.technical !== null ? `${r.scores.technical}%` : '—'}</td>
                  <td>{r.scores.interview !== null ? `${r.scores.interview}%` : '—'}</td>
                  <td>
                    <strong>{r.overall_score}%</strong>
                  </td>
                  <td>
                    <span className={`drive-status ${r.status}`}>{r.status.replace('_', ' ')}</span>
                  </td>
                  <td>
                    <Link to={`/drive/${r.drive_id}/results`} className="btn btn-secondary btn-sm">
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
