import { useEffect, useState } from 'react';
import { Building2, ClipboardCheck, Mic, Users } from 'lucide-react';
import AppShell from '../components/AppShell';
import { ErrorAlert, LoadingSpinner, StatCard, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

export default function AdminPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await apiRequest('/api/analytics/admin/overview');
        setOverview(data);
      } catch (err) {
        setError(err.message || 'Could not load admin overview.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <AppShell title="Admin Placement Overview" subtitle="Cohort analytics across registered students, tests, and interviews">
      {loading ? (
        <LoadingSpinner label="Loading cohort metrics..." />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} />
          {overview && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={Users} label="Registered Students" value={overview.total_students} accent="blue" />
                <StatCard
                  icon={ClipboardCheck}
                  label="Aptitude Tests Taken"
                  value={overview.total_aptitude_tests}
                  sublabel={`Avg score: ${overview.average_aptitude_score}%`}
                  accent="cyan"
                />
                <StatCard
                  icon={Mic}
                  label="AI Interviews Completed"
                  value={overview.total_interviews}
                  sublabel={`Avg score: ${overview.average_interview_score}%`}
                  accent="emerald"
                />
                <StatCard icon={Building2} label="Target Companies" value={overview.total_companies} accent="indigo" />
              </div>

              <div className="navy-card rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-white">Student Cohort Roster</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                        <th className="py-2.5 pr-4">Name</th>
                        <th className="py-2.5 pr-4">Email</th>
                        <th className="py-2.5 pr-4">Branch</th>
                        <th className="py-2.5 pr-4">Batch</th>
                        <th className="py-2.5">Skills</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {overview.students.map((st) => (
                        <tr key={st.id} className="text-slate-200">
                          <td className="py-3 pr-4 font-semibold text-white">{st.full_name}</td>
                          <td className="py-3 pr-4 text-slate-300">{st.email}</td>
                          <td className="py-3 pr-4">{st.branch}</td>
                          <td className="py-3 pr-4">{st.graduation_year}</td>
                          <td className="py-3">
                            <StatusBadge label={`${st.skills_count} skills`} variant="cyan" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
