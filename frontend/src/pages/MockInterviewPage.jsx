import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Mic,
  Play,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import {
  ErrorAlert,
  LoadingSpinner,
  ProgressBar,
  StatusBadge,
} from '../components/UIPrimitives';
import PreInterviewSetup from '../components/PreInterviewSetup';
import WebcamIntegrityPanel from '../components/WebcamIntegrityPanel';
import InterviewSessionReport from '../components/InterviewSessionReport';
import { apiRequest } from '../api/client';
import {
  analyzeLandmarkerResult,
  checkVideoFrameObstructed,
  DEFAULT_ATTENTION_THRESHOLDS,
  getFaceLandmarker,
} from '../utils/attentionMonitor';

const FOCUS_WARNING_MESSAGES = {
  1: 'Warning 1/3: You switched away from the interview tab. Please stay focused on your interview.',
  2: 'Warning 2/3: Another focus violation has been detected. Further incidents may flag your interview for review.',
  3: 'Warning 3/3: Your interview session has been flagged for integrity review.',
};

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function MockInterviewPage() {
  const [searchParams] = useSearchParams();
  const initialCompanyId = searchParams.get('companyId') || '';
  const initialRole = searchParams.get('role') || 'Software Development Engineer';
  const modeParam = searchParams.get('mode') || 'voice';

  const [companies, setCompanies] = useState([]);
  const [history, setHistory] = useState([]);
  const [directAudioEnabled, setDirectAudioEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pre-interview configuration
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompanyId);
  const [jobRole, setJobRole] = useState(initialRole);
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [roundFocus, setRoundFocus] = useState('mixed');
  const [responseMode, setResponseMode] = useState(() => (modeParam === 'mock' ? 'text' : 'voice_audio'));

  // Session state
  const [activeSession, setActiveSession] = useState(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(() => modeParam !== 'mock');

  // Optional Text Mode state
  const [answerText, setAnswerText] = useState('');

  // MediaRecorder Audio Interview state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState('');
  const [micLevel, setMicLevel] = useState(0);

  // Webcam & Attention state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [monitoringReady, setMonitoringReady] = useState(false);
  const [faceStatus, setFaceStatus] = useState('Initializing');
  const [attentionStatus, setAttentionStatus] = useState('Within configured threshold');
  const [attentionWarningBanner, setAttentionWarningBanner] = useState('');

  // Tab & Focus integrity state
  const [screenFocused, setScreenFocused] = useState(true);
  const [focusWarnings, setFocusWarnings] = useState(0);
  const [attentionWarnings, setAttentionWarnings] = useState(0);
  const [focusOverlay, setFocusOverlay] = useState(null); // { count, message }

  // Refs for cleanup and real-time timers
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const camStreamRef = useRef(null);
  const micStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioPlayerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const levelTimerRef = useRef(null);
  const recTimerRef = useRef(null);

  // Refs for focus & attention debouncing
  const ignoreFocusUntilRef = useRef(0);
  const isAwayRef = useRef(false);
  const lastFocusIncidentRef = useRef(0);
  const focusWarningsRef = useRef(0);
  const gazeStartRef = useRef(null);
  const faceLossStartRef = useRef(null);
  const multiFaceStartRef = useRef(null);
  const lastAttentionEventRef = useRef(0);
  const lastFaceLossEventRef = useRef(0);

  const stopAllMedia = useCallback(() => {
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (levelTimerRef.current) {
      clearInterval(levelTimerRef.current);
      levelTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop error
      }
    }
    mediaRecorderRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setCameraActive(false);
    setIsRecordingAudio(false);
    setMonitoringReady(false);
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      const histData = await apiRequest('/api/interviews/history');
      setHistory(histData.sessions || []);
    } catch {
      // ignore silent refresh failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/api/companies'),
      apiRequest('/api/interviews/history'),
      apiRequest('/api/interviews/capabilities'),
    ])
      .then(([compData, histData, capData]) => {
        if (!active) return;
        const compList = compData.companies || [];
        setCompanies(compList);
        setHistory(histData.sessions || []);
        setDirectAudioEnabled(Boolean(capData?.direct_audio_ai_enabled));
        if (!selectedCompanyId && compList.length > 0) {
          setSelectedCompanyId(compList[0].id);
        }
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load AI interview studio.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCompanyId]);

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, [stopAllMedia]);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  const speakQuestion = (text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const logIntegrityEvent = useCallback(
    async (sessionId, eventType, detail = '', warningNumber = 0) => {
      if (!sessionId) return;
      try {
        const res = await apiRequest(`/api/interviews/${sessionId}/integrity-event`, {
          method: 'POST',
          body: JSON.stringify({
            event_type: eventType,
            detail,
            warning_number: warningNumber,
          }),
        });
        if (res?.integrity) {
          setActiveSession((prev) =>
            prev && prev.id === sessionId ? { ...prev, integrity: res.integrity } : prev
          );
        }
      } catch {
        // do not interrupt interview flow if telemetry log fails transiently
      }
    },
    []
  );

  // Acquire live webcam when an active in_progress session begins (if camera consented)
  const isSessionActive = Boolean(activeSession && activeSession.status === 'in_progress');
  const activeSessionId = activeSession?.id || '';
  const cameraConsented = Boolean(activeSession?.integrity?.camera_consented);

  useEffect(() => {
    if (!isSessionActive || !cameraConsented) return undefined;

    let cancelled = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      const tId = setTimeout(() => {
        if (!cancelled) setCameraError('Webcam API is unavailable in this browser.');
      }, 0);
      return () => clearTimeout(tId);
    }

    const videoNode = videoRef.current;

    // Only suppress blur briefly if browser permission prompt is not yet granted
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' })
        .then((status) => {
          if (status.state === 'prompt') {
            ignoreFocusUntilRef.current = Date.now() + 2500;
          }
        })
        .catch(() => {});
    }

    navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        camStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraError('');
        setCameraActive(true);
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError('Camera permission denied or device unavailable.');
          setCameraActive(false);
        }
      });

    return () => {
      cancelled = true;
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
        camStreamRef.current = null;
      }
      if (videoNode) {
        videoNode.srcObject = null;
      }
    };
  }, [isSessionActive, activeSessionId, cameraConsented]);

  const handleToggleCamera = () => {
    if (!camStreamRef.current) return;
    const next = !cameraActive;
    camStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCameraActive(next);
    logIntegrityEvent(
      activeSessionId,
      next ? 'camera_on' : 'camera_off',
      next ? 'Student re-enabled webcam' : 'Student toggled webcam off during active session'
    );
  };

  const triggerFocusViolation = useCallback(
    (sourceType, bypassAwayGuard = false) => {
      if (!isSessionActive || !activeSessionId) return;
      const now = Date.now();
      if (!bypassAwayGuard) {
        if (now < ignoreFocusUntilRef.current) return;
        if (isAwayRef.current) return;
        if (now - lastFocusIncidentRef.current < 1200) return;
        isAwayRef.current = true;
      }
      lastFocusIncidentRef.current = now;
      setScreenFocused(false);

      const prevCount = focusWarningsRef.current;
      const nextCount = Math.min(3, prevCount + 1);
      focusWarningsRef.current = nextCount;
      const msg = FOCUS_WARNING_MESSAGES[nextCount] || FOCUS_WARNING_MESSAGES[3];

      console.log('[IntegrityMonitor] Warning triggered.', {
        source: sourceType,
        warningCount: nextCount,
        message: msg,
      });
      setFocusWarnings(nextCount);
      setFocusOverlay({ count: nextCount, message: msg, source: sourceType });
      console.log('[IntegrityMonitor] Warning count updated.', {
        warningCount: nextCount,
        integrityStatus: nextCount >= 3 ? 'FLAGGED_FOR_REVIEW' : 'ACTIVE',
      });

      logIntegrityEvent(
        activeSessionId,
        sourceType,
        nextCount >= 3
          ? 'Third focus violation — FLAGGED_FOR_REVIEW'
          : `Focus change detected (${nextCount}/3)`,
        nextCount
      );
    },
    [isSessionActive, activeSessionId, logIntegrityEvent]
  );

  // Tab switching & window focus monitoring
  useEffect(() => {
    if (!isSessionActive || !activeSessionId) return undefined;

    console.log('[IntegrityMonitor] Interview monitoring started.', { sessionId: activeSessionId });

    const handleReturn = () => {
      isAwayRef.current = false;
      setScreenFocused(true);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        console.log('[IntegrityMonitor] Tab became hidden.');
        triggerFocusViolation('tab_switch');
      } else {
        handleReturn();
      }
    };

    const onBlur = () => {
      console.log('[IntegrityMonitor] Window lost focus.');
      triggerFocusViolation('window_blur');
    };

    const onFocus = () => {
      handleReturn();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    return () => {
      console.log('[IntegrityMonitor] Interview monitoring stopped.', { sessionId: activeSessionId });
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [isSessionActive, activeSessionId, triggerFocusViolation]);

  // Camera-based MediaPipe FaceLandmarker gaze & attention monitoring
  useEffect(() => {
    if (!isSessionActive || !activeSessionId || !cameraActive || cameraError) {
      return undefined;
    }

    let stopped = false;
    let landmarker = null;
    let lastVideoTime = -1;

    getFaceLandmarker()
      .then((lm) => {
        if (!stopped) {
          landmarker = lm;
          setMonitoringReady(true);
        }
      })
      .catch(() => {
        if (!stopped) {
          // Graceful fallback if model cannot load offline
          setMonitoringReady(true);
          setFaceStatus('Basic Check');
        }
      });

    const intervalId = setInterval(() => {
      if (stopped || !videoRef.current || videoRef.current.readyState < 2) return;
      const now = Date.now();

      // Check for obstructed/covered camera frame locally
      if (checkVideoFrameObstructed(videoRef.current, canvasRef.current)) {
        setFaceStatus('Camera Obstructed');
        if (!faceLossStartRef.current) faceLossStartRef.current = now;
        if (
          now - faceLossStartRef.current >= DEFAULT_ATTENTION_THRESHOLDS.faceLossMs &&
          now - lastFaceLossEventRef.current >= DEFAULT_ATTENTION_THRESHOLDS.eventCooldownMs
        ) {
          lastFaceLossEventRef.current = now;
          logIntegrityEvent(
            activeSessionId,
            'face_visibility_loss',
            'Camera frame dark or obstructed for sustained duration'
          );
        }
        return;
      }

      if (!landmarker) return;
      const vid = videoRef.current;
      if (vid.currentTime === lastVideoTime) return;
      lastVideoTime = vid.currentTime;

      const result = landmarker.detectForVideo(vid, performance.now());
      const analysis = analyzeLandmarkerResult(result, DEFAULT_ATTENTION_THRESHOLDS);
      setFaceStatus(analysis.faceStatus);

      // 1. Face not visible sustained check
      if (analysis.faceCount === 0) {
        gazeStartRef.current = null;
        multiFaceStartRef.current = null;
        if (!faceLossStartRef.current) faceLossStartRef.current = now;
        if (
          now - faceLossStartRef.current >= DEFAULT_ATTENTION_THRESHOLDS.faceLossMs &&
          now - lastFaceLossEventRef.current >= DEFAULT_ATTENTION_THRESHOLDS.eventCooldownMs
        ) {
          lastFaceLossEventRef.current = now;
          setAttentionWarningBanner(
            'Please maintain your normal interview position and keep your face visible in the camera frame.'
          );
          logIntegrityEvent(
            activeSessionId,
            'face_visibility_loss',
            'Face not visible in frame beyond configured threshold'
          );
        }
        return;
      }
      faceLossStartRef.current = null;

      // 2. Multiple faces sustained check
      if (analysis.faceCount > 1) {
        if (!multiFaceStartRef.current) multiFaceStartRef.current = now;
        if (
          now - multiFaceStartRef.current >= DEFAULT_ATTENTION_THRESHOLDS.multiFaceMs &&
          now - lastAttentionEventRef.current >= DEFAULT_ATTENTION_THRESHOLDS.eventCooldownMs
        ) {
          lastAttentionEventRef.current = now;
          setAttentionStatus('Sustained deviation');
          setAttentionWarningBanner(
            'Multiple faces detected in frame. Please ensure you are alone during the interview.'
          );
          setAttentionWarnings((w) => Math.min(3, w + 1));
          logIntegrityEvent(activeSessionId, 'multiple_faces', analysis.detail);
        }
        return;
      }
      multiFaceStartRef.current = null;

      // 3. Sustained gaze / head orientation deviation (ignores brief glances < 4s)
      if (analysis.gazeDeviated) {
        if (!gazeStartRef.current) gazeStartRef.current = now;
        if (now - gazeStartRef.current >= DEFAULT_ATTENTION_THRESHOLDS.sustainedGazeMs) {
          setAttentionStatus('Sustained deviation');
          if (now - lastAttentionEventRef.current >= DEFAULT_ATTENTION_THRESHOLDS.eventCooldownMs) {
            lastAttentionEventRef.current = now;
            setAttentionWarningBanner(
              'Please maintain your normal interview position and keep your attention on the interview screen.'
            );
            setAttentionWarnings((prev) => {
              const next = Math.min(3, prev + 1);
              logIntegrityEvent(
                activeSessionId,
                'sustained_gaze_deviation',
                analysis.detail,
                next
              );
              return next;
            });
          }
        }
      } else {
        gazeStartRef.current = null;
        setAttentionStatus('Within configured threshold');
      }
    }, 180);

    return () => {
      stopped = true;
      clearInterval(intervalId);
    };
  }, [isSessionActive, activeSessionId, cameraActive, cameraError, logIntegrityEvent]);

  // Auto-speak current question when AI Voice is enabled
  const questions = activeSession?.questions || [];
  const turns = activeSession?.turns || [];
  const isCompleted = activeSession?.status === 'completed';
  const currentQuestionObj = questions[currentQIdx];
  const currentTurnSubmitted = turns.find((t) => t.question_index === currentQIdx);

  useEffect(() => {
    if (!autoSpeak || !isSessionActive || !currentQuestionObj?.question) return undefined;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const id = setTimeout(() => {
      speakQuestion(currentQuestionObj.question);
    }, 250);
    return () => clearTimeout(id);
  }, [autoSpeak, isSessionActive, currentQuestionObj]);

  const handleStartInterview = async ({ cameraConsent, micConsent }) => {
    setError('');
    if (!selectedCompanyId) {
      setError('Please select a target company.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiRequest('/api/interviews/start', {
        method: 'POST',
        body: JSON.stringify({
          company_id: selectedCompanyId,
          job_role: jobRole,
          difficulty,
          round_focus: roundFocus,
          response_mode: responseMode,
          camera_consent: cameraConsent,
          mic_consent: micConsent,
        }),
      });
      setActiveSession(res.session);
      setCurrentQIdx(0);
      setAnswerText('');
      setRecordedBlob(null);
      setRecordedUrl('');
      focusWarningsRef.current = res.session?.integrity?.focus_warning_count || 0;
      isAwayRef.current = false;
      setFocusWarnings(focusWarningsRef.current);
      setAttentionWarnings(0);
      setFocusOverlay(null);
      setAttentionWarningBanner('');
      setScreenFocused(true);
    } catch (err) {
      setError(err.message || 'Could not start interview session.');
    } finally {
      setSubmitting(false);
    }
  };

  // MediaRecorder Audio Recording (NO voice-to-text!)
  const handleStartRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder audio recording is not supported in this browser.');
      return;
    }

    try {
      setError('');
      ignoreFocusUntilRef.current = Date.now() + 2500;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setRecordedBlob(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        if (micStreamRef.current) {
          micStreamRef.current.getTracks().forEach((t) => t.stop());
          micStreamRef.current = null;
        }
        if (levelTimerRef.current) {
          clearInterval(levelTimerRef.current);
          levelTimerRef.current = null;
        }
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }
        setMicLevel(0);
      };

      // Mic volume meter
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        levelTimerRef.current = setInterval(() => {
          analyser.getByteFrequencyData(buf);
          const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
          setMicLevel(Math.min(100, Math.round((avg / 75) * 100)));
        }, 120);
      }

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecordedBlob(null);
      setRecordingSeconds(0);
      setIsRecordingAudio(true);

      if (recTimerRef.current) clearInterval(recTimerRef.current);
      recTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setError('Microphone access denied or unavailable. Check permissions.');
    }
  };

  const handleStopRecording = () => {
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingAudio(false);
  };

  const handleReplayRecorded = () => {
    if (!audioPlayerRef.current) return;
    audioPlayerRef.current.currentTime = 0;
    audioPlayerRef.current.play().catch(() => {});
  };

  const handleSubmitAudio = async () => {
    if (!activeSession || !recordedBlob || submitting) return;
    try {
      setError('');
      setSubmitting(true);
      const formData = new FormData();
      formData.append('question_index', String(currentQIdx));
      formData.append('duration_seconds', String(Math.max(1, recordingSeconds)));
      formData.append('audio', recordedBlob, `q${currentQIdx + 1}.webm`);

      const res = await apiRequest(`/api/interviews/${activeSession.id}/audio-answer`, {
        method: 'POST',
        body: formData,
      });
      setActiveSession(res.session);
      setRecordedBlob(null);
      setRecordedUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      setRecordingSeconds(0);

      if (res.is_completed) {
        stopAllMedia();
        refreshHistory();
      }
    } catch (err) {
      setError(err.message || 'Could not submit recorded audio.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitTextAnswer = async (e) => {
    e.preventDefault();
    if (!activeSession || submitting) return;
    if (answerText.trim().length < 5) {
      setError('Please enter at least 5 characters for your response.');
      return;
    }

    try {
      setError('');
      setSubmitting(true);
      const res = await apiRequest(`/api/interviews/${activeSession.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          question_index: currentQIdx,
          answer: answerText.trim(),
          answer_mode: 'text',
        }),
      });
      setActiveSession(res.session);
      setAnswerText('');

      if (res.is_completed) {
        stopAllMedia();
        refreshHistory();
      }
    } catch (err) {
      setError(err.message || 'Could not submit text response.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQIdx + 1 < questions.length) {
      setCurrentQIdx((idx) => idx + 1);
      setRecordedBlob(null);
      setRecordedUrl('');
      setRecordingSeconds(0);
      setAnswerText('');
    }
  };

  const handleFinishSession = async () => {
    if (!activeSession) return;
    try {
      setSubmitting(true);
      const res = await apiRequest(`/api/interviews/${activeSession.id}/complete`, {
        method: 'POST',
      });
      stopAllMedia();
      setActiveSession(res.session);
      refreshHistory();
    } catch (err) {
      setError(err.message || 'Could not finish interview session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitToSetup = () => {
    stopAllMedia();
    setActiveSession(null);
    setFocusOverlay(null);
    setAttentionWarningBanner('');
  };

  const handleSelectHistory = async (sess) => {
    try {
      const res = await apiRequest(`/api/interviews/${sess.id}`);
      const loaded = res.session;
      setActiveSession(loaded);
      focusWarningsRef.current = loaded?.integrity?.focus_warning_count || 0;
      setFocusWarnings(focusWarningsRef.current);
      setAttentionWarnings(loaded?.integrity?.attention_anomaly_count || 0);
      setCurrentQIdx(Math.min(loaded.turns?.length || 0, Math.max(0, (loaded.questions?.length || 1) - 1)));
    } catch {
      setActiveSession(sess);
      focusWarningsRef.current = sess?.integrity?.focus_warning_count || 0;
      setFocusWarnings(focusWarningsRef.current);
    }
  };

  const sessionMode = activeSession?.response_mode || responseMode;
  const completionPct = Math.round((turns.length / Math.max(1, questions.length)) * 100);

  return (
    <AppShell
      title="AI Voice & Webcam Interview"
      breadcrumb="AI Interview"
      subtitle="Proctored audio & webcam placement interview with local attention tracking"
    >
      <div className="space-y-4">
        <ErrorAlert message={error} />

        {loading ? (
          <LoadingSpinner label="Loading AI Interview studio..." />
        ) : !activeSession ? (
          <PreInterviewSetup
            companies={companies}
            selectedCompanyId={selectedCompanyId}
            setSelectedCompanyId={setSelectedCompanyId}
            jobRole={jobRole}
            setJobRole={setJobRole}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            roundFocus={roundFocus}
            setRoundFocus={setRoundFocus}
            responseMode={responseMode}
            setResponseMode={setResponseMode}
            directAudioEnabled={directAudioEnabled}
            history={history}
            submitting={submitting}
            onStart={handleStartInterview}
            onDevQuickStart={() => handleStartInterview({ cameraConsent: false, micConsent: false })}
            onSelectHistory={handleSelectHistory}
          />
        ) : isCompleted ? (
          <InterviewSessionReport session={activeSession} onBackToSetup={handleExitToSetup} />
        ) : (
          /* ACTIVE INTERVIEW 4-ZONE LAPTOP-FRIENDLY LAYOUT */
          <div className="space-y-4">
            {/* High-Z-Index Focus Warning Modal */}
            {focusOverlay && (
              <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="focus-warning-title"
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
              >
                <div
                  className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 ${
                    focusOverlay.count >= 3
                      ? 'border-rose-500/70 bg-[#1a0b14] text-rose-100'
                      : 'border-amber-500/70 bg-[#181207] text-amber-100'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                        focusOverlay.count >= 3
                          ? 'border-rose-500/50 bg-rose-500/20 text-rose-300'
                          : 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 id="focus-warning-title" className="text-base font-extrabold text-white">
                          Focus Violation Detected ({focusOverlay.count}/3)
                        </h3>
                        <StatusBadge
                          label={focusOverlay.count >= 3 ? 'FLAGGED_FOR_REVIEW' : `Warning ${focusOverlay.count}/3`}
                          variant={focusOverlay.count >= 3 ? 'rose' : 'amber'}
                        />
                      </div>
                      <p className="text-sm leading-relaxed">{focusOverlay.message}</p>
                      <p className="text-xs opacity-80">
                        Your answers and scores are preserved. You can continue your interview after acknowledging this notice.
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        isAwayRef.current = false;
                        setScreenFocused(true);
                        setFocusOverlay(null);
                      }}
                      className="blue-gradient-btn rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                    >
                      Acknowledge & Continue Interview
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Compact Top Session Strip + Visible Monitoring Status */}
            <div className="navy-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white">
                  {activeSession.company_name} — {activeSession.job_role}
                </span>
                <StatusBadge label={activeSession.difficulty} variant="cyan" />
                <StatusBadge
                  label={sessionMode === 'voice_audio' ? 'Voice Audio Mode' : 'Text Mode'}
                  variant="blue"
                />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    focusWarnings >= 3
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {focusWarnings >= 3
                    ? 'Status: FLAGGED_FOR_REVIEW (3/3)'
                    : `Tab Monitoring: Active (${focusWarnings}/3)`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoSpeak;
                    setAutoSpeak(next);
                    if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    autoSpeak
                      ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                      : 'border-slate-700 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {autoSpeak ? 'AI Voice: On' : 'AI Voice: Off'}
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinishSession}
                  className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  Finish & Report
                </button>

                <button
                  type="button"
                  onClick={handleExitToSetup}
                  className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Exit
                </button>
              </div>
            </div>

            {import.meta.env.DEV && (
              <div className="rounded-2xl border border-violet-500/35 bg-violet-950/25 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-violet-200">
                  <ShieldAlert className="h-4 w-4 text-violet-400 shrink-0" />
                  <span>
                    <strong>Dev Testing Mode:</strong> Switch a real browser tab or use simulation controls ({focusWarnings}/3 warnings)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      console.log('[IntegrityMonitor] Tab became hidden.');
                      triggerFocusViolation('tab_switch', true);
                    }}
                    className="rounded-xl border border-violet-400/40 bg-violet-600/25 px-3 py-1.5 font-semibold text-white hover:bg-violet-600/40"
                  >
                    Simulate Tab Switch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      console.log('[IntegrityMonitor] Window lost focus.');
                      triggerFocusViolation('window_blur', true);
                    }}
                    className="rounded-xl border border-blue-400/40 bg-blue-600/25 px-3 py-1.5 font-semibold text-white hover:bg-blue-600/40"
                  >
                    Simulate Window Blur
                  </button>
                </div>
              </div>
            )}

            {/* Main 3-Column Row: LEFT (Question) | CENTER (Webcam + Integrity) | RIGHT (Progress & Scores) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* LEFT: AI Interview Question */}
              <div className="lg:col-span-4 navy-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-500 text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-sky-300">
                          Question {currentQIdx + 1} of {questions.length}
                        </div>
                        <div className="text-[11px] text-slate-400">{currentQuestionObj?.topic}</div>
                      </div>
                    </div>

                    {currentQuestionObj && (
                      <button
                        type="button"
                        onClick={() => speakQuestion(currentQuestionObj.question)}
                        className="inline-flex items-center gap-1 rounded-xl border border-blue-500/35 bg-blue-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-blue-500/25"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Read Aloud
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl border border-sky-500/25 bg-[#080f22] p-4">
                    <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                      {currentQuestionObj?.question}
                    </p>
                  </div>
                </div>

                {currentTurnSubmitted ? (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-3.5 text-xs text-emerald-100 space-y-1">
                    <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Response Recorded for Question {currentQIdx + 1}
                    </div>
                    <p>{currentTurnSubmitted.feedback?.summary}</p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-800 bg-[#080f22] p-3.5 text-xs text-slate-400">
                    {sessionMode === 'voice_audio'
                      ? 'Listen to the question, record your spoken answer below, replay to verify, and submit.'
                      : 'Read the question and submit your structured text response below.'}
                  </div>
                )}
              </div>

              {/* CENTER: Live Webcam + Attention Integrity Panel */}
              <div className="lg:col-span-5">
                <WebcamIntegrityPanel
                  videoRef={videoRef}
                  canvasRef={canvasRef}
                  cameraActive={cameraActive}
                  cameraError={cameraError}
                  onToggleCamera={handleToggleCamera}
                  faceStatus={faceStatus}
                  attentionStatus={attentionStatus}
                  attentionWarningBanner={attentionWarningBanner}
                  screenFocused={screenFocused}
                  focusWarnings={focusWarnings}
                  attentionWarnings={attentionWarnings}
                  monitoringReady={monitoringReady}
                  flaggedForReview={Boolean(activeSession.integrity?.flagged_for_review) || focusWarnings >= 3}
                />
              </div>

              {/* RIGHT: Live Progress, Scores, Warnings, Tips */}
              <div className="lg:col-span-3 navy-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white">Live Interview Progress</h3>
                    <div className="mt-2 space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>{turns.length} / {questions.length} Answered</span>
                        <span className="font-bold text-sky-400">{completionPct}%</span>
                      </div>
                      <ProgressBar value={completionPct} height="h-2" />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-800">
                    <div className="text-xs font-semibold text-slate-300">Live Scores</div>
                    {activeSession.has_evaluated_scores || sessionMode === 'text' ? (
                      [
                        { label: 'Communication', val: activeSession.scores?.communication || 0 },
                        { label: 'Technical', val: activeSession.scores?.technical_accuracy || 0 },
                        { label: 'Answer Quality', val: activeSession.scores?.answer_quality || 0 },
                      ].map((m) => (
                        <div key={m.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400">{m.label}</span>
                            <span className="font-bold text-white">{m.val}%</span>
                          </div>
                          <ProgressBar value={m.val} height="h-1.5" />
                        </div>
                      ))
                    ) : (
                      <div className="rounded-xl border border-slate-800 bg-[#080f22] p-3 text-[11px] text-slate-300">
                        {directAudioEnabled
                          ? 'Gemini will score Communication, Technical & Answer Quality after audio submission.'
                          : 'Audio recorded for playback (configure GEMINI_API_KEY for AI audio scoring).'}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Integrity Warnings</span>
                    <StatusBadge
                      label={`${focusWarnings}/3`}
                      variant={focusWarnings >= 3 ? 'rose' : focusWarnings > 0 ? 'amber' : 'emerald'}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-blue-500/20 bg-blue-950/30 p-3.5 text-[11px] text-slate-300 space-y-1">
                  <div className="font-semibold text-sky-300">Interview Tips</div>
                  <p>• Keep your face centered & remain on this tab.</p>
                  <p>• Mention time/space complexity & concrete trade-offs.</p>
                </div>
              </div>
            </div>

            {/* BOTTOM: Response Controls */}
            <div className="navy-card rounded-3xl p-4 sm:p-5">
              {sessionMode === 'voice_audio' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {!isRecordingAudio ? (
                        <button
                          type="button"
                          onClick={handleStartRecording}
                          disabled={submitting}
                          className="blue-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                        >
                          <Mic className="h-4 w-4" />
                          {recordedBlob ? 'Re-record Answer' : 'Record Answer'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStopRecording}
                          className="inline-flex items-center gap-2 rounded-xl border border-rose-500 bg-rose-600/90 px-4 py-2.5 text-xs font-bold text-white animate-pulse"
                        >
                          <Square className="h-3.5 w-3.5 fill-current" />
                          Stop Recording ({formatDuration(recordingSeconds)})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleReplayRecorded}
                        disabled={!recordedUrl || isRecordingAudio}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-sky-400/50 disabled:opacity-40"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Replay Answer
                      </button>

                      <button
                        type="button"
                        onClick={handleSubmitAudio}
                        disabled={!recordedBlob || isRecordingAudio || submitting}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-600/20 px-4 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-600/30 disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {submitting ? 'Submitting Audio...' : 'Submit Audio'}
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      {currentQIdx + 1 < questions.length ? (
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          disabled={!currentTurnSubmitted || isRecordingAudio}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-600/20 px-4 py-2.5 text-xs font-bold text-violet-200 hover:bg-violet-600/30 disabled:opacity-40"
                        >
                          Next Question
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleFinishSession}
                          disabled={turns.length === 0 || isRecordingAudio || submitting}
                          className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40"
                        >
                          Complete Interview
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live Recording Level or Audio Playback */}
                  {isRecordingAudio && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 px-4 py-2.5 flex items-center gap-4">
                      <span className="text-xs font-semibold text-rose-200 shrink-0">
                        Recording Mic Input... {formatDuration(recordingSeconds)}
                      </span>
                      <ProgressBar value={micLevel} height="h-2" colorClass="from-rose-400 to-amber-400" />
                    </div>
                  )}

                  {recordedUrl && !isRecordingAudio && (
                    <div className="rounded-xl border border-slate-800 bg-[#080f22] px-4 py-2.5 flex flex-wrap items-center gap-3">
                      <span className="text-xs font-semibold text-sky-300 shrink-0">
                        Preview ({formatDuration(recordingSeconds)}):
                      </span>
                      <audio ref={audioPlayerRef} controls src={recordedUrl} className="h-9 flex-1 min-w-[220px]" />
                    </div>
                  )}
                </div>
              ) : (
                /* Optional Text Interview Mode */
                <form onSubmit={handleSubmitTextAnswer} className="space-y-3">
                  <textarea
                    rows={2}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type your interview answer here (optional Text Interview Mode)..."
                    className="w-full rounded-2xl border border-slate-700/80 bg-[#080f22] p-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">
                      Optional Text Mode — evaluated directly against technical & STAR rubric
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submitting || !answerText.trim()}
                        className="blue-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {submitting ? 'Submitting...' : 'Submit Answer'}
                      </button>
                      {currentQIdx + 1 < questions.length && (
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          disabled={!currentTurnSubmitted}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-600/20 px-4 py-2 text-xs font-bold text-violet-200 disabled:opacity-40"
                        >
                          Next Question
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
