import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Code2,
  Lock,
  Mic,
  Play,
  XCircle,
} from 'lucide-react';
import { companiesApi } from '../api/client';

const ROUND_CONFIG = {
  aptitude: {
    title: 'Aptitude Tests',
    pill: 'Round 1 Assessment',
    subtitle:
      '40 curated Quantitative, Logical Reasoning, and Verbal Ability MCQs with topic-wise mistake analysis.',
    icon: BrainCircuit,
    tips: [
      'No negative marking — attempt all 40 questions before submitting.',
      'Clearing the company cutoff automatically unlocks Technical Assessments.',
    ],
  },
  technical: {
    title: 'Technical Assessments',
    pill: 'Round 2 Assessment',
    subtitle:
      'Core CS multiple-choice questions paired with live sandboxed Python coding challenges.',
    icon: Code2,
    tips: [
      'Use "Run Sample Tests" to validate edge cases before submitting Round 2.',
      'Score combines 50% Technical MCQs and 50% Python Coding test cases.',
    ],
  },
  interview: {
    title: 'AI Mock Interviews',
    pill: 'Round 3 Assessment',
    subtitle:
      'Simulated company-tailored interview room with webcam preview, voice/video recording, and AI feedback.',
    icon: Mic,
    tips: [
      'Toggle your candidate camera and record spoken/video responses per question.',
      'Structure answers clearly with problem, approach, tradeoffs, and measurable outcomes.',
    ],
  },
};

export default function RoundHubPage({ roundKey }) {
  const navigate = useNavigate();
  const cfg = ROUND_CONFIG[roundKey];
  const Icon = cfg.icon;

  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([companiesApi.getMyDrives(), companiesApi.list()])
      .then(([myDrives, compList]) => {
        if (!active) return;
        setDrives(myDrives);
        setCompanies(compList);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load assessment rounds.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function quickStartCompany(companyId) {
    setStartingId(companyId);
    setError('');
    try {
      const res = await companiesApi.startDrive({ mode: 'manual', company_id: companyId });
      navigate(`/drive/${res.drive.id}/aptitude`);
    } catch (err) {
      setError(err.message || 'Could not start drive.');
      setStartingId(null);
    }
  }

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <span className="pill">
            <Icon size={14} /> {cfg.pill}
          </span>
          <h1>{cfg.title}</h1>
          <p className="dashboard-sub">{cfg.subtitle}</p>
        </div>
        <Link to="/student/companies" className="btn btn-primary">
          <Building2 size={16} /> Target Companies
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.4rem' }}>
        <h2 style={{ fontSize: '1.02rem', marginBottom: '0.65rem' }}>Preparation Guidelines</h2>
        <ul className="analytics-list">
          {cfg.tips.map((tip, idx) => (
            <li key={idx}>{tip}</li>
          ))}
        </ul>
      </div>

      {loading ? (
        <div className="card placeholder-wrap">Loading your {cfg.title.toLowerCase()}...</div>
      ) : drives.length === 0 ? (
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.45rem' }}>
            Start a Company Drive to Unlock {cfg.title}
          </h2>
          <p className="dashboard-sub" style={{ marginBottom: '1rem' }}>
            {roundKey === 'aptitude'
              ? 'Pick any company below to start your Aptitude test immediately:'
              : 'Select a company below to begin Round 1 (Aptitude) and unlock subsequent rounds:'}
          </p>
          <div className="companies-grid">
            {companies.slice(0, 3).map((comp) => (
              <div key={comp.id} className="company-card">
                <div className="company-role-row">
                  <strong>{comp.name}</strong>
                  <span className="package-pill">{comp.package_lpa}</span>
                </div>
                <span className="table-sub">{comp.role_title}</span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={startingId !== null}
                  onClick={() => quickStartCompany(comp.id)}
                >
                  <Play size={14} />
                  {startingId === comp.id ? 'Starting...' : 'Start Round 1'}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="companies-grid">
          {drives.map((drive) => {
            const status = drive.round_statuses[roundKey];
            const score = drive.scores[roundKey];
            const cutoff = drive.cutoffs[roundKey];

            return (
              <article key={drive.id} className="company-card">
                <div className="company-card-top">
                  <div>
                    <h3>{drive.company_name}</h3>
                    <span className="company-industry">{drive.role_title}</span>
                  </div>
                  <span className={`round-badge ${status}`}>
                    {status === 'passed' && <CheckCircle2 size={13} />}
                    {status === 'failed' && <XCircle size={13} />}
                    {status === 'locked' && <Lock size={13} />}
                    {status}
                  </span>
                </div>

                <div className="cutoff-row">
                  <span>Cutoff: {cutoff}%</span>
                  <span>{score !== null ? `Your Score: ${score}%` : 'Not attempted'}</span>
                </div>

                {status === 'unlocked' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-full btn-sm"
                    onClick={() => navigate(`/drive/${drive.id}/${roundKey}`)}
                  >
                    Enter {cfg.title} <ArrowRight size={14} />
                  </button>
                ) : status === 'passed' || status === 'failed' ? (
                  <Link
                    to={`/drive/${drive.id}/results`}
                    className="btn btn-secondary btn-full btn-sm"
                  >
                    View Performance Report
                  </Link>
                ) : (
                  <button type="button" className="btn btn-secondary btn-full btn-sm" disabled>
                    <Lock size={14} /> Clear Previous Round First
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
