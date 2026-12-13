import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Eye,
  History,
  Mic,
  MicOff,
  Play,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { EmptyState, ProgressBar, StatusBadge } from './UIPrimitives';

const JOB_ROLES = [
  'Software Development Engineer',
  'Full Stack Engineer',
  'Backend Engineer',
  'Frontend Developer',
  'Data Analyst',
];

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Hard'];

export default function PreInterviewSetup({
  companies,
  selectedCompanyId,
  setSelectedCompanyId,
  jobRole,
  setJobRole,
  difficulty,
  setDifficulty,
  roundFocus = 'mixed',
  setRoundFocus,
  responseMode,
  setResponseMode,
  directAudioEnabled,
  history,
  submitting,
  onStart,
  onDevQuickStart,
  onSelectHistory,
}) {
  const [camStatus, setCamStatus] = useState('not_checked'); // 'not_checked' | 'checking' | 'granted' | 'denied' | 'unavailable'
  const [camPreviewOn, setCamPreviewOn] = useState(true);
  const [camError, setCamError] = useState('');

  const [micStatus, setMicStatus] = useState('not_checked'); // 'not_checked' | 'checking' | 'granted' | 'denied' | 'unavailable'
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState('');

  const [cameraConsent, setCameraConsent] = useState(false);
  const [micConsent, setMicConsent] = useState(false);

  const previewVideoRef = useRef(null);
  const camStreamRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const levelIntervalRef = useRef(null);

  const stopPreviewStreams = () => {
    if (levelIntervalRef.current) {
      clearInterval(levelIntervalRef.current);
      levelIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopPreviewStreams();
    };
  }, []);

  useEffect(() => {
    if (previewVideoRef.current && camStreamRef.current) {
      previewVideoRef.current.srcObject = camPreviewOn ? camStreamRef.current : null;
    }
  }, [camPreviewOn]);

  const handleCheckCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamStatus('unavailable');
      setCamError('Camera API is unavailable in this browser or non-HTTPS context.');
      return;
    }
    try {
      setCamStatus('checking');
      setCamError('');
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      });
      camStreamRef.current = stream;
      setCamPreviewOn(true);
      setCamStatus('granted');
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      setCamStatus(denied ? 'denied' : 'unavailable');
      setCamError(
        denied
          ? 'Camera permission was denied. Please allow webcam access in your browser settings.'
          : 'No webcam device detected or camera is currently in use by another app.'
      );
    }
  };

  const handleTogglePreviewCamera = () => {
    if (!camStreamRef.current) return;
    const next = !camPreviewOn;
    camStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamPreviewOn(next);
  };

  const handleCheckMicrophone = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus('unavailable');
      setMicError('Microphone API is unavailable in this browser.');
      return;
    }
    try {
      setMicStatus('checking');
      setMicError('');
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (levelIntervalRef.current) {
        clearInterval(levelIntervalRef.current);
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setMicStatus('granted');

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        levelIntervalRef.current = setInterval(() => {
          analyser.getByteFrequencyData(buf);
          const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
          setMicLevel(Math.min(100, Math.round((avg / 75) * 100)));
        }, 120);
      }
    } catch (err) {
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      setMicStatus(denied ? 'denied' : 'unavailable');
      setMicError(
        denied
          ? 'Microphone permission was denied. Allow mic access or use optional Text Interview Mode.'
          : 'No working microphone detected.'
      );
    }
  };

  const canStart =
    cameraConsent &&
    camStatus === 'granted' &&
    (responseMode === 'text' || (micConsent && micStatus === 'granted')) &&
    !submitting;

  const handleSubmitStart = (e) => {
    e.preventDefault();
    if (!canStart) return;
    // Release setup preview tracks cleanly before active interview acquires its session stream
    stopPreviewStreams();
    onStart({
      cameraConsent,
      micConsent: responseMode === 'voice_audio' ? micConsent : false,
    });
  };

  const camBadge =
    camStatus === 'granted'
      ? { label: camPreviewOn ? 'Connected' : 'Camera Off', variant: camPreviewOn ? 'emerald' : 'amber' }
      : camStatus === 'denied'
      ? { label: 'Permission Denied', variant: 'rose' }
      : camStatus === 'unavailable'
      ? { label: 'Unavailable', variant: 'rose' }
      : { label: 'Not Checked', variant: 'slate' };

  const micBadge =
    micStatus === 'granted'
      ? { label: 'Ready', variant: 'emerald' }
      : micStatus === 'denied'
      ? { label: 'Permission Denied', variant: 'rose' }
      : micStatus === 'unavailable'
      ? { label: 'Unavailable', variant: 'rose' }
      : { label: 'Not Checked', variant: 'slate' };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Configuration + Hardware Check + Consent */}
      <form onSubmit={handleSubmitStart} className="lg:col-span-8 navy-card rounded-3xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <StatusBadge label="Pre-Interview Setup & Hardware Check" variant="cyan" />
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-2">
              Configure AI Voice & Webcam Interview
            </h2>
          </div>
          <StatusBadge
            label={directAudioEnabled ? 'Gemini Audio AI: Active' : 'Audio Recording Mode'}
            variant={directAudioEnabled ? 'emerald' : 'blue'}
          />
        </div>

        {/* Company, Role, Difficulty, Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Target Company
            </label>
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.role} ({c.difficulty})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Job Role
            </label>
            <select
              value={JOB_ROLES.includes(jobRole) ? jobRole : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setJobRole(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {JOB_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              {!JOB_ROLES.includes(jobRole) && <option value="custom">{jobRole}</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Difficulty
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    difficulty === diff
                      ? 'border-blue-500 bg-blue-600/25 text-white'
                      : 'border-slate-700/80 bg-[#080f22] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {setRoundFocus && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Interview Round Focus
              </label>
              <select
                value={roundFocus}
                onChange={(e) => setRoundFocus(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-[#080f22] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="mixed">Balanced (Company Technical + HR Behavioral)</option>
                <option value="company_technical">Company-Specific Technical & Scenario Round</option>
                <option value="hr_behavioral">HR & Behavioral Leadership Round</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Interview Response Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setResponseMode('voice_audio')}
                className={`rounded-xl border py-2 px-3 text-xs font-bold transition inline-flex items-center justify-center gap-1.5 ${
                  responseMode === 'voice_audio'
                    ? 'border-violet-400 bg-violet-600/25 text-white'
                    : 'border-slate-800 bg-[#080f22] text-slate-400 hover:text-white'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                Voice Audio
              </button>
              <button
                type="button"
                onClick={() => setResponseMode('text')}
                className={`rounded-xl border py-2 px-3 text-xs font-bold transition ${
                  responseMode === 'text'
                    ? 'border-sky-400 bg-blue-600/25 text-white'
                    : 'border-slate-800 bg-[#080f22] text-slate-400 hover:text-white'
                }`}
              >
                Optional Text Mode
              </button>
            </div>
          </div>
        </div>

        {/* Camera & Microphone Check */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
          {/* Webcam Check */}
          <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-sky-400" />
                1. Webcam Check (Required)
              </span>
              <StatusBadge label={camBadge.label} variant={camBadge.variant} />
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-800 bg-[#050914] flex items-center justify-center">
              <video
                ref={previewVideoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover scale-x-[-1] ${
                  camStatus === 'granted' && camPreviewOn ? 'block' : 'hidden'
                }`}
              />
              {(camStatus !== 'granted' || !camPreviewOn) && (
                <div className="text-center px-4 text-xs text-slate-400 space-y-1">
                  <CameraOff className="h-6 w-6 mx-auto text-slate-500" />
                  <div>
                    {camStatus === 'granted' && !camPreviewOn
                      ? 'Camera preview paused'
                      : 'Click "Test Camera" to verify webcam preview'}
                  </div>
                </div>
              )}
            </div>

            {camError && <p className="text-[11px] text-rose-300">{camError}</p>}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCheckCamera}
                className="flex-1 rounded-xl border border-blue-500/35 bg-blue-500/15 py-2 text-xs font-semibold text-sky-200 hover:bg-blue-500/25 transition"
              >
                {camStatus === 'checking' ? 'Requesting...' : camStatus === 'granted' ? 'Re-check Camera' : 'Test Camera'}
              </button>
              {camStatus === 'granted' && (
                <button
                  type="button"
                  onClick={handleTogglePreviewCamera}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                >
                  {camPreviewOn ? 'Cam Off' : 'Cam On'}
                </button>
              )}
            </div>
          </div>

          {/* Microphone Check */}
          <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-violet-400" />
                  2. Microphone Check {responseMode === 'voice_audio' ? '(Required)' : '(Optional)'}
                </span>
                <StatusBadge label={micBadge.label} variant={micBadge.variant} />
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#050914] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    {micStatus === 'granted' ? (
                      <Mic className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <MicOff className="h-4 w-4 text-slate-500" />
                    )}
                    {micStatus === 'granted' ? 'Speak to test input level' : 'Click "Test Microphone" below'}
                  </span>
                  <span className="font-bold text-sky-400">{micLevel}%</span>
                </div>
                <ProgressBar value={micLevel} height="h-2.5" colorClass="from-emerald-400 to-sky-400" />
                <p className="text-[11px] text-slate-400">
                  {responseMode === 'voice_audio'
                    ? 'Your spoken answers are recorded locally with MediaRecorder so you can replay before submitting.'
                    : 'Text interview mode is selected — you will type your answers directly.'}
                </p>
              </div>

              {micError && <p className="text-[11px] text-rose-300">{micError}</p>}
            </div>

            <button
              type="button"
              onClick={handleCheckMicrophone}
              className="w-full rounded-xl border border-violet-500/35 bg-violet-500/15 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 transition"
            >
              {micStatus === 'checking' ? 'Requesting...' : micStatus === 'granted' ? 'Re-test Microphone' : 'Test Microphone'}
            </button>
          </div>
        </div>

        {/* Privacy Notice & Explicit Consent */}
        <div className="rounded-2xl border border-blue-500/25 bg-blue-950/25 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 space-y-1 leading-relaxed">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-violet-400" />
                Monitoring & Privacy Disclosure
              </div>
              <p>
                During the active interview, local browser processing checks face visibility and sustained attention patterns, while tab/window focus events are logged. <strong>Raw webcam video and images are never stored or uploaded</strong>, and the camera automatically turns off when you finish or exit. Brief glances, blinking, and reading questions do not trigger warnings.
              </p>
              {!directAudioEnabled && responseMode === 'voice_audio' && (
                <p className="text-amber-300">
                  Note: Direct AI audio grading requires <code>GEMINI_API_KEY</code> on the backend. Without it, your recorded audio will still be saved for playback and clearly marked as ungraded.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs text-slate-200">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cameraConsent}
                onChange={(e) => setCameraConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-violet-500"
              />
              <span>
                I explicitly consent to live webcam preview and local attention/focus monitoring during my active interview session.
              </span>
            </label>

            {responseMode === 'voice_audio' && (
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={micConsent}
                  onChange={(e) => setMicConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-violet-500"
                />
                <span>
                  I explicitly consent to microphone audio recording for submitting my interview answers.
                </span>
              </label>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={!canStart}
          className="blue-gradient-btn w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white"
        >
          <Play className="h-4 w-4" />
          {submitting
            ? 'Starting Interview Session...'
            : canStart
            ? 'Start Proctored AI Interview'
            : 'Complete Camera/Mic Checks & Consent Above to Start'}
        </button>

        {import.meta.env.DEV && onDevQuickStart && (
          <div className="rounded-2xl border border-violet-500/30 bg-violet-950/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-violet-200">
              <span className="font-bold">Development Testing Mode:</span> Start a test interview immediately (skips hardware checks) to test tab-switch warnings.
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                stopPreviewStreams();
                onDevQuickStart();
              }}
              className="shrink-0 rounded-xl border border-violet-400/50 bg-violet-600/30 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-600/50 transition"
            >
              Dev Quick Start Session
            </button>
          </div>
        )}
      </form>

      {/* Right: Past Interview Sessions */}
      <div className="lg:col-span-4 navy-card rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <History className="h-4 w-4 text-sky-400" />
          Past Interview Reports
        </h3>

        {history.length === 0 ? (
          <EmptyState
            icon={Mic}
            title="No interview sessions yet"
            description="Complete the hardware check to start your first AI Voice & Webcam interview."
          />
        ) : (
          <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
            {history.map((sess) => {
              const hasScores = sess.has_evaluated_scores !== false && sess.overall_score > 0;
              return (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => onSelectHistory(sess)}
                  className="w-full text-left rounded-2xl border border-slate-800 bg-[#080f22] p-4 hover:border-violet-400/50 transition space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {sess.company_name} • {sess.job_role}
                    </span>
                    <StatusBadge
                      label={
                        sess.status !== 'completed'
                          ? 'In Progress'
                          : hasScores
                          ? `${sess.overall_score}%`
                          : 'Audio Saved'
                      }
                      variant={sess.status !== 'completed' ? 'amber' : hasScores ? 'emerald' : 'cyan'}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center justify-between">
                    <span>{sess.difficulty} • {sess.integrity?.status || 'No issues detected'}</span>
                    <span className="text-sky-300 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Report
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
