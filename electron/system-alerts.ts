import { translate } from '../shared/i18n/translate';
import { DEFAULT_LANGUAGE, type LanguageCode } from '../shared/i18n/languages';
import { Notification, BrowserWindow } from 'electron';
import fs from 'node:fs';
import os from 'node:os';

export interface SystemAlertsConfig {
  systemAlertsEnabled: boolean;
  diskAlertsEnabled: boolean;
  ramAlertsEnabled: boolean;
  ramThresholdPercent: number; // 75, 80, 85, 90
  ramLowAbsoluteAlertEnabled: boolean;
  language?: LanguageCode;
}

const DEFAULT_CONFIG: SystemAlertsConfig = {
  systemAlertsEnabled: true,
  diskAlertsEnabled: true,
  ramAlertsEnabled: true,
  ramThresholdPercent: 80,
  ramLowAbsoluteAlertEnabled: true,
  language: DEFAULT_LANGUAGE,
};

let currentConfig: SystemAlertsConfig = { ...DEFAULT_CONFIG };
let checkTimer: NodeJS.Timeout | null = null;
let warmUpTimer: NodeJS.Timeout | null = null;

let getMainWindowFn: () => BrowserWindow | null = () => null;
let getAppIconPathFn: () => string = () => '';
let showMainWindowFn: () => void = () => {};
let showDesktopToastFn: ((payload: any) => Promise<boolean>) | undefined;

// State tracking for disk alerts
let lastDiskTier: number | null = null;
let lastDiskAlertTime = 0;

// State tracking for RAM alerts
let lastRamAlertTime = 0;
let ramHighConsecutiveCount = 0;

function nativeText(translationKey: Parameters<typeof translate>[1], params?: Record<string, string | number>) {
  return translate(currentConfig.language ?? DEFAULT_LANGUAGE, translationKey, params);
}

function getSystemDriveLetter(): string {
  if (process.platform === 'win32') {
    const rawDrive = process.env.SystemDrive || 'C:';
    return rawDrive.toUpperCase().endsWith(':') ? rawDrive.toUpperCase() : `${rawDrive.toUpperCase()}:`;
  }
  return '/';
}

async function sendAlertNotification(options: {
  title: string;
  body: string;
  type: 'disk' | 'ram';
  level: 'warning' | 'critical';
}) {

  try {
    const delivered = await showDesktopToastFn?.({
      type: options.level === 'critical' ? 'error' : 'warning',
      level: options.level,
      title: options.title,
      detail: options.body,
      action: options.type === 'disk' ? 'open-hud-storage' : 'open-hud-system',
      actionLabel: options.type === 'disk'
        ? nativeText('native_view_storage')
        : nativeText('native_view_system'),
      brandTag: options.type === 'disk'
        ? nativeText('native_storage')
        : nativeText('native_memory'),
      dismissLabel: nativeText('native_dismiss_notice'),
    });
    if (delivered) return;
  } catch (err) {
    console.error('[SYSTEM-ALERTS] Error showing desktop notification:', err);
  }

  // A hidden launcher must not retry an alert already handled on the desktop.
  const win = getMainWindowFn();
  if (win && !win.isDestroyed() && win.isVisible() && !win.isMinimized()) {
    win.webContents.send('system-alert-toast', {
      type: options.type,
      title: options.title,
      message: options.body,
      level: options.level,
    });
  }

  // Critical alerts remain visible in Windows even when both visual channels are disabled.
  if (options.level === 'critical' && Notification.isSupported()) {
    try {
      const notif = new Notification({
        title: options.title,
        body: options.body,
        icon: getAppIconPathFn() || undefined,
        silent: false,
      });

      notif.on('click', () => {
        showMainWindowFn();
        const activeWin = getMainWindowFn();
        if (activeWin && !activeWin.isDestroyed()) {
          activeWin.webContents.send('system-alert-action', { type: options.type });
        }
      });

      notif.show();
    } catch (err) {
      console.error('[SYSTEM-ALERTS] Error showing native notification:', err);
    }
  }
}

function checkDiskHealth() {
  if (!currentConfig.systemAlertsEnabled || !currentConfig.diskAlertsEnabled) {
    return;
  }

  try {
    const driveLetter = getSystemDriveLetter();
    const drivePath = process.platform === 'win32' ? `${driveLetter}\\` : driveLetter;

    if (!fs.statfsSync) return;
    const stat = fs.statfsSync(drivePath);
    const freeBytes = stat.bavail * stat.bsize;
    const freeGb = freeBytes / (1024 * 1024 * 1024);

    // Tiers in descending order of urgency: 1 GB, 5 GB, 10 GB, 20 GB
    const tiers = [1, 5, 10, 20];
    let currentTier: number | null = null;
    for (const t of tiers) {
      if (freeGb <= t) {
        currentTier = t;
        break;
      }
    }

    const now = Date.now();
    const REMINDER_MS = 6 * 60 * 60 * 1000; // Reminder every 6 hours

    console.log(`[SYSTEM-ALERTS] Disk check: ${freeGb.toFixed(1)} GB free on ${driveLetter} (tier: ${currentTier ?? 'OK'}, lastTier: ${lastDiskTier ?? 'none'})`);

    if (currentTier !== null) {
      const isWorseTier = lastDiskTier === null || currentTier < lastDiskTier;
      const isReminder = currentTier === lastDiskTier && (now - lastDiskAlertTime >= REMINDER_MS);

      if (isWorseTier || isReminder) {
        lastDiskTier = currentTier;
        lastDiskAlertTime = now;
        const formattedFree = freeGb.toFixed(1);

        let title = '';
        let body = '';
        const level: 'warning' | 'critical' = currentTier <= 5 ? 'critical' : 'warning';

        if (currentTier === 1) {
          title = nativeText('native_cyberlauncher_critical_disk_space', { drive: driveLetter });
          body = nativeText('native_urgent_alert_only_gb_free_remaining_on_the_system_drive', { freeGb: formattedFree });
        } else if (currentTier === 5) {
          title = nativeText('native_cyberlauncher_critical_disk_space', { drive: driveLetter });
          body = nativeText('native_only_gb_free_remaining_on_the_system_drive_freeing_up_space_is_recommended', { freeGb: formattedFree });
        } else if (currentTier === 10) {
          title = nativeText('native_cyberlauncher_low_disk_space', { drive: driveLetter });
          body = nativeText('native_storage_warning_gb_free_remaining_on_the_system_drive', { freeGb: formattedFree });
        } else {
          // 20 GB
          title = nativeText('native_cyberlauncher_low_disk_space_notice', { drive: driveLetter });
          body = nativeText('native_gb_free_remaining_on_the_system_drive_consider_cleaning_temporary_files', { freeGb: formattedFree });
        }

        console.log(`[SYSTEM-ALERTS] Disk alert triggered for tier ${currentTier}GB (${formattedFree}GB free)`);
        void sendAlertNotification({ title, body, type: 'disk', level });
      }
    } else {
      // Space is > 20 GB: apply hysteresis before resetting tier tracking
      if (freeGb >= 22) {
        lastDiskTier = null;
      } else if (lastDiskTier !== null && freeGb >= lastDiskTier + 2) {
        // Step-up hysteresis
        if (lastDiskTier === 1 && freeGb >= 3) lastDiskTier = 5;
        else if (lastDiskTier === 5 && freeGb >= 7) lastDiskTier = 10;
        else if (lastDiskTier === 10 && freeGb >= 12) lastDiskTier = 20;
      }
    }
  } catch (err) {
    console.error('[SYSTEM-ALERTS] Error checking disk health:', err);
  }
}

function checkRamHealth() {
  if (!currentConfig.systemAlertsEnabled || !currentConfig.ramAlertsEnabled) {
    ramHighConsecutiveCount = 0;
    return;
  }

  try {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const percent = Math.round((usedMem / totalMem) * 100);
    const freeGb = Math.round((freeMem / (1024 * 1024 * 1024)) * 10) / 10;
    const usedGb = Math.round((usedMem / (1024 * 1024 * 1024)) * 10) / 10;
    const totalGb = Math.round((totalMem / (1024 * 1024 * 1024)) * 10) / 10;

    const thresholdPercent = currentConfig.ramThresholdPercent || 80;
    const isHighPercent = percent >= thresholdPercent;
    const isLowAbsolute = currentConfig.ramLowAbsoluteAlertEnabled && freeGb < 2.0;

    console.log(`[SYSTEM-ALERTS] RAM check: ${percent}% used (${usedGb}/${totalGb}GB), ${freeGb}GB free (threshold: ${thresholdPercent}%, count: ${ramHighConsecutiveCount})`);

    const now = Date.now();

    if (isHighPercent || isLowAbsolute) {
      ramHighConsecutiveCount++;
    } else {
      ramHighConsecutiveCount = 0;
      // If RAM recovered for at least 2 minutes, clear last alert time to allow next sustained spike
      if (lastRamAlertTime > 0 && now - lastRamAlertTime >= 2 * 60 * 1000) {
        lastRamAlertTime = 0;
      }
    }

    const isEmergency = percent >= 92 || freeGb < 1.0;
    const cooldownMs = isEmergency ? 4 * 60 * 1000 : 12 * 60 * 1000;
    const timeSinceLastAlert = now - lastRamAlertTime;

    // Condition must be sustained across at least 2 consecutive checks (~60s apart)
    if (ramHighConsecutiveCount >= 2 && (lastRamAlertTime === 0 || timeSinceLastAlert >= cooldownMs)) {
      lastRamAlertTime = now;
      const level: 'warning' | 'critical' = (percent >= 90 || freeGb < 1.5) ? 'critical' : 'warning';

      let title = '';
      let body = '';

      if (isLowAbsolute && !isHighPercent) {
        title = nativeText('native_cyberlauncher_low_available_ram');
        body = nativeText('native_only_gb_free_memory_remaining_gb_of_gb_in_use', { freeGb: freeGb.toFixed(1), usedGb: usedGb.toFixed(1), totalGb: totalGb.toFixed(1) });
      } else {
        title = nativeText('native_cyberlauncher_high_ram_usage', { percent: percent });
        body = nativeText('native_memory_usage_remains_sustained_at_gb_of_gb_in_use', { percent: percent, usedGb: usedGb.toFixed(1), totalGb: totalGb.toFixed(1) });
      }

      console.log(`[SYSTEM-ALERTS] RAM alert triggered: ${percent}% used, ${freeGb}GB free`);
      void sendAlertNotification({ title, body, type: 'ram', level });
    }
  } catch (err) {
    console.error('[SYSTEM-ALERTS] Error checking RAM health:', err);
  }
}

function runChecks() {
  checkDiskHealth();
  checkRamHealth();
}

export function initSystemAlerts(
  getMainWindow: () => BrowserWindow | null,
  getAppIconPath: () => string,
  showMainWindow: () => void,
  initialConfig?: Partial<SystemAlertsConfig>,
  showDesktopToast?: (payload: any) => Promise<boolean>
) {
  getMainWindowFn = getMainWindow;
  getAppIconPathFn = getAppIconPath;
  showMainWindowFn = showMainWindow;
  showDesktopToastFn = showDesktopToast;

  if (initialConfig) {
    updateSystemAlertsConfig(initialConfig);
  }

  // Clean existing timers if any
  stopSystemAlerts();

  // Initial check after 4 seconds warm-up
  warmUpTimer = setTimeout(() => {
    runChecks();
  }, 4000);

  // Periodic check every 60 seconds
  checkTimer = setInterval(() => {
    runChecks();
  }, 60000);

  console.log('[SYSTEM-ALERTS] Initialized with interval 60s');
}

export function updateSystemAlertsConfig(newConfig: Partial<SystemAlertsConfig>) {
  for (const [key, val] of Object.entries(newConfig)) {
    if (val !== undefined && val !== null) {
      (currentConfig as any)[key] = val;
    }
  }
}

export function stopSystemAlerts() {
  if (warmUpTimer) {
    clearTimeout(warmUpTimer);
    warmUpTimer = null;
  }
  if (checkTimer) {
    clearInterval(checkTimer);
    checkTimer = null;
  }
}
