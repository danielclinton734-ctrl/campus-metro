import { useEffect, useState } from 'react';

// Live clock that ticks every 30 seconds — drives countdowns and "now boarding" states.
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
