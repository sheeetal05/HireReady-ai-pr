import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

export default function CountdownTimer({ durationMinutes, onExpire, stopped = false }) {
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const expiredRef = useRef(false);

  useEffect(() => {
    setSecondsLeft(durationMinutes * 60);
    expiredRef.current = false;
  }, [durationMinutes]);

  useEffect(() => {
    if (stopped) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!expiredRef.current && onExpire) {
            expiredRef.current = true;
            onExpire();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [stopped, onExpire]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const isLow = secondsLeft <= 120;

  return (
    <div className={`timer-pill ${isLow ? 'low' : ''}`} aria-live="polite">
      <Clock size={16} />
      <span>
        {mins}:{secs}
      </span>
    </div>
  );
}
