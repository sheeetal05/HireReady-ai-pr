import { BrainCircuit, Code2, Mic, Lock, Unlock, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

const ROUND_META = [
  {
    key: 'aptitude',
    number: 1,
    title: 'Aptitude Assessment',
    subtitle: 'Quantitative, logical & verbal MCQs',
    icon: BrainCircuit,
    phaseNote: 'Phase 4',
  },
  {
    key: 'technical',
    number: 2,
    title: 'Technical & Coding',
    subtitle: 'CS fundamentals MCQs + coding test cases',
    icon: Code2,
    phaseNote: 'Phase 4',
  },
  {
    key: 'interview',
    number: 3,
    title: 'AI Voice Interview',
    subtitle: 'Interactive spoken interview & evaluation',
    icon: Mic,
    phaseNote: 'Phase 5',
  },
];

function StatusBadge({ status }) {
  if (status === 'passed') {
    return (
      <span className="round-badge passed">
        <CheckCircle2 size={13} /> Passed
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="round-badge failed">
        <XCircle size={13} /> Eliminated
      </span>
    );
  }
  if (status === 'unlocked') {
    return (
      <span className="round-badge unlocked">
        <Unlock size={13} /> Unlocked
      </span>
    );
  }
  return (
    <span className="round-badge locked">
      <Lock size={13} /> Locked
    </span>
  );
}

export default function RoundStepper({ drive, onStartRound }) {
  if (!drive) return null;

  return (
    <div className="stepper-grid">
      {ROUND_META.map((round) => {
        const Icon = round.icon;
        const status = drive.round_statuses[round.key];
        const cutoff = drive.cutoffs[round.key];
        const score = drive.scores[round.key];
        const isUnlocked = status === 'unlocked';

        return (
          <div key={round.key} className={`stepper-card ${status}`}>
            <div className="stepper-top">
              <div className="step-icon">
                <Icon size={20} />
              </div>
              <StatusBadge status={status} />
            </div>

            <div className="stepper-body">
              <span className="stepper-num">Round {round.number}</span>
              <h3>{round.title}</h3>
              <p>{round.subtitle}</p>
            </div>

            <div className="stepper-meta">
              <span>Cutoff: {cutoff}%</span>
              <span>{score !== null && score !== undefined ? `Score: ${score}%` : 'Not attempted'}</span>
            </div>

            {isUnlocked && (
              <button
                type="button"
                className="btn btn-primary btn-full btn-sm"
                onClick={() => onStartRound(round)}
              >
                Enter Round {round.number} <ArrowRight size={15} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
