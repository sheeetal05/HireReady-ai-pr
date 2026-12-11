import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';

export default function PlaceholderPage({ title, phase, description }) {
  return (
    <div className="container">
      <div className="card placeholder-wrap">
        <div className="feature-icon">
          <Clock size={26} />
        </div>
        <h1>{title}</h1>
        <p>
          {description} (Scheduled for <strong>{phase}</strong>)
        </p>
        <Link to="/" className="btn btn-secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
