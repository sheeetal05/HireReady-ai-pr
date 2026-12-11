import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Code2,
  Mic,
  Building2,
  BarChart3,
  Trophy,
  CheckCircle2,
} from 'lucide-react';
import { checkBackendHealth } from '../api/client';

const ROUNDS = [
  {
    icon: BrainCircuit,
    title: 'Round 1: Aptitude Assessment',
    description: 'Timed quantitative, logical, and verbal MCQs with automatic cutoff screening.',
  },
  {
    icon: Code2,
    title: 'Round 2: Technical & Coding',
    description: 'Core CS multiple-choice questions paired with live coding test-case checks.',
  },
  {
    icon: Mic,
    title: 'Round 3: AI Voice Interview',
    description: 'Interactive spoken interview evaluating clarity, technical depth, and confidence.',
  },
];

const HIGHLIGHTS = [
  {
    icon: Building2,
    title: 'Company-Specific Tracks',
    description: 'Choose your target company or let the simulator randomly assign one to test adaptability.',
  },
  {
    icon: BarChart3,
    title: 'Actionable Analytics',
    description: 'Receive round-by-round scores, readiness percentages, and personalized improvement tips.',
  },
  {
    icon: Trophy,
    title: 'Student Leaderboard',
    description: 'Benchmark your placement readiness against peers across Aptitude, Coding, and Interview.',
  },
];

export default function LandingPage() {
  const [backendStatus, setBackendStatus] = useState({
    state: 'checking',
    label: 'Checking FastAPI backend...',
  });

  useEffect(() => {
    let active = true;

    checkBackendHealth()
      .then((data) => {
        if (!active) return;
        const dbLabel = data.database_mode === 'mongodb_atlas' ? 'MongoDB Atlas' : 'In-Memory Store';
        const aiLabel = data.ai_mode === 'gemini_api' ? 'Gemini AI' : 'Local Evaluator';
        setBackendStatus({
          state: 'online',
          label: `Connected: ${data.service} v${data.version} • DB: ${dbLabel} • AI: ${aiLabel}`,
        });
      })
      .catch(() => {
        if (!active) return;
        setBackendStatus({
          state: 'offline',
          label: 'Backend offline — start FastAPI server on port 8000 to connect',
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="container">
      <section className="hero">
        <div>
          <div className="pill">
            <CheckCircle2 size={15} />
            End-to-End Campus Placement Simulator
          </div>

          <h1>
            Practice Every Recruitment Round with{' '}
            <span className="gradient-text">HireReady AI</span>
          </h1>

          <p className="hero-subtitle">
            Experience realistic company hiring drives from Aptitude and Technical Coding all the way
            to an AI-powered Voice Interview — with automatic round progression and analytics.
          </p>

          <div className="hero-cta">
            <Link to="/register" className="btn btn-primary btn-lg">
              Start Placement Drive <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Student / Admin Login
            </Link>
          </div>

          <div className="status-bar" role="status">
            <span
              className={`status-dot ${backendStatus.state === 'online' ? 'online' : 'offline'}`}
            />
            <span>{backendStatus.label}</span>
          </div>
        </div>

        <div className="card pipeline-card">
          <h3>Simulation Pipeline</h3>
          <p className="pipeline-subtitle">
            Clear each cutoff automatically to unlock the next hiring stage.
          </p>

          <div className="pipeline-steps">
            {ROUNDS.map((round) => {
              const Icon = round.icon;
              return (
                <div key={round.title} className="pipeline-step">
                  <div className="step-icon">
                    <Icon size={20} />
                  </div>
                  <div className="step-meta">
                    <h4>{round.title}</h4>
                    <p>{round.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <div className="section-header">
          <h2>Built for Realistic Placement Prep</h2>
          <p>
            Designed for students preparing for campus drives and admins managing mock recruitment
            assessments.
          </p>
        </div>

        <div className="features-grid">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="feature-card">
                <div className="feature-icon">
                  <Icon size={22} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
