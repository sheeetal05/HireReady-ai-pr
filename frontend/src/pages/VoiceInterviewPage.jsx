import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { interviewApi } from '../api/client';
import RoundProgressReport from '../components/RoundProgressReport';

export default function VoiceInterviewPage() {
  const { driveId } = useParams();
  const navigate = useNavigate();

  const [sessionData, setSessionData] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [turnsByQid, setTurnsByQid] = useState({});
  const [isRecording, setIsRecording] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recordedMedia, setRecordedMedia] = useState({ url: '', isVideo: false });
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [finishResult, setFinishResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const rafRef = useRef(null);
  const chunksRef = useRef([]);
  const recordStartRef = useRef(0);

  function stopCamera() {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  }

  function stopRecordingResources() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    const elapsedSec = recordStartRef.current
      ? Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000))
      : 0;
    if (elapsedSec > 0) {
      setRecordedSeconds(elapsedSec);
    }

    setMicLevel(0);
    setIsRecording(false);
  }

  useEffect(() => {
    let active = true;
    interviewApi
      .start(driveId)
      .then((data) => {
        if (!active) return;
        setSessionData(data);
        const existingMap = {};
        data.existing_turns.forEach((t) => {
          existingMap[t.question_id] = t;
        });
        setTurnsByQid(existingMap);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to start AI Interview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [driveId]);

  useEffect(() => {
    if (cameraOn && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current;
    }
  }, [cameraOn]);

  const questions = sessionData?.questions || [];
  const activeQuestion = questions[currentIdx];

  useEffect(() => {
    if (!activeQuestion || !voiceEnabled || finishResult) return;
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeQuestion.prompt);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  }, [activeQuestion, voiceEnabled, finishResult]);

  function replayQuestion() {
    if (!activeQuestion || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(activeQuestion.prompt));
  }

  async function toggleCamera() {
    setError('');
    if (cameraOn) {
      stopCamera();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera API is unavailable in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      cameraStreamRef.current = stream;
      setCameraOn(true);
    } catch (err) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access in your browser site settings.'
          : err?.name === 'NotFoundError'
          ? 'No webcam detected on this device.'
          : `Could not turn on camera (${err?.message || 'unknown error'}).`;
      setError(msg);
    }
  }

  function startVolumeMeter(stream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const audioCtx = new AudioCtx();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    audioContextRef.current = audioCtx;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    const updateLevel = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i += 1) {
        sum += dataArray[i];
      }
      const avg = sum / dataArray.length;
      setMicLevel(Math.min(100, Math.round((avg / 90) * 100)));
      rafRef.current = requestAnimationFrame(updateLevel);
    };
    updateLevel();
  }

  async function toggleRecording() {
    if (isRecording) {
      stopRecordingResources();
      return;
    }

    setError('');
    setRecordedSeconds(0);

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone API is unavailable in this browser. You can still type your response.');
      return;
    }

    let micStream;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Microphone permission denied. Allow microphone access in your browser settings.'
          : err?.name === 'NotFoundError'
          ? 'No microphone detected on this device. Please connect a mic or type your answer below.'
          : `Could not access microphone (${err?.message || 'unknown error'}).`;
      setError(msg);
      return;
    }

    recordStartRef.current = Date.now();
    micStreamRef.current = micStream;
    startVolumeMeter(micStream);

    if (typeof MediaRecorder !== 'undefined') {
      chunksRef.current = [];
      const hasVideo = Boolean(cameraOn && cameraStreamRef.current);
      const tracks = [...micStream.getAudioTracks()];
      if (hasVideo) {
        tracks.push(...cameraStreamRef.current.getVideoTracks());
      }
      const combinedStream = new MediaStream(tracks);
      const mimeType = hasVideo ? 'video/webm' : 'audio/webm';
      const recorder = MediaRecorder.isTypeSupported(mimeType)
        ? new MediaRecorder(combinedStream, { mimeType })
        : new MediaRecorder(combinedStream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          setRecordedMedia((prev) => {
            if (prev.url) URL.revokeObjectURL(prev.url);
            return { url: URL.createObjectURL(blob), isVideo: hasVideo };
          });
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
    }

    setIsRecording(true);
  }

  async function handleSubmitAnswer() {
    if (isRecording) {
      stopRecordingResources();
    }

    const trimmed = answerText.trim();
    const hasRecording = Boolean(recordedMedia.url) || recordedSeconds > 0;

    if (!trimmed && !hasRecording) {
      setError('Please record your voice/video or write your answer before submitting.');
      return;
    }

    const payloadText =
      trimmed ||
      `[${recordedMedia.isVideo ? 'Video + Voice' : 'Voice'} answer recorded (${
        recordedSeconds || 'media'
      }s).]`;

    setSubmitting(true);
    setError('');
    try {
      const turn = await interviewApi.submitAnswer(driveId, activeQuestion.id, payloadText);
      setTurnsByQid((prev) => ({ ...prev, [activeQuestion.id]: turn }));
      if (!trimmed) {
        setAnswerText(payloadText);
      }
    } catch (err) {
      setError(err.message || 'Unable to evaluate answer.');
    } finally {
      setSubmitting(false);
    }
  }

  function goToQuestion(idx) {
    if (isRecording) stopRecordingResources();
    setCurrentIdx(idx);
    const targetQ = questions[idx];
    const savedTurn = targetQ ? turnsByQid[targetQ.id] : null;
    setAnswerText(savedTurn ? savedTurn.answer_text : '');
    setRecordedMedia((prev) => {
      if (prev.url) URL.revokeObjectURL(prev.url);
      return { url: '', isVideo: false };
    });
    setRecordedSeconds(0);
    setError('');
  }

  async function handleFinishInterview() {
    if (isRecording) stopRecordingResources();
    stopCamera();
    setCompleting(true);
    setError('');
    try {
      const finished = await interviewApi.complete(driveId);
      setFinishResult(finished);
    } catch (err) {
      setError(err.message || 'Unable to complete the interview.');
    } finally {
      setCompleting(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">Preparing AI Voice &amp; Video Interview Room...</div>
      </div>
    );
  }

  if (error && !sessionData) {
    return (
      <div className="container">
        <div className="card placeholder-wrap">
          <div className="alert alert-error">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/student')}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (finishResult) {
    const topicBreakdown = finishResult.turns.map((t) => ({
      category: t.topic,
      correct: t.score >= 60 ? 1 : 0,
      total: 1,
      accuracy_percent: t.score,
    }));

    return (
      <div className="container">
        <div className="card result-hero">
          <div className={`result-icon ${finishResult.passed ? 'passed' : 'failed'}`}>
            {finishResult.passed ? <CheckCircle2 size={32} /> : <XCircle size={32} />}
          </div>
          <h1>{finishResult.passed ? 'Round 3 Cleared!' : 'Round 3 Not Cleared'}</h1>
          <p className="dashboard-sub">{finishResult.summary}</p>

          <div className="result-stats">
            <div className="stat-box">
              <span>Interview Score</span>
              <strong>{finishResult.interview_score}%</strong>
            </div>
            <div className="stat-box">
              <span>Company Cutoff</span>
              <strong>{finishResult.cutoff}%</strong>
            </div>
            <div className="stat-box">
              <span>Drive Status</span>
              <strong style={{ textTransform: 'capitalize' }}>
                {finishResult.drive.status}
              </strong>
            </div>
          </div>

          <div className="result-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => navigate(`/drive/${driveId}/results`)}
            >
              View Full 3-Round Analytics <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => navigate('/student')}
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        <RoundProgressReport
          categoryBreakdown={topicBreakdown}
          mistakesSummary={finishResult.strengths.map((s) => `Strength: ${s}`)}
          improvementSuggestions={finishResult.improvements}
        />
      </div>
    );
  }

  const currentTurn = activeQuestion ? turnsByQid[activeQuestion.id] : null;
  const answeredCount = Object.keys(turnsByQid).length;

  return (
    <div className="container">
      <div className="card test-topbar">
        <div>
          <span className="stepper-num">Round 3 — {sessionData.drive.company_name}</span>
          <h1>AI Interview Room</h1>
          <p className="dashboard-sub">
            Cutoff: <strong>{sessionData.drive.cutoffs.interview}%</strong> • Completed{' '}
            <strong>
              {answeredCount}/{questions.length}
            </strong>{' '}
            questions
          </p>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className={`btn ${cameraOn ? 'btn-primary' : 'btn-secondary'}`}
            onClick={toggleCamera}
          >
            {cameraOn ? <CameraOff size={16} /> : <Camera size={16} />}
            {cameraOn ? 'Camera Off' : 'Camera On'}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (voiceEnabled && window.speechSynthesis) window.speechSynthesis.cancel();
              setVoiceEnabled((v) => !v);
            }}
          >
            {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {voiceEnabled ? 'Voice On' : 'Muted'}
          </button>

          {answeredCount > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={completing}
              onClick={handleFinishInterview}
            >
              <CheckCircle2 size={16} />
              {completing ? 'Finalizing...' : 'Finish & View Report'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="interview-layout">
        <aside className="interview-sidebar">
          <div className="card camera-card">
            <div className="camera-header">
              <span>Candidate Camera</span>
              {cameraOn ? (
                <span className="camera-live-pill">
                  <span className="mic-dot" /> Live
                </span>
              ) : (
                <span className="mode-badge">Off</span>
              )}
            </div>

            {cameraOn ? (
              <video ref={videoRef} autoPlay playsInline muted className="camera-preview" />
            ) : (
              <div className="camera-placeholder">
                <CameraOff size={28} />
                <span>Camera is switched off</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={toggleCamera}>
                  <Camera size={14} /> Turn Camera On
                </button>
              </div>
            )}
          </div>

          <div className="card palette-card">
            <h3>Interview Stages</h3>
            <div className="interview-steps">
              {questions.map((q, idx) => {
                const done = Boolean(turnsByQid[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`history-item ${idx === currentIdx ? 'active' : ''}`}
                    onClick={() => goToQuestion(idx)}
                  >
                    <div>
                      <strong>Q{idx + 1}.</strong> <span>{q.topic}</span>
                    </div>
                    {done && <CheckCircle2 size={15} color="#34d399" />}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section className="card interview-stage">
          <div className="question-meta">
            <span className="mode-badge">{activeQuestion.topic}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={replayQuestion}>
              <Volume2 size={14} /> Replay Question
            </button>
          </div>

          <h2 className="question-prompt">{activeQuestion.prompt}</h2>

          <div className="voice-controls">
            <button
              type="button"
              className={`btn ${isRecording ? 'btn-danger' : 'btn-primary'}`}
              onClick={toggleRecording}
            >
              {isRecording ? <MicOff size={17} /> : <Mic size={17} />}
              {isRecording
                ? 'Stop Recording'
                : cameraOn
                ? 'Record Video + Voice Answer'
                : 'Record Voice Answer'}
            </button>

            {isRecording ? (
              <div className="mic-meter-wrap" aria-label="Live microphone input level">
                <span className="mic-dot" />
                <span>{cameraOn ? 'Recording Video & Mic' : 'Mic Active'}</span>
                <div className="mic-meter-track">
                  <div className="mic-meter-fill" style={{ width: `${Math.max(8, micLevel)}%` }} />
                </div>
              </div>
            ) : (
              <span className="dashboard-sub">
                Record your spoken/video response and write your key answer notes below.
              </span>
            )}
          </div>

          {recordedMedia.url && (
            <div className="audio-playback-box">
              <span>
                {recordedMedia.isVideo
                  ? 'Recorded Video Answer Playback:'
                  : 'Recorded Voice Answer Playback:'}
              </span>
              {recordedMedia.isVideo ? (
                <video controls src={recordedMedia.url} className="recorded-video-player" />
              ) : (
                <audio controls src={recordedMedia.url} />
              )}
            </div>
          )}

          <textarea
            className="interview-textarea"
            rows={6}
            placeholder="Write your answer or key points here for AI evaluation..."
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
          />

          <div className="question-nav">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIdx === 0}
              onClick={() => goToQuestion(currentIdx - 1)}
            >
              <ArrowLeft size={16} /> Previous
            </button>

            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={submitting}
                onClick={handleSubmitAnswer}
              >
                <Send size={16} />
                {submitting
                  ? 'Evaluating...'
                  : currentTurn
                  ? 'Re-submit Answer'
                  : !answerText.trim() && recordedMedia.url
                  ? 'Submit Recording'
                  : 'Submit Answer'}
              </button>

              {currentIdx < questions.length - 1 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => goToQuestion(currentIdx + 1)}
                >
                  Next <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>

          {currentTurn && (
            <div className="turn-feedback-box">
              <div className="feedback-top">
                <strong>AI Interviewer Feedback</strong>
                <span className={`round-badge ${currentTurn.score >= 60 ? 'passed' : 'failed'}`}>
                  Score: {currentTurn.score}%
                </span>
              </div>
              <p className="feedback-exp">{currentTurn.feedback}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
