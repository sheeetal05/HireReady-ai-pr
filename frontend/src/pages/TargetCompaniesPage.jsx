import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Eye,
  Filter,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { companiesApi } from '../api/client';

const PACKAGE_FILTERS = [
  { key: 'all', label: 'All Packages' },
  { key: 'under10', label: 'Under 10 LPA' },
  { key: '10to20', label: '10–20 LPA' },
  { key: 'above20', label: '20+ LPA' },
];

const DIFFICULTY_FILTERS = ['All', 'Easy', 'Medium', 'Hard'];

function parseLpa(packageStr) {
  const num = parseFloat(String(packageStr || '0').replace(/[^0-9.]/g, ''));
  return Number.isNaN(num) ? 0 : num;
}

function getInitials(name) {
  return (name || 'CO')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function computeDriveProgress(drive) {
  if (!drive) return 0;
  const passed = Object.values(drive.round_statuses || {}).filter((s) => s === 'passed').length;
  const attempted = Object.values(drive.scores || {}).filter((s) => s !== null).length;
  const failed = Math.max(0, attempted - passed);
  return Math.round(Math.min(100, ((passed + 0.5 * failed) / 3) * 100));
}

export default function TargetCompaniesPage() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [drives, setDrives] = useState([]);
  const [packageFilter, setPackageFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [detailCompany, setDetailCompany] = useState(null);
  const [startingId, setStartingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([companiesApi.list(), companiesApi.getMyDrives()])
      .then(([companyList, myDrives]) => {
        if (!active) return;
        setCompanies(companyList);
        setDrives(myDrives);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load companies.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const latestDriveByCompany = useMemo(() => {
    const map = {};
    drives.forEach((d) => {
      if (!map[d.company_id]) {
        map[d.company_id] = d;
      }
    });
    return map;
  }, [drives]);

  const categories = useMemo(
    () => Array.from(new Set(companies.map((c) => c.industry).filter(Boolean))),
    [companies]
  );
  const roles = useMemo(
    () => Array.from(new Set(companies.map((c) => c.role_title).filter(Boolean))),
    [companies]
  );
  const skills = useMemo(
    () => Array.from(new Set(companies.flatMap((c) => c.tags || []))),
    [companies]
  );

  const filteredCompanies = companies
    .filter((c) => difficultyFilter === 'All' || c.difficulty === difficultyFilter)
    .filter((c) => {
      const lpa = parseLpa(c.package_lpa);
      if (packageFilter === 'under10') return lpa < 10;
      if (packageFilter === '10to20') return lpa >= 10 && lpa <= 20;
      if (packageFilter === 'above20') return lpa > 20;
      return true;
    })
    .filter((c) => !categoryFilter || c.industry === categoryFilter)
    .filter((c) => !roleFilter || c.role_title === roleFilter)
    .filter((c) => !skillFilter || (c.tags || []).includes(skillFilter));

  function resetFilters() {
    setPackageFilter('all');
    setDifficultyFilter('All');
    setCategoryFilter('');
    setRoleFilter('');
    setSkillFilter('');
  }

  async function handleStartPreparation(company) {
    const existing = latestDriveByCompany[company.id];
    if (existing && existing.status === 'in_progress') {
      navigate(`/drive/${existing.id}/${existing.current_round}`);
      return;
    }

    setStartingId(company.id);
    setError('');
    try {
      const res = await companiesApi.startDrive({ mode: 'manual', company_id: company.id });
      navigate(`/drive/${res.drive.id}/aptitude`);
    } catch (err) {
      setError(err.message || 'Unable to start company preparation.');
      setStartingId(null);
    }
  }

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <span className="pill">
            <Building2 size={14} /> Company Tracks
          </span>
          <h1>Target Companies</h1>
          <p className="dashboard-sub">
            Compare company CTC ranges, cutoffs, roles, and required skills before starting a drive.
          </p>
        </div>
        <span className="mode-badge">{filteredCompanies.length} Companies Shown</span>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {/* Visually separated Filter Panel */}
      <section className="card company-filter-panel" aria-label="Company filters">
        <div className="filter-panel-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <Filter size={17} color="#818cf8" />
            <span>Filter Target Companies</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </button>
        </div>

        <div className="filter-groups-grid">
          <div className="filter-group-box">
            <span className="filter-group-label">Package Range (CTC)</span>
            <div className="filter-pills">
              {PACKAGE_FILTERS.map((pkg) => (
                <button
                  key={pkg.key}
                  type="button"
                  className={`filter-pill ${packageFilter === pkg.key ? 'active' : ''}`}
                  onClick={() => setPackageFilter(pkg.key)}
                >
                  {pkg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group-box">
            <span className="filter-group-label">Difficulty Level</span>
            <div className="filter-pills">
              {DIFFICULTY_FILTERS.map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`filter-pill ${difficultyFilter === level ? 'active' : ''}`}
                  onClick={() => setDifficultyFilter(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-select-grid">
          <div className="form-group">
            <label htmlFor="filter-category">Company Category</label>
            <select
              id="filter-category"
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-role">Job Role</label>
            <select
              id="filter-role"
              className="form-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">All Job Roles</option>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-skill">Required Skills</label>
            <select
              id="filter-skill"
              className="form-select"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
            >
              <option value="">All Skills</option>
              {skills.map((sk) => (
                <option key={sk} value={sk}>
                  {sk}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="card placeholder-wrap">Loading target companies...</div>
      ) : filteredCompanies.length === 0 ? (
        <div className="card placeholder-wrap">
          <p>No companies match your current filters.</p>
          <button type="button" className="btn btn-secondary" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="companies-grid">
          {filteredCompanies.map((company) => {
            const drive = latestDriveByCompany[company.id];
            const progress = computeDriveProgress(drive);
            const hasActiveDrive = drive && drive.status === 'in_progress';

            return (
              <article key={company.id} className="company-card">
                <div className="company-card-top">
                  <div className="company-title-row">
                    <div className="company-initials-avatar">{getInitials(company.name)}</div>
                    <div>
                      <h3>{company.name}</h3>
                      <span className="company-industry">{company.industry}</span>
                    </div>
                  </div>
                  <span className={`diff-badge ${company.difficulty.toLowerCase()}`}>
                    {company.difficulty}
                  </span>
                </div>

                <div className="company-role-row">
                  <strong>{company.role_title}</strong>
                  <span className="package-pill">{company.package_lpa}</span>
                </div>

                <div className="tag-list">
                  {(company.tags || []).map((tag) => (
                    <span key={tag} className="skill-tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <div>
                  <div className="feedback-top" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <span>Preparation Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className="company-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setDetailCompany(company)}
                  >
                    <Eye size={14} /> View Details
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={startingId !== null}
                    onClick={() => handleStartPreparation(company)}
                  >
                    <Play size={14} />
                    {startingId === company.id
                      ? 'Starting...'
                      : hasActiveDrive
                      ? 'Continue'
                      : 'Start Prep'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {detailCompany && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="card modal-card">
            <div className="widget-title-row">
              <div className="company-title-row">
                <div className="company-initials-avatar">{getInitials(detailCompany.name)}</div>
                <div>
                  <h2>{detailCompany.name}</h2>
                  <span className="company-industry">{detailCompany.industry}</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDetailCompany(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="company-role-row" style={{ marginBottom: '0.85rem' }}>
              <strong>Eligible Role: {detailCompany.role_title}</strong>
              <span className="package-pill">{detailCompany.package_lpa}</span>
            </div>

            <p className="company-desc" style={{ marginBottom: '1rem' }}>
              {detailCompany.description}
            </p>

            <div className="breakdown-list" style={{ marginBottom: '1.15rem' }}>
              <div className="breakdown-item">
                <strong>Round 1: Aptitude Assessment</strong>
                <div className="table-sub">
                  Cutoff: {detailCompany.aptitude_cutoff}% • Duration:{' '}
                  {detailCompany.aptitude_duration_min} mins
                </div>
              </div>
              <div className="breakdown-item">
                <strong>Round 2: Technical &amp; Coding</strong>
                <div className="table-sub">
                  Cutoff: {detailCompany.technical_cutoff}% • Duration:{' '}
                  {detailCompany.technical_duration_min} mins
                </div>
              </div>
              <div className="breakdown-item">
                <strong>Round 3: AI Mock Interview</strong>
                <div className="table-sub">Cutoff: {detailCompany.interview_cutoff}%</div>
              </div>
            </div>

            <div className="tag-list" style={{ marginBottom: '1.25rem' }}>
              {(detailCompany.tags || []).map((tag) => (
                <span key={tag} className="skill-tag">
                  {tag}
                </span>
              ))}
            </div>

            <div className="company-card-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDetailCompany(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleStartPreparation(detailCompany)}
              >
                <Play size={15} /> Start Preparation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
