export interface ScheduledTask {
  id: string;
  name: string;
  totalSeconds: number;
  remainingSeconds: number;
  targetPath?: string;
  isAdmin?: boolean;
  command?: string;
  type: 'app' | 'command';
}

export interface TaskHistoryItem {
  id: string;
  name: string;
  targetPath?: string;
  command?: string;
  type: 'app' | 'command';
  appId?: string;
  totalSeconds: number;
  timestamp: number;
}

export const QUICK_PRESETS = [
  { label: '5m', totalSecs: 300 },
  { label: '15m', totalSecs: 900 },
  { label: '30m', totalSecs: 1800 },
  { label: '1h', totalSecs: 3600 },
  { label: '2h', totalSecs: 7200 },
];
