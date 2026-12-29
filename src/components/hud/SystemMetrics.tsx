import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useDocumentVisible } from '../../useDocumentVisible';

export interface SystemInfo {
  memory: { total: number; used: number; percent: number };
  cpu: { model: string; cores: number };
  uptime: number;
}

export interface DiskInfo {
  drive: string;
  total: number;
  free: number;
  used: number;
  percent: number;
}

export const RESOURCE_ALERT_THRESHOLD = 85;
export const RESOURCE_CRITICAL_THRESHOLD = 95;

interface SystemMetricsValue {
  systemInfo: SystemInfo | null;
  disks: DiskInfo[];
}

const SystemMetricsContext = createContext<SystemMetricsValue>({ systemInfo: null, disks: [] });

const isElectron = typeof window !== 'undefined' && !!window.electronAPI;

const FALLBACK_DISKS: DiskInfo[] = [
  { drive: 'C:', total: 500, free: 230, used: 270, percent: 54 },
  { drive: 'D:', total: 1000, free: 620, used: 380, percent: 38 },
];

const FALLBACK_CPU = { model: 'AMD Ryzen 9 7950X3D 16-Core Processor', cores: 16 };

/**
 * One polling owner for the header monitors and both system HUDs. The system
 * interval tightens to 3s while the System HUD is open and the disk interval
 * to 10s while the Storage HUD is open; both pause while the window is hidden.
 */
export function SystemMetricsProvider({
  children,
  systemHudOpen,
  storageHudOpen,
}: {
  children: ReactNode;
  systemHudOpen: boolean;
  storageHudOpen: boolean;
}) {
  const visible = useDocumentVisible();
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [disks, setDisks] = useState<DiskInfo[]>([]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const fetchStats = async () => {
      try {
        if (isElectron) {
          const info = await window.electronAPI!.getSystemInfo();
          if (active) setSystemInfo(info);
        } else if (active) {
          setSystemInfo(previous => {
            const percent = previous
              ? Math.max(20, Math.min(90, previous.memory.percent + (Math.random() * 6 - 3)))
              : 42;
            return {
              memory: { total: 16, used: 16 * percent / 100, percent },
              cpu: previous?.cpu ?? FALLBACK_CPU,
              uptime: previous?.uptime ?? 3600 * 2.5,
            };
          });
        }
      } catch (err) {
        console.error('Error fetching system metrics:', err);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, systemHudOpen ? 3000 : 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [visible, systemHudOpen]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const fetchDisks = async () => {
      try {
        if (isElectron) {
          const info = await window.electronAPI!.getDiskInfo();
          if (active) setDisks(info);
        } else if (active) {
          setDisks(FALLBACK_DISKS);
        }
      } catch (err) {
        console.error('Error fetching storage metrics:', err);
      }
    };
    fetchDisks();
    const interval = setInterval(fetchDisks, storageHudOpen ? 10000 : 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [visible, storageHudOpen]);

  const value = useMemo(() => ({ systemInfo, disks }), [systemInfo, disks]);
  return <SystemMetricsContext.Provider value={value}>{children}</SystemMetricsContext.Provider>;
}

export function useSystemMetrics() {
  return useContext(SystemMetricsContext);
}
