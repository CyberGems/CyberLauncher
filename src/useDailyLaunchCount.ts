import { useCallback, useEffect, useState } from 'react';

const TIMESTAMPS_KEY = 'cl_launch_timestamps_24h';
const LEGACY_COUNT_KEY = 'dailyLaunchCount';
const LEGACY_DATE_KEY = 'dailyLaunchDate';
const WINDOW_MS = 24 * 60 * 60 * 1000;

function readLaunchTimestamps(now = Date.now()): number[] {
  try {
    const raw = localStorage.getItem(TIMESTAMPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((timestamp): timestamp is number =>
      typeof timestamp === 'number' && now - timestamp < WINDOW_MS);
  } catch {
    return [];
  }
}

function readInitialCount(): number {
  const now = Date.now();
  const existing = readLaunchTimestamps(now);
  if (existing.length > 0 || localStorage.getItem(TIMESTAMPS_KEY)) return existing.length;
  const saved = localStorage.getItem(LEGACY_COUNT_KEY);
  const savedDate = localStorage.getItem(LEGACY_DATE_KEY);
  const parsedLegacy = saved ? parseInt(saved, 10) : 0;
  const legacyCount = savedDate === new Date(now).toDateString() && Number.isFinite(parsedLegacy) ? parsedLegacy : 0;
  if (legacyCount > 0) {
    const seeded = Array(legacyCount).fill(now);
    try { localStorage.setItem(TIMESTAMPS_KEY, JSON.stringify(seeded)); } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
    return legacyCount;
  }
  return 0;
}

/** Single owner of the rolling 24-hour launch count and its legacy migration. */
export function useDailyLaunchCount() {
  const [dailyLaunchCount, setDailyLaunchCount] = useState(readInitialCount);

  const record24hLaunch = useCallback(() => {
    const now = Date.now();
    const timestamps = readLaunchTimestamps(now);
    timestamps.push(now);
    try { localStorage.setItem(TIMESTAMPS_KEY, JSON.stringify(timestamps)); } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
    setDailyLaunchCount(timestamps.length);
  }, []);

  const resetDailyLaunchCount = useCallback(() => {
    try { localStorage.removeItem(TIMESTAMPS_KEY); } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
    setDailyLaunchCount(0);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(LEGACY_COUNT_KEY, dailyLaunchCount.toString()); } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
  }, [dailyLaunchCount]);

  useEffect(() => {
    const refresh24hCount = () => {
      const now = Date.now();
      const valid = readLaunchTimestamps(now);
      try {
        const raw = localStorage.getItem(TIMESTAMPS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length !== valid.length) {
            localStorage.setItem(TIMESTAMPS_KEY, JSON.stringify(valid));
          }
        }
      } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
      setDailyLaunchCount(previous => previous === valid.length ? previous : valid.length);
    };
    const interval = setInterval(refresh24hCount, 60000);
    return () => clearInterval(interval);
  }, []);

  return { dailyLaunchCount, record24hLaunch, resetDailyLaunchCount };
}
