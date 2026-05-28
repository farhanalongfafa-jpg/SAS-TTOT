import { startTransition, useEffect, useMemo, useState } from 'react';
import { buildLiveFleetSnapshot } from '../lib/liveTracking';
import type { Job } from '../types';

export function useLiveFleet(jobs: Job[], tickMs = 1500) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      startTransition(() => setNow(Date.now()));
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [tickMs]);

  return useMemo(() => buildLiveFleetSnapshot(jobs, now), [jobs, now]);
}
