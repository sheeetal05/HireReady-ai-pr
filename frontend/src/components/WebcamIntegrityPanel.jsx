import { Camera, CameraOff, Eye, ShieldAlert, ShieldCheck } from 'lucide-react';
import { StatusBadge } from './UIPrimitives';

export default function WebcamIntegrityPanel({
  videoRef,
  canvasRef,
  cameraActive,
  cameraError,
  onToggleCamera,
  faceStatus,
  attentionStatus,
  attentionWarningBanner,
  screenFocused,
  focusWarnings,
  attentionWarnings,
  monitoringReady,
  flaggedForReview,
}) {
  const camBadge = cameraError
    ? { label: 'Unavailable', variant: 'rose' }
    : cameraActive
    ? { label: 'Active', variant: 'emerald' }
    : { label: 'Off', variant: 'amber' };

  const faceBadge =
    !cameraActive
      ? { label: 'Paused', variant: 'slate' }
      : faceStatus === 'Visible'
      ? { label: 'Visible', variant: 'emerald' }
      : faceStatus === 'Multiple Faces'
      ? { label: 'Multiple Faces', variant: 'rose' }
      : { label: 'Not Detected', variant: 'amber' };

  const attentionBadge =
    !cameraActive
      ? { label: 'Camera Off', variant: 'slate' }
      : attentionStatus === 'Sustained deviation'
      ? { label: 'Deviation Detected', variant: 'amber' }
      : { label: 'Within Threshold', variant: 'emerald' };

  return (
    <div className="navy-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {cameraActive && monitoringReady && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                cameraActive ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </span>
          <span className="text-xs font-bold text-white">
            {monitoringReady ? 'Monitoring Active' : 'Initializing Camera Check'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleCamera}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            cameraActive
              ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-amber-400/50'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
          }`}
        >
          {cameraActive ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
          {cameraActive ? 'Camera Off' : 'Camera On'}
        </button>
      </div>

      {/* Live Video Preview */}
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#050914] flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover scale-x-[-1] ${cameraActive && !cameraError ? 'block' : 'hidden'}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {(!cameraActive || cameraError) && (
          <div className="text-center px-4 space-y-1.5 text-xs text-slate-400">
            <CameraOff className="h-7 w-7 mx-auto text-slate-500" />
            <div className="font-semibold text-slate-300">
              {cameraError ? 'Webcam Unavailable' : 'Camera Paused'}
            </div>
            <div className="text-[11px]">{cameraError || 'Click "Camera On" to resume webcam monitoring.'}</div>
          </div>
        )}

        {/* Top-left live face indicator chip */}
        {cameraActive && !cameraError && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
            <Eye className="h-3 w-3 text-sky-400" />
            <span>Face: {faceStatus}</span>
          </div>
        )}

        {flaggedForReview && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-rose-950/85 border border-rose-500/50 px-2.5 py-1 text-[11px] font-bold text-rose-200">
            <ShieldAlert className="h-3 w-3" />
            Flagged for Review
          </div>
        )}
      </div>

      {/* Discreet Attention Warning Banner */}
      {attentionWarningBanner && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3.5 py-2 text-xs text-amber-200 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <span>{attentionWarningBanner}</span>
        </div>
      )}

      {/* Integrity Monitoring Status Grid */}
      <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            Integrity Monitor
          </span>
          <span className="text-slate-300">Local Processing</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between rounded-xl bg-slate-900/60 px-2.5 py-2">
            <span className="text-slate-400">Camera</span>
            <StatusBadge label={camBadge.label} variant={camBadge.variant} />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-900/60 px-2.5 py-2">
            <span className="text-slate-400">Face</span>
            <StatusBadge label={faceBadge.label} variant={faceBadge.variant} />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-900/60 px-2.5 py-2">
            <span className="text-slate-400">Attention</span>
            <StatusBadge label={attentionBadge.label} variant={attentionBadge.variant} />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-900/60 px-2.5 py-2">
            <span className="text-slate-400">Focus</span>
            <StatusBadge
              label={screenFocused ? 'Active' : 'Away'}
              variant={screenFocused ? 'emerald' : 'rose'}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1 border-t border-slate-800">
          <span>
            Tab Warnings: <strong className={focusWarnings >= 3 ? 'text-rose-300' : 'text-white'}>{focusWarnings}/3</strong>
          </span>
          <span>
            Attention Anomalies: <strong className={attentionWarnings >= 2 ? 'text-amber-300' : 'text-white'}>{attentionWarnings}/3</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
