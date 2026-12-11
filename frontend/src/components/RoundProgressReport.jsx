import { AlertTriangle, BarChart2, Lightbulb } from 'lucide-react';

/**
 * Reusable post-round Progress Report showing topic-wise accuracy,
 * exact mistakes made, and targeted improvement suggestions.
 */
export default function RoundProgressReport({
  categoryBreakdown = [],
  mistakesSummary = [],
  improvementSuggestions = [],
}) {
  return (
    <div className="progress-report-wrap">
      {categoryBreakdown.length > 0 && (
        <div className="card">
          <h2 className="report-heading">
            <BarChart2 size={18} color="#a5b4fc" /> Topic-Wise Accuracy
          </h2>
          <div className="breakdown-list">
            {categoryBreakdown.map((cat) => (
              <div key={cat.category} className="breakdown-item">
                <div className="feedback-top">
                  <strong>{cat.category}</strong>
                  <span
                    className={`round-badge ${
                      cat.accuracy_percent >= 70 ? 'passed' : 'failed'
                    }`}
                  >
                    {cat.correct}/{cat.total} ({cat.accuracy_percent}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${cat.accuracy_percent < 70 ? 'bad' : ''}`}
                    style={{ width: `${cat.accuracy_percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="report-two-col">
        <div className="card">
          <h3 className="report-heading">
            <AlertTriangle size={18} color="#f59e0b" /> Mistakes &amp; Weak Spots
          </h3>
          <ul className="analytics-list">
            {mistakesSummary.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3 className="report-heading">
            <Lightbulb size={18} color="#34d399" /> Where &amp; How to Improve
          </h3>
          <ul className="analytics-list">
            {improvementSuggestions.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
