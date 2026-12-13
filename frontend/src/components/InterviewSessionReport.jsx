import { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getStoredToken } from '../api/client';
import { ProgressBar, StatusBadge } from './UIPrimitives';

function AuthenticatedAudioPlayer({ sessionId, questionIndex }) {
  const [audioUrl, setAudioUrl] = useState('');
  const [loadErr, setLoadErr] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    const token = getStoredToken();
    const base = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
    fetch(`${base}/api/interviews/${sessionId}/audio/${questionIndex}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error('Audio unavailable');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setAudioUrl(objectUrl);
      })
      .catch(() => {
        if (active) setLoadErr(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [sessionId, questionIndex]);

  if (loadErr) {
    return <span className="text-[11px] text-slate-400">Saved audio playback unavailable.</span>;
  }
  if (!audioUrl) {
    return <span className="text-[11px] text-slate-400">Loading audio playback...</span>;
  }
  return <audio controls src={audioUrl} className="w-full h-9 mt-1" />;
}

export default function InterviewSessionReport({ session, onBackToSetup }) {
  const turns = session.turns || [];
  const questions = session.questions || [];
  const hasEvaluatedScores = session.has_evaluated_scores !== false && session.overall_score > 0;
  const integrity = session.integrity || {};
  const integrityEvents = integrity.events || [];

  const evaluationChartData = session.scores
    ? [
        { metric: 'Communication', score: session.scores.communication },
        { metric: 'Confidence', score: session.scores.confidence },
        { metric: 'Technical', score: session.scores.technical_accuracy },
        { metric: 'Answer Quality', score: session.scores.answer_quality },
      ]
    : [];

  const integrityStatus = integrity.status || 'No issues detected';
  const isFlagged = integrityStatus === 'FLAGGED_FOR_REVIEW' || integrityStatus === 'Flagged for review';
  const integrityVariant =
    isFlagged
      ? 'rose'
      : integrityStatus === 'Multiple attention anomalies detected'
      ? 'amber'
      : integrityStatus === 'Minor interruptions'
      ? 'cyan'
      : 'emerald';

  return (
    <div className="space-y-6">
      {/* SECTION 1: Academic / Interview Performance Report */}
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 navy-card rounded-3xl p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge label="Academic Performance Report" variant="emerald" />
                <button
                  type="button"
                  onClick={onBackToSetup}
                  className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                >
                  New Session →
                </button>
              </div>
              <h2 className="text-2xl font-extrabold text-white mt-3">
                {hasEvaluatedScores ? 'Overall Interview Score' : 'Audio Responses Recorded'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {session.company_name} • {session.job_role} ({session.difficulty})
              </p>
            </div>

            {hasEvaluatedScores ? (
              <div className="flex items-center gap-4 py-2">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-violet-500 text-2xl font-extrabold text-white shadow-xl">
                  {session.overall_score}%
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-sky-400" />
                    {session.overall_score >= 80
                      ? 'Strong Hire Signal'
                      : session.overall_score >= 60
                      ? 'Promising Contender'
                      : 'Needs Targeted Practice'}
                  </div>
                  <p className="text-xs text-slate-300">
                    {turns.length} of {questions.length || turns.length} responses evaluated
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-blue-500/30 bg-blue-950/35 p-4 text-xs text-sky-100 space-y-1.5">
                <div className="font-bold text-sky-300 flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4" />
                  Audio Saved Without AI Grading
                </div>
                <p>
                  Your {turns.length} recorded audio response(s) are available for replay below. Direct AI audio evaluation requires <code>GEMINI_API_KEY</code> configured on the backend; no synthetic score was fabricated.
                </p>
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Recommendations
              </h4>
              <ul className="space-y-2">
                {(session.recommendations || []).map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 navy-card rounded-3xl p-6 space-y-5">
            <h3 className="text-base font-bold text-white">Performance Rubric Breakdown</h3>
            {hasEvaluatedScores ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {evaluationChartData.map((m) => (
                    <div key={m.metric} className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-2">
                      <div className="text-xs text-slate-400">{m.metric}</div>
                      <div className="text-xl font-extrabold text-white">{m.score}%</div>
                      <ProgressBar value={m.score} height="h-1.5" />
                    </div>
                  ))}
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={evaluationChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                      <XAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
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
                      <Bar dataKey="score" name="Score %" fill="#6366f1" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-6 text-center space-y-2">
                <Play className="h-7 w-7 mx-auto text-sky-400" />
                <div className="text-sm font-bold text-white">Audio Playback Ready</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Replay each of your recorded spoken responses in the transcript section below. Switch to Optional Text Mode or configure <code>GEMINI_API_KEY</code> for scored AI rubrics.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Turn-by-turn Transcript & Audio Replay */}
        <div className="navy-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Question Responses & Playback</h3>
          <div className="space-y-4">
            {turns.map((t, idx) => {
              const turnEval = t.feedback?.evaluated !== false && t.feedback?.answer_quality != null;
              return (
                <div key={idx} className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-400">
                      Question {idx + 1} • {t.topic || 'Interview'}
                    </span>
                    <StatusBadge
                      label={turnEval ? `Quality: ${t.feedback.answer_quality}%` : 'Audio Recorded'}
                      variant={turnEval ? 'cyan' : 'blue'}
                    />
                  </div>
                  <p className="text-sm font-semibold text-white">{t.question}</p>

                  {t.audio ? (
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-1">
                      <div className="text-[11px] font-semibold text-sky-300">
                        Recorded Audio Response ({t.audio.duration_seconds}s)
                      </div>
                      <AuthenticatedAudioPlayer sessionId={session.id} questionIndex={t.question_index} />
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs text-slate-300">
                      <span className="font-semibold text-slate-200">Your Answer ({t.answer_mode}): </span>
                      {t.answer}
                    </div>
                  )}

                  <div className="rounded-xl bg-blue-950/35 border border-blue-500/20 p-3 text-xs text-sky-100">
                    <span className="font-semibold text-sky-300">Feedback: </span>
                    {t.feedback?.summary}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECTION 2: Separate Interview Integrity Report */}
      <section className="navy-card rounded-3xl p-6 space-y-5 border-indigo-500/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <StatusBadge label="Separate Integrity Summary" variant={integrityVariant} />
            <h3 className="text-lg font-bold text-white mt-2 flex items-center gap-2">
              {isFlagged ? (
                <ShieldAlert className="h-5 w-5 text-rose-400" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
              )}
              Interview Session Integrity Report
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Automated browser focus and local attention indicators — kept separate from academic scoring.
            </p>
          </div>
          <StatusBadge label={`Status: ${integrityStatus}`} variant={integrityVariant} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-1">
            <div className="text-slate-400 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-sky-400" /> Session Window
            </div>
            <div className="font-semibold text-white">
              Start: {session.created_at ? new Date(session.created_at).toLocaleString() : '—'}
            </div>
            <div className="text-slate-400">
              End: {session.completed_at ? new Date(session.completed_at).toLocaleString() : 'In progress'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-1">
            <div className="text-slate-400 flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-sky-400" /> Camera & Questions
            </div>
            <div className="font-semibold text-white">
              Questions Answered: {turns.length} / {questions.length || turns.length}
            </div>
            <div className="text-slate-400">
              Camera Consent: {integrity.camera_consented ? 'Consented' : 'Not Consented'}
              {integrity.camera_toggled_off_count > 0 ? ` (Toggled off ${integrity.camera_toggled_off_count}x)` : ''}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-1">
            <div className="text-slate-400 flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" /> Tab & Focus Incidents
            </div>
            <div className="font-semibold text-white">
              Tab-Switch Incidents: {integrity.tab_switch_count || 0}
            </div>
            <div className="text-slate-400">
              Focus Warnings: {integrity.focus_warning_count || 0} / 3
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-1">
            <div className="text-slate-400 flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-violet-400" /> Attention & Face Events
            </div>
            <div className="font-semibold text-white">
              Attention Anomalies: {integrity.attention_anomaly_count || 0}
            </div>
            <div className="text-slate-400">
              Face Visibility Losses: {integrity.face_visibility_interruptions || 0}
            </div>
          </div>
        </div>

        {/* Chronological Event Log */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="text-xs font-bold text-slate-300">Recorded Integrity Events ({integrityEvents.length})</div>
          {integrityEvents.length === 0 ? (
            <p className="text-xs text-emerald-300">
              No focus switches, sustained gaze anomalies, or face visibility interruptions recorded during this session.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {integrityEvents.map((ev, i) => (
                <div
                  key={ev.id || i}
                  className="rounded-xl border border-slate-800 bg-[#080f22] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={ev.category === 'focus' ? 'Tab / Focus' : ev.category === 'camera' ? 'Camera' : 'Attention'}
                      variant={ev.category === 'focus' ? 'rose' : ev.category === 'camera' ? 'cyan' : 'amber'}
                    />
                    <span className="font-semibold text-white">{ev.event_type}</span>
                    {ev.detail && <span className="text-slate-400">— {ev.detail}</span>}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
