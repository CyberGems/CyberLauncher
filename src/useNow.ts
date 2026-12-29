import { useEffect, useState } from 'react';

type TickListener = () => void;

const listeners = new Set<TickListener>();
let timer: ReturnType<typeof setInterval> | null = null;

function startClock() {
  if (timer !== null) return;
  timer = setInterval(() => {
    for (const listener of listeners) listener();
  }, 1000);
}

function stopClock() {
  if (timer === null) return;
  clearInterval(timer);
  timer = null;
}

/**
 * Shared one-second clock: HeaderClock, FooterDateTime and CyberAnalogClock
 * subscribe to the same interval instead of running independent timers.
 */
export function useNow(active = true): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!active) return;
    const update = () => setNow(new Date());
    update();
    listeners.add(update);
    startClock();
    return () => {
      listeners.delete(update);
      if (listeners.size === 0) stopClock();
    };
  }, [active]);

  return now;
}
