import { useEffect, useState } from 'react';
import { Trophy, Medal, Filter } from 'lucide-react';
import { analyticsApi } from '../api/client';

export default function LeaderboardPage() {
  const [entries, setEntries] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    analyticsApi
      .getLeaderboard(selectedCompany)
      .then((rows) => {
        if (!active) return;
        setEntries(rows);
        if (!selectedCompany) {
          const unique = [];
          const seen = new Set();
          rows.forEach((r) => {
            if (!seen.has(r.company_id)) {
              seen.add(r.company_id);
              unique.push({ id: r.company_id, name: r.company_name });
            }
          });
          setCompanies(unique);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCompany]);

  return (
    <div className="container">
      <div className="dashboard-header card">
        <div>
          <span className="pill">
            <Trophy size={15} /> Campus Placement Rankings
          </span>
          <h1>Student Leaderboard</h1>
          <p className="dashboard-sub">
            Top placement simulation scores across Aptitude, Technical Coding, and AI Voice Interview.
          </p>
        </div>

        <div className="filter-select-wrap">
          <Filter size={16} />
          <select
            aria-label="Filter leaderboard by company"
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            className="select-input"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem', overflowX: 'auto' }}>
        {loading ? (
          <p style={{ textAlign: 'center', padding: '1rem' }}>Loading rankings...</p>
        ) : entries.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-secondary)' }}>
            No completed assessment drives yet.
          </p>
        ) : (
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student</th>
                <th>Company</th>
                <th>Aptitude</th>
                <th>Technical</th>
                <th>Interview</th>
                <th>Overall</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => (
                <tr key={row.drive_id}>
                  <td>
                    <span className={`rank-badge rank-${row.rank <= 3 ? row.rank : 'other'}`}>
                      {row.rank <= 3 ? <Medal size={14} /> : null} #{row.rank}
                    </span>
                  </td>
                  <td>
                    <strong>{row.student_name}</strong>
                    <div className="table-sub">
                      {row.college || 'Student'}
                      {row.branch ? ` • ${row.branch}` : ''}
                    </div>
                  </td>
                  <td>
                    <strong>{row.company_name}</strong>
                    <div className="table-sub">{row.role_title}</div>
                  </td>
                  <td>{row.aptitude_score !== null ? `${row.aptitude_score}%` : '—'}</td>
                  <td>{row.technical_score !== null ? `${row.technical_score}%` : '—'}</td>
                  <td>{row.interview_score !== null ? `${row.interview_score}%` : '—'}</td>
                  <td>
                    <strong>{row.overall_score}%</strong>
                  </td>
                  <td>
                    <span className={`drive-status ${row.status}`}>
                      {row.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
