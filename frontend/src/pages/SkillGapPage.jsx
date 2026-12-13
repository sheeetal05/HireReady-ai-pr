import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Target } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '../components/AppShell';
import { ErrorAlert, PageSkeleton, ProgressBar, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

export default function SkillGapPage() {
  const { user, updateUserState } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingSkill, setAddingSkill] = useState('');

  const loadSkillGap = useCallback(async () => {
    try {
      setError('');
      const res = await apiRequest('/api/portal/skill-gap');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to analyze skill gaps.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/portal/skill-gap')
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to analyze skill gaps.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAddSkillToProfile = async (skillName) => {
    if (!user) return;
    try {
      setAddingSkill(skillName);
      const updatedSkills = [...(user.skills || []), skillName];
      const profRes = await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: user.full_name || 'Student',
          college: user.college || 'Engineering Institute',
          degree: user.degree || 'B.E. / B.Tech',
          branch: user.branch || 'CSE',
          graduation_year: user.graduation_year || 2027,
          usn: user.usn || '',
          semester: user.semester || 6,
          cgpa: user.cgpa ?? 8.0,
          skills: updatedSkills,
          avatar_color: user.avatar_color || '#3B82F6',
          preparation_goals: user.preparation_goals || {
            target_role: 'Software Development Engineer',
            target_companies: [],
            daily_study_hours: 2,
            target_date: '',
            notes: '',
          },
        }),
      });
      updateUserState(profRes.profile);
      await loadSkillGap();
    } catch (err) {
      setError(err.message || 'Could not add skill to your profile.');
    } finally {
      setAddingSkill('');
    }
  };

  const chartData = (data?.company_gaps || []).slice(0, 8).map((c) => ({
    company: c.company_name,
    match: c.match_percentage,
  }));

  return (
    <AppShell
      title="Skill Gap Analysis"
      breadcrumb="Skill Gap Analysis"
      subtitle="Identify missing high-demand skills compared against target company requirements"
    >
      {loading ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorAlert message={error} onRetry={loadSkillGap} />
      ) : (
        <div className="space-y-6">
          <ErrorAlert message={error} onRetry={loadSkillGap} />

          {/* Summary Header */}
          <section className="navy-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Target className="h-5 w-5 text-violet-400" />
                Market Skill Coverage: {data.overall_coverage}%
              </h2>
              <p className="text-xs text-slate-400">
                {data.matched_skills.length} matched skills • {data.missing_skills.length} recommended skills to acquire
              </p>
            </div>
            <div className="w-full sm:w-64">
              <ProgressBar value={data.overall_coverage} height="h-2.5" />
            </div>
          </section>

          {/* Chart */}
          <div className="navy-card rounded-2xl p-5 sm:p-6">
            <h3 className="text-base font-bold text-white mb-4">Company Skill Match (%)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="company" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b1224',
                      borderColor: 'rgba(139,92,246,0.4)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="match" name="Skill Match %" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Missing vs Matched Skills */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-white">High-Priority Missing Skills</h3>
              {data.missing_skills.length === 0 ? (
                <p className="text-xs text-emerald-300">You cover every required skill across all listed companies!</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {data.missing_skills.map((item) => (
                    <div
                      key={item.skill}
                      className="rounded-xl border border-slate-800 bg-[#080f22] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">{item.skill}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          Requested by {item.demand_count} companies ({item.companies.slice(0, 3).join(', ')})
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={addingSkill === item.skill}
                        onClick={() => handleAddSkillToProfile(item.skill)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-blue-500/35 bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-blue-500/25 disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {addingSkill === item.skill ? 'Adding...' : 'Add Skill'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="navy-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-white">Company-by-Company Gap Breakdown</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {data.company_gaps.map((cg) => (
                  <div key={cg.company_id} className="rounded-xl border border-slate-800 bg-[#080f22] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{cg.company_name} — {cg.role}</span>
                      <StatusBadge label={`${cg.match_percentage}% match`} variant={cg.match_percentage >= 60 ? 'emerald' : 'amber'} />
                    </div>
                    <ProgressBar value={cg.match_percentage} height="h-1.5" />
                    <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                      {cg.matched_skills.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-300 px-2 py-0.5">
                          <CheckCircle2 className="h-3 w-3" /> {s}
                        </span>
                      ))}
                      {cg.missing_skills.map((s) => (
                        <span key={s} className="rounded-md bg-rose-500/10 text-rose-300 px-2 py-0.5">
                          Missing: {s}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
