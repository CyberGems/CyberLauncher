import { translate } from '../shared/i18n/translate';
import { nativeTrayLabels, trayMenuLabels, trayPinLabels, suiteDescriptions, desktopToastLocale } from '../shared/i18n/native';
import { normalizeWorkspaceConfig, resolveWorkspaceLanguage, workspaceSettings } from '../shared/i18n/workspace';
import { resolveLanguage, languageInfo, type LanguageCode } from '../shared/i18n/languages';
import { normalizeSurfaceTheme, type SurfaceTheme } from '../shared/surface';
import {
  accentTintForSurface,
  brandPaletteForSurface,
  normalizeAccentTint,
  type AccentTintId,
} from '../shared/tints';
import { createGitHubStarAction } from './github-star';
import { createConfigPersistence } from './config-persistence';
import { createDefaultIndexerSettings } from '../shared/indexerSettings';
import { isValidShortcut } from '../shared/shortcuts';
import { MAX_SYSTEM_SEARCH_QUERY_LENGTH, normalizeSystemSearchQuery } from '../shared/fileSearch';
import { normalizeTrayRecentItems, type TrayRecentItem } from '../shared/trayRecents';
import { emptySystemSearchResponse, normalizeSystemSearchOptions, type IndexedSystemFile, type SystemSearchResponse } from '../shared/systemSearch';
import { SystemSearchService } from './system-search-service';
import { CyberBotSearchSession } from './cyberbot-search-session';
import { resolvePackagedAppInfos, type PackagedAppInfo } from './packaged-app';
import { hasAdminLaunchExtension, isPackagedAppTarget } from '../shared/adminLaunch';
import { extractUwpIcon, runWindowsPowerShell } from './uwp-icon';
import { formatDiagnosticReport } from '../shared/diagnostics';
import { MAX_LOCAL_IMAGE_BYTES, imageMimeTypeForPath, localResourceCacheControl, resolveAllowedImagePath } from './local-assets';
import { app, BrowserWindow, clipboard, ipcMain, shell, Tray, Menu, globalShortcut, screen, nativeImage, dialog, protocol, net, powerMonitor, Notification } from 'electron';

import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { execSync, spawn, execFile } from 'node:child_process';
import { createInterface } from 'node:readline';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import * as pty from 'node-pty';
import { activateStoreApp, resolveStoreAppLauncher } from './store-app-launch';
import { isUriAppTarget, normalizeAppTarget, resolveAppFileTarget } from './app-target';
import { createDesktopCyberBotWindow } from './desktop-cyberbot-window';
import { desktopToastBounds } from './desktop-cyberbot-layout';
import { formatTrayTooltip } from './tray-tooltip';
import { parseDesktopCyberBotRequestedState, serializeDesktopCyberBotRequestedState, type DesktopCyberBotCatalog, type DesktopCyberBotContext, type DesktopCyberBotPosition } from '../shared/desktopCyberBot';
import { DEFAULT_FAVORITE_APP_IDS, getDefaultWindowsApps } from '../shared/defaultApps';
import type { StoreAppDiscoveryProgress } from '../shared/storeApps';
import { createDisplayDiagnostics } from './display-diagnostics';
import { resolveTargetDisplay } from './display-resolve';
import { HotspotGesture, type HotspotPosition } from './hotspot-gesture';
import { createWindowsHotspotCursor } from './windows-hotspot-cursor';
import { initUpdater, getAppVersions } from './updater';
import { initSystemAlerts, updateSystemAlertsConfig, stopSystemAlerts } from './system-alerts';
import { cyberBotSpeechLifetime } from '../src/components/companion/cyberBotTyping';
import { chooseNotificationChannel, type NotificationDeliverySettings } from '../src/notificationRouting';
import { shouldClearToastForRendererCleanup, shouldHideLauncherAfterLaunch, type LaunchResult } from '../src/launchFlow';
import {
  parseBackupHours,
  parseBackupKeep,
  isBackupDue,
  backupFileName,
  isBackupFile,
  selectBackupsToPrune,
  DEFAULT_AUTO_BACKUP_HOURS,
  DEFAULT_AUTO_BACKUP_KEEP,
  normalizeBackupFolder,
  type BackupItem,
} from '../shared/backup';
import {
  bundleEmbeddedBackupIcons,
  restorePortableBackupIcons,
  pruneOrphanWallpapers,
  parseValidBackupJson,
  writeFileAtomicSync,
  extractIconCacheFileName,
} from '../shared/backupIcons';

// Registrar el protocolo antes de que la app esté lista. Only the allowlisted
// image handler below serves content; it must not bypass CSP or fetch rules.
protocol.registerSchemesAsPrivileged([
  { scheme: 'local-resource', privileges: { secure: true } }
]);

const starRepository = createGitHubStarAction(() => shell.openExternal('https://github.com/CyberGems/CyberLauncher'));
ipcMain.handle('github:star', (event) => {
  if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents) {
    throw new Error('Unauthorized IPC sender');
  }
  return starRepository();
});

function copyDiagnosticReport(language: LanguageCode = getTrayLanguage()) {
  clipboard.writeText(formatDiagnosticReport(getAppVersions(), language));
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Forzar mismo nombre en dev y produccion para compartir userData
app.setName('CyberLauncher');

// Aislar perfil de datos para capturas/demos automatizadas con Playwright
if (process.env.CYBERLAUNCHER_USER_DATA_DIR) {
  const mediaUserDataPath = path.resolve(process.env.CYBERLAUNCHER_USER_DATA_DIR);
  try {
    fs.mkdirSync(mediaUserDataPath, { recursive: true });
  } catch (err) {
    console.error('[MEDIA] Failed to create media data directory:', err);
  }
  app.setPath('userData', mediaUserDataPath);
  app.setName('CyberLauncher Media');
} else if (process.env.PORTABLE_EXECUTABLE_DIR) {
  const portableUserDataPath = path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'data');
  try {
    fs.mkdirSync(portableUserDataPath, { recursive: true });
  } catch (err) {
    console.error('[PORTABLE] Failed to create portable data directory:', err);
  }
  app.setPath('userData', portableUserDataPath);
}

const displayDiagnostics = createDisplayDiagnostics(app.getPath('userData'));

// Prevenir pantallas negras causadas por el cálculo erróneo de oclusión de Chromium en Windows
// (especialmente con ventanas sin marco 'frame: false', maximizadas o en configuraciones multimonitor).
if (process.platform === 'win32') {
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
}


let mainWindow: BrowserWindow | null = null;

function isMainWindowSender(sender: Electron.WebContents): boolean {
  return Boolean(mainWindow && !mainWindow.isDestroyed() && sender === mainWindow.webContents);
}

function requireMainWindowSender(event: Electron.IpcMainInvokeEvent): void {
  if (!isMainWindowSender(event.sender)) throw new Error('Unauthorized IPC sender');
}

function displayWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return { window: 'missing' };
  try {
    const contents = mainWindow.webContents;
    return {
      window: 'available',
      visible: mainWindow.isVisible(),
      focused: mainWindow.isFocused(),
      minimized: mainWindow.isMinimized(),
      maximized: mainWindow.isMaximized(),
      rendererCrashed: contents.isCrashed(),
      backgroundThrottling: contents.getBackgroundThrottling(),
    };
  } catch {
    return { window: 'unavailable' };
  }
}

function requestVisibleRepaint(trigger: 'show' | 'periodic') {
  const window = mainWindow;
  if (!window || window.isDestroyed() || !window.isVisible() || window.isMinimized()) return;
  try {
    // A live renderer can stop presenting its surface after a long idle on Windows.
    // Ask Chromium to paint the existing page again without resetting UI state.
    window.webContents.invalidate();
    displayDiagnostics.write('repaint-requested', { trigger });
  } catch (error) {
    displayDiagnostics.write('repaint-error', {
      trigger,
      error: error instanceof Error ? error.name : 'unknown',
    });
  }
}
let tray: Tray | null = null;
let isQuitting = false;
// True while the Alt key is down. Windows turns Alt+F4 into a native close
// before the F4 keydown reaches the webContents listener, so the close handler
// needs it to tell an explicit quit from the X.
let altHeld = false;
let currentShortcut = 'Alt+Shift+L';
let currentCyberBotShortcut = 'Alt+Shift+B';
let floatingCyberBotEnabled = true;
let cyberBotPreloadEnabled = true;
let registeredMainShortcut: string | undefined;
let registeredCyberBotShortcut: string | undefined;
let desktopCyberBot: ReturnType<typeof createDesktopCyberBotWindow> | null = null;
let desktopCyberBotCatalog: DesktopCyberBotCatalog | null = null;
let hotspotCorners: string[] = [];
let hotspotDelay = 300;
const VALID_HOTSPOT_CORNERS = new Set(['top-left', 'top-right', 'bottom-left', 'bottom-right']);

function sanitizeHotspotCorners(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((corner): corner is string => typeof corner === 'string' && VALID_HOTSPOT_CORNERS.has(corner)))];
}

function sanitizeHotspotDelay(value: unknown, fallback = 300): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(10_000, Math.floor(value)));
}
let hotspotsDisableInFullscreen = true;
let hotspotTimer: NodeJS.Timeout | null = null;
const hotspotGesture = new HotspotGesture();
let hotspotRevision = 0;
let screenLocked = false;
let systemSuspended = false;
let elevatedLaunches = 0;
let isDialogOpen = false;
/** React UI modals (e.g. Add/Edit App) that must block hide-on-blur independently of native dialogs. */
let isUiModalOpen = false;
/** Live notice from the renderer while a scheduled power action counts down (Windows reminder on hide). */
let powerScheduleNotice: { pending: boolean; message: string } | null = null;
let powerScheduleNoticeLastShown = 0;
// ── STATE MACHINE & GUARDS ──
type VisibilityState = 'hidden-intentional' | 'shown-intentional' | 'hidden-blur' | 'hidden-os';
let windowVisibilityState: VisibilityState = 'hidden-intentional';
let ownShowCallId = 0;
let inOwnShowCall = 0;
let ownRestoreCallId = 0;
let inOwnRestoreCall = 0;
let hideOnBlurEnabled = false;
let externalTerminalBlurGuardUntil = 0;
let showTaskbarIcon = false;
/** Ignore hide-on-blur during initial boot / first maximize (Windows steals focus briefly). */
let bootBlurGuardUntil = 0;
let cachedDisplays: Electron.Display[] = [];
/** Keep Chromium awake while hidden only if the renderer must tick (scheduled tasks). */
let keepRendererAwake = false;

function updateCachedDisplays() {
  try {
    cachedDisplays = screen.getAllDisplays();
    console.log(`[MONITOR] Cached ${cachedDisplays.length} displays`);
  } catch (e) {
    console.error('[MONITOR] Error updating cached displays:', e);
  }
}

interface AppShortcutItem {
  id: number;
  path: string;
  shortcut: string;
  isAdmin: boolean;
  name?: string;
  icon?: string;
}

const registeredAppShortcuts = new Set<string>();

function registerAppShortcutsList(shortcutsList: Array<AppShortcutItem>) {
  // First, unregister all existing custom app shortcuts
  for (const accelerator of registeredAppShortcuts) {
    try {
      globalShortcut.unregister(accelerator);
    } catch (err) {
      console.error('Error unregistering app shortcut:', err);
    }
  }
  registeredAppShortcuts.clear();

  // Now, register the new list
  for (const item of shortcutsList) {
    if (!item.shortcut) continue;
    if (!isValidShortcut(item.shortcut)) {
      console.warn(`[GLOBAL HOTKEY] Ignoring invalid custom shortcut: ${item.shortcut}`);
      continue;
    }
    try {
      const electronShortcut = item.shortcut
        .replace(/Meta/g, 'Super')
        .replace(/Ctrl/g, 'CommandOrControl');
      
      const success = globalShortcut.register(electronShortcut, () => {
        console.log(`[GLOBAL HOTKEY] Launching app ${item.id} (${item.name || item.path}) via shortcut ${item.shortcut} (isAdmin: ${item.isAdmin})`);
        void launchAppInternal(item.path, item.isAdmin).then(result => {
          if (!result.success) {
            console.error('[GLOBAL HOTKEY] Error launching shortcut app:', result.error);
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('app-launched-via-hotkey', {
                id: item.id, path: item.path, name: item.name, success: false, error: result.error, code: result.code,
              });
            }
            return;
          }
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('app-launched-via-hotkey', {
              id: item.id,
              path: item.path,
              name: item.name,
              icon: item.icon,
              isAdmin: item.isAdmin,
              adminUnsupported: result.adminUnsupported,
              windowHidden: result.windowHidden,
              pinned: result.pinned,
              success: true,
            });
          }
        }).catch(launchErr => {
          console.error('[GLOBAL HOTKEY] Error launching shortcut app:', launchErr);
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('app-launched-via-hotkey', {
              id: item.id, path: item.path, name: item.name, success: false,
              error: launchErr instanceof Error ? launchErr.message : String(launchErr),
            });
          }
        });
      });
      if (!success) {
        console.warn(`[GLOBAL HOTKEY] Failed to register custom shortcut: ${electronShortcut}`);
      } else {
        registeredAppShortcuts.add(electronShortcut);
      }
    } catch (err) {
      console.error('[GLOBAL HOTKEY] Error registering custom shortcut:', err);
    }
  }
}

function showMainWindow(cursor?: Electron.Point, canReveal?: () => boolean, onRevealed?: () => void) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    console.log('[WM] showMainWindow (state=' + windowVisibilityState + ')');
    const dpiSettle = placeOnActivationDisplayIfNeeded(cursor);

    const reveal = () => {
      if (!mainWindow || mainWindow.isDestroyed() || (canReveal && !canReveal())) return;
      const callId = ++ownShowCallId;
      inOwnShowCall = callId;
      windowVisibilityState = 'shown-intentional';
      // Siempre mantener al menos 1500ms de guarda contra desenfoque tras mostrar
      bootBlurGuardUntil = Math.max(bootBlurGuardUntil, Date.now() + 1500);
      resetHotspotGesture();
      desktopCyberBot?.setLauncherVisible(true);
      mainWindow.show();
      hideDesktopToastInternal();
      const pinned = mainWindow.isAlwaysOnTop();
      if (!pinned) {
        mainWindow.setAlwaysOnTop(true);
        mainWindow.focus();
        mainWindow.setAlwaysOnTop(false);
      } else {
        mainWindow.focus();
      }
      if (inOwnShowCall === callId) inOwnShowCall = 0;
      setImmediate(() => { if (inOwnShowCall === callId) inOwnShowCall = 0; });
      if (mainWindow.isMaximized()) {
        syncMaximizedWindowBounds(50);
      }
      onRevealed?.();
    };

    // Mixed DPI (e.g. 150% ↔ 125%): let Chromium attach to the new scale before becoming visible
    if (dpiSettle) {
      setTimeout(reveal, 48);
    } else {
      reveal();
    }
  }
}

/** Windows reminder that a scheduled power action keeps counting while hidden (5 min cooldown). */
function notifyPowerSchedulePending(): void {
  if (!powerScheduleNotice?.pending || !Notification.isSupported()) return;
  if (Date.now() - powerScheduleNoticeLastShown < 300000) return;
  try {
    const iconPath = getIconPath();
    const notif = new Notification({
      title: 'CyberLauncher',
      body: powerScheduleNotice.message,
      icon: fs.existsSync(iconPath) ? iconPath : undefined,
      silent: false,
    });
    notif.on('click', () => {
      showMainWindow();
    });
    notif.show();
    powerScheduleNoticeLastShown = Date.now();
  } catch (err) {
    console.warn('[POWER] Schedule notice failed:', err);
  }
}

function hideMainWindow(fromUserAction = false) {
  // Only block while the native menu HWND exists. A time-based guard here
  // made Show/Hide from the tray stuck (window could not hide for up to 60s).
  if (trayMenuOpen) {
    if (!pendingTrayAction) pendingHideAfterTray = true;
    console.log('[WM] skip hideMainWindow — tray menu open');
    return;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (fromUserAction) notifyPowerSchedulePending();
    console.log('[WM] hideMainWindow');
    if (windowVisibilityState === 'shown-intentional') windowVisibilityState = 'hidden-intentional';
    resetHotspotGesture();
    mainWindow.hide();
  }
}

/** Keep Chromium's normal visibility throttling unless a scheduled countdown must run while hidden. */
let throttlingTimer: ReturnType<typeof setTimeout> | null = null;
let lastLoggedBackgroundThrottling: boolean | null = null;
function applyRendererThrottling() {
  if (throttlingTimer) clearTimeout(throttlingTimer);
  throttlingTimer = setTimeout(() => {
    throttlingTimer = null;
    if (!mainWindow || mainWindow.isDestroyed()) return;
    // Native tray menus crash on Windows if Chromium is put to sleep mid-popup.
    if (trayMenuOpen) return;
    try {
      // A visible window runs normally with throttling enabled. Toggling this
      // setting on every hide/show can leave Chromium's frame visibility stale.
      const allowed = !keepRendererAwake;
      const current = mainWindow.webContents.getBackgroundThrottling();
      if (current !== allowed) mainWindow.webContents.setBackgroundThrottling(allowed);
      if (allowed !== lastLoggedBackgroundThrottling) {
        lastLoggedBackgroundThrottling = allowed;
        displayDiagnostics.write('background-throttling', { allowed, changed: current !== allowed, ...displayWindowState() });
      }
    } catch (error) {
      displayDiagnostics.write('background-throttling-error', { error: error instanceof Error ? error.name : 'unknown' });
    }
  }, 80);
}

/** True when the cursor is over or immediately adjacent to the Windows tray icon. */
function isCursorNearTrayIcon(): boolean {
  try {
    if (!tray || tray.isDestroyed()) return false;
    const trayBounds = tray.getBounds();
    if (!trayBounds || (trayBounds.width === 0 && trayBounds.height === 0)) return false;
    const pt = screen.getCursorScreenPoint();
    const pad = 24;
    return (
      pt.x >= trayBounds.x - pad &&
      pt.x <= trayBounds.x + trayBounds.width + pad &&
      pt.y >= trayBounds.y - pad &&
      pt.y <= trayBounds.y + trayBounds.height + pad
    );
  } catch {
    return false;
  }
}

const STATE_FILE = path.join(app.getPath('userData'), 'window-state.json');
const CONFIG_FILE = path.join(app.getPath('userData'), 'cyber-launcher-config.json');
const configPersistence = createConfigPersistence(CONFIG_FILE);
const DESKTOP_CYBERBOT_POSITION_FILE = path.join(app.getPath('userData'), 'cyberbot-desktop-position.json');
const DESKTOP_CYBERBOT_STATE_FILE = path.join(app.getPath('userData'), 'cyberbot-desktop-state.json');

function getDefaultBackupsDir(): string {
  return path.join(app.getPath('userData'), 'backups');
}

function getWallpapersDir(): string {
  return path.join(app.getPath('userData'), 'wallpapers');
}

/** Directories the renderer may read image bytes from through local-resource/get-image-data. */
function getLocalImageRoots(): string[] {
  return [
    getIconCacheDir(),
    getWallpapersDir(),
    path.join(__dirname, '../dist'),
    path.join(__dirname, '../public'),
  ];
}

/** Copy a user-picked image into the managed wallpapers directory and return its path. */
function importSelectedImage(sourcePath: string): string | null {
  try {
    const resolved = fs.realpathSync.native(sourcePath);
    const mime = imageMimeTypeForPath(resolved);
    if (!mime) return null;
    const stat = fs.statSync(resolved);
    if (!stat.isFile() || stat.size > MAX_LOCAL_IMAGE_BYTES) return null;
    const wallpapersDir = getWallpapersDir();
    fs.mkdirSync(wallpapersDir, { recursive: true });
    if (isPathInsideRoot(resolved, wallpapersDir)) return resolved;
    const extension = path.extname(resolved).toLowerCase();
    const base = path.basename(resolved, path.extname(resolved)).replace(/[^a-zA-Z0-9._ -]/g, '').trim() || 'image';
    const destination = path.join(wallpapersDir, `${base}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}${extension}`);
    fs.copyFileSync(resolved, destination);
    return destination;
  } catch (error) {
    console.error('[IMAGES] Could not import selected image:', error);
    return null;
  }
}

function isPathInsideRoot(filePath: string, root: string): boolean {
  const normalize = (value: string) => process.platform === 'win32' ? value.toLowerCase() : value;
  const resolvedRoot = normalize(fs.realpathSync.native(root));
  const resolvedFile = normalize(fs.realpathSync.native(filePath));
  const prefix = resolvedRoot.endsWith(path.sep) ? resolvedRoot : `${resolvedRoot}${path.sep}`;
  return resolvedFile === resolvedRoot || resolvedFile.startsWith(prefix);
}

/** Adopt legacy custom wallpaper paths left outside userData by older builds. */
function adoptLegacyImagePath(value: unknown): unknown {
  if (typeof value !== 'string' || !value.includes(':')) return value;
  if (value.startsWith('data:') || value.startsWith('http') || /^local-resource:\/\//i.test(value)) return value;
  if (!fs.existsSync(value)) return value;
  if (isPathInsideRootSafe(value, getWallpapersDir())) return value;
  return importSelectedImage(value) ?? value;
}

function isPathInsideRootSafe(filePath: string, root: string): boolean {
  try {
    return isPathInsideRoot(filePath, root);
  } catch {
    return false;
  }
}

function getActiveBackupsDir(): string {
  const cfg = getAutoBackupConfig();
  if (cfg.customFolder) {
    try {
      return path.resolve(cfg.customFolder);
    } catch {
      // fallback to default
    }
  }
  return getDefaultBackupsDir();
}

// ─── Respaldo automático programado ─────────────────────────────────────
let autoBackupTimer: NodeJS.Timeout | null = null;
let autoBackupStartupTimer: NodeJS.Timeout | null = null;
let autoBackupRunning = false;

function getAutoBackupConfig(): { enabled: boolean; hours: number; keep: number; last: string | null; customFolder: string | null } {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      return {
        enabled: config.autoBackupEnabled !== false,
        hours: parseBackupHours(config.autoBackupHours),
        keep: parseBackupKeep(config.autoBackupKeep),
        last: typeof config.autoBackupLast === 'string' ? config.autoBackupLast : null,
        customFolder: normalizeBackupFolder(config.autoBackupFolder),
      };
    }
  } catch (err) {
    console.error('[BACKUP] Error reading config for backup:', err);
  }
  return {
    enabled: true,
    hours: DEFAULT_AUTO_BACKUP_HOURS,
    keep: DEFAULT_AUTO_BACKUP_KEEP,
    last: null,
    customFolder: null,
  };
}

async function runAutoBackup(reason: 'schedule' | 'startup' | 'manual'): Promise<{ ok: boolean; file?: string; error?: string }> {
  if (autoBackupRunning) return { ok: false, error: nativeText('native_error_backup_busy') };
  autoBackupRunning = true;
  try {
    if (!fs.existsSync(CONFIG_FILE)) return { ok: false, error: nativeText('native_error_config_missing') };
    const rawConfig = await fs.promises.readFile(CONFIG_FILE, 'utf-8');
    const parsedConfig = parseValidBackupJson(rawConfig);
    if (!parsedConfig) {
      return { ok: false, error: nativeText('native_error_config_invalid') };
    }

    const targetDir = getActiveBackupsDir();
    fs.mkdirSync(targetDir, { recursive: true });
    const file = backupFileName(new Date());
    const targetPath = path.join(targetDir, file);

    const portablePayload = bundleEmbeddedBackupIcons(normalizeWorkspaceConfig(parsedConfig, app.getLocale()), {
      iconCacheDir: getIconCacheDir(),
    });
    const indexerForBackup = readIndexerSettingsForBackup();
    if (indexerForBackup) portablePayload.indexerSettings = indexerForBackup;
    writeFileAtomicSync(targetPath, JSON.stringify(portablePayload, null, 2));

    const cfg = getAutoBackupConfig();
    const files = fs.readdirSync(targetDir);
    for (const old of selectBackupsToPrune(files, cfg.keep)) {
      try {
        fs.unlinkSync(path.join(targetDir, old));
      } catch { /* ignore */ }
    }

    const now = new Date().toISOString();
    try {
      await configPersistence.update(current => current ? { ...current, autoBackupLast: now } : null);
    } catch (err) {
      console.error('[BACKUP] Failed to record autoBackupLast in config:', err);
    }

    console.log(`[BACKUP] (${reason}) saved as ${file} in ${targetDir}`);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('backup:completed', { at: now, file });
    }
    return { ok: true, file };
  } catch (err: any) {
    console.error(`[BACKUP] (${reason}) failed:`, err);
    return { ok: false, error: err?.message || String(err) };
  } finally {
    autoBackupRunning = false;
  }
}

function startAutoBackupWatcher(): void {
  if (autoBackupTimer) {
    clearInterval(autoBackupTimer);
    autoBackupTimer = null;
  }
  if (autoBackupStartupTimer) {
    clearTimeout(autoBackupStartupTimer);
    autoBackupStartupTimer = null;
  }
  const check = (reason: 'schedule' | 'startup') => {
    const cfg = getAutoBackupConfig();
    if (!cfg.enabled) return;
    if (isBackupDue(cfg.last, Date.now(), cfg.hours)) {
      void runAutoBackup(reason);
    }
  };
  autoBackupStartupTimer = setTimeout(() => {
    autoBackupStartupTimer = null;
    check('startup');
  }, 30_000);
  autoBackupStartupTimer.unref?.();
  autoBackupTimer = setInterval(() => check('schedule'), 60_000);
  autoBackupTimer.unref?.();
}

function stopAutoBackupWatcher(): void {
  if (autoBackupTimer) {
    clearInterval(autoBackupTimer);
    autoBackupTimer = null;
  }
  if (autoBackupStartupTimer) {
    clearTimeout(autoBackupStartupTimer);
    autoBackupStartupTimer = null;
  }
}

const START_MINIMIZED_ARG = '--start-minimized';
/** True when this process should boot to tray (login / --start-minimized). */
let startHiddenThisSession = false;

function hasStartupMinimizedArg(argv: string[]): boolean {
  if (!Array.isArray(argv)) return false;
  return argv.some((arg) => {
    if (typeof arg !== 'string') return false;
    const clean = arg.replace(/^["']|["']$/g, '').trim().toLowerCase();
    return (
      clean === '--start-minimized' ||
      clean === '--minimized' ||
      clean === '--hidden' ||
      clean === '--autostart' ||
      clean === '--startup' ||
      clean === '-minimized' ||
      clean === '-hidden' ||
      clean.startsWith('--start-minimized=')
    );
  });
}

function readConfigBoolean(key: string): boolean {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      return !!config[key];
    }
  } catch { /* ignore */ }
  return false;
}

function applyAutoLaunchSettings(enabled: boolean, startMinimized: boolean) {
  // En modo desarrollo puro, no contaminar el registro de inicio de Windows con node_modules\electron.exe
  if (!app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE) {
    console.log('[AUTO-LAUNCH] Skipping setLoginItemSettings in development mode');
    return;
  }
  const exePath = process.env.PORTABLE_EXECUTABLE_FILE || app.getPath('exe');
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: exePath,
    args: enabled && startMinimized ? [START_MINIMIZED_ARG] : [],
  });
}

function computeStartHiddenThisSession(): boolean {
  // 1. Argumentos explícitos de línea de comandos
  if (hasStartupMinimizedArg(process.argv)) {
    console.log('[BOOT] Starting hidden to tray via command-line argument');
    return true;
  }

  // 2. Detección de arranque/reinicio del sistema:
  // Si las preferencias 'startWithWindows' y 'startMinimized' están activas y el sistema
  // operativo arrancó hace menos de 120 segundos (cubre reinicios y restauración de sesión).
  try {
    if (readConfigBoolean('startWithWindows') && readConfigBoolean('startMinimized')) {
      const uptimeSec = os.uptime();
      if (typeof uptimeSec === 'number' && uptimeSec < 120) {
        console.log(`[BOOT] Detected Windows startup/reboot (uptime: ${Math.round(uptimeSec)}s) with startMinimized enabled -> starting hidden to tray`);
        return true;
      }
    }
  } catch { /* ignore */ }

  return false;
}

// --- Icono de la aplicación (usa PNG/ICO real, no SVG) ---
function getAppIconPath(): string {
  if (VITE_DEV_SERVER_URL) {
    return path.join(__dirname, '../public/icon.ico');
  }
  const icoPath = path.join(__dirname, '../dist/icon.ico');
  if (fs.existsSync(icoPath)) return icoPath;
  return path.join(__dirname, '../dist/icon.png');
}

function getAppIcon() {
  const iconPath = getAppIconPath();
  if (fs.existsSync(iconPath)) {
    const icon = nativeImage.createFromPath(iconPath);
    if (!icon.isEmpty()) return icon;
  }
  // Fallback: usar el PNG
  const pngPath = VITE_DEV_SERVER_URL
    ? path.join(__dirname, '../public/icon.png')
    : path.join(__dirname, '../dist/icon.png');
  if (fs.existsSync(pngPath)) {
    return nativeImage.createFromPath(pngPath);
  }
  return nativeImage.createEmpty();
}

// Tray: On Windows, using nativeImage.createFromPath(icoPath) preserves hicon_path_,
// allowing Electron's native_image->GetHICON(GetSystemMetrics(SM_CXSMICON)) to invoke
// ReadICOFromPath() and extract the exact DPI-matching layer natively via Win32 LoadImage
// (20x20 at 125%, 24x24 at 150%, 16x16 at 100%, 32x32 at 200%).
// An in-memory nativeImage (createEmpty + addRepresentation) lacks hicon_path_ and causes
// GetHICON to fall back to CreateHICONFromSkBitmap on the 1.0x 16px bitmap, which Windows then
// upscales, ruining sharpness and clipping the rounded corners.
function getTrayIcon() {
  const dir = VITE_DEV_SERVER_URL
    ? path.join(__dirname, '../public')
    : path.join(__dirname, '../dist');

  const isDevBuild = !app.isPackaged;
  if (process.platform === 'win32') {
    const icoPath = path.join(dir, isDevBuild ? 'icon-dev.ico' : 'icon.ico');
    if (fs.existsSync(icoPath)) {
      const ico = nativeImage.createFromPath(icoPath);
      if (!ico.isEmpty()) return ico;
    }
  }

  const img = nativeImage.createEmpty();
  const reps: Array<{ scale: number; file: string }> = [
    { scale: 1, file: 'icon-16.png' },
    { scale: 1.25, file: 'icon-20.png' },
    { scale: 1.5, file: 'icon-24.png' },
    { scale: 1.75, file: 'icon-28.png' },
    { scale: 2, file: 'icon-32.png' },
    { scale: 2.5, file: 'icon-40.png' },
    { scale: 3, file: 'icon-48.png' },
  ];
  for (const r of reps) {
    const devFile = r.file.replace(/^icon-/, 'icon-dev-');
    const p = path.join(dir, isDevBuild && fs.existsSync(path.join(dir, devFile)) ? devFile : r.file);
    if (!fs.existsSync(p)) continue;
    const slice = nativeImage.createFromPath(p);
    if (slice.isEmpty()) continue;
    img.addRepresentation({
      scaleFactor: r.scale,
      width: 16,
      height: 16,
      buffer: slice.toPNG(),
    });
  }
  if (!img.isEmpty()) return img;

  const icoPath = path.join(dir, 'icon.ico');
  if (fs.existsSync(icoPath)) {
    const ico = nativeImage.createFromPath(icoPath);
    if (!ico.isEmpty()) return ico;
  }
  return getAppIcon();
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const bounds = mainWindow.getBounds();
  const isMaximized = mainWindow.isMaximized();
  const currentDisplay =
    screen.getDisplayMatching(bounds) ||
    screen.getDisplayNearestPoint({
      x: Math.round(bounds.x + bounds.width / 2),
      y: Math.round(bounds.y + bounds.height / 2),
    });
  const workArea = currentDisplay.workArea || currentDisplay.bounds;

  const state = {
    bounds,
    /** Stable geometric fingerprint — used when display.id changes after reboot */
    displayBounds: {
      x: workArea.x,
      y: workArea.y,
      width: workArea.width,
      height: workArea.height,
    },
    isMaximized,
    monitorId: currentDisplay.id.toString(),
    shortcut: currentShortcut,
  };
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving state:', e);
  }
}

let saveWindowStateTimer: NodeJS.Timeout | null = null;
/** Coalesces the burst of move/resize events into one write. */
function scheduleSaveWindowState() {
  if (saveWindowStateTimer) return;
  saveWindowStateTimer = setTimeout(() => {
    saveWindowStateTimer = null;
    saveWindowState();
  }, 300);
  saveWindowStateTimer.unref?.();
}

function flushWindowStateSave() {
  if (saveWindowStateTimer) {
    clearTimeout(saveWindowStateTimer);
    saveWindowStateTimer = null;
  }
  saveWindowState();
}

function loadWindowState(): any | null {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
    }
  } catch (e) {
    console.error('Error loading window state:', e);
  }
  return null;
}

function readPreferredMonitorId(): string | null {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (config.selectedMonitor) return String(config.selectedMonitor);
    }
  } catch (e) {
    console.error('[MONITOR] Error reading preferred monitor from config:', e);
  }
  return null;
}

async function persistSelectedMonitorInConfig(monitorId: string) {
  try {
    await configPersistence.update(current => !current || current.selectedMonitor === monitorId
      ? null : { ...current, selectedMonitor: monitorId });
  } catch (e) {
    console.error('[MONITOR] Error persisting selectedMonitor in config:', e);
  }
}

function placeWindowOnDisplay(display: Electron.Display, opts?: { maximize?: boolean }) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const wa = display.workArea || display.bounds;
  const shouldMaximize = opts?.maximize !== false;
  try {
    const currentBounds = mainWindow.getBounds();
    const currentDisplay =
      screen.getDisplayMatching(currentBounds) ||
      screen.getDisplayNearestPoint({
        x: Math.round(currentBounds.x + currentBounds.width / 2),
        y: Math.round(currentBounds.y + currentBounds.height / 2),
      });

    // Same display + already maximized → skip (avoids mixed-DPI thrash on reopen)
    if (currentDisplay?.id === display.id && mainWindow.isMaximized() && shouldMaximize) {
      return;
    }

    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    }

    // `animate: false` — Windows DPI transitions look worse with animated bounds
    mainWindow.setBounds(
      { x: wa.x, y: wa.y, width: wa.width, height: wa.height },
      false
    );

    if (shouldMaximize && !mainWindow.isMaximized()) {
      mainWindow.maximize();
    }
  } catch (e) {
    console.error('[MONITOR] placeWindowOnDisplay failed:', e);
  }
}

let maximizeSyncTimer: ReturnType<typeof setTimeout> | null = null;
/** Re-sync frameless maximized window bounds on Windows so Chromium fills workArea to the bottom edge. */
function syncMaximizedWindowBounds(delayMs = 60) {
  if (maximizeSyncTimer) clearTimeout(maximizeSyncTimer);
  maximizeSyncTimer = setTimeout(() => {
    maximizeSyncTimer = null;
    if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isMaximized()) return;
    try {
      mainWindow.setBounds(mainWindow.getBounds(), false);
    } catch { /* ignore */ }
  }, delayMs);
}

/** Special selectedMonitor value: open on the display under the cursor (hotkey/hotspot/tray). */
const MONITOR_FOLLOW_CURSOR = 'follow-cursor';

function getCursorDisplay(): Electron.Display {
  return screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
}

function isFollowCursorMonitorMode(): boolean {
  return readPreferredMonitorId() === MONITOR_FOLLOW_CURSOR;
}

/** Before showing via activation, optionally jump to the cursor's monitor. */
function placeOnActivationDisplayIfNeeded(cursor?: Electron.Point) {
  if (!isFollowCursorMonitorMode() || !mainWindow || mainWindow.isDestroyed()) return false;
  const display = cursor ? screen.getDisplayNearestPoint(cursor) : getCursorDisplay();
  const changed = screen.getDisplayMatching(mainWindow.getBounds()).id !== display.id;
  console.log(`[MONITOR] Follow-cursor → display ${display.id}`);
  placeWindowOnDisplay(display);
  saveWindowState();
  return changed;
}

const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;

function getIconPath(): string {
  if (VITE_DEV_SERVER_URL) {
    return path.join(__dirname, '../public/icon.png');
  }
  return path.join(__dirname, '../dist/icon.png');
}

function windowsPowerShellPath(): string {
  return path.join(process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
}

/** Runs an inline PowerShell command without blocking the main process. */
function runPowerShellCommand(command: string, timeout: number): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      windowsPowerShellPath(),
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command],
      { encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout) => { if (error) reject(error); else resolve(stdout); },
    );
  });
}

/** Runs a PowerShell script file without blocking the main process. */
function runPowerShellFile(scriptPath: string, timeout: number, maxBuffer = 4 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      windowsPowerShellPath(),
      ['-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
      { encoding: 'utf8', timeout, windowsHide: true, maxBuffer },
      (error, stdout) => { if (error) reject(error); else resolve(stdout); },
    );
  });
}

function createWindow() {
  const windowState = loadWindowState();
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const preferredId = readPreferredMonitorId();

  const targetDisplay =
    preferredId === MONITOR_FOLLOW_CURSOR
      ? getCursorDisplay()
      : resolveTargetDisplay(displays, primary, {
          preferredId,
          savedMonitorId: windowState?.monitorId ?? null,
          boundsHint: windowState?.displayBounds || windowState?.bounds || null,
        });

  console.log(
    `[MONITOR] Creating on display ${targetDisplay.id}` +
      ` (preferred=${preferredId || 'none'}, savedId=${windowState?.monitorId || 'none'})` +
      ` at ${targetDisplay.workArea.x},${targetDisplay.workArea.y}`
  );

  const startupWorkArea = { ...(targetDisplay.workArea || targetDisplay.bounds) };
  const { width, height } = targetDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    x: startupWorkArea.x,
    y: startupWorkArea.y,
    frame: false,
    transparent: false,
    alwaysOnTop: false,
    resizable: true,
    skipTaskbar: !showTaskbarIcon,
    backgroundColor: SURFACE_PAINT_BACKGROUND[readConfiguredSurfaceTheme()],
    show: false,
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
      // Visible windows run at full speed with the default setting. Only scheduled
      // countdowns temporarily disable throttling while the window is hidden.
      backgroundThrottling: true,
    },
    autoHideMenuBar: true,
  });

  lastLoggedBackgroundThrottling = null;
  displayDiagnostics.write('window-created', displayWindowState());

  try { mainWindow.setBackgroundColor(SURFACE_PAINT_BACKGROUND[readConfiguredSurfaceTheme()]); } catch { /* ignore */ }

  mainWindow.setResizable(true);
  // Position on target monitor WITHOUT maximize before first show —
  // maximize() while hidden often flashes a white frame on Windows.
  placeWindowOnDisplay(targetDisplay, { maximize: false });

  mainWindow.on('maximize', () => {
    syncMaximizedWindowBounds(60);
  });

  mainWindow.on('move', scheduleSaveWindowState);
  mainWindow.on('resize', scheduleSaveWindowState);

  // Early paint: force the configured surface document chrome as soon as DOM exists
  mainWindow.webContents.on('dom-ready', () => {
    const surface = readConfiguredSurfaceTheme();
    mainWindow?.webContents.insertCSS(
      `html,body,#root{margin:0;width:100%;height:100%;background-color:${SURFACE_PAINT_BACKGROUND[surface]}!important;color-scheme:${surface === 'light' ? 'light' : 'dark'};overflow:hidden}`
    ).catch(() => {});
  });

  // Supervisión del proceso de renderizado ante salidas o cuelgues inesperados
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    displayDiagnostics.write('renderer-gone', { reason: details.reason, exitCode: details.exitCode, ...displayWindowState() });
    console.error('[RENDERER] Proceso de renderizado terminado:', details.reason, 'código:', details.exitCode);
    if (details.reason !== 'clean-exit' && !isQuitting) {
      console.log('[RENDERER] Recuperando ventana tras caída inesperada del proceso de renderizado');
      mainWindow?.reload();
    }
  });

  mainWindow.webContents.on('unresponsive', () => {
    displayDiagnostics.write('renderer-unresponsive', displayWindowState());
  });
  mainWindow.webContents.on('responsive', () => {
    displayDiagnostics.write('renderer-responsive', displayWindowState());
  });
  mainWindow.webContents.on('did-finish-load', () => {
    displayDiagnostics.write('renderer-loaded', displayWindowState());
  });
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _errorDescription, _url, isMainFrame) => {
    if (isMainFrame) displayDiagnostics.write('renderer-load-failed', { errorCode, ...displayWindowState() });
  });


  // Show as soon as Chromium is ready — no opacity dance, no waiting for ui-ready
  // (those caused black screen / invisible window for ~2s).
  startHiddenThisSession = computeStartHiddenThisSession();
  mainWindow.once('ready-to-show', () => {
    bootBlurGuardUntil = Date.now() + 2000;
    if (startHiddenThisSession) {
      console.log('[WM] ready-to-show — start minimized (tray)');
      windowVisibilityState = 'hidden-intentional';
      // Stay hidden; first tray/hotkey activation will show + maximize.
      saveWindowState();
      return;
    }
    console.log('[WM] ready-to-show — showing');
    showMainWindow();
    try {
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isMaximized()) {
        mainWindow.maximize();
      }
    } catch { /* ignore */ }
    saveWindowState();
  });

  // Vista al restaurar del tray (reset ligero) — no mezclar con reload-config
  mainWindow.on('show', () => {
    desktopCyberBot?.setLauncherVisible(true);
    const ownShow = inOwnShowCall !== 0 && inOwnShowCall === ownShowCallId;
    displayDiagnostics.write('window-show', { ...displayWindowState(), ownShow });
    console.log('[WM EVENT] show (inOwnShowCall=' + inOwnShowCall + ', state=' + windowVisibilityState + ')');
    if (ownShow) {
      inOwnShowCall = 0;
      console.log('[WM] Own show confirmed');
    } else {
      console.log('[WM] External show detected (UAC?), re-hiding');
      windowVisibilityState = 'hidden-os';
      hideMainWindow();
      return;
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('launcher-shown');
    }
    applyRendererThrottling();
    setTimeout(() => requestVisibleRepaint('show'), 150);
    rebuildTrayMenu();
  });

  mainWindow.on('hide', () => {
    displayDiagnostics.write('window-hide', displayWindowState());
    console.log('[WM EVENT] hide');
    if (!isQuitting) desktopCyberBot?.setLauncherVisible(false);
    mainWindow?.webContents.send('launcher-hidden');
    resetHotspotGesture();
    applyRendererThrottling();
    // Defer/skip if tray menu is open — replacing context menu mid-hover crashes on Windows.
    rebuildTrayMenu();
  });

  // Nota: no enviar reload-config en focus — se disparaba en cada apertura (show+focus),
  // reseteaba la vista dos veces y forzaba loadConfig innecesario (lag).
  // La sync entre instancias sigue vía fs.watch → reload-config.
  mainWindow.on('blur', () => {
    if (process.env.CYBERLAUNCHER_USER_DATA_DIR) return;
    if (!mainWindow || mainWindow.isDestroyed()) return;
    displayDiagnostics.write('window-blur', displayWindowState());
    
    if (mainWindow.isAlwaysOnTop()) {
      mainWindow.webContents.send('always-on-top-blur-attempt', 'blur');
      return;
    }

    // The external terminal is a companion to this panel. Keep CyberLauncher
    // visible behind it, then resume the normal hide-on-blur rule afterward.
    if (Date.now() < externalTerminalBlurGuardUntil) {
      externalTerminalBlurGuardUntil = 0;
      return;
    }

    if (!hideOnBlurEnabled) return;
    if (isTrayMenuGuardActive()) {
      console.log('[WM] Ignoring blur during tray menu');
      return;
    }

    // Si estamos dentro de bootBlurGuard (ej. guarda inicial o apertura por hotspot),
    // postergamos la comprobación hasta que expire la guarda en lugar de descartar el blur.
    // Si al expirar la ventana sigue sin foco, el usuario realmente cambió a otra aplicación.
    const delay = Math.max(200, (bootBlurGuardUntil - Date.now()) + 50);

    setTimeout(() => {
      if (isTrayMenuGuardActive()) {
        console.log('[WM] Ignoring blur during tray menu (delayed)');
        return;
      }
      if (trayMenuOpen) {
        console.log('[WM] Ignoring blur — tray menu open');
        return;
      }
      // Solo ignorar si el cursor está sobre el icono de la bandeja del sistema (prevenir crash de menú nativo)
      if (isCursorNearTrayIcon()) {
        console.log('[WM] Ignoring blur — cursor on tray icon');
        armTrayMenuGuard(4000);
        return;
      }
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isFocused() && !isDialogOpen && !isUiModalOpen && hideOnBlurEnabled) {
        console.log('[MAIN] Window lost focus, hiding to tray');
        windowVisibilityState = 'hidden-blur';
        hideMainWindow();
      }
    }, delay);
  });

  mainWindow.on('focus', () => displayDiagnostics.write('window-focus', displayWindowState()));
  mainWindow.on('minimize', () => {
    displayDiagnostics.write('window-minimize', displayWindowState());
    if (!isQuitting) desktopCyberBot?.setLauncherVisible(false);
    mainWindow?.webContents.send('launcher-hidden');
  });

  mainWindow.on('restore', () => {
    desktopCyberBot?.setLauncherVisible(true);
    const ownRestore = inOwnRestoreCall !== 0 && inOwnRestoreCall === ownRestoreCallId;
    displayDiagnostics.write('window-restore', { ...displayWindowState(), ownRestore });
    console.log('[WM EVENT] restore (inOwnRestoreCall=' + inOwnRestoreCall + ', state=' + windowVisibilityState + ')');
    if (ownRestore || windowVisibilityState === 'shown-intentional') {
      inOwnRestoreCall = 0;
      console.log('[WM] Restore confirmed for a visible launcher');
      mainWindow?.webContents.send('launcher-shown');
    } else {
      console.log('[WM] Window restored by OS (UAC?), re-hiding unconditionally');
      windowVisibilityState = 'hidden-os';
      hideMainWindow();
    }
  });

  setTimeout(() => {
    if (startHiddenThisSession) return;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      console.log('[WM] Safety timeout: forcing show');
      showMainWindow();
      try {
        if (!mainWindow.isMaximized()) mainWindow.maximize();
      } catch { /* ignore */ }
    }
  }, 3000);

  lockNavigation(mainWindow);
  const load = VITE_DEV_SERVER_URL
    ? mainWindow.loadURL(VITE_DEV_SERVER_URL)
    : mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  load.catch((error) => {
    // Sin renderer la ventana queda invisible: el fallo se cuenta.
    console.error('[WM] the main window failed to load:', error);
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      // Alt+F4 arrives as a native close before its keydown: while Alt is held
      // the close is an explicit quit, so it must close the app instead of
      // hiding the window in the tray. The renderer's beforeunload still saves
      // the configuration on the way out.
      if (altHeld) {
        isQuitting = true;
        saveWindowState();
        // The tray keeps the process alive after the window is gone.
        setImmediate(() => app.quit());
        return;
      }
      e.preventDefault();
      saveWindowState();
      windowVisibilityState = 'hidden-intentional';
      hideMainWindow(true);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (!isQuitting) desktopCyberBot?.setLauncherVisible(false);
  });
}

// (CyberTray polling removed)

// =====================================
// SYSTEM TRAY (Bandeja del sistema)
// =====================================
// CATALOG-BACKED NATIVE TRAY MENU
// =====================================

function nativeText(translationKey: Parameters<typeof translate>[1], params?: Record<string, string | number>) {
  return translate(getTrayLanguage(), translationKey, params);
}

let runtimeLanguage: LanguageCode | undefined;
function refreshNativeLanguage(language: LanguageCode) {
  const changed = runtimeLanguage !== language;
  runtimeLanguage = language;
  updateSystemAlertsConfig({ language });
  updateCustomTrayMenuState();
  if (trayPinTipWin && !trayPinTipWin.isDestroyed()) {
    const surfaceTheme = readConfiguredSurfaceTheme();
    const accentTint = readConfiguredAccentTint();
    trayPinTipWin.webContents.send('tray-pin-tip-data', {
      refresh: true, lang: language, htmlLang: languageInfo(language).htmlLang,
      windowTitle: 'CyberLauncher', labels: trayPinLabels(language),
      automatic: trayPinTipAutomatic,
      surfaceTheme,
      accentTint,
      accentPalette: accentTintForSurface(accentTint, surfaceTheme),
      brandPalette: brandPaletteForSurface(accentTint, surfaceTheme),
    });
  }
  // A resolved speech snapshot cannot be translated safely without its original key.
  // Retire it; countdowns are republished by the renderer in the new language.
  if (changed && latestToastPayload) hideDesktopToastInternal();
}

function getTrayLanguage(): LanguageCode {
  if (runtimeLanguage) return runtimeLanguage;
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      return resolveWorkspaceLanguage(config, app.getLocale());
    }
  } catch { /* ignore */ }
  return resolveWorkspaceLanguage({}, app.getLocale());
}

function getMenuIconsDir(): string {
  return VITE_DEV_SERVER_URL
    ? path.join(__dirname, '../public/menu-icons')
    : path.join(__dirname, '../dist/menu-icons');
}

function loadMenuIcon(name: string): Electron.NativeImage | undefined {
  const iconPath = path.join(getMenuIconsDir(), name);
  if (!fs.existsSync(iconPath)) return undefined;
  const img = nativeImage.createFromPath(iconPath);
  if (img.isEmpty()) return undefined;
  return img;
}

const recentIconCache = new Map<string, Electron.NativeImage>();

function loadRecentIcon(iconPath?: string): Electron.NativeImage | undefined {
  if (!iconPath) return undefined;

  let sourceKey = iconPath;
  let image: Electron.NativeImage;

  if (/^data:image\//i.test(iconPath)) {
    const cached = recentIconCache.get(sourceKey);
    if (cached) return cached;
    image = nativeImage.createFromDataURL(iconPath);
  } else if (/^local-resource:\/\//i.test(iconPath)) {
    let filePath = iconPath
      .replace(/^local-resource:\/\//i, '')
      .split(/[?#]/, 1)[0];
    try {
      filePath = decodeURIComponent(filePath);
    } catch {
      return undefined;
    }
    if (/^\/[A-Za-z]:[\\/]/.test(filePath)) filePath = filePath.slice(1);
    filePath = filePath.replace(/\//g, path.sep);
    const cacheVersion = iconPath.match(/[?#].*$/)?.[0] || '';
    sourceKey = `${filePath}${cacheVersion}`;
    const cached = recentIconCache.get(sourceKey);
    if (cached) return cached;
    if (!fs.existsSync(filePath)) return undefined;
    image = nativeImage.createFromPath(filePath);
  } else {
    if (!path.isAbsolute(iconPath) || !fs.existsSync(iconPath)) return undefined;
    sourceKey = iconPath;
    const cached = recentIconCache.get(sourceKey);
    if (cached) return cached;
    image = nativeImage.createFromPath(iconPath);
  }

  if (image.isEmpty()) return undefined;
  const sized = image.resize({ width: 16, height: 16 });
  if (sized.isEmpty()) return undefined;
  recentIconCache.set(sourceKey, sized);
  return sized;
}

/**
 * While the tray context menu is open, hide-on-blur + tray.setContextMenu race on Windows
 * and can crash the process when hovering menu items. Guard both paths.
 */
let trayMenuGuardUntil = 0;
let pendingTrayRebuild = false;
let trayRebuildTimer: ReturnType<typeof setTimeout> | null = null;
/** True while the native tray menu HWND exists. */
let trayMenuOpen = false;
let lastTrayRightClickAt = 0;
let trayClickTimer: ReturnType<typeof setTimeout> | null = null;
let pendingHideAfterTray = false;
let trayMenuCloseFallback: ReturnType<typeof setTimeout> | null = null;
/** Bumped on every right-click / menu-will-show so a delayed left-click can cancel. */
let trayRightClickSeq = 0;
type TrayPendingAction = 'show' | 'hide' | 'new-app' | 'settings' | 'about' | 'check-updates' | 'quit' | 'launch-recent';
let pendingTrayAction: TrayPendingAction | null = null;

let trayRecents: TrayRecentItem[] = [];
let pendingRecentLaunch: TrayRecentItem | null = null;
let lastTrayRecentsKey = '';

function getTrayRecentsFile() {
  return path.join(app.getPath('userData'), 'tray-recents.json');
}

function resolveTrayRecentTypes(items: TrayRecentItem[]): TrayRecentItem[] {
  return items.map(item => {
    let type = item.type;
    try {
      if (fs.statSync(item.path).isDirectory()) type = 'folder';
    } catch {
      // Missing paths, URLs and packaged app ids do not stat; keep their declared type.
    }
    return type === item.type ? item : { ...item, type };
  });
}

function loadPersistedTrayRecents(): TrayRecentItem[] {
  try {
    const f = getTrayRecentsFile();
    if (fs.existsSync(f)) {
      const data = JSON.parse(fs.readFileSync(f, 'utf-8'));
      return resolveTrayRecentTypes(normalizeTrayRecentItems(data));
    }
  } catch { /* ignore */ }
  return [];
}

function savePersistedTrayRecents(items: TrayRecentItem[]) {
  try {
    const f = getTrayRecentsFile();
    fs.writeFileSync(f, JSON.stringify(items, null, 2), 'utf-8');
  } catch { /* ignore */ }
}

let trayRecentsRevision = 0;
let lastTrayRecentsRequestKey = '';

async function setTrayRecents(items: unknown[]): Promise<TrayRecentItem[]> {
  const next = resolveTrayRecentTypes(normalizeTrayRecentItems(items));
  const requestKey = JSON.stringify(next);
  if (requestKey === lastTrayRecentsRequestKey) return trayRecents.length > 0 ? trayRecents : next;
  lastTrayRecentsRequestKey = requestKey;
  const revision = ++trayRecentsRevision;
  const support = await resolveAdminLaunchSupport(next.map(item => item.path)).catch(() => ({} as Record<string, boolean>));
  if (revision !== trayRecentsRevision) return trayRecents.length > 0 ? trayRecents : next;
  const resolved = next.map(item => ({ ...item, adminSupported: support[item.path] === true }));
  const key = JSON.stringify(resolved);
  if (key === lastTrayRecentsKey) return resolved;
  lastTrayRecentsKey = key;
  trayRecents = resolved;
  savePersistedTrayRecents(resolved);
  rebuildTrayMenu();
  return resolved;
}

/** Brief post-menu blur ignore only — never used to block hideMainWindow. */
function armTrayMenuGuard(ms = 400) {
  trayMenuGuardUntil = Math.max(trayMenuGuardUntil, Date.now() + ms);
}

function isTrayMenuGuardActive() {
  return Date.now() < trayMenuGuardUntil;
}

function triggerOpenAbout(checkUpdates = false) {
  showMainWindow();
  const send = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('open-about', { checkUpdates });
    }
  };
  send();
  setTimeout(send, 80);
}

function triggerOpenShortcuts() {
  showMainWindow();
  const send = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('open-shortcuts');
    }
  };
  send();
  setTimeout(send, 80);
}

function resolveOpenTaskbarSettingsExe(): string | null {
  const candidates = [
    // Packaged extraResources (outside asar — required to spawn)
    path.join(process.resourcesPath || '', 'open-taskbar-settings.exe'),
    // Dev: compiled helper next to the C# source
    path.join(__dirname, '../electron/open-taskbar-settings.exe'),
    path.join(app.getAppPath(), 'electron', 'open-taskbar-settings.exe'),
    path.join(__dirname, 'open-taskbar-settings.exe'),
  ];
  return candidates.find(p => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  }) ?? null;
}

function tryCompileOpenTaskbarSettingsExe(): string | null {
  const csCandidates = [
    path.join(__dirname, '../electron/OpenTaskbarSettings.cs'),
    path.join(app.getAppPath(), 'electron', 'OpenTaskbarSettings.cs'),
  ];
  const csPath = csCandidates.find(p => fs.existsSync(p));
  const csc = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';
  if (!csPath || !fs.existsSync(csc)) return null;

  const framework = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319';
  const targetExe = path.join(os.tmpdir(), 'cyberlauncher-open-taskbar-settings.exe');
  try {
    execSync(
      `"${csc}" /nologo /target:winexe /out:"${targetExe}" ` +
      `/r:"${framework}\\WPF\\UIAutomationClient.dll" ` +
      `/r:"${framework}\\WPF\\UIAutomationTypes.dll" ` +
      `"${csPath}"`,
      { windowsHide: true },
    );
    return fs.existsSync(targetExe) ? targetExe : null;
  } catch (compileErr) {
    console.warn('[SETTINGS] csc compile fallback error:', compileErr);
    return null;
  }
}

function openTaskbarIconSettings() {
  try {
    if (process.platform === 'win32') {
      let exePath = resolveOpenTaskbarSettingsExe();
      if (!exePath) exePath = tryCompileOpenTaskbarSettingsExe();

      if (exePath) {
        console.log('[SETTINGS] Launching native open-taskbar-settings.exe from:', exePath);
        const child = spawn(exePath, [], {
          detached: true,
          stdio: 'ignore',
          windowsHide: true,
        });
        child.unref();
        return;
      }

      console.warn('[SETTINGS] open-taskbar-settings.exe not found; falling back to ms-settings:taskbar');
    }

    void shell.openExternal('ms-settings:taskbar');
  } catch (err) {
    console.error('[SETTINGS] Error in openTaskbarIconSettings:', err);
    void shell.openExternal('ms-settings:taskbar');
  }
}

function getTrayMenuTemplate(): Electron.MenuItemConstructorOptions[] {
  const lang = getTrayLanguage();
  const t = nativeTrayLabels(lang);
  const version = app.getVersion();
  const isVisible = !!(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible());
  const dynamicLabel = nativeText(isVisible ? 'native_hide' : 'native_show');
  const iconBrand = loadMenuIcon('brand.png');
  const iconShow = loadMenuIcon('show-hide.png');
  const iconAdd = loadMenuIcon('add.png');
  const iconSettings = loadMenuIcon('settings.png');
  const iconHelp = loadMenuIcon('help.png');
  const iconFaq = loadMenuIcon('faq.png');
  const iconChangelog = loadMenuIcon('changelog.png');
  const iconHome = loadMenuIcon('homepage.png');
  const iconDonate = loadMenuIcon('donate.png');
  const iconAbout = loadMenuIcon('about.png');
  const iconRecent = loadMenuIcon('recent.png');
  const iconUpdate = loadMenuIcon('update.png');
  const iconQuit = loadMenuIcon('quit.png');

  return [
    {
      label: `CyberLauncher v${version}`,
      ...(iconBrand ? { icon: iconBrand } : {}),
      click: () => {
        pendingTrayAction = null;
        triggerOpenAbout(false);
      },
    },
    { type: 'separator' },
    {
      label: dynamicLabel,
      ...(iconShow ? { icon: iconShow } : {}),
      accelerator: currentShortcut || undefined,
      click: () => { pendingTrayAction = isVisible ? 'hide' : 'show'; },
    },
    {
      label: t.newApp,
      ...(iconAdd ? { icon: iconAdd } : {}),
      click: () => { pendingTrayAction = 'new-app'; },
    },
    {
      label: t.settings,
      ...(iconSettings ? { icon: iconSettings } : {}),
      click: () => { pendingTrayAction = 'settings'; },
    },
    {
      label: t.mostRecent,
      ...(iconRecent ? { icon: iconRecent } : {}),
      submenu: trayRecents.length > 0
        ? trayRecents.map((item, index) => {
            const itemIcon = loadRecentIcon(item.iconPath) || iconRecent;
            return {
              label: `${index + 1}. ${item.name}`,
              ...(itemIcon ? { icon: itemIcon } : {}),
              click: () => {
                pendingTrayAction = 'launch-recent';
                pendingRecentLaunch = item;
              },
            };
          })
        : [{ label: t.noRecents, enabled: false }],
    },
    {
      label: t.help,
      ...(iconHelp ? { icon: iconHelp } : {}),
      submenu: [
        {
          label: t.keyboardShortcuts,
          ...(iconHelp ? { icon: iconHelp } : {}),
          click: () => {
            pendingTrayAction = null;
            triggerOpenShortcuts();
          },
        },
        {
          label: t.docs,
          ...(iconHelp ? { icon: iconHelp } : {}),
          click: () => { void shell.openExternal('https://github.com/CyberGems/CyberLauncher/wiki'); },
        },
        {
          label: t.faq,
          ...(iconFaq ? { icon: iconFaq } : {}),
          click: () => { void shell.openExternal('https://github.com/CyberGems/CyberLauncher/wiki/FAQ'); },
        },
        {
          label: t.changelog,
          ...(iconChangelog ? { icon: iconChangelog } : {}),
          click: () => { void shell.openExternal('https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md'); },
        },
        {
          label: t.reportIssue,
          click: () => { void shell.openExternal('https://github.com/CyberGems/CyberLauncher/issues'); },
        },
        {
          label: t.copyDiagnostics,
          click: () => { copyDiagnosticReport(lang); },
        },
        { type: 'separator' },
        { label: nativeText('native_star_on_github'), click: () => { void starRepository().catch(console.error); } },
        {
          label: t.homepage,
          ...(iconHome ? { icon: iconHome } : {}),
          click: () => { void shell.openExternal('https://cybergems.org'); },
        },
        {
          label: t.donate,
          ...(iconDonate ? { icon: iconDonate } : {}),
          click: () => { void shell.openExternal('https://github.com/CyberGems/CyberLauncher#%EF%B8%8F-donate'); },
        },
        { type: 'separator' },
        {
          label: t.pinTrayIcon,
          ...(iconSettings ? { icon: iconSettings } : {}),
          click: () => { openTaskbarIconSettings(); },
        },
        { type: 'separator' },
        {
          label: t.checkUpdates,
          ...(iconUpdate ? { icon: iconUpdate } : {}),
          click: () => {
            pendingTrayAction = null;
            triggerOpenAbout(true);
          },
        },
        {
          label: t.about,
          ...(iconAbout ? { icon: iconAbout } : {}),
          click: () => {
            pendingTrayAction = null;
            triggerOpenAbout(false);
          },
        },
      ],
    },
    { type: 'separator' },
    {
      label: t.quit,
      ...(iconQuit ? { icon: iconQuit } : {}),
      click: () => { pendingTrayAction = 'quit'; },
    },
  ];
}

// =====================================
// CUSTOM TRAY MENU WINDOW (SUITE STANDARD)
// =====================================

function getSuiteAppsList(lang: LanguageCode) {
  const descriptions = suiteDescriptions(lang);
  try {
    const candidates = [
      path.join(__dirname, '../public/assets/suite/suite.json'),
      path.join(app.getAppPath(), 'dist/assets/suite/suite.json'),
      path.join(app.getAppPath(), 'public/assets/suite/suite.json'),
    ];
    const found = candidates.find(p => fs.existsSync(p));
    if (found) {
      const data = JSON.parse(fs.readFileSync(found, 'utf-8'));
      if (data && Array.isArray(data.apps)) {
        return data.apps.map((a: any) => ({
          slug: a.slug,
          name: a.name,
          desc: descriptions[a.slug] || a.name,
          site: a.site || `https://cybergems.org/apps/${a.slug}/`,
        }));
      }
    }
  } catch { /* fallback */ }

  return Object.entries(descriptions).map(([slug, desc]) => ({
    slug,
    name: slug.charAt(0).toUpperCase() + slug.slice(1),
    desc,
    site: `https://cybergems.org/apps/${slug}/`,
  }));
}

let trayMenuWin: BrowserWindow | null = null;
let trayMenuLoaded = false;
let trayMenuPrewarmTimer: ReturnType<typeof setTimeout> | null = null;
let trayMenuAnchor: any = null;
let trayMenuHideTimer: ReturnType<typeof setTimeout> | null = null;
let trayMenuShowPending = false;
let trayMenuShowFallback: ReturnType<typeof setTimeout> | null = null;
let trayMenuPendingGeo: Electron.Rectangle | null = null;
let trayMenuLastShown = 0;
const TRAY_MENU_CARD_WIDTH = 292;
const TRAY_MENU_FLYOUT_WIDTH = 360;
const TRAY_MENU_FLYOUT_GAP = 4;
const TRAY_MENU_FLYOUT_SPAN = TRAY_MENU_FLYOUT_GAP + TRAY_MENU_FLYOUT_WIDTH;
const TRAY_MENU_SHADOW_PAD = 24;
const TRAY_MENU_WINDOW_WIDTH = TRAY_MENU_CARD_WIDTH + TRAY_MENU_FLYOUT_SPAN + 2 * TRAY_MENU_SHADOW_PAD;
const TRAY_MENU_EST_HEIGHT = 550;
let lastTrayMenuHeight = 550;
let mainViewHeight = 550;
let trayMenuFlyoutSide: 'left' | 'right' = 'left';
let trayMenuVerticalAlign: 'bottom' | 'top' = 'bottom';

let showTrayRecentsConfig = true;
let showSuiteRecommendationsConfig = true;

function loadTrayConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (typeof cfg.showTrayRecents === 'boolean') showTrayRecentsConfig = cfg.showTrayRecents;
      if (typeof cfg.showSuiteRecommendations === 'boolean') showSuiteRecommendationsConfig = cfg.showSuiteRecommendations;
    }
  } catch { /* ignore */ }
  if (trayRecents.length === 0) {
    trayRecents = loadPersistedTrayRecents();
  }
}

function readConfiguredSurfaceTheme(): SurfaceTheme {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')) as { surfaceTheme?: unknown };
      return normalizeSurfaceTheme(cfg.surfaceTheme);
    }
  } catch { /* fall through to default */ }
  return 'default';
}

function readConfiguredAccentTint(): AccentTintId {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')) as { accentTint?: unknown };
      return normalizeAccentTint(cfg.accentTint);
    }
  } catch { /* fall through to default */ }
  return 'cyan';
}

const SURFACE_PAINT_BACKGROUND: Record<SurfaceTheme, string> = {
  default: '#0a0f18',
  gray: '#09090b',
  light: '#eef1f6',
};

function isLauncherWindowVisible(): boolean {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (!mainWindow.isVisible()) return false;
  if (mainWindow.isMinimized()) return false;
  if (windowVisibilityState.startsWith('hidden')) return false;
  return true;
}

function buildTrayMenuState(resetView = false) {
  loadTrayConfig();
  const lang = getTrayLanguage();
  const isVisible = isLauncherWindowVisible();
  const suiteApps = getSuiteAppsList(lang);
  const surfaceTheme = readConfiguredSurfaceTheme();
  const accentTint = readConfiguredAccentTint();

  return {
    version: app.getVersion(),
    dev: !app.isPackaged,
    lang,
    htmlLang: languageInfo(lang).htmlLang,
    windowTitle: 'CyberLauncher',
    labels: trayMenuLabels(lang),
    isVisible,
    shortcut: currentShortcut,
    floatingCyberBotEnabled,
    floatingCyberBotOpen: !isVisible && (desktopCyberBot?.isRequested() ?? false),
    floatingCyberBotShortcut: registeredCyberBotShortcut ? currentCyberBotShortcut : undefined,
    showTrayRecents: showTrayRecentsConfig,
    showSuiteRecommendations: showSuiteRecommendationsConfig,
    surfaceTheme,
    accentTint,
    accentPalette: accentTintForSurface(accentTint, surfaceTheme),
    brandPalette: brandPaletteForSurface(accentTint, surfaceTheme),
    recents: trayRecents,
    suiteApps,
    flyoutSide: trayMenuFlyoutSide,
    verticalAlign: trayMenuVerticalAlign,
    resetView,
  };
}

function trayMenuGeometry(iconBounds: any, _windowW: number, windowH: number) {
  let b = (iconBounds && typeof iconBounds.x === 'number')
    ? { x: iconBounds.x, y: iconBounds.y, width: iconBounds.width || 0, height: iconBounds.height || 0 }
    : null;
  if (!b) {
    let p: any = null;
    try { p = screen.getCursorScreenPoint(); } catch (_) { p = { x: 0, y: 0 }; }
    b = { x: p.x, y: p.y, width: 0, height: 0 };
  }
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  let display: any;
  try { display = screen.getDisplayNearestPoint({ x: cx, y: cy }); }
  catch (_) { display = screen.getPrimaryDisplay(); }
  const work = (display && display.workArea) || { x: 0, y: 0, width: TRAY_MENU_WINDOW_WIDTH, height: windowH };

  const gap = 4;
  const pad = TRAY_MENU_SHADOW_PAD;
  const cardW = TRAY_MENU_CARD_WIDTH;
  const cardH = windowH - 2 * pad;

  let cardX: number, cardY: number;
  let verticalAlign: 'bottom' | 'top' = 'bottom';
  const dLeft = cx - work.x;
  const dRight = (work.x + work.width) - cx;
  const dTop = cy - work.y;
  const dBottom = (work.y + work.height) - cy;

  if (dBottom <= dLeft && dBottom <= dRight && dBottom <= dTop) {
    cardX = cx - cardW / 2;
    cardY = b.y - gap - cardH;
    verticalAlign = 'bottom';
  } else if (dTop <= dLeft && dTop <= dRight) {
    cardX = cx - cardW / 2;
    cardY = b.y + b.height + gap;
    verticalAlign = 'top';
  } else if (dLeft <= dRight) {
    cardX = b.x + b.width + gap;
    cardY = cy - cardH / 2;
    verticalAlign = 'bottom';
  } else {
    cardX = b.x - gap - cardW;
    cardY = cy - cardH / 2;
    verticalAlign = 'bottom';
  }

  // Anchor main card inside display workArea, then expand the canvas
  // on the side with available space so the main card never shifts when a flyout opens.
  cardX = Math.min(Math.max(cardX, work.x + 4), work.x + work.width - cardW - 4);
  cardY = Math.min(Math.max(cardY, work.y + 4), work.y + work.height - cardH - 4);

  // Capture sessions (SUITE-CAPTURES) pin the standard tray orientation:
  // main card on the left, flyout on its right, wherever the tray icon sits.
  if (process.env.CYBERLAUNCHER_SHOTS_HOOK === '1') {
    cardX = work.x + 4 + pad;
  }

  const spaceLeft = cardX - work.x;
  const spaceRight = (work.x + work.width) - (cardX + cardW);
  const preferLeft = process.env.CYBERLAUNCHER_SHOTS_HOOK === '1' ? false : cx >= work.x + work.width / 2;
  const flyoutSide: 'left' | 'right' = preferLeft
    ? ((spaceLeft >= TRAY_MENU_FLYOUT_SPAN || spaceLeft >= spaceRight) ? 'left' : 'right')
    : ((spaceRight >= TRAY_MENU_FLYOUT_SPAN || spaceRight >= spaceLeft) ? 'right' : 'left');

  const mainWindowX = cardX - pad;
  const rawWindowX = flyoutSide === 'left' ? mainWindowX - TRAY_MENU_FLYOUT_SPAN : mainWindowX;
  const minWindowX = work.x - pad;
  const maxWindowX = Math.max(minWindowX, work.x + work.width + pad - TRAY_MENU_WINDOW_WIDTH);
  const windowX = Math.min(Math.max(rawWindowX, minWindowX), maxWindowX);

  const minWindowY = work.y - pad;
  const maxWindowY = Math.max(minWindowY, work.y + work.height + pad - windowH);
  const windowY = Math.min(Math.max(cardY - pad, minWindowY), maxWindowY);

  trayMenuFlyoutSide = flyoutSide;
  trayMenuVerticalAlign = verticalAlign;

  return {
    x: Math.round(windowX),
    y: Math.round(windowY),
    width: Math.round(TRAY_MENU_WINDOW_WIDTH),
    height: Math.round(windowH),
  };
}

function getTrayPreloadPath(): string {
  const isDev = Boolean(VITE_DEV_SERVER_URL);
  const candidates = [
    isDev ? path.join(__dirname, '../public/tray/tray-preload.cjs') : '',
    path.join(app.getAppPath(), 'dist/tray/tray-preload.cjs'),
    path.join(__dirname, '../dist/tray/tray-preload.cjs'),
    path.join(__dirname, '../public/tray/tray-preload.cjs'),
    path.join(process.cwd(), 'public/tray/tray-preload.cjs'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return path.join(__dirname, '../public/tray/tray-preload.cjs');
}

function getTrayHtmlPath(): string {
  const isDev = Boolean(VITE_DEV_SERVER_URL);
  const candidates = [
    isDev ? path.join(__dirname, '../public/tray/tray-menu.html') : '',
    path.join(app.getAppPath(), 'dist/tray/tray-menu.html'),
    path.join(__dirname, '../dist/tray/tray-menu.html'),
    path.join(__dirname, '../public/tray/tray-menu.html'),
    path.join(process.cwd(), 'public/tray/tray-menu.html'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return path.join(__dirname, '../public/tray/tray-menu.html');
}

/**
 * Las ventanas de la app nunca navegan y nunca abren ventanas: un enlace web
 * sale por el navegador del usuario y cualquier otra cosa se descarta. Sin
 * esto, un renderer comprometido podría montar una página remota con el
 * preload puesto. Mismo guard que usa desktop-cyberbot-window.
 */
function lockNavigation(win: BrowserWindow): void {
  const openWebLink = (url: string): void => {
    try {
      const target = new URL(url);
      if (target.protocol === 'https:' || target.protocol === 'http:') {
        void shell.openExternal(target.toString());
      }
    } catch { /* ignore anything that is not a URL */ }
  };
  win.webContents.setWindowOpenHandler(({ url }) => {
    openWebLink(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    event.preventDefault();
    openWebLink(url);
  });
}

function ensureTrayMenuWin(): BrowserWindow {
  if (trayMenuWin && !trayMenuWin.isDestroyed()) return trayMenuWin;

  trayMenuLoaded = false;
  const trayHtml = getTrayHtmlPath();
  const preloadPath = getTrayPreloadPath();

  console.log('[TRAY] Initializing tray menu window:', { trayHtml, preloadPath });

  const windowW = TRAY_MENU_WINDOW_WIDTH;
  const win = new BrowserWindow({
    width: windowW,
    height: TRAY_MENU_EST_HEIGHT,
    show: false,
    frame: false,
    thickFrame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    paintWhenInitiallyHidden: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
    },
  });
  trayMenuWin = win;

  // El preload del menú solo puentea IPC, así que corre sandboxed, y su
  // navegación queda bloqueada como en el resto de ventanas.
  lockNavigation(win);

  win.webContents.on('console-message', (_e, level, msg, line, src) => {
    console.log(`[TRAY-CONSOLE] [lvl=${level}] ${msg} (${src}:${line})`);
  });

  win.webContents.on('preload-error', (_e, pPath, error) => {
    console.error('[TRAY-PRELOAD-ERROR]', pPath, error);
  });

  win.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error('[TRAY-FAIL-LOAD]', code, desc, url);
  });

  win.setAlwaysOnTop(true, 'pop-up-menu');
  win.loadFile(trayHtml).catch((error) => {
    console.error('[TRAY] the tray menu failed to load:', error);
  });

  // Un renderer que muere no deja menú muerto: la ventana se suelta y la
  // siguiente apertura la reconstruye.
  win.webContents.on('render-process-gone', (_e, details) => {
    if (details.reason === 'clean-exit') return;
    console.error('[TRAY] tray menu renderer gone:', details.reason);
    if (!win.isDestroyed()) win.destroy();
  });

  win.on('blur', () => {
    if (trayMenuHideTimer) return;
    if (Date.now() - trayMenuLastShown < 250) return;
    trayMenuHideTimer = setTimeout(() => {
      trayMenuHideTimer = null;
      hideCustomTrayMenu();
    }, 120);
  });

  win.on('closed', () => {
    if (trayMenuWin === win) {
      trayMenuWin = null;
      trayMenuLoaded = false;
      trayMenuOpen = false;
    }
  });

  win.webContents.once('did-finish-load', () => {
    if (trayMenuWin !== win || win.isDestroyed()) return;
    trayMenuLoaded = true;
    win.webContents.send('tray-menu-state', { ...buildTrayMenuState(true), prepareReveal: trayMenuShowPending });
  });

  return win;
}

function schedulePrewarmTrayMenuWin(): void {
  if (trayMenuPrewarmTimer) { clearTimeout(trayMenuPrewarmTimer); trayMenuPrewarmTimer = null; }
  if (isQuitting || !tray || tray.isDestroyed()) return;
  trayMenuPrewarmTimer = setTimeout(() => {
    trayMenuPrewarmTimer = null;
    if (isQuitting || !tray || tray.isDestroyed() || trayMenuWin) return;
    try { ensureTrayMenuWin(); } catch { /* ignore */ }
  }, 80);
}

function resolveTrayAnchor(eventBounds?: any): { x: number; y: number; width: number; height: number } {
  let cursor: { x: number; y: number } | null = null;
  try { cursor = screen.getCursorScreenPoint(); } catch { cursor = null; }
  const nearCursor = (r: { x: number; y: number; width: number; height: number }): boolean => {
    if (!cursor) return true;
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    return Math.abs(cx - cursor.x) <= 80 && Math.abs(cy - cursor.y) <= 80;
  };
  if (eventBounds && typeof eventBounds.x === 'number' && (eventBounds.width || eventBounds.height)) {
    const r = { x: eventBounds.x, y: eventBounds.y, width: eventBounds.width || 0, height: eventBounds.height || 0 };
    if (nearCursor(r)) return r;
  }
  try {
    const tb = tray?.getBounds();
    if (tb && typeof tb.x === 'number' && (tb.width > 0 || tb.height > 0)) {
      const r = { x: tb.x, y: tb.y, width: tb.width, height: tb.height };
      if (nearCursor(r)) return r;
    }
  } catch { /* ignore */ }
  return cursor ? { x: cursor.x, y: cursor.y, width: 0, height: 0 } : { x: 0, y: 0, width: 0, height: 0 };
}

function boundsClose(a: Electron.Rectangle, b: Electron.Rectangle, tol = 2): boolean {
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(a.width - b.width) <= tol &&
    Math.abs(a.height - b.height) <= tol
  );
}

function applyTrayBounds(win: BrowserWindow, geo: Electron.Rectangle): void {
  try {
    const before = win.getBounds();
    if (boundsClose(before, geo)) return;
    win.setBounds(geo, false);
    const after = win.getBounds();
    if (!boundsClose(after, geo)) {
      win.setBounds(geo, false);
    }
  } catch { /* ignore */ }
}

function revealTrayMenuWin() {
  if (!trayMenuWin || trayMenuWin.isDestroyed()) return;
  if (trayMenuShowFallback) { clearTimeout(trayMenuShowFallback); trayMenuShowFallback = null; }
  trayMenuShowPending = false;
  if (trayMenuPendingGeo) {
    applyTrayBounds(trayMenuWin, trayMenuPendingGeo);
  }
  trayMenuLastShown = Date.now();
  if (!trayMenuWin.isVisible()) {
    trayMenuWin.show();
  }
  trayMenuWin.focus();
  try {
    trayMenuWin.webContents.send('tray-menu-show');
  } catch { /* ignore */ }
}

function showCustomTrayMenu(eventBounds?: any) {
  if (!tray || tray.isDestroyed()) return;
  if (trayMenuHideTimer) { clearTimeout(trayMenuHideTimer); trayMenuHideTimer = null; }
  if (trayMenuPrewarmTimer) { clearTimeout(trayMenuPrewarmTimer); trayMenuPrewarmTimer = null; }
  if (trayMenuShowFallback) { clearTimeout(trayMenuShowFallback); trayMenuShowFallback = null; }

  // Never reuse a previously shown/hidden BrowserWindow: Chromium on Windows
  // suspends Viz while hidden and retains/evicts stale DirectComposition frames
  // across hide->show, causing 2nd-click flicker and cross-monitor side jumps.
  if (trayMenuWin && !trayMenuWin.isDestroyed() && trayMenuWin.isVisible()) {
    const stale = trayMenuWin;
    trayMenuWin = null;
    trayMenuLoaded = false;
    try { stale.destroy(); } catch { /* ignore */ }
  }

  trayMenuAnchor = resolveTrayAnchor(eventBounds);
  const windowW = TRAY_MENU_WINDOW_WIDTH;
  const initialH = mainViewHeight || lastTrayMenuHeight || TRAY_MENU_EST_HEIGHT;
  const geo = trayMenuGeometry(trayMenuAnchor, windowW, initialH);

  const w = ensureTrayMenuWin();
  if (!w || w.isDestroyed()) return;

  trayMenuOpen = true;
  armTrayMenuGuard(3000);
  applyTrayBounds(w, geo);
  trayMenuPendingGeo = geo;

  trayMenuShowPending = true;
  trayMenuShowFallback = setTimeout(() => {
    trayMenuShowFallback = null;
    if (trayMenuShowPending) revealTrayMenuWin();
  }, 450);

  if (trayMenuLoaded) {
    w.webContents.send('tray-menu-state', { ...buildTrayMenuState(true), prepareReveal: true });
  }
}

function hideCustomTrayMenu() {
  if (trayMenuHideTimer) { clearTimeout(trayMenuHideTimer); trayMenuHideTimer = null; }
  if (trayMenuShowFallback) { clearTimeout(trayMenuShowFallback); trayMenuShowFallback = null; }
  if (trayMenuPrewarmTimer) { clearTimeout(trayMenuPrewarmTimer); trayMenuPrewarmTimer = null; }
  trayMenuShowPending = false;
  trayMenuPendingGeo = null;
  trayMenuOpen = false;
  armTrayMenuGuard(400);
  const win = trayMenuWin;
  trayMenuWin = null;
  trayMenuLoaded = false;
  if (win && !win.isDestroyed()) {
    try { win.destroy(); } catch { /* ignore */ }
  }
  schedulePrewarmTrayMenuWin();
}

function updateCustomTrayMenuState() {
  if (trayMenuWin && !trayMenuWin.isDestroyed()) {
    trayMenuWin.webContents.send('tray-menu-state', buildTrayMenuState(false));
  }
}

// =====================================
// FLOATING TRAY PIN TIP WINDOW (SUITE MODEL)
// =====================================
let trayPinTipWin: BrowserWindow | null = null;
let trayPinTipTimer: NodeJS.Timeout | null = null;
let trayPinTipAutomatic = false;

function hasCompletedOnboarding(): boolean {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (typeof cfg.onboardingCompleted === 'boolean') return cfg.onboardingCompleted;
      if ((Array.isArray(cfg.apps) && cfg.apps.length > 0) || (Array.isArray(cfg.categories) && cfg.categories.length > 0)) {
        return true;
      }
    }
  } catch { /* ignore */ }
  return false;
}

function hasSeenTrayPinTip(): boolean {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (typeof cfg.hasSeenTrayPinTip === 'boolean') return cfg.hasSeenTrayPinTip;
    }
  } catch { /* ignore */ }
  return false;
}

async function setSeenTrayPinTip(seen: boolean) {
  try {
    await configPersistence.update(current => ({ ...current, hasSeenTrayPinTip: seen }));
  } catch (error) { console.error('[CONFIG] Failed to persist tray pin tip:', error); }
}

function getTrayPinTipHtmlPath(): string {
  const isDev = Boolean(VITE_DEV_SERVER_URL);
  const candidates = [
    isDev ? path.join(__dirname, '../public/tray/tray-pin-tip.html') : '',
    path.join(app.getAppPath(), 'dist/tray/tray-pin-tip.html'),
    path.join(__dirname, '../dist/tray/tray-pin-tip.html'),
    path.join(__dirname, '../public/tray/tray-pin-tip.html'),
    path.join(process.cwd(), 'public/tray/tray-pin-tip.html'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(__dirname, '../public/tray/tray-pin-tip.html');
}

// The 44 px transparent bleed only carries the card shadow. Electron hit-tests
// the whole window, so the bleed would block the tray icons below the card.
// Watch the cursor while the tip is visible: inside the card the tip takes the
// mouse, outside clicks pass through to the windows below.
const PIN_TIP_BLEED = 44;
let pinTipHoverTimer: ReturnType<typeof setInterval> | null = null;
let pinTipInteractive = false;

function stopPinTipHoverWatch(): void {
  if (pinTipHoverTimer) { clearInterval(pinTipHoverTimer); pinTipHoverTimer = null; }
  pinTipInteractive = false;
}

function updatePinTipHover(): void {
  const win = trayPinTipWin;
  if (!win || win.isDestroyed() || !win.isVisible()) return;
  const b = win.getBounds();
  const p = screen.getCursorScreenPoint();
  const inside =
    p.x >= b.x + PIN_TIP_BLEED && p.x <= b.x + b.width - PIN_TIP_BLEED &&
    p.y >= b.y + PIN_TIP_BLEED && p.y <= b.y + b.height - PIN_TIP_BLEED;
  if (inside === pinTipInteractive) return;
  pinTipInteractive = inside;
  win.setIgnoreMouseEvents(!inside, { forward: true });
}

function startPinTipHoverWatch(win: BrowserWindow | null): void {
  const target = win || trayPinTipWin;
  if (!target || target.isDestroyed()) return;
  pinTipInteractive = false;
  target.setIgnoreMouseEvents(true, { forward: true });
  if (!pinTipHoverTimer) pinTipHoverTimer = setInterval(updatePinTipHover, 60);
}

function ensureTrayPinTipWin(): BrowserWindow {
  if (trayPinTipWin && !trayPinTipWin.isDestroyed()) return trayPinTipWin;

  const htmlPath = getTrayPinTipHtmlPath();
  const preloadPath = getTrayPreloadPath();

  trayPinTipWin = new BrowserWindow({
    width: 380,
    height: 360,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  trayPinTipWin.setAlwaysOnTop(true, 'pop-up-menu');
  trayPinTipWin.setIgnoreMouseEvents(true, { forward: true });
  lockNavigation(trayPinTipWin);
  trayPinTipWin.loadFile(htmlPath).catch((error) => {
    console.error('[PIN-TIP] the tray pin tip failed to load:', error);
  });

  trayPinTipWin.on('closed', () => {
    stopPinTipHoverWatch();
    trayPinTipWin = null;
  });

  return trayPinTipWin;
}

function trayPinTipGeometry(anchor: any, windowW = 468, windowH = 360) {
  let b = (anchor && typeof anchor.x === 'number' && (anchor.width || anchor.height))
    ? { x: anchor.x, y: anchor.y, width: anchor.width || 0, height: anchor.height || 0 }
    : null;
  if (!b && tray && !tray.isDestroyed()) {
    try { b = tray.getBounds(); } catch (_) { b = null; }
  }
  if (!b || (!b.width && !b.height)) {
    let p: any = null;
    try { p = screen.getCursorScreenPoint(); } catch (_) { p = { x: 0, y: 0 }; }
    b = { x: p.x, y: p.y, width: 0, height: 0 };
  }

  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  let display: any;
  try { display = screen.getDisplayNearestPoint({ x: cx, y: cy }); }
  catch (_) { display = screen.getPrimaryDisplay(); }

  const work = (display && display.workArea) || { x: 0, y: 0, width: 1920, height: 1080 };
  const bounds = (display && display.bounds) || work;

  // Transparent bleed around the card, matching .shell padding in tray-pin-tip.css.
  const pad = 44;
  const cardW = 380;
  const gap = 6;

  const dBottom = (bounds.y + bounds.height) - cy;
  const dTop = cy - bounds.y;
  let edge: 'bottom' | 'top' = 'bottom';
  let windowX: number, windowY: number;

  if (dTop < dBottom && dTop < 100) {
    edge = 'top';
    windowY = b.y + b.height + gap - pad;
  } else {
    edge = 'bottom';
    windowY = b.y - windowH - gap + pad;
  }

  windowX = cx - windowW / 2;
  windowX = Math.min(Math.max(windowX, bounds.x + 4), bounds.x + bounds.width - windowW - 4);
  windowY = Math.min(Math.max(windowY, work.y + 4), bounds.y + bounds.height - windowH - 4);

  const cardLeft = windowX + pad;
  let tailOffset = cx - cardLeft - 8;
  tailOffset = Math.min(Math.max(tailOffset, 16), cardW - 32);

  return {
    x: Math.round(windowX),
    y: Math.round(windowY),
    width: Math.round(windowW),
    height: Math.round(windowH),
    edge,
    tailOffset: Math.round(tailOffset),
  };
}

function showTrayPinTip(customAnchor?: any, automatic = false) {
  const w = ensureTrayPinTipWin();
  if (!w || w.isDestroyed()) return;
  trayPinTipAutomatic = automatic;

  const anchor = customAnchor || (tray && !tray.isDestroyed() ? tray.getBounds() : null);
  const geo = trayPinTipGeometry(anchor);

  w.setBounds({ x: geo.x, y: geo.y, width: geo.width, height: geo.height });
  // Reveal only after the renderer acknowledges its localized layout.
  const sendData = () => {
    const lang = getTrayLanguage();
    const surfaceTheme = readConfiguredSurfaceTheme();
    const accentTint = readConfiguredAccentTint();
    if (w && !w.isDestroyed()) {
      w.webContents.send('tray-pin-tip-data', {
        lang,
        htmlLang: languageInfo(lang).htmlLang,
        windowTitle: 'CyberLauncher',
        labels: trayPinLabels(lang),
        automatic,
        edge: geo.edge,
        tailOffset: geo.tailOffset,
        surfaceTheme,
        accentTint,
        accentPalette: accentTintForSurface(accentTint, surfaceTheme),
        brandPalette: brandPaletteForSurface(accentTint, surfaceTheme),
      });
    }
  };

  sendData();
  w.webContents.once('did-finish-load', sendData);
}

function hideTrayPinTip() {
  stopPinTipHoverWatch();
  if (trayPinTipWin && !trayPinTipWin.isDestroyed()) {
    trayPinTipWin.destroy();
  }
}

function scheduleTrayPinTip(delayMs = 2000) {
  if (trayPinTipTimer) {
    clearTimeout(trayPinTipTimer);
    trayPinTipTimer = null;
  }
  if (hasSeenTrayPinTip() || !hasCompletedOnboarding()) return;
  trayPinTipTimer = setTimeout(() => {
    trayPinTipTimer = null;
    if (!hasSeenTrayPinTip() && hasCompletedOnboarding()) {
      showTrayPinTip(undefined, true);
    }
  }, delayMs);
}

// =====================================
// INDEPENDENT DESKTOP TOAST WINDOW
// =====================================
let desktopToastWin: BrowserWindow | null = null;
let desktopToastAutoDismissTimer: NodeJS.Timeout | null = null;
let latestToastPayload: any = null;
let desktopToastVisibilityVersion = 0;
let desktopToastReady = false;
let desktopToastLoading: Promise<boolean> | null = null;
let desktopToastWorkArea: Electron.Rectangle | null = null;
let toastDeliverySettings: NotificationDeliverySettings = {
  botEnabled: true,
  bannersEnabled: true,
  chatterLevel: 'full',
  quietHours: { enabled: false, from: '22:00', to: '07:00' },
};

function updateToastDeliverySettings(value: unknown) {
  if (!value || typeof value !== 'object') return;
  const settings = value as Partial<NotificationDeliverySettings>;
  if (typeof settings.botEnabled === 'boolean') toastDeliverySettings.botEnabled = settings.botEnabled;
  if (typeof settings.bannersEnabled === 'boolean') toastDeliverySettings.bannersEnabled = settings.bannersEnabled;
  if (settings.chatterLevel === 'full' || settings.chatterLevel === 'minimal') toastDeliverySettings.chatterLevel = settings.chatterLevel;
  if (settings.quietHours && typeof settings.quietHours === 'object') {
    const hours = settings.quietHours;
    const validTime = (value: unknown) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    toastDeliverySettings.quietHours = {
      enabled: typeof hours.enabled === 'boolean' ? hours.enabled : toastDeliverySettings.quietHours.enabled,
      from: validTime(hours.from) ? hours.from : toastDeliverySettings.quietHours.from,
      to: validTime(hours.to) ? hours.to : toastDeliverySettings.quietHours.to,
    };
  }
}

function getToastWindowHtmlPath(): string {
  const candidates = [
    path.join(app.getAppPath(), 'dist/cyberbot-toast.html'),
    path.join(__dirname, '../dist/cyberbot-toast.html'),
  ];
  return candidates.find(candidate => fs.existsSync(candidate)) || candidates[0];
}

function getCurrentDesktopSurfaceTheme(): SurfaceTheme {
  return desktopCyberBotCatalog?.surfaceTheme ?? readConfiguredSurfaceTheme();
}

function refreshDesktopToastSurfaceTheme(surfaceTheme: SurfaceTheme) {
  if (latestToastPayload) {
    latestToastPayload = { ...latestToastPayload, surfaceTheme };
  }
  if (desktopToastWin && !desktopToastWin.isDestroyed() && desktopToastReady) {
    desktopToastWin.webContents.send('desktop-toast-data', { type: 'surface', surfaceTheme });
  }
}

function ensureDesktopToastWin(): BrowserWindow {
  if (desktopToastWin && !desktopToastWin.isDestroyed()) return desktopToastWin;

  const htmlPath = getToastWindowHtmlPath();
  const preloadPath = getTrayPreloadPath();

  desktopToastWin = new BrowserWindow({
    width: 530,
    height: 180,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  desktopToastWin.setAlwaysOnTop(true, 'screen-saver');
  lockNavigation(desktopToastWin);
  const window = desktopToastWin;
  const loaded = VITE_DEV_SERVER_URL
    ? window.loadURL(new URL('/cyberbot-toast.html', VITE_DEV_SERVER_URL).href)
    : window.loadFile(htmlPath);
  desktopToastLoading = loaded.then(() => {
    if (window.isDestroyed()) return false;
    desktopToastReady = true;
    presentDesktopToast(window);
    return true;
  }).catch((error) => {
    if (window.isDestroyed()) return false;
    console.error('[TOAST] Failed to load desktop notification:', error);
    latestToastPayload = null;
    window.destroy();
    return false;
  });

  desktopToastWin.on('closed', () => {
    desktopToastWin = null;
    desktopToastReady = false;
    desktopToastLoading = null;
    desktopToastWorkArea = null;
  });

  return desktopToastWin;
}

function showDesktopToastInternal(payload: any) {
  payload = { ...payload, ...desktopToastLocale(getTrayLanguage()), surfaceTheme: getCurrentDesktopSurfaceTheme() };
  const launcherVisible = isLauncherWindowVisible();
  if (payload.action === 'open-update' && (
    launcherVisible || latestToastPayload?.type === 'imminent' || latestToastPayload?.source === 'system-alert'
  )) return false;
  if (payload.source === 'system-alert' && launcherVisible) return false;
  const floatingBounds = desktopCyberBot?.getVisibleBounds() ?? [];
  const deliverySettings = launcherVisible
    ? toastDeliverySettings
    : { ...toastDeliverySettings, botEnabled: floatingCyberBotEnabled };
  const channel = chooseNotificationChannel(deliverySettings, {
    critical: payload.level === 'critical',
    essential: payload.type === 'imminent' || payload.essential === true,
    botAvailable: !floatingBounds.length && (!launcherVisible || !payload.botUnavailable),
  });
  // Launch commentary is optional CyberBot chatter, never a banner fallback.
  // It must not replace a more important notification already on screen.
  if (payload.source === 'launch') {
    if (launcherVisible || channel !== 'bot') return false;
    if (latestToastPayload && latestToastPayload.source !== 'launch') return false;
  }
  if (channel === 'none' || (channel === 'bot' && launcherVisible)) {
    hideDesktopToastInternal();
    return false;
  }
  desktopToastVisibilityVersion++;
  latestToastPayload = { ...payload, presentation: channel };
  const win = ensureDesktopToastWin();

  let targetDisplay: Electron.Display;
  try {
    const point = screen.getCursorScreenPoint();
    targetDisplay = screen.getDisplayNearestPoint(point);
  } catch (_) {
    targetDisplay = screen.getPrimaryDisplay();
  }

  desktopToastWorkArea = targetDisplay.workArea;
  win.setBounds(desktopToastBounds(desktopToastWorkArea, floatingBounds));

  if (desktopToastAutoDismissTimer) {
    clearTimeout(desktopToastAutoDismissTimer);
    desktopToastAutoDismissTimer = null;
  }

  if (desktopToastReady) presentDesktopToast(win);
  return true;
}

async function showSystemAlertOnDesktop(payload: any): Promise<boolean> {
  if (!showDesktopToastInternal({ ...payload, source: 'system-alert' })) return false;
  if (desktopToastReady) return true;
  const queued = latestToastPayload;
  return (await desktopToastLoading) === true && latestToastPayload === queued;
}

function refreshDesktopToastForFloatingBot() {
  const floatingBounds = desktopCyberBot?.getVisibleBounds() ?? [];
  const win = desktopToastWin;
  if (!floatingBounds.length || !latestToastPayload || !win || win.isDestroyed() || !desktopToastWorkArea) return;
  // Keep a health alert on its original surface for its entire lifetime.
  if (latestToastPayload.presentation === 'bot' && latestToastPayload.source !== 'system-alert') {
    if (!toastDeliverySettings.bannersEnabled || latestToastPayload.source === 'launch') {
      hideDesktopToastInternal();
      if (!win.isDestroyed()) win.hide();
      return;
    }
    latestToastPayload = { ...latestToastPayload, presentation: 'banner' };
    if (desktopToastReady) win.webContents.send('desktop-toast-data', latestToastPayload);
  }
  const current = win.getBounds();
  const bounds = desktopToastBounds(desktopToastWorkArea, floatingBounds, current);
  if (bounds.x !== current.x || bounds.y !== current.y || bounds.width !== current.width || bounds.height !== current.height) {
    win.setBounds(bounds);
  }
}

function presentDesktopToast(win: BrowserWindow) {
  const payload = latestToastPayload;
  if (!payload) return;
  if (!win.isVisible()) win.showInactive();
  win.webContents.send('desktop-toast-data', payload);
  if (payload.type !== 'imminent' && !payload.persistent) {
    const ms = payload.source === 'launch' ? 3000 : payload.action ? 8000 : 4500;
    desktopToastAutoDismissTimer = setTimeout(() => {
      hideDesktopToastInternal();
    }, payload.source === 'launch' ? cyberBotSpeechLifetime(ms, payload.title || '', payload.detail || '') : ms);
  }
}

function hideDesktopToastInternal() {
  if (!latestToastPayload) return;
  const version = ++desktopToastVisibilityVersion;
  latestToastPayload = null;
  if (desktopToastAutoDismissTimer) {
    clearTimeout(desktopToastAutoDismissTimer);
    desktopToastAutoDismissTimer = null;
  }
  const window = desktopToastWin;
  if (!window || window.isDestroyed()) return;
  if (!window.isVisible()) {
    window.destroy();
    return;
  }
  window.webContents.send('desktop-toast-data', { type: 'hide' });
  setTimeout(() => {
    if (desktopToastVisibilityVersion === version && !window.isDestroyed()) window.destroy();
  }, 220);
}

function rebuildTrayMenu(): void {
  if (!tray) return;
  tray.setImage(getTrayIcon());
  tray.setToolTip(formatTrayTooltip(currentShortcut));
  updateCustomTrayMenuState();
}

function createTray() {
  if (tray) return;
  tray = new Tray(getTrayIcon());
  rebuildTrayMenu();

  scheduleTrayPinTip(2000);

  if (process.platform === 'win32') {
    tray.on('mouse-enter', () => {
      if (!trayMenuOpen) rebuildTrayMenu();
    });
    tray.on('right-click', (_event, bounds) => {
      if (trayMenuOpen && trayMenuWin && trayMenuWin.isVisible()) {
        hideCustomTrayMenu();
      } else {
        showCustomTrayMenu(bounds);
      }
    });
  }

  tray.on('click', () => {
    hideCustomTrayMenu();
    if (process.platform === 'win32') {
      const seq = trayRightClickSeq;
      if (trayClickTimer) clearTimeout(trayClickTimer);
      trayClickTimer = setTimeout(() => {
        trayClickTimer = null;
        if (trayMenuOpen || trayRightClickSeq !== seq || Date.now() - lastTrayRightClickAt < 400) {
          return;
        }
        if (!mainWindow || mainWindow.isDestroyed()) return;
        toggleWindow();
      }, 120);
      return;
    }
    toggleWindow();
  });

  tray.on('double-click', () => {
    hideCustomTrayMenu();
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow();
      return;
    }
    showMainWindow();
  });
}

// IPC Handlers for custom tray menu
ipcMain.on('tray-menu-action', (event, action, payload) => {
  const fromTrayMenu = Boolean(trayMenuWin && !trayMenuWin.isDestroyed() && event.sender === trayMenuWin.webContents);
  const fromMainWindow = Boolean(mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents);
  if (typeof action !== 'string' || (!fromTrayMenu && !(fromMainWindow && action === 'quit'))) return;

  // The enable toggle keeps the menu open so the switch flips in place;
  // registerCyberBotGlobalShortcut pushes the fresh tray state.
  if (action === 'set-floating-cyberbot-enabled') {
    if (fromTrayMenu && typeof payload === 'boolean') void setFloatingCyberBotEnabled(payload);
    return;
  }

  hideCustomTrayMenu();

  if (action === 'quit') {
    isQuitting = true;
    app.quit();
    return;
  }

  if (action === 'show') {
    showMainWindow();
    updateCustomTrayMenuState();
    applyRendererThrottling();
    return;
  }

  if (action === 'toggle-floating-cyberbot') {
    if (fromTrayMenu) toggleFloatingCyberBot();
    return;
  }

  if (action === 'hide') {
    windowVisibilityState = 'hidden-intentional';
    mainWindow?.hide();
    notifyPowerSchedulePending();
    updateCustomTrayMenuState();
    applyRendererThrottling();
    return;
  }

  if (action === 'new-app') {
    showMainWindow();
    mainWindow?.webContents.send('open-add-app');
    applyRendererThrottling();
    return;
  }

  if (action === 'import-store') {
    showMainWindow();
    mainWindow?.webContents.send('open-store-importer');
    applyRendererThrottling();
    return;
  }

  if (action === 'settings') {
    showMainWindow();
    mainWindow?.webContents.send('open-settings');
    applyRendererThrottling();
    return;
  }

  if (action === 'about-modal') {
    triggerOpenAbout(false);
    applyRendererThrottling();
    return;
  }

  if (action === 'open-shortcuts') {
    triggerOpenShortcuts();
    applyRendererThrottling();
    return;
  }

  if (action === 'check-updates') {
    triggerOpenAbout(true);
    applyRendererThrottling();
    return;
  }

  if (action === 'help-pin') {
    hideCustomTrayMenu();
    showTrayPinTip();
    return;
  }

  if (action === 'help-star') {
    void starRepository().catch(console.error);
    return;
  }

  if (action === 'help-docs') {
    void shell.openExternal('https://github.com/CyberGems/CyberLauncher/wiki');
    return;
  }

  if (action === 'help-faq') {
    void shell.openExternal('https://github.com/CyberGems/CyberLauncher/wiki/FAQ');
    return;
  }

  if (action === 'help-changelog') {
    void shell.openExternal('https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md');
    return;
  }

  if (action === 'help-report-issue') {
    void shell.openExternal('https://github.com/CyberGems/CyberLauncher/issues');
    return;
  }

  if (action === 'help-copy-diagnostics') {
    copyDiagnosticReport();
    return;
  }

  if (action === 'help-website') {
    void shell.openExternal('https://cybergems.org');
    return;
  }

  if (action === 'help-donate') {
    void shell.openExternal('https://github.com/CyberGems/CyberLauncher#%EF%B8%8F-donate');
    return;
  }

  if (action === 'suite-app' && payload?.site) {
    // El payload cruza el sandbox, así que no es de confianza: solo URLs web
    // llegan al navegador del sistema.
    try {
      const site = new URL(String(payload.site));
      if (site.protocol === 'https:' || site.protocol === 'http:') {
        void shell.openExternal(site.toString());
      }
    } catch { /* lo que no sea una URL se descarta */ }
    return;
  }

  if (action === 'suite-view-all') {
    void shell.openExternal('https://cybergems.org/#apps');
    return;
  }

  if (action === 'suite-home') {
    void shell.openExternal('https://cybergems.org');
    return;
  }

  if ((action === 'launch-recent' || action === 'launch-recent-admin') && payload?.path) {
    if (action === 'launch-recent-admin') {
      const recent = trayRecents.find(item => item.path === payload.path);
      if (!recent?.isAdmin || !recent.adminSupported) return;
    }
    const wantsAdmin = action === 'launch-recent-admin' ? true : payload.isAdmin;
    void launchAppInternal(payload.path, wantsAdmin).then((res) => {
      if (!res?.success) {
        console.warn('[TRAY] Recent launch failed:', res?.error || payload.path);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('app-launched-via-hotkey', {
            path: payload.path, name: payload.name, success: false, error: res?.error, code: res?.code,
          });
        }
        return;
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app-launched-via-hotkey', {
          path: payload.path,
          name: payload.name,
          type: payload.type,
          icon: payload.iconPath || '',
          isAdmin: wantsAdmin,
          adminUnsupported: res.adminUnsupported,
          windowHidden: res.windowHidden,
          pinned: res.pinned,
          success: true,
        });
      }
    }).catch(launchErr => {
      console.error('[TRAY] Recent launch failed:', launchErr);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app-launched-via-hotkey', {
          path: payload.path, name: payload.name, success: false,
          error: launchErr instanceof Error ? launchErr.message : String(launchErr),
        });
      }
    });
    applyRendererThrottling();
    return;
  }
});

ipcMain.on('tray-menu-hide', (event) => {
  if (!trayMenuWin || trayMenuWin.isDestroyed() || event.sender !== trayMenuWin.webContents) return;
  hideCustomTrayMenu();
});

ipcMain.on('tray-menu-ready', (event, rect) => {
  if (!trayMenuWin || trayMenuWin.isDestroyed() || event.sender !== trayMenuWin.webContents) return;
  if (rect?.height) {
    const windowW = TRAY_MENU_WINDOW_WIDTH;
    const isMain = rect.view === 'main' || !rect.view;
    const desiredH = isMain
      ? Math.min(Math.max(rect.height, 350), 750)
      : Math.min(Math.max(rect.height, mainViewHeight), 750);
    if (isMain) {
      mainViewHeight = desiredH;
      lastTrayMenuHeight = desiredH;
    }
    if (trayMenuAnchor) {
      const geo = trayMenuGeometry(trayMenuAnchor, windowW, desiredH);
      trayMenuPendingGeo = geo;
      if (trayMenuShowPending && rect.prepared) {
        revealTrayMenuWin();
        return;
      }
      if (trayMenuWin.isVisible()) {
        applyTrayBounds(trayMenuWin, geo);
      }
    }
  } else if (trayMenuShowPending && rect?.prepared) {
    revealTrayMenuWin();
  }
});

ipcMain.on('tray-menu-request-state', (event) => {
  if (!trayMenuWin || trayMenuWin.isDestroyed() || event.sender !== trayMenuWin.webContents) return;
  event.reply('tray-menu-state', buildTrayMenuState(false));
});


ipcMain.handle('tray:update-settings', (event, settings) => {
  requireMainWindowSender(event);
  if (settings && typeof settings.showTrayRecents === 'boolean') {
    showTrayRecentsConfig = settings.showTrayRecents;
  }
  if (settings && typeof settings.showSuiteRecommendations === 'boolean') {
    showSuiteRecommendationsConfig = settings.showSuiteRecommendations;
  }
  updateCustomTrayMenuState();
  return { success: true };
});

ipcMain.on('tray-pin-tip-ready', (_event, size) => {
  if (trayPinTipWin && !trayPinTipWin.isDestroyed() && _event.sender === trayPinTipWin.webContents && size && size.height) {
    if (!trayPinTipWin.isVisible()) {
      startPinTipHoverWatch(trayPinTipWin);
      trayPinTipWin.showInactive();
    }
    const cur = trayPinTipWin.getBounds();
    const h = Math.min(Math.max(size.height, 180), 528);
    const w = Math.min(Math.max(size.width, 380), 500);
    if (Math.abs(cur.height - h) > 4 || Math.abs(cur.width - w) > 4) {
      const geo = trayPinTipGeometry(tray && !tray.isDestroyed() ? tray.getBounds() : null, w, h);
      trayPinTipWin.setBounds({ x: geo.x, y: geo.y, width: geo.width, height: geo.height });
    }
  }
});

ipcMain.on('tray-pin-tip-dismiss', (_event, dontShowAgain) => {
  if (!trayPinTipWin || trayPinTipWin.isDestroyed() || _event.sender !== trayPinTipWin.webContents) return;
  if (trayPinTipAutomatic && dontShowAgain) {
    setSeenTrayPinTip(true);
  }
  hideTrayPinTip();
});

ipcMain.on('tray-pin-tip-open-settings', (_event, dontShowAgain) => {
  if (!trayPinTipWin || trayPinTipWin.isDestroyed() || _event.sender !== trayPinTipWin.webContents) return;
  if (trayPinTipAutomatic && dontShowAgain) {
    setSeenTrayPinTip(true);
  }
  hideTrayPinTip();
  openTaskbarIconSettings();
});

ipcMain.handle('show-tray-pin-tip', (event) => {
  requireMainWindowSender(event);
  showTrayPinTip();
  return { success: true };
});

ipcMain.handle('get-seen-tray-pin-tip', (event) => {
  requireMainWindowSender(event);
  return hasSeenTrayPinTip();
});

ipcMain.handle('is-tray-pin-tip-visible', (event) => {
  requireMainWindowSender(event);
  return Boolean(trayPinTipWin && !trayPinTipWin.isDestroyed() && trayPinTipWin.isVisible());
});

// =====================================
// TOGGLE WINDOW (Mostrar / Ocultar)
// =====================================
function toggleWindow(forceShow = false) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    console.log('[TOGGLE] Window destroyed, recreating...');
    mainWindow = null;
    createWindow();
    registerGlobalShortcut(currentShortcut);
    registerCyberBotGlobalShortcut(currentCyberBotShortcut, floatingCyberBotEnabled);
    return;
  }
  
  if (forceShow) {
    showMainWindow();
    return;
  }

  if (mainWindow.isVisible()) {
    // Si la ventana está anclada (Always on Top), no ocultar y alertar al frontend para destellar el Pin
    if (mainWindow.isAlwaysOnTop()) {
      mainWindow.webContents.send('always-on-top-blur-attempt', 'hide-attempt');
      return;
    }
    if (trayMenuOpen) {
      console.log('[TOGGLE] ignored — tray menu open');
      return;
    }
    hideMainWindow();
  } else {
    showMainWindow();
  }
}

// =====================================
// HOTSPOTS LOGIC (Esquinas activas)
// =====================================
function resetHotspotGesture() {
  hotspotRevision++;
  hotspotGesture.requireExit();
}

function stopHotspotPolling() {
  if (hotspotTimer) clearInterval(hotspotTimer);
  hotspotTimer = null;
  resetHotspotGesture();
}

const HOTSPOT_CORNER_THRESHOLD = 4;
const HOTSPOT_EXIT_THRESHOLD = 30;

function getCursorHotspotState({ x, y }: Electron.Point): HotspotPosition {
  const displays = cachedDisplays.length > 0 ? cachedDisplays : screen.getAllDisplays();
  const display = displays.find(({ bounds }) =>
    x >= bounds.x && x < bounds.x + bounds.width &&
    y >= bounds.y && y < bounds.y + bounds.height
  );
  if (!display) return { key: '', isWithinExitZone: false };

  const { x: left, y: top, width, height } = display.bounds;
  const right = left + width - 1 - x;
  const bottom = top + height - 1 - y;
  const distances: Record<string, number> = {
    'top-left': Math.max(x - left, y - top),
    'top-right': Math.max(right, y - top),
    'bottom-left': Math.max(x - left, bottom),
    'bottom-right': Math.max(right, bottom),
  };
  const corner = hotspotCorners.find((name) => distances[name] <= HOTSPOT_CORNER_THRESHOLD);
  return {
    key: corner ? `${display.id}:${corner}` : '',
    isWithinExitZone: hotspotCorners.some((name) => distances[name] <= HOTSPOT_EXIT_THRESHOLD),
  };
}

let windowsHotspotCursor: ReturnType<typeof createWindowsHotspotCursor> | null = null;

function startHotspotPolling() {
  stopHotspotPolling();
  if (hotspotCorners.length === 0) {
    windowsHotspotCursor?.stop();
    windowsHotspotCursor = null;
    return;
  }

  if (process.platform === 'win32' && !windowsHotspotCursor) {
    const exePath = app.isPackaged
      ? path.join(process.resourcesPath, 'check-fullscreen.exe')
      : path.join(__dirname, '../electron/check-fullscreen.exe');
    windowsHotspotCursor = createWindowsHotspotCursor(exePath, (reason) => {
      displayDiagnostics.write('hotspot-helper-error', { reason });
      console.error('[HOTSPOT] Cursor helper failed:', reason);
    });
  }

  let polling = false;
  let cursorUnavailable = false;
  const bootGuardUntil = performance.now() + 4000;
  const timer = setInterval(async () => {
    const started = performance.now();
    const window = mainWindow;
    if (polling || started < bootGuardUntil || screenLocked || systemSuspended || elevatedLaunches ||
        !window || window.isDestroyed()) return;

    polling = true;
    try {
      const revision = hotspotRevision;
      const visible = window.isVisible();
      const checkFullscreen = !!windowsHotspotCursor && !visible && hotspotsDisableInFullscreen;
      const nativeSample = windowsHotspotCursor
        ? await windowsHotspotCursor.read(checkFullscreen && (hotspotDelay <= 0 || hotspotGesture.isReady(started, hotspotDelay)))
        : { ...screen.getCursorScreenPoint(), fullscreen: false };

      if (timer !== hotspotTimer || revision !== hotspotRevision || window !== mainWindow ||
          window.isDestroyed() || window.isVisible() !== visible) return;

      const now = performance.now();
      const sample = now - started <= 250 ? nativeSample : null;
      if (!sample) {
        if (!cursorUnavailable) displayDiagnostics.write('hotspot-cursor-unavailable', displayWindowState());
        cursorUnavailable = true;
        hotspotGesture.observe(null, now, hotspotDelay);
        return;
      }
      if (cursorUnavailable) displayDiagnostics.write('hotspot-cursor-available', displayWindowState());
      cursorUnavailable = false;

      const rawPoint = { x: sample.x, y: sample.y };
      const dipPoint = windowsHotspotCursor ? screen.screenToDipPoint(rawPoint) : rawPoint;
      const point = { x: Math.floor(dipPoint.x), y: Math.floor(dipPoint.y) };
      const position = getCursorHotspotState(point);
      if (!hotspotGesture.observe(position, now, hotspotDelay)) return;
      if (checkFullscreen && sample.fullscreen === null) return;

      hotspotGesture.consume(now);
      if (checkFullscreen && sample.fullscreen) return;
      displayDiagnostics.write('hotspot-toggle', { key: position.key, opening: !visible });
      if (visible) {
        if (window.isAlwaysOnTop()) {
          window.webContents.send('always-on-top-blur-attempt', 'hide-attempt');
        } else {
          hideMainWindow();
        }
      } else {
        showMainWindow(point, () => revision === hotspotRevision && timer === hotspotTimer);
      }
    } finally {
      polling = false;
    }
  }, 100);
  hotspotTimer = timer;
}

// =====================================
// GLOBAL SHORTCUT REGISTRATION
// =====================================
function toElectronAccelerator(shortcut: string): string {
  return shortcut
    .replace(/Meta/g, 'Super')
    .replace(/Ctrl/g, 'CommandOrControl');
}

function unregisterMainShortcut() {
  if (registeredMainShortcut) {
    try {
      globalShortcut.unregister(registeredMainShortcut);
      registeredMainShortcut = undefined;
    } catch (err) {
      console.error('[SHORTCUT] Error unregistering main shortcut:', err);
    }
  }
}

function unregisterCyberBotShortcut() {
  if (registeredCyberBotShortcut) {
    try {
      globalShortcut.unregister(registeredCyberBotShortcut);
      registeredCyberBotShortcut = undefined;
    } catch (err) {
      console.error('[SHORTCUT] Error unregistering CyberBot shortcut:', err);
    }
  }
}

function registerGlobalShortcut(shortcut: string): boolean {
  unregisterMainShortcut();

  currentShortcut = shortcut.trim();
  if (!currentShortcut) return true;
  if (!isValidShortcut(currentShortcut)) {
    console.warn(`[SHORTCUT] Rejecting invalid global shortcut: ${currentShortcut}`);
    return false;
  }
  const electronShortcut = toElectronAccelerator(currentShortcut);

  try {
    const success = globalShortcut.register(electronShortcut, () => {
      try {
        toggleWindow();
      } catch (err) {
        console.error('[SHORTCUT] Error in global shortcut callback:', err);
      }
    });

    if (!success) {
      console.warn(`No se pudo registrar el atajo global: ${electronShortcut}`);
      return false;
    }
    registeredMainShortcut = electronShortcut;
    return true;
  } catch (err) {
    console.error('Error registrando atajo global:', err);
    return false;
  }
}

function toggleFloatingCyberBot() {
  if (!desktopCyberBot || !floatingCyberBotEnabled || isQuitting) return;
  if (trayMenuOpen) hideCustomTrayMenu();
  if (isLauncherWindowVisible()) {
    desktopCyberBot.openSearch();
    hideMainWindow(true);
  } else desktopCyberBot.toggle();
}

async function setFloatingCyberBotEnabled(enabled: boolean): Promise<void> {
  try {
    await configPersistence.update(current => {
      if (!current) return null;
      return {
        ...current,
        cyberBotSettings: { ...(current.cyberBotSettings ?? {}), floatingEnabled: enabled },
      };
    });
  } catch (error) {
    console.error('[CYBERBOT] Could not persist floating state from tray:', error);
  }
  registerCyberBotGlobalShortcut(currentCyberBotShortcut, enabled);
  if (enabled) desktopCyberBot?.show();
}

function registerCyberBotGlobalShortcut(shortcut: string, enabled: boolean): boolean {
  unregisterCyberBotShortcut();
  floatingCyberBotEnabled = enabled;
  currentCyberBotShortcut = shortcut.trim();

  if (!enabled) {
    desktopCyberBot?.setPreloadEnabled(false);
    desktopCyberBot?.destroy();
    updateCustomTrayMenuState();
    return true;
  }

  desktopCyberBot?.setPreloadEnabled(cyberBotPreloadEnabled);
  if (!currentCyberBotShortcut) {
    updateCustomTrayMenuState();
    return true;
  }
  if (!isValidShortcut(currentCyberBotShortcut)) {
    console.warn(`[SHORTCUT] Rejecting invalid CyberBot shortcut: ${currentCyberBotShortcut}`);
    updateCustomTrayMenuState();
    return false;
  }
  const electronShortcut = toElectronAccelerator(currentCyberBotShortcut);

  try {
    const success = globalShortcut.register(electronShortcut, () => {
      try {
        toggleFloatingCyberBot();
      } catch (err) {
        console.error('[SHORTCUT] Error in CyberBot shortcut callback:', err);
      }
    });

    if (!success) {
      console.warn(`No se pudo registrar el atajo global de CyberBot: ${electronShortcut}`);
    } else {
      registeredCyberBotShortcut = electronShortcut;
    }
    updateCustomTrayMenuState();
    return success;
  } catch (err) {
    console.error('Error registrando atajo global de CyberBot:', err);
    updateCustomTrayMenuState();
    return false;
  }
}

function getDesktopCyberBotCatalog(): DesktopCyberBotContext {
  let catalog = desktopCyberBotCatalog;
  if (!catalog) {
    let config: ReturnType<typeof parseValidBackupJson> = null;
    try {
      if (fs.existsSync(CONFIG_FILE)) config = parseValidBackupJson(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    } catch (error) {
      console.error('[CYBERBOT] Could not read the shortcut catalog:', error);
    }
    if (config) config = normalizeWorkspaceConfig(config, app.getLocale());
    const language = resolveWorkspaceLanguage(config ?? {}, app.getLocale());
    const savedApps = Array.isArray(config?.apps) ? config.apps : getDefaultWindowsApps(language);
    catalog = {
      language,
      surfaceTheme: normalizeSurfaceTheme(config?.surfaceTheme),
      apps: savedApps.flatMap(shortcut => {
        if (!shortcut || !Number.isSafeInteger(shortcut.id) || typeof shortcut.name !== 'string'
          || typeof shortcut.path !== 'string' || !shortcut.path.trim()) return [];
        return [{
          id: shortcut.id, name: shortcut.name, path: shortcut.path, category: shortcut.category || '',
          usage: shortcut.usage || 0, iconPath: shortcut.iconPath, isAdmin: shortcut.isAdmin === true,
        }];
      }),
      favoriteIds: Array.isArray(config?.favoriteIds) ? config.favoriteIds : DEFAULT_FAVORITE_APP_IDS,
      enableTooltips: config?.enableTooltips !== false,
      rememberPosition: config?.cyberBotSettings?.rememberFloatingPosition !== false,
    };
  }
  const catalogPaths = new Set(catalog.apps.map(shortcut => shortcut.path.toLowerCase()));
  return {
    ...catalog,
    recentHistory: trayRecents
      .filter(shortcut => catalogPaths.has(shortcut.path.toLowerCase()))
      .map(({ name, path }) => ({ name, path })),
  };
}

function loadDesktopCyberBotRequested(): boolean {
  try {
    if (!fs.existsSync(DESKTOP_CYBERBOT_STATE_FILE)) return false;
    return parseDesktopCyberBotRequestedState(fs.readFileSync(DESKTOP_CYBERBOT_STATE_FILE, 'utf-8'));
  } catch (error) {
    console.error('[CYBERBOT] Could not read the desktop state:', error);
  }
  return false;
}

function saveDesktopCyberBotRequested(requested: boolean): void {
  try {
    writeFileAtomicSync(DESKTOP_CYBERBOT_STATE_FILE, serializeDesktopCyberBotRequestedState(requested));
  } catch (error) {
    console.error('[CYBERBOT] Could not save the desktop state:', error);
  }
}

function loadDesktopCyberBotPosition(): DesktopCyberBotPosition | null {
  try {
    if (!fs.existsSync(DESKTOP_CYBERBOT_POSITION_FILE)) return null;
    const position = JSON.parse(fs.readFileSync(DESKTOP_CYBERBOT_POSITION_FILE, 'utf-8'));
    if ([position?.displayId, position?.x, position?.y].every(Number.isSafeInteger)) return position;
  } catch (error) {
    console.error('[CYBERBOT] Could not read the desktop position:', error);
  }
  return null;
}

// =====================================
// FILE RESOLUTION HELPERS
// =====================================

function getIconCacheDir() {
  const dir = path.join(app.getPath('userData'), 'icon-cache');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function toLocalResourceUrl(filePath: string) {
  return `local-resource:///${filePath.replace(/\\/g, '/')}`;
}

/** Persist PNG bytes to disk cache and return a local-resource URL (avoids base64 in config). */
async function persistIconPng(sourcePath: string, pngBuffer: Buffer): Promise<string> {
  const hash = crypto.createHash('sha1').update(sourcePath.toLowerCase()).digest('hex').slice(0, 24);
  const outPath = path.join(getIconCacheDir(), `${hash}.png`);
  await fs.promises.writeFile(outPath, pngBuffer);
  return `${toLocalResourceUrl(outPath)}?t=${Date.now()}`;
}

async function resolvePathAndTarget(filePath: string): Promise<{ normalized: string; resolvedPath: string; resolvedName: string; ext: string; shortcutIcon?: string; uwpAumid?: string }> {
  const trimmed = filePath.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  let normalized = path.resolve(trimmed);
  if (!fs.existsSync(normalized)) {
    const sysRoot = process.env.SystemRoot || 'C:\\Windows';
    const sys32 = path.join(sysRoot, 'System32', trimmed);
    const win = path.join(sysRoot, trimmed);
    const ps = path.join(sysRoot, 'System32', 'WindowsPowerShell', 'v1.0', trimmed);
    if (fs.existsSync(sys32)) normalized = sys32;
    else if (fs.existsSync(win)) normalized = win;
    else if (fs.existsSync(ps)) normalized = ps;
  }
  let ext = path.extname(normalized).toLowerCase();
  let resolvedPath = normalized;
  let resolvedName = path.basename(normalized, ext);
  let shortcutIcon: string | undefined;
  let uwpAumid: string | undefined;

  // Si la ruta misma es un AUMID UWP (e.g. Microsoft.WindowsTerminal_8wekyb3d8bbwe!App)
  if (trimmed.includes('!') && trimmed.includes('_')) {
    uwpAumid = trimmed;
    resolvedName = trimmed.split('!')[0].split('_')[0];
  } else if (ext === '.lnk') {
    try {
      const shortcut = shell.readShortcutLink(normalized);
      if (shortcut.target && fs.existsSync(shortcut.target)) {
        resolvedPath = path.resolve(shortcut.target);
      } else {
        try {
          const dir = path.dirname(normalized).replace(/'/g, "''");
          const base = path.basename(normalized).replace(/'/g, "''");
          const psCommand = `$sh=New-Object -ComObject Shell.Application; $f=$sh.Namespace('${dir}'); $i=$f.ParseName('${base}'); $l=$i.GetLink; if ($l) { $p=$l.Path; $t=if ($l.Target) { $l.Target.Path } else { '' }; $ic=''; try { [void]$l.GetIconLocation([ref]$ic) } catch {}; Write-Output ($p + '|||' + $t + '|||' + $ic) }`;
          const output = (await runPowerShellCommand(psCommand, 5000)).trim();
          if (output) {
            const parts = output.split('|||');
            const lp = parts[0]?.trim();
            const tp = parts[1]?.trim();
            const ic = parts[2]?.trim();
            if (lp && fs.existsSync(lp)) {
              resolvedPath = path.resolve(lp);
            } else if (tp && fs.existsSync(tp)) {
              resolvedPath = path.resolve(tp);
            } else if (tp && tp.includes('!') && tp.includes('_')) {
              uwpAumid = tp;
            }
            if (ic && fs.existsSync(ic)) {
              shortcutIcon = path.resolve(ic);
            }
          }
        } catch { /* ignore fallback error */ }
      }
      if (shortcut.icon && fs.existsSync(shortcut.icon)) {
        shortcutIcon = path.resolve(shortcut.icon);
      }
      ext = path.extname(resolvedPath).toLowerCase();
      resolvedName = path.basename(resolvedPath, ext);
    } catch { /* ignore error */ }
  }

  return { normalized, resolvedPath, resolvedName, ext, shortcutIcon, uwpAumid };
}

function isGenericIcon(buf: Buffer): boolean {
  if (!buf || buf.length <= 600) return true;
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  // c8c32689cde5c561: Windows generic executable window
  // 9afcae3fbafc7fc5: Windows generic shortcut document sheet
  // 20fd95c1eac7c058: Windows generic document
  // aef5af4525e103c0: Electron / VS Code win32 default.ico (generic document page with blue badge)
  if (
    sha256 === 'c8c32689cde5c561' ||
    sha256 === '9afcae3fbafc7fc5' ||
    sha256 === '20fd95c1eac7c058' ||
    sha256 === 'aef5af4525e103c0'
  ) {
    return true;
  }
  return false;
}

/**
 * Detects PNGs produced by alpha-losing conversions (e.g. Bitmap.FromHbitmap over a
 * shell HBITMAP): the transparent area turns into fully opaque pure-black pixels, so
 * all four corners read as A255 R0 G0 B0. Legit artwork rarely has pure black on all
 * four corners, and a false positive only costs one harmless re-extraction.
 */
function pngHasOpaqueBlackCorners(pngBuffer: Buffer): boolean {
  try {
    if (!pngBuffer || pngBuffer.length < 200) return false;
    const img = nativeImage.createFromBuffer(pngBuffer);
    if (img.isEmpty()) return false;
    const { width, height } = img.getSize();
    if (width < 8 || height < 8) return false;
    const bitmap = img.toBitmap();
    const corners: Array<[number, number]> = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
    return corners.every(([x, y]) => {
      const offset = (y * width + x) * 4;
      return bitmap[offset + 3] === 255 && bitmap[offset] === 0 && bitmap[offset + 1] === 0 && bitmap[offset + 2] === 0;
    });
  } catch {
    return false;
  }
}

/** C# helper shared by the single and batched shell-icon extraction scripts. */
const SHELL_ITEM_ICON_CSHARP_LINES = [
  'using System;',
  'using System.Drawing;',
  'using System.Drawing.Imaging;',
  'using System.Runtime.InteropServices;',
  'public class ShellItemIconHelper {',
  '  [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  '  interface IShellItemImageFactory {',
  '    [PreserveSig] int GetImage([In, MarshalAs(UnmanagedType.Struct)] SIZE size, [In] int flags, [Out] out IntPtr phbm);',
  '  }',
  '  [StructLayout(LayoutKind.Sequential)] struct SIZE { public int cx; public int cy; public SIZE(int cx, int cy) { this.cx = cx; this.cy = cy; } }',
  '  [StructLayout(LayoutKind.Sequential)]',
  '  public struct BITMAPINFOHEADER { public uint biSize; public int biWidth; public int biHeight; public ushort biPlanes; public ushort biBitCount; public uint biCompression; public uint biSizeImage; public int biXPelsPerMeter; public int biYPelsPerMeter; public uint biClrUsed; public uint biClrImportant; }',
  '  [StructLayout(LayoutKind.Sequential)]',
  '  public struct BITMAPINFO { public BITMAPINFOHEADER bmiHeader; public uint bmiColors; }',
  '  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]',
  '  static extern void SHCreateItemFromParsingName([In, MarshalAs(UnmanagedType.LPWStr)] string pszPath, IntPtr pbc, [In, MarshalAs(UnmanagedType.LPStruct)] Guid riid, out IShellItemImageFactory ppv);',
  '  [DllImport("gdi32.dll")] static extern int GetDIBits(IntPtr hdc, IntPtr hbmp, uint start, uint lines, byte[] bits, ref BITMAPINFO bi, uint usage);',
  '  [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr hWnd);',
  '  [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr hWnd, IntPtr hdc);',
  '  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr hObject);',
  '  public static string SaveIcon(string path, string outPath, int size) {',
  '    try {',
  '      Guid uuid = new Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b");',
  '      IShellItemImageFactory factory;',
  '      SHCreateItemFromParsingName(path, IntPtr.Zero, uuid, out factory);',
  '      if (factory == null) return null;',
  '      IntPtr hBitmap;',
  '      int hr = factory.GetImage(new SIZE(size, size), 0, out hBitmap);',
  '      if (hr != 0 || hBitmap == IntPtr.Zero) return null;',
  '      try {',
  '        // Bitmap.FromHbitmap drops the alpha channel and yields opaque black corners,',
  '        // so read the 32bpp DIB directly, unpremultiply and encode as PNG instead.',
  '        var bmi = new BITMAPINFO();',
  '        bmi.bmiHeader.biSize = 40;',
  '        IntPtr hdc = GetDC(IntPtr.Zero);',
  '        GetDIBits(hdc, hBitmap, 0, 0, null, ref bmi, 0);',
  '        int w = (int)bmi.bmiHeader.biWidth;',
  '        int h = Math.Abs((int)bmi.bmiHeader.biHeight);',
  '        if (w <= 0 || h <= 0) { ReleaseDC(IntPtr.Zero, hdc); return null; }',
  '        byte[] bits = new byte[w * h * 4];',
  '        bmi.bmiHeader.biHeight = -h;',
  '        int copied = GetDIBits(hdc, hBitmap, 0, (uint)h, bits, ref bmi, 0);',
  '        ReleaseDC(IntPtr.Zero, hdc);',
  '        if (copied == 0) {',
  '          using (Bitmap bmp = Bitmap.FromHbitmap(hBitmap)) { bmp.Save(outPath, ImageFormat.Png); }',
  '          return outPath;',
  '        }',
  '        for (int i = 0; i < bits.Length; i += 4) {',
  '          byte a = bits[i + 3];',
  '          if (a == 0) { bits[i] = 0; bits[i + 1] = 0; bits[i + 2] = 0; continue; }',
  '          if (a != 255) {',
  '            bits[i]     = (byte)Math.Min(255, (bits[i]     * 255 + a / 2) / a);',
  '            bits[i + 1] = (byte)Math.Min(255, (bits[i + 1] * 255 + a / 2) / a);',
  '            bits[i + 2] = (byte)Math.Min(255, (bits[i + 2] * 255 + a / 2) / a);',
  '          }',
  '        }',
  '        using (Bitmap outBmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {',
  '          var data = outBmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);',
  '          Marshal.Copy(bits, 0, data.Scan0, bits.Length);',
  '          outBmp.UnlockBits(data);',
  '          outBmp.Save(outPath, ImageFormat.Png);',
  '        }',
  '        return outPath;',
  '      } finally {',
  '        DeleteObject(hBitmap);',
  '      }',
  '    } catch { return null; }',
  '  }',
  '}'
];

/** Cache-freshness check shared by extractAndCacheIcon and the batched refresh pass. */
function isIconCacheFresh(hashKey: string, resolvedPath: string, uwpAumid?: string): boolean {
  const hash = crypto.createHash('sha1').update(hashKey.toLowerCase()).digest('hex').slice(0, 24);
  const cachedIconPath = path.join(getIconCacheDir(), `${hash}.png`);
  try {
    if (!fs.existsSync(cachedIconPath)) return false;
    const cacheStat = fs.statSync(cachedIconPath);
    if (cacheStat.size <= 100) return false;
    const cachedBuf = fs.readFileSync(cachedIconPath);
    if (isGenericIcon(cachedBuf) || pngHasOpaqueBlackCorners(cachedBuf)) return false;
    if (uwpAumid) return true;
    if (!fs.existsSync(resolvedPath)) return false;
    return fs.statSync(resolvedPath).mtimeMs <= cacheStat.mtimeMs;
  } catch {
    return false;
  }
}

/**
 * Extracts high-res shell icons for many paths in a single PowerShell process
 * (the C# helper compiles once instead of once per icon). Results map each
 * input path to its PNG buffer, or null when the shell could not produce one.
 */
async function extractShellItemIconsBatch(itemPaths: string[]): Promise<Map<string, Buffer | null>> {
  const results = new Map<string, Buffer | null>();
  if (process.platform !== 'win32' || itemPaths.length === 0) return results;
  if (itemPaths.length === 1) {
    results.set(itemPaths[0], await extractShellItemIcon(itemPaths[0]));
    return results;
  }

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const listFile = path.join(os.tmpdir(), `cl-icon-batch-${stamp}.txt`);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cl-icon-batch-'));
  const csharp = SHELL_ITEM_ICON_CSHARP_LINES.join('\n');
  const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$code = @'
${csharp}
'@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
$paths = Get-Content -LiteralPath '${listFile}'
$i = 0
foreach ($p in $paths) {
  if (-not $p) { continue }
  $i++
  $tmp = Join-Path '${outDir}' ("icon-" + $i + ".png")
  $res = [ShellItemIconHelper]::SaveIcon($p, $tmp, 256)
  if ($res -and (Test-Path $res)) { [Console]::WriteLine(($p + '|' + $res)) }
}
`;

  const tmpPs = path.join(os.tmpdir(), `cl-icon-batch-${stamp}.ps1`);
  try {
    await fs.promises.writeFile(listFile, itemPaths.join('\n'), 'utf-8');
    await fs.promises.writeFile(tmpPs, psScript, 'utf-8');
    const timeout = Math.min(180000, Math.max(20000, itemPaths.length * 2500));
    const out = await runPowerShellFile(tmpPs, timeout, 16 * 1024 * 1024);
    for (const line of out.split(/\r?\n/)) {
      if (!line) continue;
      const sep = line.lastIndexOf('|');
      if (sep <= 0) continue;
      const sourcePath = line.slice(0, sep);
      const resultFile = line.slice(sep + 1);
      if (!sourcePath || !fs.existsSync(resultFile)) continue;
      const buf = await fs.promises.readFile(resultFile);
      results.set(sourcePath, buf);
    }
  } catch (e: any) {
    console.warn('[ICON] Batch shell extraction error:', e?.message || e);
  } finally {
    await fs.promises.unlink(tmpPs).catch(() => {});
    await fs.promises.unlink(listFile).catch(() => {});
    await fs.promises.rm(outDir, { recursive: true, force: true }).catch(() => {});
  }
  return results;
}

/** Extrae el icono original en alta resolución (256x256) mediante IShellItemImageFactory sin badges de flecha de acceso directo */
async function extractShellItemIcon(itemPath: string): Promise<Buffer | null> {
  if (!itemPath) return null;
  const csharp = SHELL_ITEM_ICON_CSHARP_LINES.join('\n');
  const outputDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'cl-shellitem-'));
  const outputPath = path.join(outputDir, 'icon.png');

  const psScript = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
$request = [Console]::In.ReadToEnd() | ConvertFrom-Json
$code = @'
${csharp}
'@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
[void][ShellItemIconHelper]::SaveIcon($request.itemPath, $request.outputPath, 256)
`;

  try {
    await runWindowsPowerShell(psScript, { itemPath, outputPath }, 8000);
    if (fs.existsSync(outputPath)) return await fs.promises.readFile(outputPath);
  } catch (e: any) {
    console.warn('[ICON] extractShellItemIcon error:', e?.message || e);
  } finally {
    await fs.promises.rm(outputDir, { recursive: true, force: true });
  }
  return null;
}


function tryCompanionIcons(exePath: string): Buffer | null {
  try {
    const dir = path.dirname(exePath);
    const base = path.basename(exePath, path.extname(exePath));
    const candidates: string[] = [
      path.join(dir, `${base}.ico`),
      path.join(dir, `${base}.png`),
      path.join(dir, 'app.ico'),
      path.join(dir, 'icon.ico'),
      path.join(dir, 'resources', 'app.ico'),
      path.join(dir, 'resources', 'icon.ico'),
      path.join(dir, 'resources', 'app', 'icon.ico')
    ];

    if (base.toLowerCase().includes('code')) {
      candidates.push(path.join(dir, 'resources', 'app', 'resources', 'win32', 'code.ico'));
    }

    // Detectar carpetas de versión como en VS Code: dir/<hash>/resources/app/resources/win32/code.ico
    try {
      const entries = fs.readdirSync(dir);
      for (const entry of entries) {
        if (entry.length >= 8 && entry !== 'node_modules') {
          const subDir = path.join(dir, entry);
          const c1 = path.join(subDir, 'resources', 'app', 'resources', 'win32', 'code.ico');
          if (fs.existsSync(c1)) candidates.push(c1);
        }
      }
    } catch {}

    for (const cand of candidates) {
      // NUNCA usar default.ico (es el documento genérico de Electron)
      if (path.basename(cand).toLowerCase() === 'default.ico') continue;
      if (fs.existsSync(cand) && fs.statSync(cand).size > 100) {
        if (cand.endsWith('.png')) {
          const buf = fs.readFileSync(cand);
          if (!isGenericIcon(buf)) return buf;
        }
        const img = nativeImage.createFromPath(cand);
        if (img && !img.isEmpty()) {
          const buf = img.toPNG();
          if (buf.length > 500 && !isGenericIcon(buf) && !pngHasOpaqueBlackCorners(buf)) {
            return buf;
          }
        }
      }
    }
  } catch (e) {
    console.warn('[ICON] Companion icons error:', e);
  }
  return null;
}

function tryVisualElementsManifest(exePath: string): Buffer | null {
  try {
    const dir = path.dirname(exePath);
    const base = path.basename(exePath, path.extname(exePath));
    const manifestPath = path.join(dir, `${base}.VisualElementsManifest.xml`);
    if (fs.existsSync(manifestPath)) {
      const content = fs.readFileSync(manifestPath, 'utf-8');
      // Priorizar Square44x44Logo / Square70x70Logo (icono real) sobre Square150x150Logo (tile con márgenes enormes)
      const match = content.match(/\bSquare(?:44x44|70x70|150x150)Logo=["']([^"']+)["']/i);
      if (match && match[1]) {
        const logoPath = path.resolve(dir, match[1]);
        if (fs.existsSync(logoPath) && fs.statSync(logoPath).size > 100) {
          return fs.readFileSync(logoPath);
        }
      }
    }
  } catch (e) {
    console.warn('[ICON] VisualElementsManifest error:', e);
  }
  return null;
}

async function extractAndCacheIcon(
  resolvedPath: string,
  force: boolean = false,
  shortcutIcon?: string,
  uwpAumid?: string
): Promise<{ iconPath: string; reextracted: boolean }> {
  if (!resolvedPath || (!uwpAumid && !fs.existsSync(resolvedPath))) {
    return { iconPath: '', reextracted: false };
  }

  const hashKey = uwpAumid || resolvedPath;
  const hash = crypto.createHash('sha1').update(hashKey.toLowerCase()).digest('hex').slice(0, 24);
  const cachedIconPath = path.join(getIconCacheDir(), `${hash}.png`);

  if (!force && isIconCacheFresh(hashKey, resolvedPath, uwpAumid)) {
    return { iconPath: toLocalResourceUrl(cachedIconPath), reextracted: false };
  }

  let pngBuffer: Buffer | null = null;

  // 1. Si es una app UWP/Microsoft Store, extraer logo oficial directamente del paquete sin flechas de acceso
  if (uwpAumid) {
    pngBuffer = await extractUwpIcon(uwpAumid, extractShellItemIcon);
    if (pngBuffer && pngHasOpaqueBlackCorners(pngBuffer)) pngBuffer = null;
  }

  // 2. Icono explícito de acceso directo (.lnk) si existe y es válido
  if (!pngBuffer && shortcutIcon && fs.existsSync(shortcutIcon)) {
    try {
      if (shortcutIcon.endsWith('.png')) {
        pngBuffer = fs.readFileSync(shortcutIcon);
      } else {
        const img = nativeImage.createFromPath(shortcutIcon);
        if (img && !img.isEmpty()) {
          const buf = img.toPNG();
          if (!isGenericIcon(buf) && !pngHasOpaqueBlackCorners(buf)) pngBuffer = buf;
        }
      }
    } catch {
      // continuar
    }
  }

  // 3. Extracción nativa: usar extractShellItemIcon para alta resolución (256x256) sin badges;
  // si no está disponible, recurrir a getFileIcon de Electron
  if (!pngBuffer && fs.existsSync(resolvedPath)) {
    try {
      pngBuffer = await extractShellItemIcon(resolvedPath);
      if (pngBuffer && pngHasOpaqueBlackCorners(pngBuffer)) pngBuffer = null;
      if (!pngBuffer) {
        let icon = await app.getFileIcon(resolvedPath, { size: 'large' });
        if (!icon || icon.isEmpty()) {
          icon = await app.getFileIcon(resolvedPath, { size: 'normal' });
        }
        if (icon && !icon.isEmpty()) {
          const buf = icon.toPNG();
          if (!isGenericIcon(buf) && !pngHasOpaqueBlackCorners(buf)) {
            pngBuffer = buf;
          }
        }
      }
    } catch (e) {
      console.warn('[ICON] getFileIcon failed:', e);
    }
  }

  // 4. Iconos compañeros en la carpeta (.ico / .png / resources) (VS Code, Trae, Ollama, CyberManager, etc.)
  if (!pngBuffer && fs.existsSync(resolvedPath) && path.extname(resolvedPath).toLowerCase() === '.exe') {
    pngBuffer = tryCompanionIcons(resolvedPath);
  }

  // 5. Fallback con VisualElementsManifest.xml (Apps que solo tengan manifest y no icono embebido)
  if (!pngBuffer && fs.existsSync(resolvedPath)) {
    pngBuffer = tryVisualElementsManifest(resolvedPath);
  }

  // 6. Fallback con PowerShell System.Drawing.Icon ExtractAssociatedIcon
  if (!pngBuffer && fs.existsSync(resolvedPath)) {
    try {
      const escapedPath = resolvedPath.replace(/'/g, "''");
      const psScript = `Add-Type -AssemblyName System.Drawing; $icon=[System.Drawing.Icon]::ExtractAssociatedIcon('${escapedPath}'); if ($icon) { $bmp=$icon.ToBitmap(); $tmp=[System.IO.Path]::GetTempFileName()+'.png'; $bmp.Save($tmp,[System.Drawing.Imaging.ImageFormat]::Png); Write-Output $tmp; $icon.Dispose(); $bmp.Dispose() }`;
      const tmpPs = path.join(os.tmpdir(), `cl-icon-${Date.now()}-${Math.random().toString(36).slice(2)}.ps1`);
      await fs.promises.writeFile(tmpPs, psScript, 'utf-8');
      const psOutput = (await runPowerShellFile(tmpPs, 8000)).trim();
      await fs.promises.unlink(tmpPs).catch(() => {});
      if (psOutput && fs.existsSync(psOutput)) {
        const buf = await fs.promises.readFile(psOutput);
        await fs.promises.unlink(psOutput).catch(() => {});
        if (buf.length > 100 && !isGenericIcon(buf) && !pngHasOpaqueBlackCorners(buf)) {
          pngBuffer = buf;
        }
      }
    } catch (psErr: any) {
      console.warn('[ICON] PowerShell fallback failed:', psErr?.message || psErr);
    }
  }

  if (pngBuffer && pngBuffer.length > 100) {
    const iconPath = await persistIconPng(hashKey, pngBuffer);
    return { iconPath, reextracted: true };
  }

  if (fs.existsSync(cachedIconPath) && fs.statSync(cachedIconPath).size > 100) {
    return { iconPath: toLocalResourceUrl(cachedIconPath), reextracted: false };
  }

  return { iconPath: '', reextracted: false };
}

async function resolveFullFileInfo(filePath: string) {
  try {
    const { normalized, resolvedPath, resolvedName, ext, shortcutIcon, uwpAumid } = await resolvePathAndTarget(filePath);
    const { iconPath } = await extractAndCacheIcon(resolvedPath, false, shortcutIcon, uwpAumid);
    let isDirectory = false;
    try {
      isDirectory = fs.statSync(resolvedPath).isDirectory();
    } catch {
      // An unresolved UWP target has no filesystem entry; it is not a folder drop.
    }
    // A folder has no extension to strip. Keeping the basename intact avoids
    // truncating a directory such as "v1.2" to "v1".
    const name = isDirectory ? path.basename(resolvedPath) || resolvedName : resolvedName;

    return {
      name,
      path: uwpAumid || resolvedPath,
      ext,
      exists: !!uwpAumid || fs.existsSync(resolvedPath),
      iconPath,
      isDirectory,
      debug: { normalized, resolvedPath, uwpAumid, ext, iconCached: !!iconPath },
    };
  } catch (err) {
    console.error('Error resolveFullFileInfo:', err);
    return null;
  }
}

// =====================================
// SYSTEM FILES INDEXER (EVERYTHING/WOX STYLE)
// =====================================
interface IndexerSettingsRecord {
  enabled: boolean;
  maxDepth: number;
  paths: string[];
  includeHiddenFolders: boolean;
  indexHiddenContent: boolean;
  _migrateDotfolders2026?: boolean;
}

let systemIndexStatus: 'ONLINE' | 'OFFLINE' | 'INDEXING' = 'OFFLINE';
let systemIndexBuildGeneration = 0;
let systemIndexTotalFiles = 0;
let systemSearchService: SystemSearchService | null = null;

const getSettingsFilePath = () => path.join(app.getPath('userData'), 'indexer_settings.json');

/** Validate renderer-supplied indexer settings; returns null when the shape is unusable. */
function normalizeIndexerSettingsInput(input: unknown, previous?: IndexerSettingsRecord): IndexerSettingsRecord | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  if (typeof raw.enabled !== 'boolean') return null;
  const depth = typeof raw.maxDepth === 'number' && Number.isFinite(raw.maxDepth) ? Math.floor(raw.maxDepth) : 2;
  const paths = Array.isArray(raw.paths)
    ? [...new Set(raw.paths
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= 1024)
        .map(value => path.normalize(value.trim()))
        .filter(value => path.isAbsolute(value)))]
    : [];
  return {
    enabled: raw.enabled,
    maxDepth: Math.max(0, Math.min(8, depth)),
    paths: paths.slice(0, 64),
    includeHiddenFolders: typeof raw.includeHiddenFolders === 'boolean'
      ? raw.includeHiddenFolders : previous?.includeHiddenFolders ?? false,
    indexHiddenContent: typeof raw.indexHiddenContent === 'boolean'
      ? raw.indexHiddenContent : previous?.indexHiddenContent ?? false,
    ...(typeof raw._migrateDotfolders2026 === 'boolean'
      ? { _migrateDotfolders2026: raw._migrateDotfolders2026 }
      : previous?._migrateDotfolders2026 !== undefined ? { _migrateDotfolders2026: previous._migrateDotfolders2026 } : {}),
  };
}

/** Reads indexer_settings.json for embedding into backups and exports (null if missing/invalid). */
function readIndexerSettingsForBackup(): Record<string, unknown> | null {
  try {
    const file = getSettingsFilePath();
    if (!fs.existsSync(file)) return null;
    const parsed = parseValidBackupJson(fs.readFileSync(file, 'utf-8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Default crawl roots — Start Menu shortcuts are the Wox/Everything-style app surface. */
function getDefaultIndexerPaths(): string[] {
  const programData = process.env.ProgramData || 'C:\\ProgramData';
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const candidates = [
    path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    path.join(programData, 'Microsoft', 'Windows', 'Start Menu'),
    path.join(appData, 'Microsoft', 'Windows', 'Start Menu'),
    os.homedir(),
    path.join(os.homedir(), 'Desktop'),
    path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop'),
    path.join(localAppData, 'Programs'),
    path.join(os.homedir(), 'Downloads'),
    path.join(os.homedir(), 'Documents'),
  ];
  return candidates.filter((p, i, arr) => arr.indexOf(p) === i && fs.existsSync(p));
}

function isStartMenuPath(p: string): boolean {
  return /start menu/i.test(p);
}

function ensureStartMenuPaths(paths: string[]): string[] {
  const defaults = getDefaultIndexerPaths().filter(isStartMenuPath);
  const lower = new Set(paths.map(p => p.toLowerCase()));
  const merged = [...paths];
  for (const required of defaults) {
    if (!lower.has(required.toLowerCase())) {
      merged.push(required);
      lower.add(required.toLowerCase());
    }
  }
  return merged;
}

/** Ensure user home is indexed (shallow) so ~\.codex / ~\.cursor etc. are discoverable. */
function ensureCoveragePaths(paths: string[]): string[] {
  let merged = ensureStartMenuPaths(paths);
  const home = os.homedir();
  if (home && fs.existsSync(home)) {
    const lower = new Set(merged.map(p => p.toLowerCase()));
    if (!lower.has(home.toLowerCase())) {
      merged = [home, ...merged];
    }
  }
  return merged;
}

function loadIndexerSettings(): IndexerSettingsRecord {
  const defaults = createDefaultIndexerSettings(getDefaultIndexerPaths());

  try {
    const filePath = getSettingsFilePath();
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(data);
      const parsedRecord = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      const base = normalizeIndexerSettingsInput({ ...defaults, ...parsedRecord }, defaults) ?? defaults;
      const merged: IndexerSettingsRecord = {
        ...defaults,
        ...base,
        paths: base.paths.length > 0
          ? ensureCoveragePaths(base.paths)
          : defaults.paths,
      };
      let needsSave = JSON.stringify((parsedRecord as any).paths || []) !== JSON.stringify(merged.paths);
      // One-time: enable dotfolders so ~\.codex and similar match Everything-style discovery
      if (!(parsedRecord as any)._migrateDotfolders2026) {
        merged.includeHiddenFolders = true;
        merged._migrateDotfolders2026 = true;
        needsSave = true;
      }
      if (needsSave) {
        try { saveIndexerSettings(merged); } catch { /* ignore */ }
      }
      return merged;
    }
  } catch (err) {
    console.error('[INDEXER] Error loading indexer settings:', err);
  }

  return defaults;
}

function saveIndexerSettings(settings: IndexerSettingsRecord): boolean {
  try {
    const filePath = getSettingsFilePath();
    writeFileAtomicSync(filePath, JSON.stringify(settings, null, 2));
    console.log('[INDEXER] Settings saved successfully.');
    return true;
  } catch (err) {
    console.error('[INDEXER] Error saving indexer settings:', err);
    return false;
  }
}

async function buildSystemIndex() {
  const generation = ++systemIndexBuildGeneration;
  const isCancelled = () => generation !== systemIndexBuildGeneration;
  try {
    const settings = loadIndexerSettings();
    if (!settings.enabled) {
      console.log('[INDEXER] Indexador global deshabilitado por el usuario.');
      if (isCancelled()) return;
      systemIndexStatus = 'OFFLINE';
      if (systemSearchService) await systemSearchService.build(settings, isCancelled);
      if (isCancelled()) return;
      systemIndexTotalFiles = 0;
      return;
    }

    console.log('[INDEXER] Iniciando indexación de sistema en segundo plano...');
    if (isCancelled()) return;
    systemIndexStatus = 'INDEXING';
    const start = Date.now();
    if (!systemSearchService) {
      systemIndexStatus = 'OFFLINE';
      console.error('[INDEXER] Search service is not available.');
      return;
    }
    const result = await systemSearchService.build(settings, isCancelled);
    if (generation !== systemIndexBuildGeneration || result.cancelled) return;
    systemIndexTotalFiles = result.totalFiles;
    systemIndexStatus = 'ONLINE';
    console.log(`[INDEXER] Indexación terminada en ${Date.now() - start}ms. Total items: ${systemIndexTotalFiles}${result.fallback ? ' (in-process fallback)' : ''}`);
  } catch (err) {
    if (generation === systemIndexBuildGeneration) {
      systemIndexStatus = 'OFFLINE';
      console.error('[INDEXER] Error building system index:', err);
    }
  }
}

// =====================================
// IPC HANDLERS
// =====================================
function finishSuccessfulLaunch(keepWindowOpen?: boolean): LaunchResult {
  if (mainWindow && !mainWindow.isDestroyed() && shouldHideLauncherAfterLaunch(mainWindow.isAlwaysOnTop(), !!keepWindowOpen)) {
    windowVisibilityState = 'hidden-intentional';
    hideMainWindow();
  }
  return {
    success: true,
    windowHidden: !mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible(),
    pinned: Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isAlwaysOnTop()),
  };
}

const packagedAppInfoCache = new Map<string, PackagedAppInfo | null>();
const packagedAppInfoPending = new Map<string, Promise<PackagedAppInfo | null>>();

async function getPackagedAppInfo(aumid: string): Promise<PackagedAppInfo | null> {
  if (packagedAppInfoCache.has(aumid)) return packagedAppInfoCache.get(aumid) ?? null;
  const pending = packagedAppInfoPending.get(aumid);
  if (pending) return pending;
  const request = resolvePackagedAppInfos([aumid])
    .then((map) => {
      const info = map[aumid] ?? null;
      packagedAppInfoCache.set(aumid, info);
      return info;
    })
    .catch(() => null)
    .finally(() => {
      packagedAppInfoPending.delete(aumid);
    });
  packagedAppInfoPending.set(aumid, request);
  return request;
}

async function resolveAdminLaunchSupport(targets: unknown): Promise<Record<string, boolean>> {
  if (process.platform !== 'win32' || !Array.isArray(targets)) return {};
  const list = [...new Set(targets
    .filter((target): target is string => typeof target === 'string' && target.trim().length > 0 && target.length <= 4096)
    .map((target) => target.trim()))].slice(0, 256);
  const support: Record<string, boolean> = {};
  const packagedTargets: string[] = [];
  for (const target of list) {
    if (hasAdminLaunchExtension(target)) {
      support[target] = true;
    } else if (isPackagedAppTarget(target)) {
      if (packagedAppInfoCache.has(target)) {
        const info = packagedAppInfoCache.get(target);
        support[target] = !!info && info.fullTrust && info.allowElevation && !!info.executablePath;
      } else {
        packagedTargets.push(target);
      }
    } else {
      support[target] = false;
    }
  }
  if (packagedTargets.length > 0) {
    const resolved = await resolvePackagedAppInfos(packagedTargets).catch(() => ({} as Record<string, PackagedAppInfo>));
    for (const target of packagedTargets) {
      const info = resolved[target] ?? null;
      packagedAppInfoCache.set(target, info);
      support[target] = !!info && info.fullTrust && info.allowElevation && !!info.executablePath;
    }
  }
  return support;
}

function runElevatedStartProcess(targetPath: string, isPowerShellScript = false): Promise<Error | null> {
  const startCommand = isPowerShellScript
    ? 'Start-Process -FilePath $env:CYBERLAUNCH_PSHOST -ArgumentList @("-NoLogo","-NoProfile","-ExecutionPolicy","Bypass","-File", ([string][char]34 + $env:CYBERLAUNCH_TARGET + [string][char]34)) -Verb RunAs'
    : 'Start-Process -FilePath $env:CYBERLAUNCH_TARGET -Verb RunAs';
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CYBERLAUNCH_TARGET: targetPath,
    ...(isPowerShellScript ? { CYBERLAUNCH_PSHOST: windowsPowerShellPath() } : {}),
  };
  return new Promise<Error | null>(resolve => {
    execFile(
      windowsPowerShellPath(),
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', startCommand],
      { windowsHide: true, env },
      err => resolve(err),
    );
  });
}

async function launchAppInternal(appPath: string, isAdmin?: boolean, keepWindowOpen?: boolean): Promise<LaunchResult> {
  if (typeof appPath !== 'string' || !appPath.trim()) {
    return { success: false, error: nativeText('native_error_path_missing'), messageKey: 'native_error_path_missing', code: 'not-found' };
  }
  if (appPath.length > 4096 || appPath.includes('\0')) {
    return { success: false, error: nativeText('native_error_path_missing'), messageKey: 'native_error_path_missing', code: 'not-found' };
  }

  try {
    const trimmedPath = normalizeAppTarget(appPath);
    const adminRequested = !!isAdmin && process.platform === 'win32';
    const withAdminFlag = (result: LaunchResult): LaunchResult => (
      adminRequested ? { ...result, adminUnsupported: true } : result
    );
    const isUriProtocol = isUriAppTarget(trimmedPath);
    if (isUriProtocol) {
      console.log(`[LAUNCH] Abriendo esquema URI externo: ${trimmedPath}`);
      await shell.openExternal(trimmedPath);
      return withAdminFlag(finishSuccessfulLaunch(keepWindowOpen));
    }

    const isUwp = trimmedPath.includes('!') && trimmedPath.includes('_');
    if (isUwp) {
      if (adminRequested) {
        const info = await getPackagedAppInfo(trimmedPath);
        if (info?.fullTrust && info.allowElevation && info.executablePath) {
          console.log(`[LAUNCH] Intentando lanzar app empaquetada como administrador: ${info.executablePath}`);
          elevatedLaunches++;
          resetHotspotGesture();
          try {
            const launchError = await runElevatedStartProcess(info.executablePath, false);
            if (launchError) {
              console.error('[LAUNCH] Error al ejecutar app empaquetada como administrador:', launchError);
              return { success: false, error: launchError.message, code: 'launch-failed' };
            }
            return finishSuccessfulLaunch(keepWindowOpen);
          } finally {
            elevatedLaunches--;
            resetHotspotGesture();
          }
        }
      }
      const helperPath = resolveStoreAppLauncher(app.isPackaged, process.resourcesPath, app.getAppPath(), __dirname, getTrayLanguage());
      try {
        const processId = await activateStoreApp(trimmedPath, helperPath, getTrayLanguage());
        console.log(`[LAUNCH] Microsoft Store app activated: ${trimmedPath} (PID ${processId})`);
        return withAdminFlag(finishSuccessfulLaunch(keepWindowOpen));
      } catch (uwpErr: any) {
        const uwpMessage = String(uwpErr?.message || uwpErr);
        // Paquete desinstalado o renombrado: el usuario decide desde el modal de recuperación.
        if (/0x80073CF1|0x80073CF3|0x80070002|no se encontr[oó] el paquete|package.*not found/i.test(uwpMessage)) {
          return { success: false, error: uwpMessage, code: 'uwp-not-found' };
        }
        throw uwpErr;
      }
    }

    const targetPath = resolveAppFileTarget(trimmedPath);
    if (!targetPath) {
      return { success: false, error: nativeText('native_error_path_not_found', { path: trimmedPath }), messageKey: 'native_error_path_not_found', messageParams: { path: trimmedPath }, code: 'not-found' };
    }

    // A .lnk can exist while its destination has been moved or removed.
    // Check absolute/path-like destinations so Windows does not report a broken link as a successful launch.
    if (path.extname(targetPath).toLowerCase() === '.lnk') {
      const shortcut = shell.readShortcutLink(targetPath);
      const shortcutTarget = shortcut.target?.trim();
      const targetIsUri = !!shortcutTarget && /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(shortcutTarget) && !/^[a-zA-Z]:[\\/]/.test(shortcutTarget);
      const targetIsUwp = !!shortcutTarget && shortcutTarget.includes('!') && shortcutTarget.includes('_');
      const targetLooksLikePath = !!shortcutTarget && (path.isAbsolute(shortcutTarget) || /[\\/]/.test(shortcutTarget));
      if (shortcutTarget && !targetIsUri && !targetIsUwp && targetLooksLikePath) {
        const resolvedShortcutTarget = path.isAbsolute(shortcutTarget)
          ? path.normalize(shortcutTarget)
          : path.resolve(shortcut.cwd || path.dirname(targetPath), shortcutTarget);
        if (!fs.existsSync(resolvedShortcutTarget)) {
          return { success: false, error: nativeText('native_error_path_not_found', { path: resolvedShortcutTarget }), messageKey: 'native_error_path_not_found', messageParams: { path: resolvedShortcutTarget }, code: 'not-found' };
        }
      }
    }

    const isDirectory = fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory();
    if (adminRequested && !isDirectory && hasAdminLaunchExtension(targetPath)) {
      console.log(`[LAUNCH] Intentando lanzar como administrador: ${targetPath}`);
      elevatedLaunches++;
      resetHotspotGesture();
      try {
        // Pass the path through the environment so PowerShell never parses
        // quotes, backticks or $variables from the target path.
        const isPowerShellScript = path.extname(targetPath).toLowerCase() === '.ps1';
        const launchError = await runElevatedStartProcess(targetPath, isPowerShellScript);
        if (launchError) {
          console.error('[LAUNCH] Error al ejecutar como administrador:', launchError);
          return { success: false, error: launchError.message, code: 'launch-failed' };
        }
        return finishSuccessfulLaunch(keepWindowOpen);
      } finally {
        elevatedLaunches--;
        resetHotspotGesture();
      }
    }

    const errorMessage = await shell.openPath(targetPath);
    if (errorMessage) {
      const extension = path.extname(targetPath).toLowerCase();
      if (extension === '.exe' || extension === '.com') {
        const child = spawn(targetPath, [], { detached: true, stdio: 'ignore', windowsHide: true });
        const spawnError = await new Promise<Error | null>((resolve) => {
          child.once('spawn', () => resolve(null));
          child.once('error', resolve);
        });
        if (spawnError) {
          return { success: false, error: `${errorMessage} (${spawnError.message})`, code: 'launch-failed' };
        }
        child.unref();
      } else {
        return { success: false, error: errorMessage, code: 'launch-failed' };
      }
    }
    return withAdminFlag(finishSuccessfulLaunch(keepWindowOpen));
  } catch (err: any) {
    return { success: false, error: err.message || nativeText('native_error_launch_unknown'), code: 'launch-failed' };
  }
}

function setupIpcHandlers() {
  // Every renderer-invoked handler below belongs to the main window. Auxiliary
  // windows use their own preloads/channels; rejecting other senders is the
  // defense-in-depth barrier against a compromised secondary renderer.
  const handleMain = (channel: string, listener: (event: Electron.IpcMainInvokeEvent, ...args: any[]) => any) => {
    ipcMain.handle(channel, (event, ...args) => {
      requireMainWindowSender(event);
      return listener(event, ...args);
    });
  };

  handleMain('cyberbot-avatar-context-menu', event => {
    const window = mainWindow;
    if (!window || window.isDestroyed() || !window.isVisible() || event.sender !== window.webContents) return false;
    return new Promise<boolean>(resolve => {
      Menu.buildFromTemplate([{
        label: nativeText('native_hide_cyberbot'),
        click: () => resolve(true),
      }]).popup({ window, callback: () => resolve(false) });
    });
  });
  ipcMain.on('desktop-cyberbot:set-catalog', (event, catalog: DesktopCyberBotCatalog) => {
    if (event.sender !== mainWindow?.webContents || !catalog || !Array.isArray(catalog.apps)) return;
      const language = resolveLanguage(catalog.language);
      const surfaceTheme = normalizeSurfaceTheme(catalog.surfaceTheme);
      desktopCyberBotCatalog = { ...catalog, language, surfaceTheme };
      refreshNativeLanguage(language);
      desktopCyberBot?.refreshCatalog();
      refreshDesktopToastSurfaceTheme(surfaceTheme);
  });
  ipcMain.on('desktop-cyberbot:set-preload', (event, enabled: boolean) => {
    if (event.sender !== mainWindow?.webContents || typeof enabled !== 'boolean') return;
    cyberBotPreloadEnabled = enabled;
    desktopCyberBot?.setPreloadEnabled(floatingCyberBotEnabled && enabled);
  });
  const createBotSearchSession = (source: 'integrated-cyberbot' | 'desktop-cyberbot') => new CyberBotSearchSession({
    search: (query, options, isCurrent) => searchSystemFiles(query, options, isCurrent),
    indexState: () => !loadIndexerSettings().enabled ? 'disabled'
      : systemIndexStatus === 'ONLINE' ? 'ready' : systemIndexStatus === 'INDEXING' ? 'indexing' : 'offline',
    open: async item => {
      const result = await launchAppInternal(item.path, false, true);
      if (result.success && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app-launched-via-hotkey', {
          ...result, name: item.name, path: item.path, icon: item.icon, type: item.type, source,
        });
      }
      return result;
    },
  });
  const showAllBotResults = (query: unknown) => {
    const normalized = normalizeSystemSearchQuery(query);
    if (!normalized || !mainWindow || mainWindow.isDestroyed()) return;
    const displayQuery = (query as string).trim().slice(0, MAX_SYSTEM_SEARCH_QUERY_LENGTH);
    // Show first: the launcher's normal on-show reset must precede the handoff.
    showMainWindow(undefined, undefined, () => mainWindow?.webContents.send('cyberbot-show-system-results', displayQuery));
  };
  const integratedBotSearch = createBotSearchSession('integrated-cyberbot');
  handleMain('cyberbot-search', (_event, query: unknown, locale?: string) => integratedBotSearch.search(query, locale));
  handleMain('cyberbot-open-result', (_event, target: unknown) => integratedBotSearch.open(target));
  handleMain('cyberbot-show-all-results', (_event, query: unknown) => showAllBotResults(query));
  mainWindow?.on('hide', () => integratedBotSearch.cancel());
  mainWindow?.on('closed', () => integratedBotSearch.cancel());

  desktopCyberBot = createDesktopCyberBotWindow({
    search: createBotSearchSession('desktop-cyberbot'),
    showAllResults: showAllBotResults,
    devServerUrl: VITE_DEV_SERVER_URL,
    rendererDirectory: path.join(__dirname, '../dist'),
    preloadPath: path.join(__dirname, VITE_DEV_SERVER_URL ? '../public/cyberbot-desktop-preload.cjs' : '../dist/cyberbot-desktop-preload.cjs'),
    getCatalog: getDesktopCyberBotCatalog,
    loadPosition: loadDesktopCyberBotPosition,
    initialRequested: loadDesktopCyberBotRequested(),
    onRequestedChange: saveDesktopCyberBotRequested,
    savePosition: position => {
      try {
        writeFileAtomicSync(DESKTOP_CYBERBOT_POSITION_FILE, JSON.stringify(position));
      } catch (error) {
        console.error('[CYBERBOT] Could not save the desktop position:', error);
      }
    },
    onLayoutChanged: refreshDesktopToastForFloatingBot,
    launch: async shortcut => {
      const result = await launchAppInternal(shortcut.path, shortcut.isAdmin, true);
      if (result.success && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app-launched-via-hotkey', {
          ...result,
          id: shortcut.id,
          name: shortcut.name,
          path: shortcut.path,
          icon: shortcut.iconPath,
          isAdmin: shortcut.isAdmin,
          adminUnsupported: result.adminUnsupported,
          source: 'desktop-cyberbot',
        });
      }
      return result;
    },
  });
  // Capture-only hook (SUITE-CAPTURES): the tray menu opens on a tray
  // right-click and the desktop companion on its global hotkey, neither of
  // which Playwright can drive from outside the app. Under an explicit env
  // flag this exposes the same show paths so website captures are real app
  // pixels instead of a staged mock.
  if (process.env.CYBERLAUNCHER_SHOTS_HOOK === '1') {
    (globalThis as unknown as {
      __cyberLauncherShots?: {
        showTrayMenu: () => void;
        revealTrayMenu: () => void;
        hideTrayMenu: () => void;
        openCompanionSearch: () => void;
        toggleCompanion: () => void;
        hideLauncher: () => void;
        showLauncher: () => void;
      };
    }).__cyberLauncherShots = {
      showTrayMenu: () => { showCustomTrayMenu(undefined); },
      revealTrayMenu: () => { revealTrayMenuWin(); },
      hideTrayMenu: () => { hideCustomTrayMenu(); },
      openCompanionSearch: () => { desktopCyberBot?.openSearch(); },
      toggleCompanion: () => { desktopCyberBot?.toggle(); },
      // The desktop companion only presents while the launcher is hidden, so
      // captures hide and restore the main window around it.
      hideLauncher: () => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide(); },
      showLauncher: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    };
  }
  if (!systemSearchService) {
    systemSearchService = new SystemSearchService({
      onWorkerLost: () => {
        systemIndexStatus = 'OFFLINE';
        void buildSystemIndex().catch(err => console.error('[INDEXER] Error rebuilding after worker loss:', err));
      },
    });
  }

  // --- Obtener configuraciones del indexador global ---
  handleMain('get-indexer-settings', async () => {
    return loadIndexerSettings();
  });

  // --- Guardar configuraciones del indexador global ---
  handleMain('save-indexer-settings', async (_event, settings: unknown) => {
    const incoming = settings && typeof settings === 'object' && !Array.isArray(settings)
      ? settings as Record<string, unknown> : null;
    if (!incoming) return false;
    // Preservar flag de migración para no reactivar dotfolders si el usuario los apagó
    let migrateFlag = typeof incoming._migrateDotfolders2026 === 'boolean' ? incoming._migrateDotfolders2026 : undefined;
    if (migrateFlag === undefined) {
      try {
        const raw = fs.readFileSync(getSettingsFilePath(), 'utf8');
        migrateFlag = !!JSON.parse(raw)._migrateDotfolders2026;
      } catch {
        migrateFlag = true;
      }
    }
    const safeSettings = normalizeIndexerSettingsInput(incoming, loadIndexerSettings());
    if (!safeSettings) return false;
    const saved = saveIndexerSettings({ ...safeSettings, _migrateDotfolders2026: migrateFlag });
    if (saved) {
      void buildSystemIndex().catch(err => console.error('[INDEXER] Error building index after save:', err));
    }
    return saved;
  });

  // --- Obtener estadísticas en vivo del indexador global ---
  handleMain('get-indexer-stats', async () => {
    return {
      status: systemIndexStatus,
      totalFiles: systemIndexTotalFiles
    };
  });

  // --- Seleccionar carpeta nativa de Windows para indexación ---
  handleMain('select-indexer-folder', async () => {
    if (!mainWindow) return null;
    isDialogOpen = true;

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: nativeText('native_select_folder_to_index')
    });
    isDialogOpen = false;
    showMainWindow();
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  // --- Obtener unidades lógicas del sistema ---
  handleMain('get-system-drives', async () => {
    const drives: string[] = [];
    for (let i = 65; i <= 90; i++) { // 'A' to 'Z'
      const char = String.fromCharCode(i);
      const drivePath = `${char}:\\`;
      try {
        if (fs.existsSync(drivePath)) {
          drives.push(drivePath);
        }
      } catch (e) {
        // Ignorar unidades no disponibles o protegidas
      }
    }
    return drives;
  });

  const systemFileIconCache = new Map<string, string>();
  const systemFileIconMisses = new Set<string>();
  const MAX_ICON_CACHE_ENTRIES = 1000;
  const cacheSystemFileIcon = (key: string, value: string) => {
    systemFileIconMisses.delete(key);
    if (systemFileIconCache.size >= MAX_ICON_CACHE_ENTRIES) {
      const oldest = systemFileIconCache.keys().next().value;
      if (oldest !== undefined) systemFileIconCache.delete(oldest);
    }
    systemFileIconCache.set(key, value);
  };
  const cacheSystemFileIconMiss = (key: string) => {
    if (systemFileIconMisses.size >= MAX_ICON_CACHE_ENTRIES) {
      const oldest = systemFileIconMisses.values().next().value;
      if (oldest !== undefined) systemFileIconMisses.delete(oldest);
    }
    systemFileIconMisses.add(key);
  };
  let systemSearchGeneration = 0;

  // Each consumer supplies its own cancellation lifetime; all reuse the same index and icons.
  async function searchSystemFiles(query: unknown, options: unknown, isCurrent: () => boolean): Promise<SystemSearchResponse> {
    const normalizedQuery = normalizeSystemSearchQuery(query);
    if (!normalizedQuery || !systemSearchService) {
      return emptySystemSearchResponse();
    }
    const searchOptions = normalizeSystemSearchOptions(options);
    const page = await systemSearchService.search(normalizedQuery, searchOptions);
    if (!isCurrent()) return emptySystemSearchResponse();
    const topMatches = page.results;
    const shortQuery = normalizedQuery.length <= 1;

    // Iconos: nunca confiar en getFileIcon(.lnk) (suelen ser blancos genéricos).
    // Preferir target del acceso; .ico custom; fallback ExtractAssociatedIcon.
    const resolveLnkIconCandidates = (lnkPath: string): string[] => {
      const candidates: string[] = [];
      const push = (p?: string) => {
        if (!p) return;
        const cleaned = p.trim().replace(/^"(.*)"$/, '$1');
        if (!cleaned || candidates.includes(cleaned)) return;
        candidates.push(cleaned);
      };
      try {
        const shortcut = shell.readShortcutLink(lnkPath);
        // Solo .ico custom: icon en DLL/EXE con índice no se puede elegir con getFileIcon
        if (shortcut.icon) {
          const iconPath = shortcut.icon.trim().replace(/^"(.*)"$/, '$1');
          if (path.extname(iconPath).toLowerCase() === '.ico') push(iconPath);
        }
        push(shortcut.target);
      } catch { /* ignore */ }
      push(lnkPath);
      return candidates;
    };

    const nativeIconDataUrl = async (filePath: string): Promise<string> => {
      try {
        if (!fs.existsSync(filePath)) return '';
        const fileIcon = await app.getFileIcon(filePath, { size: 'normal' });
        if (!fileIcon || fileIcon.isEmpty()) return '';
        const png = fileIcon.toPNG();
        // Stubs blancos de .lnk suelen ser muy pequeños
        if (png.length < 600) return '';
        return fileIcon.toDataURL();
      } catch {
        return '';
      }
    };

    const psAssociatedIconDataUrl = async (filePath: string): Promise<string> => {
      let tmpPs = '';
      let tmpPng = '';
      try {
        if (!fs.existsSync(filePath)) return '';
        const escaped = filePath.replace(/'/g, "''");
        tmpPng = path.join(os.tmpdir(), `cl-search-icon-${Date.now()}-${Math.random().toString(36).slice(2)}.png`);
        tmpPs = path.join(os.tmpdir(), `cl-search-icon-${Date.now()}-${Math.random().toString(36).slice(2)}.ps1`);
        const script = [
          'Add-Type -AssemblyName System.Drawing',
          `$icon = [System.Drawing.Icon]::ExtractAssociatedIcon('${escaped}')`,
          'if (-not $icon) { exit 1 }',
          '$bmp = $icon.ToBitmap()',
          `$bmp.Save('${tmpPng.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png)`,
          '$icon.Dispose(); $bmp.Dispose()',
        ].join('\r\n');
        fs.writeFileSync(tmpPs, script, 'utf-8');
        await runPowerShellFile(tmpPs, 5000);
        if (!fs.existsSync(tmpPng)) return '';
        const buf = fs.readFileSync(tmpPng);
        if (buf.length < 600) return '';
        return `data:image/png;base64,${buf.toString('base64')}`;
      } catch {
        return '';
      } finally {
        if (tmpPs) fs.unlink(tmpPs, () => {});
        if (tmpPng) fs.unlink(tmpPng, () => {});
      }
    };

    const resolveIcon = async (item: IndexedSystemFile): Promise<string> => {
      if (item.type === 'folder') return '';
      const cached = systemFileIconCache.get(item.path);
      if (cached) return cached;
      if (systemFileIconMisses.has(item.path)) return '';

      const candidates = item.ext === '.lnk'
        ? resolveLnkIconCandidates(item.path)
        : [item.path];

      for (const candidate of candidates) {
        // Evitar getFileIcon sobre el .lnk (icono blanco genérico)
        if (path.extname(candidate).toLowerCase() === '.lnk') continue;
        const data = await nativeIconDataUrl(candidate);
        if (data) {
          cacheSystemFileIcon(item.path, data);
          return data;
        }
      }

      // Solo para accesos (y no en queries de 1 letra, para no spawnear PowerShell en masa)
      if (item.ext === '.lnk' && !shortQuery) {
        for (const candidate of candidates) {
          const data = await psAssociatedIconDataUrl(candidate);
          if (data) {
            cacheSystemFileIcon(item.path, data);
            return data;
          }
        }
      }

      // A short query skips the PowerShell fallback, so do not remember that
      // miss: a later full query must still be allowed to extract the icon.
      if (!(item.ext === '.lnk' && shortQuery)) cacheSystemFileIconMiss(item.path);
      return '';
    };

    const results: SystemSearchResponse['results'] = [];
    const ICON_BATCH = 6;
    for (let i = 0; i < topMatches.length; i += ICON_BATCH) {
      if (!isCurrent()) return emptySystemSearchResponse();
      const batch = topMatches.slice(i, i + ICON_BATCH);
      const withIcons = await Promise.all(batch.map(async (item) => ({
        ...item,
        icon: await resolveIcon(item),
      })));
      results.push(...withIcons);
      // Ceder el event loop entre lotes para no congelar la UI
      await new Promise<void>(resolve => setImmediate(resolve));
    }

    return isCurrent() ? { ...page, results } : emptySystemSearchResponse();
  }

  // An empty query cancels only the launcher's own in-flight search/icon work.
  handleMain('search-system-files', (_event, query: unknown, options?: unknown) => {
    const gen = ++systemSearchGeneration;
    return searchSystemFiles(query, options, () => gen === systemSearchGeneration);
  });

  // --- Seleccionar archivo desde el explorador de Windows ---
  // Devuelve path/nombre al cerrar el diálogo; el ícono se resuelve aparte en el renderer
  // para poder mostrar un loader sin bloquear durante el cuadro de diálogo.
  handleMain('select-file', async (_event, options?: { filters?: Electron.FileFilter[] }) => {
    if (!mainWindow) return null;
    isDialogOpen = true;

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: options?.filters || [
        { name: nativeText('native_all_files'), extensions: ['*'] },
        { name: nativeText('native_executables'), extensions: ['exe', 'lnk', 'bat', 'cmd', 'ps1'] },
      ],
    });
    isDialogOpen = false;
    showMainWindow();
    if (result.canceled || result.filePaths.length === 0) return null;

    const selectedPath = result.filePaths[0];
    const base = path.basename(selectedPath);
    const name = path.extname(base) ? base.replace(/\.[^/.]+$/, '') : base;
    return { name, path: selectedPath, iconPath: '' };
  });

  // --- Seleccionar carpeta desde el explorador de Windows ---
  handleMain('select-folder', async () => {
    if (!mainWindow) return null;
    isDialogOpen = true;

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: nativeText('native_select_folder'),
    });
    isDialogOpen = false;
    showMainWindow();
    if (result.canceled || result.filePaths.length === 0) return null;

    const selectedPath = result.filePaths[0];
    const name = path.basename(selectedPath);
    return { name, path: selectedPath, iconPath: '' };
  });

  // --- Locate a moved app, file, shortcut, or folder ---
  handleMain('locate-app-path', async (_event, previousPath?: string) => {
    if (!mainWindow) return null;
    isDialogOpen = true;

    try {
      const previousDirectory = previousPath ? path.dirname(previousPath) : '';
      // Windows no permite combinar selección de archivos y carpetas en un mismo
      // diálogo: se elige el tipo según el destino guardado (con extensión = archivo).
      const isFileTarget = !!previousPath && path.extname(previousPath) !== '';
      const result = await dialog.showOpenDialog(mainWindow, {
        properties: isFileTarget ? ['openFile'] : ['openDirectory'],
        title: nativeText('native_find_the_app_or_shortcut_in_its_new_location'),
        ...(previousDirectory && fs.existsSync(previousDirectory) ? { defaultPath: previousDirectory } : {}),
        filters: [
          { name: nativeText('native_all_files_variant'), extensions: ['*'] },
        ],
      });
      if (result.canceled || result.filePaths.length === 0) return null;
      return result.filePaths[0];
    } finally {
      isDialogOpen = false;
      showMainWindow();
    }
  });

  // --- Seleccionar imagen desde el explorador de Windows ---
  handleMain('select-image', async () => {
    if (!mainWindow) return null;
    isDialogOpen = true;

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: nativeText('native_images'), extensions: ['jpg', 'png', 'gif', 'webp', 'ico'] },
      ],
    });
    isDialogOpen = false;
    showMainWindow();
    if (result.canceled || result.filePaths.length === 0) return null;

    // Copy the picked image into the managed wallpapers directory so later
    // reads stay inside the allowlist even after a restart.
    return importSelectedImage(result.filePaths[0]);
  });

  // --- Obtener Base64 de una imagen local ---
  handleMain('get-image-data', async (_event, filePath: string) => {
    try {
      const resolved = resolveAllowedImagePath(filePath, getLocalImageRoots());
      if (!resolved) return null;
      const stat = await fs.promises.stat(resolved);
      if (!stat.isFile() || stat.size > MAX_LOCAL_IMAGE_BYTES) return null;
      const mimeType = imageMimeTypeForPath(resolved);
      if (!mimeType) return null;
      const buffer = await fs.promises.readFile(resolved);
      return `data:${mimeType};base64,${buffer.toString('base64')}`;
    } catch (e) {
      console.error('Error leyendo imagen para Base64:', e);
      return null;
    }
  });
  // --- Lanzar aplicación (ejecutar .exe, abrir URL, etc.) ---
  handleMain('launch-app', (_event, appPath: string, isAdmin?: boolean, keepWindowOpen?: boolean) =>
    launchAppInternal(appPath, isAdmin, keepWindowOpen)
  );
  handleMain('get-admin-launch-support', async (_event, targets: unknown) => resolveAdminLaunchSupport(targets));

  // --- Mostrar notificación nativa del sistema ---
  handleMain('show-notification', (_event, payload: { title: string; body: string }) => {
    if (!payload || typeof payload !== 'object') return false;
    const title = typeof payload.title === 'string' ? payload.title.slice(0, 200) : '';
    const body = typeof payload.body === 'string' ? payload.body.slice(0, 2000) : '';
    if (!title && !body) return false;
    if (Notification.isSupported()) {
      try {
        const iconPath = getIconPath();
        const notif = new Notification({
          title,
          body,
          icon: fs.existsSync(iconPath) ? iconPath : undefined,
          silent: false,
        });
        notif.on('click', () => {
          showMainWindow();
        });
        notif.show();
        return true;
      } catch (err) {
        console.error('[NOTIF] Error mostrando notificación de escritorio:', err);
      }
    }
    return false;
  });

  handleMain('tray:set-recents', async (_event, items: unknown) => {
    const recents = await setTrayRecents(Array.isArray(items) ? items : []);
    return { success: true, recents };
  });

  // --- Desktop Toast Window IPC ---
  handleMain('show-desktop-toast', (_event, payload: any) => {
    return showDesktopToastInternal(payload);
  });

  handleMain('set-toast-preferences', (_event, settings: unknown) => {
    updateToastDeliverySettings(settings);
    return true;
  });

  handleMain('hide-desktop-toast', () => {
    // The renderer only owns the notice it asked to show. Desktop launch
    // commentary and health alerts follow their own lifetime.
    if (shouldClearToastForRendererCleanup(latestToastPayload?.source)) hideDesktopToastInternal();
    return true;
  });

  ipcMain.on('desktop-toast-action', (event, action: string, payload: any) => {
    if (!desktopToastWin || desktopToastWin.isDestroyed() || event.sender !== desktopToastWin.webContents) return;
    if (action === 'cancel-task') {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('cancel-scheduled-task', payload?.taskId);
      }
      hideDesktopToastInternal();
    } else if (action === 'launch-now') {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('launch-scheduled-now', payload?.taskId);
      }
      hideDesktopToastInternal();
    } else if (action === 'open-hud') {
      if (payload?.target === 'open-update' && latestToastPayload?.action !== 'open-update') return;
      showMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('open-hud-action', payload?.target);
      }
      hideDesktopToastInternal();
    } else if (action === 'open-release' && typeof payload?.url === 'string') {
      try {
        const url = new URL(payload.url);
        if (url.protocol === 'https:') void shell.openExternal(url.toString());
      } catch { /* Ignore malformed release URLs. */ }
      hideDesktopToastInternal();
    }
  });

  ipcMain.on('desktop-toast-hide', (event) => {
    if (!desktopToastWin || desktopToastWin.isDestroyed() || event.sender !== desktopToastWin.webContents) return;
    hideDesktopToastInternal();
  });

  // --- Obtener aplicaciones de Microsoft Store (UWP/MSIX) ---
  handleMain('get-uwp-apps', async (event) => {
    return new Promise((resolve, reject) => {
      const psScript = `# List installed apps and extract their icons for import
\$ErrorActionPreference = "SilentlyContinue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

\$startApps = @(Get-StartApps -ErrorAction Stop |
    Where-Object { \$_.AppID -like "*!*" -and \$_.AppID -like "*_*" } |
    Sort-Object -Property AppID -Unique)

\$packages = Get-AppxPackage
\$packageMap = @{}
foreach (\$pkg in \$packages) {
    if (\$pkg.InstallLocation) {
        \$packageMap[\$pkg.PackageFamilyName] = \$pkg.InstallLocation
    }
}

\$uwpApps = @()
\$processed = 0
[Console]::Error.WriteLine("CL_STORE_ICONS 0 \$(\$startApps.Count)")

foreach (\$app in \$startApps) {
    \$name = \$app.Name
    \$aumid = \$app.AppID
    
    \$parts = \$aumid.Split('!')
    \$family = \$parts[0]
    \$appId = \$parts[1]
    
    \$installDir = \$packageMap[\$family]
    \$iconBase64 = ""
    
    if (\$installDir -and (Test-Path "\$installDir\\AppxManifest.xml")) {
        try {
            [xml]\$manifest = Get-Content "\$installDir\\AppxManifest.xml" -Raw
            
            \$ns = New-Object Xml.XmlNamespaceManager \$manifest.NameTable
            \$ns.AddNamespace("ns", "http://schemas.microsoft.com/appx/manifest/foundation/windows10")
            \$ns.AddNamespace("uap", "http://schemas.microsoft.com/appx/manifest/uap/windows10")
            
            \$appNode = \$manifest.SelectSingleNode("//ns:Application[@Id='\$appId']", \$ns)
            if (-not \$appNode) {
                \$appNode = \$manifest.SelectSingleNode("//Application[@Id='\$appId']")
            }
            
            if (\$appNode) {
                \$visualElements = \$appNode.SelectSingleNode("uap:VisualElements", \$ns)
                if (-not \$visualElements) { \$visualElements = \$appNode.SelectSingleNode("VisualElements") }
                
                if (\$visualElements) {
                    \$logoAttributes = @("Square44x44Logo", "Square150x150Logo", "Logo", "SmallLogo")
                    \$logoRelativePaths = @()
                    
                    foreach (\$attrName in \$logoAttributes) {
                        if (\$visualElements.Attributes[\$attrName]) {
                            \$logoRelativePaths += \$visualElements.Attributes[\$attrName].Value
                        }
                    }
                    
                    \$foundIcon = \$false
                    foreach (\$relPath in \$logoRelativePaths) {
                        if (\$foundIcon) { break }
                        
                        \$cleanPath = \$relPath.Replace('/', '\\')
                        \$fullPath = Join-Path \$installDir \$cleanPath
                        
                        \$parentDir = Split-Path \$fullPath
                        \$fileName = Split-Path \$fullPath -Leaf
                        \$baseName = [System.IO.Path]::GetFileNameWithoutExtension(\$fileName)
                        \$ext = [System.IO.Path]::GetExtension(\$fileName)
                        
                        if (Test-Path \$parentDir) {
                            \$matchingFiles = Get-ChildItem -Path \$parentDir -Filter "\$baseName*\$ext"
                            if (\$matchingFiles) {
                                \$bestFile = \$matchingFiles | Where-Object { \$_.Name -like "*scale-200*" } | Select-Object -First 1
                                if (-not \$bestFile) { \$bestFile = \$matchingFiles | Where-Object { \$_.Name -like "*targetsize-48*" } | Select-Object -First 1 }
                                if (-not \$bestFile) { \$bestFile = \$matchingFiles | Where-Object { \$_.Name -like "*scale-100*" } | Select-Object -First 1 }
                                if (-not \$bestFile) { \$bestFile = \$matchingFiles | Select-Object -First 1 }
                                
                                if (\$bestFile) {
                                    \$bytes = [System.IO.File]::ReadAllBytes(\$bestFile.FullName)
                                    \$b64 = [System.Convert]::ToBase64String(\$bytes)
                                    \$mime = "image/png"
                                    if (\$ext -eq ".jpg" -or \$ext -eq ".jpeg") { \$mime = "image/jpeg" }
                                    elseif (\$ext -eq ".ico") { \$mime = "image/x-icon" }
                                    \$iconBase64 = "data:\$mime;base64,\$b64"
                                    \$foundIcon = \$true
                                }
                            }
                        }
                    }
                }
            }
        } catch {
            # Skip
        }
    }
    
    \$uwpApps += [PSCustomObject]@{
        name = \$name
        aumid = \$aumid
        icon = \$iconBase64
    }
    \$processed++
    [Console]::Error.WriteLine("CL_STORE_ICONS \$processed \$(\$startApps.Count)")
}

[Console]::Error.WriteLine("CL_STORE_PREPARING")
ConvertTo-Json -InputObject \$uwpApps
`;

      const tmpPs = path.join(os.tmpdir(), `cl-uwp-apps-${process.pid}-${crypto.randomBytes(6).toString('hex')}.ps1`);
      try {
        fs.writeFileSync(tmpPs, psScript, 'utf-8');
        const child = execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', tmpPs], {
          maxBuffer: 25 * 1024 * 1024,
          timeout: 180_000,
          windowsHide: true,
        }, (err, stdout) => {
          try {
            if (fs.existsSync(tmpPs)) fs.unlinkSync(tmpPs);
          } catch {}

          if (err) {
            reject(err);
            return;
          }

          try {
            const apps = JSON.parse(stdout.trim());
            if (!Array.isArray(apps)) throw new Error(nativeText('native_error_apps_invalid'));
            resolve(apps);
          } catch (e) {
            reject(e);
          }
        });
        if (child.stderr) {
          createInterface({ input: child.stderr }).on('line', line => {
            if (event.sender.isDestroyed()) return;
            let progress: StoreAppDiscoveryProgress;
            const iconProgress = /^CL_STORE_ICONS (\d+) (\d+)$/.exec(line);
            if (iconProgress) {
              progress = { stage: 'icons', processed: Number(iconProgress[1]), total: Number(iconProgress[2]) };
            } else if (line === 'CL_STORE_PREPARING') {
              progress = { stage: 'preparing' };
            } else {
              return;
            }
            event.sender.send('uwp-discovery-progress', progress);
          });
        }
      } catch (e) {
        try {
          if (fs.existsSync(tmpPs)) fs.unlinkSync(tmpPs);
        } catch {}
        reject(e);
      }
    });
  });

  // --- Obtener monitores disponibles ---
  handleMain('get-monitors', () => {
    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();
    return displays.map((d, index) => ({
      id: d.id.toString(),
      label: nativeText(d.id === primary.id ? 'native_monitor_primary' : 'native_monitor', { number: index + 1 }),
      isPrimary: d.id === primary.id,
      bounds: d.workArea,
      size: d.workAreaSize,
    }));
  });

  // --- Mover ventana a un monitor específico (o modo seguir cursor) ---
  handleMain('set-monitor', async (_event, monitorId: string) => {
    if (!mainWindow || typeof monitorId !== 'string' || !monitorId) return { success: false };

    if (monitorId === MONITOR_FOLLOW_CURSOR) {
      await persistSelectedMonitorInConfig(monitorId);
      placeWindowOnDisplay(getCursorDisplay());
      saveWindowState();
      return { success: true, monitorId };
    }

    const displays = screen.getAllDisplays();
    const target = displays.find(d => d.id.toString() === monitorId);
    if (!target) return { success: false };

    await persistSelectedMonitorInConfig(monitorId);
    placeWindowOnDisplay(target);
    saveWindowState();
    return { success: true, monitorId };
  });

  // --- Registrar atajo global desde React ---
  handleMain('register-shortcut', (_event, shortcut: string) => {
    if (typeof shortcut !== 'string') return { success: false, shortcut: currentShortcut };
    const success = registerGlobalShortcut(shortcut);
    rebuildTrayMenu();
    return { success, shortcut: currentShortcut };
  });

  handleMain('register-cyberbot-shortcut', (_event, shortcut: string, enabled: boolean) => {
    if (typeof shortcut !== 'string' || typeof enabled !== 'boolean') {
      return { success: false, shortcut: currentCyberBotShortcut };
    }
    const success = registerCyberBotGlobalShortcut(shortcut, enabled);
    return { success, shortcut: currentCyberBotShortcut };
  });

  // --- Controles de ventana (minimizar, maximizar, cerrar) ---
  handleMain('is-launcher-visible', () => isLauncherWindowVisible());

  handleMain('window-minimize', () => {
    windowVisibilityState = 'hidden-intentional';
    hideMainWindow(true);
  });

  handleMain('window-maximize-toggle', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  handleMain('window-close', () => {
    windowVisibilityState = 'hidden-intentional';
    hideMainWindow(true);
  });

  handleMain('window-hide-to-tray', () => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isAlwaysOnTop()) {
      mainWindow.webContents.send('always-on-top-blur-attempt', 'hide-attempt');
      return;
    }
    windowVisibilityState = 'hidden-intentional';
    hideMainWindow(true);
  });

  handleMain('set-power-schedule-notice', (_event, notice: { pending: boolean; message: string }) => {
    powerScheduleNotice = notice && typeof notice === 'object' ? { pending: !!notice.pending, message: String(notice.message || '') } : null;
    return true;
  });

  // --- Verificación por lotes de destinos de accesos: devuelve los que ya no existen.
  // Los comandos usan la misma búsqueda que el lanzamiento; los URI no se verifican como archivos. ---
  handleMain('verify-broken-apps', async (_event, apps: Array<{ path: string; name: string }>) => {
    if (process.platform !== 'win32' || !Array.isArray(apps) || apps.length === 0) return [];
    const familyOf = (aumid: string) => aumid.trim().split('!')[0];
    const isAumid = (p: string) => p.includes('!') && p.includes('_');
    const wantedFamilies = [...new Set(apps
      .map(app => (typeof app?.path === 'string' ? normalizeAppTarget(app.path) : ''))
      .filter(p => !isUriAppTarget(p) && isAumid(p))
      .map(familyOf))];

    const missingPaths = new Set<string>();
    for (const app of apps) {
      const rawPath = typeof app?.path === 'string' ? normalizeAppTarget(app.path) : '';
      if (!rawPath) continue;
      if (isUriAppTarget(rawPath)) continue; // Los esquemas URI no se pueden verificar localmente.
      if (isAumid(rawPath)) continue; // Se verifican por lotes con PowerShell más abajo.
      if (!resolveAppFileTarget(rawPath)) missingPaths.add(rawPath);
    }

    if (wantedFamilies.length > 0) {
      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const listFile = path.join(os.tmpdir(), `cl-uwp-verify-${stamp}.txt`);
      const psScript = `
$ErrorActionPreference = 'Stop'
$installed = Get-AppxPackage | ForEach-Object { $_.PackageFamilyName }
$wanted = Get-Content -LiteralPath '${listFile}'
foreach ($f in $wanted) {
  if (-not ($installed -contains $f)) { [Console]::WriteLine($f) }
}
`;
      const tmpPs = path.join(os.tmpdir(), `cl-uwp-verify-${stamp}.ps1`);
      try {
        await fs.promises.writeFile(listFile, wantedFamilies.join('\n'), 'utf-8');
        await fs.promises.writeFile(tmpPs, psScript, 'utf-8');
        const out = await runPowerShellFile(tmpPs, 30000);
        const missingFamilies = new Set(out.split(/\r?\n/).map(line => line.trim()).filter(Boolean));
        for (const app of apps) {
          const rawPath = typeof app?.path === 'string' ? normalizeAppTarget(app.path) : '';
          if (isAumid(rawPath) && missingFamilies.has(familyOf(rawPath))) missingPaths.add(rawPath);
        }
      } catch (err: any) {
        console.warn('[UWP] Verification error:', err?.message || err);
      } finally {
        await fs.promises.unlink(listFile).catch(() => {});
        await fs.promises.unlink(tmpPs).catch(() => {});
      }
    }

    return apps.filter(app => typeof app?.path === 'string' && missingPaths.has(normalizeAppTarget(app.path)))
      .map(app => ({ path: String(app.path), name: String(app?.name || '') }));
  });

  // (CyberTray IPCs removed)

  // --- Configurar inicio con Windows (auto-launch) ---
  handleMain('set-auto-launch', (_event, enabled: boolean, startMinimized?: boolean) => {
    const minimized = enabled && (startMinimized ?? readConfigBoolean('startMinimized'));
    applyAutoLaunchSettings(enabled, minimized);
    return { success: true, enabled, startMinimized: minimized };
  });

  handleMain('set-hide-on-blur', (_event, enabled: boolean) => {
    hideOnBlurEnabled = !!enabled;
    console.log('[MAIN] set-hide-on-blur:', hideOnBlurEnabled);
    return { success: true, enabled: hideOnBlurEnabled };
  });

  handleMain('set-ui-modal-open', (_event, open: boolean) => {
    isUiModalOpen = !!open;
    return { success: true, open: isUiModalOpen };
  });

  handleMain('set-show-taskbar-icon', (_event, enabled: boolean) => {
    showTaskbarIcon = enabled;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setSkipTaskbar(!enabled);
    }
    return { success: true, enabled };
  });

  // --- Obtener información del sistema (CPU/Mem real) ---
  handleMain('get-system-info', () => {
    try {
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      const cpus = os.cpus();

      return {
        memory: {
          total: Math.round(totalMem / (1024 * 1024 * 1024) * 10) / 10,  // GB
          used: Math.round(usedMem / (1024 * 1024 * 1024) * 10) / 10,
          percent: Math.round((usedMem / totalMem) * 100),
        },
        cpu: {
          model: cpus[0]?.model || 'Unknown',
          cores: cpus.length,
        },
        uptime: os.uptime(),
      };
    } catch (e) {
      console.error('Error en get-system-info:', e);
      return {
        memory: { total: 16, used: 8, percent: 50 },
        cpu: { model: nativeText('native_hardware_unavailable'), cores: 0 },
        uptime: 0
      };
    }
  });

  // --- Obtener uso de disco real (con cache 60s) ---
  let diskCache: { data: Array<{ drive: string; total: number; free: number; used: number; percent: number }>, ts: number } | null = null;
  
  handleMain('get-disk-info', async () => {
    if (diskCache && (Date.now() - diskCache.ts) < 60000) {
      return diskCache.data;
    }
    const disks: Array<{ drive: string; total: number; free: number; used: number; percent: number }> = [];
    for (let i = 65; i <= 90; i++) {
      const drive = `${String.fromCharCode(i)}:`;
      try {
        const stats = await fs.promises.statfs(`${drive}\\`);
        const total = Number(stats.bsize) * Number(stats.blocks);
        const free = Number(stats.bsize) * Number(stats.bavail);
        if (!Number.isFinite(total) || !Number.isFinite(free) || total <= 0) continue;
        const used = Math.max(0, total - free);
        disks.push({
          drive,
          total: Math.round(total / (1024 * 1024 * 1024) * 10) / 10,
          free: Math.round(free / (1024 * 1024 * 1024) * 10) / 10,
          used: Math.round(used / (1024 * 1024 * 1024) * 10) / 10,
          percent: Math.round((used / total) * 100),
        });
      } catch {
        // Missing or inaccessible drive letter.
      }
    }
    if (disks.length > 0) {
      diskCache = { data: disks, ts: Date.now() };
      return disks;
    }
    return diskCache?.data || [];
  });

  // --- Obtener ruta de archivo arrastrado (drag & drop nativo) ---
  handleMain('resolve-file-path', async (_event, filePath: string) => {
    return await resolveFullFileInfo(filePath);
  });

  // --- Refresco individual de icono ---
  handleMain('refresh-app-icon', async (_event, appPath: string) => {
    try {
      if (!appPath) return { success: false, error: nativeText('native_error_path_missing') };
      const { resolvedPath, shortcutIcon, uwpAumid } = await resolvePathAndTarget(appPath);
      const { iconPath } = await extractAndCacheIcon(resolvedPath, true, shortcutIcon, uwpAumid);
      if (iconPath) {
        return { success: true, iconPath, resolvedPath: uwpAumid || resolvedPath };
      }
      return { success: false, error: nativeText('native_error_icon_failed') };
    } catch (e: any) {
      console.error('[ICON] Error refreshing app icon:', e);
      return { success: false, error: e?.message || String(e) };
    }
  });

  // --- Refresco masivo de iconos y limpieza de huérfanos ---
  handleMain('refresh-all-app-icons', async (_event, appList: Array<{ id: number; path?: string; iconPath?: string }>, force: boolean = true) => {
    try {
      const updatedIcons: Record<number, string> = {};
      const activeFiles = new Set<string>();

      if (Array.isArray(appList)) {
        // Resolve + classify first so the high-res shell helper compiles once for the whole queue.
        const resolved: Array<{ id: number; resolvedPath: string; shortcutIcon?: string; uwpAumid?: string; hashKey: string }> = [];
        for (const item of appList) {
          const existingCacheFile = typeof item.iconPath === 'string' ? extractIconCacheFileName(item.iconPath) : null;
          if (existingCacheFile) {
            activeFiles.add(existingCacheFile);
          }
          if (!item.path) continue;
          try {
            const { resolvedPath, shortcutIcon, uwpAumid } = await resolvePathAndTarget(item.path);
            const hashKey = uwpAumid || resolvedPath;
            const hash = crypto.createHash('sha1').update(hashKey.toLowerCase()).digest('hex').slice(0, 24);
            activeFiles.add(`${hash}.png`);
            resolved.push({ id: item.id, resolvedPath, shortcutIcon, uwpAumid, hashKey });
          } catch (err) {
            console.warn(`[ICON] Failed to resolve app ${item.id} (${item.path}):`, err);
          }
        }

        // First pass: batch the shell extraction for everything needing a refresh.
        const pending = resolved.filter(entry => force || !isIconCacheFresh(entry.hashKey, entry.resolvedPath, entry.uwpAumid));
        const batchTargets = [...new Set(pending.filter(entry => !entry.uwpAumid).map(entry => entry.resolvedPath))];
        const batchResults = await extractShellItemIconsBatch(batchTargets);

        const needsFullPipeline = new Set<number>();
        for (const entry of pending) {
          if (entry.uwpAumid) {
            needsFullPipeline.add(entry.id);
            continue;
          }
          const buf = batchResults.get(entry.resolvedPath);
          if (buf && buf.length > 100 && !isGenericIcon(buf) && !pngHasOpaqueBlackCorners(buf)) {
            const iconPath = await persistIconPng(entry.hashKey, buf);
            const resultFile = extractIconCacheFileName(iconPath);
            if (resultFile) activeFiles.add(resultFile);
            updatedIcons[entry.id] = iconPath;
          } else {
            needsFullPipeline.add(entry.id);
          }
        }

        // Second pass: per-icon pipeline for UWP apps, batch misses and fallback sources.
        const concurrency = 3;
        const queue = resolved.filter(entry => needsFullPipeline.has(entry.id));

        const worker = async () => {
          while (queue.length > 0) {
            const entry = queue.shift();
            if (!entry) continue;
            try {
              const result = await extractAndCacheIcon(entry.resolvedPath, force, entry.shortcutIcon, entry.uwpAumid);
              if (result.iconPath) {
                const resultFile = extractIconCacheFileName(result.iconPath);
                if (resultFile) activeFiles.add(resultFile);
                if (force || result.reextracted) {
                  updatedIcons[entry.id] = result.iconPath;
                }
              }
            } catch (err) {
              console.warn(`[ICON] Failed to refresh app ${entry.id} (${entry.hashKey}):`, err);
            }
          }
        };

        const workers = Array.from({ length: Math.min(concurrency, queue.length) }, () => worker());
        await Promise.all(workers);
      }

      // Limpieza de iconos huérfanos en icon-cache y fondos importados huérfanos (solo en refresco manual forzado)
      let cleanedCount = 0;
      if (force) {
        try {
          const cacheDir = getIconCacheDir();
          if (fs.existsSync(cacheDir)) {
            const files = await fs.promises.readdir(cacheDir);
            for (const file of files) {
              if (!activeFiles.has(file)) {
                await fs.promises.unlink(path.join(cacheDir, file)).catch(() => {});
                cleanedCount++;
              }
            }
          }
          const cfg = fs.existsSync(CONFIG_FILE)
            ? parseValidBackupJson(await fs.promises.readFile(CONFIG_FILE, 'utf-8'))
            : null;
          cleanedCount += pruneOrphanWallpapers({
            wallpaperDir: getWallpapersDir(),
            referencedPaths: [cfg?.bgImage, cfg?.customSlotImage, cfg?.settings?.bgImage, cfg?.settings?.customSlotImage],
          });
        } catch (cleanErr) {
          console.warn('[ICON] Error cleaning orphaned icon cache:', cleanErr);
        }
      }

      return { success: true, updatedIcons, cleanedCount };
    } catch (e: any) {
      console.error('[ICON] Error refreshing all app icons:', e);
      return { success: false, updatedIcons: {}, cleanedCount: 0, error: e?.message || String(e) };
    }
  });

  handleMain('open-file-location', async (_event, filePath: string) => {
    try {
      shell.showItemInFolder(filePath);
      return { success: true };
    } catch (e: any) {
      console.error('Error opening file location:', e);
      return { success: false, error: e.message };
    }
  });

  async function restoreBackupPayload(rawContent: string): Promise<string | null> {
    const parsed = parseValidBackupJson(rawContent);
    if (!parsed) return null;
    const restoredConfig = await restorePortableBackupIcons(parsed, {
      iconCacheDir: getIconCacheDir(),
      wallpaperDir: getWallpapersDir(),
      extractFallback: async (item) => {
        if (!item?.path || typeof item.path !== 'string') return null;
        try {
          const { resolvedPath, shortcutIcon, uwpAumid } = await resolvePathAndTarget(item.path);
          const extracted = await extractAndCacheIcon(resolvedPath, false, shortcutIcon, uwpAumid);
          return extracted.iconPath || null;
        } catch {
          return null;
        }
      },
    });
    return JSON.stringify(normalizeWorkspaceConfig(restoredConfig, app.getLocale(), getTrayLanguage()), null, 2);
  }

  // --- Exportar configuración (guardar archivo nativo) ---
  handleMain('export-config', async (_event, jsonData: string) => {
    if (!mainWindow) return null;
    isDialogOpen = true;
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: `cyber-launcher-backup-${new Date().toISOString().split('T')[0]}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    isDialogOpen = false;
    showMainWindow();
    if (result.canceled || !result.filePath) return null;
    const parsed = parseValidBackupJson(jsonData);
    if (parsed && !parsed.indexerSettings) {
      const indexerForExport = readIndexerSettingsForBackup();
      if (indexerForExport) parsed.indexerSettings = indexerForExport;
    }
    const outJson = parsed
      ? JSON.stringify(bundleEmbeddedBackupIcons(parsed, { iconCacheDir: getIconCacheDir() }), null, 2)
      : jsonData;
    writeFileAtomicSync(result.filePath, outJson);
    return result.filePath;
  });

  // --- Importar configuración (abrir archivo nativo) ---
  handleMain('import-config', async () => {
    if (!mainWindow) return null;
    isDialogOpen = true;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    isDialogOpen = false;
    showMainWindow();
    if (result.canceled || result.filePaths.length === 0) return null;
    const raw = await fs.promises.readFile(result.filePaths[0], 'utf-8');
    const restored = await restoreBackupPayload(raw);
    return restored ?? raw;
  });

  // --- Respaldo automático programado ---
  handleMain('backup:now', () => runAutoBackup('manual'));

  handleMain('backup:list', () => {
    try {
      const targetDir = getActiveBackupsDir();
      if (!fs.existsSync(targetDir)) return [];
      return fs
        .readdirSync(targetDir)
        .filter(isBackupFile)
        .sort()
        .reverse()
        .map((file) => {
          try {
            const fullPath = path.join(targetDir, file);
            const stat = fs.statSync(fullPath);
            if (stat.size < 2) return null;
            const parsed = parseValidBackupJson(fs.readFileSync(fullPath, 'utf-8'));
            if (!parsed) return null;
            return { file, size: stat.size, mtime: stat.mtime.toISOString() };
          } catch {
            return null;
          }
        })
        .filter((x): x is BackupItem => x !== null);
    } catch {
      return [];
    }
  });

  handleMain('backup:openFolder', async () => {
    const targetDir = getActiveBackupsDir();
    try {
      fs.mkdirSync(targetDir, { recursive: true });
    } catch { /* ignore */ }
    return shell.openPath(targetDir);
  });

  handleMain('backup:selectFolder', async () => {
    if (!mainWindow) return null;
    isDialogOpen = true;

    try {
      const active = getActiveBackupsDir();
      const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory', 'createDirectory'],
        title: nativeText('native_select_backups_folder'),
        defaultPath: fs.existsSync(active) ? active : undefined,
      });
      if (result.canceled || result.filePaths.length === 0) return null;
      return result.filePaths[0];
    } finally {
      isDialogOpen = false;
      showMainWindow();
    }
  });

  handleMain('backup:restore', async (_event, fileName: string) => {
    try {
      if (typeof fileName !== 'string' || !fileName.trim()) {
        return { success: false, error: nativeText('native_error_backup_missing') };
      }
      const targetDir = getActiveBackupsDir();
      const safeFile = path.basename(fileName);
      const backupPath = path.join(targetDir, safeFile);
      if (!fs.existsSync(backupPath) || !isBackupFile(safeFile)) {
        return { success: false, error: nativeText('native_error_backup_missing') };
      }
      const rawContent = await fs.promises.readFile(backupPath, 'utf-8');
      const restoredJson = await restoreBackupPayload(rawContent);
      if (!restoredJson) {
        return { success: false, error: nativeText('native_error_backup_invalid') };
      }
      await configPersistence.restore(restoredJson);
      const parsedRestored = parseValidBackupJson(restoredJson);
      pruneOrphanWallpapers({
        wallpaperDir: getWallpapersDir(),
        referencedPaths: [
          parsedRestored?.bgImage,
          parsedRestored?.customSlotImage,
          parsedRestored?.settings?.bgImage,
          parsedRestored?.settings?.customSlotImage,
        ],
      });
      return { success: true, content: restoredJson };
    } catch (err: any) {
      return { success: false, error: err?.message || String(err) };
    }
  });

  handleMain('backup:delete', async (_event, fileName: string) => {
    try {
      if (typeof fileName !== 'string' || !fileName.trim()) {
        return { success: false, error: nativeText('native_error_backup_missing') };
      }
      const targetDir = getActiveBackupsDir();
      const safeFile = path.basename(fileName);
      const backupPath = path.join(targetDir, safeFile);
      if (fs.existsSync(backupPath) && isBackupFile(safeFile)) {
        await fs.promises.unlink(backupPath);
        return { success: true };
      }
      return { success: false, error: nativeText('native_error_backup_missing') };
    } catch (err: any) {
      return { success: false, error: err?.message || String(err) };
    }
  });

  handleMain('backup:get-status', () => {
    return {
      config: getAutoBackupConfig(),
      backupsDir: getActiveBackupsDir(),
      defaultBackupsDir: getDefaultBackupsDir(),
    };
  });

  // --- Registrar hotspots desde React ---
  handleMain('set-hotspots', (_event, corners: unknown, delay: unknown, disableInFullscreen?: unknown) => {
    if (!Array.isArray(corners)) return { success: false };
    const safeCorners = sanitizeHotspotCorners(corners);
    const safeDelay = sanitizeHotspotDelay(delay);
    console.log('ACTUALIZANDO HOTSPOTS:', safeCorners, 'Delay:', safeDelay, 'DisableInFullscreen:', disableInFullscreen);
    hotspotCorners = safeCorners;
    hotspotDelay = safeDelay;
    if (typeof disableInFullscreen === 'boolean') {
      hotspotsDisableInFullscreen = disableInFullscreen;
    }
    startHotspotPolling(); // no-op interval when corners empty
    return { success: true };
  });

  // --- Abrir Consola de Diagnóstico ---
  handleMain('open-dev-tools', () => {
    if (app.isPackaged && process.env.CYBERLAUNCHER_ALLOW_DEVTOOLS !== '1') {
      return { success: false };
    }
    mainWindow?.webContents.openDevTools({ mode: 'detach' });
    return { success: true };
  });

  // --- Opciones de energía del sistema ---
  handleMain('system-power-action', async (_event, action: string, force?: boolean) => {
    try {
      const runCommand = (executable: string, args: string[]) => new Promise<Error | null>(resolve => {
        execFile(executable, args, { windowsHide: true }, error => resolve(error));
      });
      const forced = force === true;
      console.log(`[POWER] Executing power action: ${action} (force: ${forced})`);
      if (action === 'lock') {
        const error = await runCommand('rundll32.exe', ['user32.dll,LockWorkStation']);
        return error ? { success: false, error: error.message } : { success: true };
      }
      if (action === 'sleep') {
        const error = await runCommand(windowsPowerShellPath(), [
          '-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
          'Add-Type -Assembly System.Windows.Forms; [System.Windows.Forms.Application]::SetSuspendState([System.Windows.Forms.PowerState]::Suspend, $false, $false)',
        ]);
        return error ? { success: false, error: error.message } : { success: true };
      }
      if (action === 'signout') {
        const error = await runCommand('shutdown.exe', forced ? ['/l', '/f'] : ['/l']);
        return error ? { success: false, error: error.message } : { success: true };
      }
      if (action === 'restart') {
        const error = await runCommand('shutdown.exe', [...(forced ? ['/f'] : []), '/r', '/t', '0']);
        return error ? { success: false, error: error.message } : { success: true };
      }
      if (action === 'shutdown') {
        const error = await runCommand('shutdown.exe', [...(forced ? ['/f'] : []), '/s', '/t', '0']);
        return error ? { success: false, error: error.message } : { success: true };
      }
      return { success: false, error: nativeText('native_error_power_invalid') };
    } catch (err: any) {
      console.error('[POWER] Error executing power action:', err);
      return { success: false, error: err?.message || String(err) };
    }
  });

  // --- Menú contextual nativo de edición de texto ---

  // --- Obtener ruta del archivo de config (diagnostico) ---
  handleMain('get-config-path', () => CONFIG_FILE);

  // (CyberTray Data Persistence removed)

  // --- Abrir carpeta de datos en el explorador ---
  handleMain('open-data-folder', () => {
    const dir = path.dirname(CONFIG_FILE);
    shell.openPath(dir);
  });

  // --- Abrir configuración de barra de tareas de Windows (para pinear iconos) ---
  handleMain('open-taskbar-settings', async () => {
    try {
      openTaskbarIconSettings();
      return { success: true };
    } catch (err: any) {
      console.error('[SETTINGS] Failed to open taskbar settings:', err);
      return { success: false, error: err?.message || String(err) };
    }
  });

  // --- Keep renderer awake while hidden (scheduled-task countdowns) ---
  handleMain('set-renderer-awake', (_event, awake: boolean) => {
    keepRendererAwake = !!awake;
    applyRendererThrottling();
    return { success: true, awake: keepRendererAwake };
  });

  ipcMain.on('display-diagnostic-heartbeat', (event, report: unknown) => {
    if (event.sender !== mainWindow?.webContents || typeof report !== 'object' || report === null) return;
    const data = report as Record<string, unknown>;
    displayDiagnostics.write('renderer-heartbeat', {
      visibility: data.visibility === 'visible' ? 'visible' : 'hidden',
      rootMounted: data.rootMounted === true,
      surfaceMounted: data.surfaceMounted === true,
      surfaceChildren: typeof data.surfaceChildren === 'number' && Number.isInteger(data.surfaceChildren) && data.surfaceChildren >= 0
        ? Math.min(data.surfaceChildren, 1000) : 0,
      surfaceOpacity: typeof data.surfaceOpacity === 'number' && Number.isFinite(data.surfaceOpacity)
        ? Math.max(0, Math.min(1, data.surfaceOpacity)) : null,
      devicePixelRatio: typeof data.devicePixelRatio === 'number' && Number.isFinite(data.devicePixelRatio)
        ? Math.round(data.devicePixelRatio * 100) / 100 : 0,
    });
  });

  // --- Window Pinning (Always-on-top) ---
  handleMain('set-always-on-top', (_event, enabled: boolean) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(enabled);
      return { success: true };
    }
    return { success: false };
  });

  // --- Dynamic shortcuts ---
  handleMain('register-app-shortcuts', (_event, list) => {
    registerAppShortcutsList(list);
    return { success: true };
  });

  // --- Shell runner & Cyber Terminal engine ---
  type ActiveShellProcess = { child: ReturnType<typeof spawn>; timeout?: NodeJS.Timeout };
  const activeProcesses = new Map<string, ActiveShellProcess>();
  const MAX_SHELL_PROCESSES = 32;
  const DEFAULT_SHELL_TIMEOUT_MS = 5 * 60 * 1000;
  const MAX_SHELL_OUTPUT_CHARS = 2 * 1024 * 1024;
  let consoleCwd = os.homedir();

  // Cyber Terminal owns one persistent ConPTY session. The command runner below
  // remains separate because scheduled tasks need finite, independent processes.
  type TerminalSession = { id: string; process: pty.IPty; exited: boolean; closeTimer?: NodeJS.Timeout };
  let terminalSession: TerminalSession | null = null;
  const terminalSender = (event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent) =>
    mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents;
  const terminalSize = (value: unknown, fallback: number, max: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(2, Math.min(max, Math.floor(value))) : fallback;
  const stopTerminal = (session: TerminalSession) => {
    if (session.exited || session.closeTimer) return;
    try {
      // Exit normally when possible. ConPTY's immediate kill can race its
      // process-list helper before that helper has attached to the console.
      session.process.write('\x03exit\r');
    } catch (error) {
      console.error('[TERMINAL] Graceful shutdown failed:', error);
    }
    session.closeTimer = setTimeout(() => {
      if (session.exited) return;
      try { session.process.kill(); }
      catch (error) { console.error('[TERMINAL] Forced shutdown failed:', error); }
    }, 2000);
    session.closeTimer.unref();
  };
  app.on('before-quit', () => {
    if (terminalSession) stopTerminal(terminalSession);
  });

  handleMain('terminal-start', (event, options: { id?: string; shell?: string; cwd?: string; cols?: number; rows?: number }) => {
    if (!terminalSender(event)) return { success: false, error: nativeText('native_error_terminal_window') };
    if (!options || typeof options.id !== 'string' || !/^[\w-]{1,80}$/.test(options.id) ||
        (options.shell !== 'powershell' && options.shell !== 'cmd')) {
      return { success: false, error: nativeText('native_error_terminal_options') };
    }
    const isDirectory = (candidate: unknown): candidate is string => {
      if (typeof candidate !== 'string') return false;
      try { return fs.statSync(candidate).isDirectory(); }
      catch { return false; }
    };
    const cwd = isDirectory(options.cwd) ? options.cwd : isDirectory(consoleCwd) ? consoleCwd : os.homedir();
    const cols = terminalSize(options.cols, 80, 500);
    const rows = terminalSize(options.rows, 24, 200);
    try {
      if (terminalSession) stopTerminal(terminalSession);
      terminalSession = null;
      const env = { ...process.env };
      let executable = 'powershell.exe';
      let args: string[] = [];
      if (options.shell === 'powershell') {
        const historyDir = path.join(app.getPath('userData'), 'Terminal');
        fs.mkdirSync(historyDir, { recursive: true });
        env.CYBER_TERMINAL_HISTORY_PATH = path.join(historyDir, 'PowerShell_history.txt');
        const prompt = '[Console]::OutputEncoding = [Text.Encoding]::UTF8; $OutputEncoding = [Text.Encoding]::UTF8; if (Get-Command Set-PSReadLineOption -ErrorAction SilentlyContinue) { Set-PSReadLineOption -HistorySavePath $env:CYBER_TERMINAL_HISTORY_PATH }; function global:prompt { $p=(Get-Location).ProviderPath; [Console]::Write([char]27 + "]0;CYBERCWD:" + $p + [char]7); "PS $p> " }';
        args = ['-NoLogo', '-NoProfile', '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', prompt];
      } else {
        executable = 'cmd.exe';
        env.PROMPT = '\x1b]0;CYBERCWD:$P\x07$P$G';
      }
      const child = pty.spawn(executable, args, {
        name: 'xterm-256color', cols, rows, cwd, env,
      });
      const session: TerminalSession = { id: options.id, process: child, exited: false };
      terminalSession = session;
      child.onData(data => {
        if (terminalSession === session && !event.sender.isDestroyed()) {
          event.sender.send('terminal-data', { id: session.id, data });
        }
      });
      child.onExit(({ exitCode }) => {
        session.exited = true;
        if (session.closeTimer) clearTimeout(session.closeTimer);
        if (terminalSession === session) {
          terminalSession = null;
          if (!event.sender.isDestroyed()) event.sender.send('terminal-exit', { id: session.id, exitCode });
        }
      });
      return { success: true, cwd };
    } catch (error) {
      console.error('[TERMINAL] Start failed:', error);
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  });

  ipcMain.on('terminal-write', (event, payload: { id?: string; data?: string }) => {
    if (!terminalSender(event) || terminalSession?.id !== payload?.id ||
        typeof payload.data !== 'string' || payload.data.length > 65536) return;
    try { terminalSession.process.write(payload.data); }
    catch (error) { console.error('[TERMINAL] Write failed:', error); }
  });
  ipcMain.on('terminal-resize', (event, payload: { id?: string; cols?: number; rows?: number }) => {
    if (!terminalSender(event) || terminalSession?.id !== payload?.id) return;
    try { terminalSession.process.resize(terminalSize(payload.cols, 80, 500), terminalSize(payload.rows, 24, 200)); }
    catch (error) { console.error('[TERMINAL] Resize failed:', error); }
  });
  handleMain('terminal-close', (event, id: string) => {
    if (!terminalSender(event) || terminalSession?.id !== id) return false;
    const session = terminalSession;
    terminalSession = null;
    stopTerminal(session);
    return true;
  });

  function handleCdCommand(fullCommand: string): { handled: boolean; success: boolean; newCwd?: string; output?: string; error?: string } {
    const trimmed = fullCommand.trim();

    // Switch drive letter (e.g. "D:", "d:", "c:")
    const driveMatch = /^[a-zA-Z]:$/.exec(trimmed);
    if (driveMatch) {
      const driveRoot = `${driveMatch[0].toUpperCase()}\\`;
      if (fs.existsSync(driveRoot)) {
        consoleCwd = driveRoot;
        return { handled: true, success: true, newCwd: consoleCwd, output: `${consoleCwd}\n` };
      } else {
        return { handled: true, success: false, error: nativeText('native_error_drive_unavailable', { path: driveMatch[0].toUpperCase() }) };
      }
    }

    // Direct ".." navigation shortcut
    if (/^\.\.([/\\]|$)/.test(trimmed)) {
      const target = trimmed;
      const resolved = path.resolve(consoleCwd, target);
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        consoleCwd = resolved;
        return { handled: true, success: true, newCwd: consoleCwd };
      }
    }

    // CD or CHDIR command (matches: cd, cd.., cd .., cd/, cd\, cd C:\foo, chdir.., etc.)
    const cdMatch = /^(?:cd|chdir)(?:$|(?=[\s/\\.])(.*)$)/i.exec(trimmed);
    if (!cdMatch) return { handled: false, success: false };

    // 'cd' without arguments: print current working directory
    const rawArg = cdMatch[1] ? cdMatch[1].trim() : '';
    if (!rawArg) {
      return { handled: true, success: true, newCwd: consoleCwd, output: `${consoleCwd}\n` };
    }

    let target = rawArg;
    // Strip cmd's /d switch if present (e.g. "cd /d D:\Games")
    if (/^\/d\s+/i.test(target)) {
      target = target.replace(/^\/d\s+/i, '').trim();
    } else if (/^d\s+/i.test(target)) {
      target = target.replace(/^d\s+/i, '').trim();
    }

    // Strip surrounding quotes
    target = target.replace(/^["'](.*)["']$/, '$1').trim();

    // Handle drive letter with cd (e.g. "cd D:" -> "D:\")
    if (/^[a-zA-Z]:$/i.test(target)) {
      target = `${target.toUpperCase()}\\`;
    }

    // Handle ~ (user home)
    if (target === '~') {
      target = os.homedir();
    } else if (target.startsWith('~/') || target.startsWith('~\\')) {
      target = path.join(os.homedir(), target.substring(2));
    }

    // Resolve path relative to current consoleCwd
    const resolved = path.resolve(consoleCwd, target);

    try {
      if (fs.existsSync(resolved)) {
        const stat = fs.statSync(resolved);
        if (stat.isDirectory()) {
          consoleCwd = resolved;
          return { handled: true, success: true, newCwd: consoleCwd };
        } else {
          return { handled: true, success: false, error: nativeText('native_error_not_directory', { path: target }) };
        }
      } else {
        return { handled: true, success: false, error: nativeText('native_error_path_not_found', { path: target }) };
      }
    } catch (err: any) {
      return { handled: true, success: false, error: err?.message || nativeText('native_error_access_failed', { path: target }) };
    }
  }

  handleMain('open-path', async (_event, targetPath: string) => {
    try {
      if (typeof targetPath !== 'string' || !targetPath.trim()) {
        return nativeText('native_error_path_missing');
      }
      return await shell.openPath(targetPath);
    } catch (e: any) {
      return e?.message || nativeText('native_error_open_path');
    }
  });

  handleMain('get-console-cwd', () => {
    return consoleCwd;
  });

  handleMain('set-console-cwd', (_event, targetPath: string) => {
    if (typeof targetPath === 'string' && targetPath && fs.existsSync(targetPath)) {
      try {
        const stat = fs.statSync(targetPath);
        if (stat.isDirectory()) {
          consoleCwd = path.resolve(targetPath);
          return { success: true, cwd: consoleCwd };
        }
      } catch {}
    }
    return { success: false, error: nativeText('native_error_directory_invalid'), cwd: consoleCwd };
  });

  handleMain('open-external-terminal', async (_event, targetPath?: string) => {
    const isDirectory = (candidate: unknown): candidate is string => {
      if (typeof candidate !== 'string') return false;
      try { return fs.statSync(candidate).isDirectory(); }
      catch { return false; }
    };
    const dir = path.resolve(isDirectory(targetPath) ? targetPath : isDirectory(consoleCwd) ? consoleCwd : os.homedir());
    const launch = (executable: string, args: string[]) => new Promise<boolean>((resolve) => {
      try {
        const child = spawn(executable, args, { cwd: dir, detached: true, stdio: 'ignore', windowsHide: false });
        child.once('spawn', () => { child.unref(); resolve(true); });
        child.once('error', (error) => {
          console.error(`[TERMINAL] Failed to start ${executable}:`, error);
          resolve(false);
        });
      } catch (error) {
        console.error(`[TERMINAL] Failed to start ${executable}:`, error);
        resolve(false);
      }
    });

    if (mainWindow?.isFocused()) externalTerminalBlurGuardUntil = Date.now() + 10000;
    // Argument arrays preserve spaces and trailing backslashes in the folder.
    if (await launch('wt.exe', ['-d', dir])) return true;
    if (await launch('powershell.exe', ['-NoExit'])) return true;
    externalTerminalBlurGuardUntil = 0;
    return false;
  });

  const killShellProcess = (entry: ActiveShellProcess) => {
    if (entry.timeout) {
      clearTimeout(entry.timeout);
      entry.timeout = undefined;
    }
    try {
      const pid = entry.child.pid;
      if (process.platform === 'win32' && pid) {
        execFile('taskkill.exe', ['/pid', String(pid), '/T', '/F'], { windowsHide: true }, () => {});
      } else {
        entry.child.kill();
      }
    } catch {}
  };

  handleMain('kill-shell-command', (_event, cmdId?: string) => {
    if (typeof cmdId === 'string' && cmdId && activeProcesses.has(cmdId)) {
      const entry = activeProcesses.get(cmdId)!;
      activeProcesses.delete(cmdId);
      killShellProcess(entry);
      return true;
    } else if (!cmdId) {
      for (const entry of activeProcesses.values()) killShellProcess(entry);
      activeProcesses.clear();
      return true;
    }
    return false;
  });

  handleMain('run-shell-command', (_event, payload: any, maybeOpts?: any) => {
    const cmdId = crypto.randomBytes(6).toString('hex');
    let commandStr = '';
    let shellType: 'powershell' | 'cmd' = 'powershell';
    let requestedTimeout: unknown;
    const options = maybeOpts && typeof maybeOpts === 'object' && !Array.isArray(maybeOpts)
      ? maybeOpts as Record<string, unknown> : null;

    if (typeof payload === 'string') {
      commandStr = payload;
      if (options) {
        if (options.shellType !== undefined) {
          if (options.shellType !== 'powershell' && options.shellType !== 'cmd') {
            return { success: false, cmdId, cwd: consoleCwd, error: nativeText('native_error_terminal_options') };
          }
          shellType = options.shellType;
        }
        if (typeof options.cwd === 'string' && options.cwd) {
          try {
            if (fs.statSync(options.cwd).isDirectory()) consoleCwd = path.resolve(options.cwd);
          } catch {}
        }
        requestedTimeout = options.timeoutMs;
      }
    } else if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
      commandStr = typeof payload.command === 'string' ? payload.command : '';
      if (payload.shellType !== undefined) {
        if (payload.shellType !== 'powershell' && payload.shellType !== 'cmd') {
          return { success: false, cmdId, cwd: consoleCwd, error: nativeText('native_error_terminal_options') };
        }
        shellType = payload.shellType;
      }
      if (typeof payload.cwd === 'string' && payload.cwd) {
        try {
          if (fs.statSync(payload.cwd).isDirectory()) consoleCwd = path.resolve(payload.cwd);
        } catch {}
      }
      requestedTimeout = payload.timeoutMs;
    } else {
      return { success: false, cmdId, cwd: consoleCwd, error: nativeText('native_error_terminal_options') };
    }
    if (typeof commandStr !== 'string' || commandStr.length > 32768) {
      return { success: false, cmdId, cwd: consoleCwd, error: nativeText('native_error_terminal_options') };
    }

    // Limpiar cualquier prefijo '>' accidental antes de ejecutar
    commandStr = commandStr.replace(/^>+\s*/, '').trim();
    // Snapshot the working directory for this invocation so concurrent
    // commands cannot change the cwd used or reported by each other.
    const commandCwd = consoleCwd;
    const timeoutMs = typeof requestedTimeout === 'number' && Number.isFinite(requestedTimeout)
      ? Math.max(1000, Math.min(60 * 60 * 1000, Math.floor(requestedTimeout)))
      : DEFAULT_SHELL_TIMEOUT_MS;

    try {
      console.log(`[SHELL RUNNER] [${shellType}] in [${commandCwd}]: ${commandStr} with ID: ${cmdId}`);

      // Check for navigation / cd commands
      const cdResult = handleCdCommand(commandStr);
      if (cdResult.handled) {
        const nextCwd = cdResult.newCwd || consoleCwd;
        if (cdResult.output) {
          mainWindow?.webContents.send('shell-command-output', {
            id: cmdId,
            type: 'stdout',
            text: cdResult.output,
          });
        }
        if (!cdResult.success && cdResult.error) {
          mainWindow?.webContents.send('shell-command-output', {
            id: cmdId,
            type: 'stderr',
            text: `${cdResult.error}\n`,
          });
        }
        mainWindow?.webContents.send('shell-command-exit', {
          id: cmdId,
          exitCode: cdResult.success ? 0 : 1,
          cwd: nextCwd,
        });
        return { success: cdResult.success, cmdId, cwd: nextCwd, error: cdResult.error };
      }

      if (activeProcesses.size >= MAX_SHELL_PROCESSES) {
        return { success: false, cmdId, cwd: commandCwd, error: nativeText('native_error_shell_busy') };
      }

      let child;
      if (process.platform === 'win32') {
        if (shellType === 'cmd') {
          child = spawn('cmd.exe', ['/c', commandStr], {
            cwd: commandCwd,
            windowsHide: true,
          });
        } else {
          // PowerShell with forced UTF-8 console output encoding
          child = spawn('powershell.exe', [
            '-NoProfile',
            '-ExecutionPolicy', 'Bypass',
            '-Command',
            `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $OutputEncoding = [System.Text.Encoding]::UTF8; ${commandStr}`
          ], {
            cwd: commandCwd,
            windowsHide: true,
          });
        }
      } else {
        child = spawn('sh', ['-c', commandStr], {
          cwd: commandCwd,
        });
      }

      const entry: ActiveShellProcess = { child };
      entry.timeout = setTimeout(() => {
        if (!activeProcesses.has(cmdId)) return;
        entry.timeout = undefined;
        mainWindow?.webContents.send('shell-command-output', {
          id: cmdId,
          type: 'stderr',
          text: `${nativeText('native_error_shell_timeout')}\n`,
        });
        killShellProcess(entry);
      }, timeoutMs);
      entry.timeout.unref?.();
      activeProcesses.set(cmdId, entry);

      let outputChars = 0;
      let outputLimitReported = false;
      const forwardOutput = (stream: NodeJS.ReadableStream | null, type: 'stdout' | 'stderr') => {
        stream?.on('data', (data: Buffer) => {
          if (outputLimitReported) return;
          const text = data.toString('utf-8');
          const remaining = MAX_SHELL_OUTPUT_CHARS - outputChars;
          if (remaining <= 0) {
            outputLimitReported = true;
            mainWindow?.webContents.send('shell-command-output', {
              id: cmdId,
              type: 'stderr',
              text: `${nativeText('native_error_shell_output_limit')}\n`,
            });
            killShellProcess(entry);
            return;
          }
          const chunk = text.length > remaining ? text.slice(0, remaining) : text;
          outputChars += chunk.length;
          if (chunk) {
            mainWindow?.webContents.send('shell-command-output', {
              id: cmdId,
              type,
              text: chunk,
            });
          }
          if (chunk.length < text.length) {
            outputLimitReported = true;
            mainWindow?.webContents.send('shell-command-output', {
              id: cmdId,
              type: 'stderr',
              text: `${nativeText('native_error_shell_output_limit')}\n`,
            });
            killShellProcess(entry);
          }
        });
      };
      forwardOutput(child.stdout, 'stdout');
      forwardOutput(child.stderr, 'stderr');

      child.on('close', (code: number) => {
        if (entry.timeout) clearTimeout(entry.timeout);
        activeProcesses.delete(cmdId);
        mainWindow?.webContents.send('shell-command-exit', {
          id: cmdId,
          exitCode: code ?? 0,
          cwd: commandCwd,
        });
      });

      child.on('error', (err: Error) => {
        if (entry.timeout) clearTimeout(entry.timeout);
        mainWindow?.webContents.send('shell-command-output', {
          id: cmdId,
          type: 'stderr',
          text: err.message,
        });
        mainWindow?.webContents.send('shell-command-exit', {
          id: cmdId,
          exitCode: -1,
          cwd: commandCwd,
        });
        activeProcesses.delete(cmdId);
      });

      return { success: true, cmdId, cwd: commandCwd };
    } catch (err: any) {
      console.error('[SHELL RUNNER] Spawn error:', err);
      return { success: false, error: err.message, cwd: commandCwd };
    }
  });

  // --- Persistencia centralizada en userData ---
  handleMain('saveConfig', async (_event, config) => {
    try {
      if (!config || typeof config !== 'object' || Array.isArray(config)) return false;
      config = normalizeWorkspaceConfig(config, app.getLocale());
      const wasOnboarded = hasCompletedOnboarding();
      await configPersistence.save(config);
      console.log('[CONFIG] Guardado:', CONFIG_FILE, 'apps:', config?.apps?.length || 0);
      if (config) {
        updateSystemAlertsConfig({
          systemAlertsEnabled: config.systemAlertsEnabled,
          diskAlertsEnabled: config.diskAlertsEnabled,
          ramAlertsEnabled: config.ramAlertsEnabled,
          ramThresholdPercent: config.ramThresholdPercent,
          ramLowAbsoluteAlertEnabled: config.ramLowAbsoluteAlertEnabled,
          language: config.language,
        });
        startAutoBackupWatcher();
      }
      refreshNativeLanguage(config.language);
      desktopCyberBot?.refreshCatalog();
      refreshDesktopToastSurfaceTheme(normalizeSurfaceTheme(config?.surfaceTheme));
      rebuildTrayMenu();
      if (!wasOnboarded && config?.onboardingCompleted === true && !hasSeenTrayPinTip()) {
        scheduleTrayPinTip(1500);
      }
      return true;
    } catch (e: any) {
      console.error('[CONFIG] Error saving:', e?.message || e);
      return false;
    }
  });

  handleMain('loadConfig', async () => {
    try {
      console.log('[CONFIG] Ruta:', CONFIG_FILE);
      const adoptImagePaths = (data: any) => {
        if (!data || typeof data !== 'object') return { data, changed: false };
        const next = { ...data };
        let changed = false;
        for (const key of ['bgImage', 'customSlotImage']) {
          const adopted = adoptLegacyImagePath(next[key]);
          if (adopted !== next[key]) {
            next[key] = adopted;
            changed = true;
          }
        }
        return { data: next, changed };
      };
      const persisted = await configPersistence.read();
      if (persisted) {
        const { data: adopted, changed } = adoptImagePaths(workspaceSettings(persisted));
        if (changed) {
          try {
            await configPersistence.update(current => current
              ? { ...current, bgImage: adopted.bgImage, customSlotImage: adopted.customSlotImage }
              : null);
          } catch (error) {
            console.error('[CONFIG] Could not persist adopted wallpaper paths:', error);
          }
        }
        console.log('[CONFIG] Cargado:', adopted.apps?.length || 0, 'apps');
        return adopted;
      }
      // Migrar desde ruta antigua si existe (antes de app.setName)
      const oldConfig = path.join(app.getPath('appData'), 'cyber-launcher', 'cyber-launcher-config.json');
      if (fs.existsSync(oldConfig)) {
        const raw = await fs.promises.readFile(oldConfig, 'utf-8');
        const data = adoptImagePaths(workspaceSettings(JSON.parse(raw)));
        await configPersistence.update(current => current || data.data);
        return workspaceSettings(await configPersistence.read());
      }
      return null;
    } catch (e) {
      console.error('Error loading config:', e);
      throw e;
    }
  });
}

// =====================================
// SINGLE INSTANCE LOCK
// =====================================
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  // Otra instancia ya está corriendo, cerrar esta
  console.log('[SINGLE-INSTANCE] Otra instancia detectada, cerrando...');
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    console.log('[SINGLE-INSTANCE] Intento de segunda instancia (state=' + windowVisibilityState + ')');
    // Si la segunda instancia fue invocada por el sistema con flag de arranque minimizado, ignorar
    if (hasStartupMinimizedArg(commandLine)) {
      console.log('[SINGLE-INSTANCE] Ignored second-instance launch because it had start-minimized flag');
      return;
    }
    // Apertura manual por el usuario (acceso directo, lanzador, etc.): SIEMPRE mostrar y enfocar
    if (mainWindow) {
      if (!mainWindow.isVisible()) showMainWindow();
      if (mainWindow.isMinimized()) {
        ownRestoreCallId++;
        inOwnRestoreCall = ownRestoreCallId;
        desktopCyberBot?.setLauncherVisible(true);
        mainWindow.restore();
        if (inOwnRestoreCall === ownRestoreCallId) inOwnRestoreCall = 0;
        setImmediate(() => { if (inOwnRestoreCall === ownRestoreCallId) inOwnRestoreCall = 0; });
      }
      mainWindow.focus();
    }
  });
}

// Catch unexpected errors to prevent silent death of intervals/listeners
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught exception:', err?.message, err?.stack);
  try {
    displayDiagnostics.write('uncaught-exception', {
      name: err?.name || 'Error',
      message: String(err?.message || err).slice(0, 500),
      stack: String(err?.stack || '').slice(0, 2000),
    });
  } catch { /* diagnostics must never throw */ }
});
process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled rejection:', reason);
  try {
    const message = reason instanceof Error ? reason.message : String(reason);
    displayDiagnostics.write('unhandled-rejection', {
      message: message.slice(0, 500),
      stack: reason instanceof Error ? String(reason.stack || '').slice(0, 2000) : '',
    });
  } catch { /* diagnostics must never throw */ }
});

// Supervisión de procesos secundarios (GPU, utilidades)
app.on('child-process-gone', (_event, details) => {
  displayDiagnostics.write('child-process-gone', {
    type: details.type,
    reason: details.reason,
    exitCode: details.exitCode,
    ...displayWindowState(),
  });
  if (details.type === 'GPU') {
    console.warn('[GPU] Proceso secundario GPU terminado:', details.reason, 'código:', details.exitCode);
  }
});

app.on('gpu-info-update', () => {
  try {
    const status = app.getGPUFeatureStatus();
    displayDiagnostics.write('gpu-info', {
      compositing: status.gpu_compositing,
      rasterization: status.rasterization,
    });
  } catch (error) {
    displayDiagnostics.write('gpu-info-error', { error: error instanceof Error ? error.name : 'unknown' });
  }
});

// =====================================
// APP LIFECYCLE
// =====================================

app.whenReady().then(() => {
  displayDiagnostics.write('session-start', {
    appVersion: app.getVersion(),
    electronVersion: process.versions.electron || 'unknown',
    windowsVersion: os.release(),
    portable: !!process.env.PORTABLE_EXECUTABLE_DIR,
  });
  // Limpiar cualquier clave residual de desarrollo en el registro de inicio de Windows
  if (process.platform === 'win32') {
    try {
      execFile('reg.exe', ['delete', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', '/v', 'electron.app.Electron', '/f'], { windowsHide: true }, () => {});
    } catch { /* ignore */ }
  }

  setupIpcHandlers();
  buildSystemIndex().catch(err => console.error('[INDEXER] Error building index:', err));
  
  const windowState = loadWindowState();
  if (typeof windowState?.shortcut === 'string') {
    currentShortcut = windowState.shortcut.trim();
  }
  
  // Intentar cargar configuración centralizada (atajo, hotspots, etc.)
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (typeof config.activationShortcut === 'string') {
        currentShortcut = config.activationShortcut.trim();
        console.log('Atajo cargado desde configuración central:', currentShortcut);
      }
      if (typeof config.cyberBotShortcut === 'string') {
        currentCyberBotShortcut = config.cyberBotShortcut.trim();
        console.log('Atajo CyberBot cargado desde configuración central:', currentCyberBotShortcut);
      }
      floatingCyberBotEnabled = config.cyberBotSettings?.floatingEnabled !== false;
      cyberBotPreloadEnabled = config.cyberBotSettings?.preloadFloating !== false;
      if (config.hotspotCorners && Array.isArray(config.hotspotCorners)) {
        hotspotCorners = sanitizeHotspotCorners(config.hotspotCorners);
        console.log('Hotspots cargados desde configuración central:', hotspotCorners);
      }
      if (config.hotspotDelay !== undefined) {
        hotspotDelay = sanitizeHotspotDelay(config.hotspotDelay);
        console.log('Hotspot delay cargado desde configuración central:', hotspotDelay);
      }
      if (config.showTaskbarIcon === true) {
        showTaskbarIcon = true;
        console.log('Taskbar icon habilitado desde configuración central');
      }
      if (config.hideOnBlur !== undefined && config.hideOnBlur !== null) {
        hideOnBlurEnabled = typeof config.hideOnBlur === 'boolean' ? config.hideOnBlur : config.hideOnBlur !== 'false';
        console.log('Hide-on-blur cargado desde configuración central:', hideOnBlurEnabled);
      }
      // (CyberTray config load removed)
    }
  } catch (e) {
    console.error('Error cargando configuración central:', e);
  }
  
  // Configurar el protocolo local-resource para cargar archivos locales
  protocol.handle('local-resource', async (request) => {
    try {
      // Obtener la ruta cruda eliminando el prefijo del protocolo y los parámetros query/hash (?t=...)
      const rawUrl = request.url.split('?')[0].split('#')[0];
      let filePath = decodeURIComponent(rawUrl.replace(/^local-resource:\/\//i, ''));
      
      // En Windows, a veces quedan barras triples o iniciales
      while (filePath.startsWith('/')) {
        filePath = filePath.slice(1);
      }
      
      // Asegurarnos de que las barras sean las del sistema
      filePath = path.normalize(filePath);

      if (!fs.existsSync(filePath)) {
        console.error('ARCHIVO NO ENCONTRADO PARA PROTOCOLO:', filePath);
        return new Response('Not Found', { status: 404 });
      }

      const resolved = resolveAllowedImagePath(filePath, getLocalImageRoots());
      if (!resolved) {
        return new Response('Forbidden', { status: 403 });
      }
      const stat = await fs.promises.stat(resolved);
      if (!stat.isFile()) return new Response('Forbidden', { status: 403 });
      if (stat.size > MAX_LOCAL_IMAGE_BYTES) {
        return new Response('Payload Too Large', { status: 413 });
      }
      const mimeType = imageMimeTypeForPath(resolved);
      if (!mimeType) return new Response('Forbidden', { status: 403 });

      const buffer = await fs.promises.readFile(resolved);
      return new Response(buffer, {
        headers: {
          'Content-Type': mimeType,
          'Cache-Control': localResourceCacheControl(resolved, getIconCacheDir())
        }
      });
    } catch (e) {
      console.error('Error en protocolo local-resource:', e);
      return new Response('Error', { status: 500 });
    }
  });

  createWindow();
  createTray();

  const displayHeartbeat = setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
      displayDiagnostics.write('main-heartbeat', displayWindowState());
      requestVisibleRepaint('periodic');
    }
  }, 30_000);
  displayHeartbeat.unref();

  // Initialize display cache and listen for changes
  updateCachedDisplays();
  screen.on('display-added', updateCachedDisplays);
  screen.on('display-removed', updateCachedDisplays);
  screen.on('display-metrics-changed', updateCachedDisplays);
  screen.on('display-added', (_event, display) => {
    displayDiagnostics.write('display-added', { scaleFactor: display.scaleFactor });
  });
  screen.on('display-removed', () => {
    displayDiagnostics.write('display-removed', { displayCount: screen.getAllDisplays().length });
  });
  screen.on('display-metrics-changed', (_event, display, metrics) => {
    displayDiagnostics.write('display-metrics-changed', {
      scaleFactor: display.scaleFactor,
      metrics: metrics.join(','),
    });
    if (metrics.some(m => m === 'workArea' || m === 'bounds' || m === 'scaleFactor')) {
      syncMaximizedWindowBounds(80);
    }
  });

  // Listen for session lock / suspend to guard hotspots
  powerMonitor.on('lock-screen', () => {
    screenLocked = true;
    resetHotspotGesture();
    displayDiagnostics.write('screen-locked', displayWindowState());
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible() && hideOnBlurEnabled) {
      windowVisibilityState = 'hidden-os';
      hideMainWindow();
    }
  });
  powerMonitor.on('unlock-screen', () => {
    screenLocked = false;
    resetHotspotGesture();
    displayDiagnostics.write('screen-unlocked', displayWindowState());
  });
  powerMonitor.on('suspend', () => {
    systemSuspended = true;
    resetHotspotGesture();
    displayDiagnostics.write('system-suspended', displayWindowState());
  });
  powerMonitor.on('resume', () => {
    systemSuspended = false;
    resetHotspotGesture();
    displayDiagnostics.write('system-resumed', displayWindowState());
  });

  // Auto-update (GitHub Releases via electron-updater)
  let bootAutoUpdate = true;
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (typeof config.autoUpdate === 'boolean') bootAutoUpdate = config.autoUpdate;
    }
  } catch { /* keep default */ }
  initUpdater({
    autoUpdate: bootAutoUpdate,
    getLanguage: getTrayLanguage,
    persistAutoUpdate: async (enabled) => {
      await configPersistence.update(current => current ? { ...current, autoUpdate: enabled } : null);
    },
    isTrustedSender: event => isMainWindowSender(event.sender),
  });

  // Monitorización de salud de sistema (Disco y Memoria RAM en segundo plano)
  let bootAlertsConfig: Parameters<typeof initSystemAlerts>[3] = { language: resolveWorkspaceLanguage({}, app.getLocale()) };
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      if (cfg.cyberBotSettings && typeof cfg.cyberBotSettings === 'object') {
        updateToastDeliverySettings({
          botEnabled: cfg.cyberBotSettings.enabled,
          bannersEnabled: cfg.cyberBotSettings.bannersEnabled,
          chatterLevel: cfg.cyberBotSettings.chatterLevel,
          quietHours: cfg.cyberBotSettings.quietHours,
        });
      }
      bootAlertsConfig = {
        systemAlertsEnabled: cfg.systemAlertsEnabled,
        diskAlertsEnabled: cfg.diskAlertsEnabled,
        ramAlertsEnabled: cfg.ramAlertsEnabled,
        ramThresholdPercent: cfg.ramThresholdPercent,
        ramLowAbsoluteAlertEnabled: cfg.ramLowAbsoluteAlertEnabled,
        language: resolveWorkspaceLanguage(cfg, app.getLocale()),
      };
    }
  } catch { /* keep defaults */ }
  initSystemAlerts(
    () => mainWindow,
    () => getAppIconPath(),
    () => showMainWindow(),
    bootAlertsConfig,
    showSystemAlertOnDesktop
  );

  // Iniciar vigilante de respaldo automático programado
  startAutoBackupWatcher();

  // Iniciar guardia de hotspots
  startHotspotPolling();

  // Vigilar cambios en el archivo de configuracion para sincronizar entre instancias
  let configWatcherReloadTimer: NodeJS.Timeout | null = null;
  let configWatcher: fs.FSWatcher | null = null;
  const startConfigWatcher = () => {
    try {
      // Asegurar que el directorio existe
      const configDir = path.dirname(CONFIG_FILE);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }
      // Si el archivo no existe aun, no podemos vigilarlo directamente; vigilar el directorio
      if (!fs.existsSync(CONFIG_FILE)) {
        console.log('[WATCH] Config file does not exist yet, watching directory');
      }
      // Watch the parent: atomic replacement changes file identity, and a file
      // watcher can retain a Windows handle to the destination being replaced.
      const watchTarget = configDir;
      configWatcher?.close();
      configWatcher = fs.watch(watchTarget, (eventType, filename) => {
        // Ignorar cambios generados por esta misma instancia al guardar
        if (configPersistence.isBusy) {
          console.log('[WATCH] Ignoring self-triggered change');
          return;
        }
        const relevant = filename === null || filename.toString() === path.basename(CONFIG_FILE);
        if (!relevant) return;
        if (eventType === 'change' || eventType === 'rename') {
          if (configWatcherReloadTimer) clearTimeout(configWatcherReloadTimer);
          configWatcherReloadTimer = setTimeout(() => {
            // Doble chequeo: si entre tanto guardamos nosotros mismos, no recargar
            if (configPersistence.isBusy) {
              console.log('[WATCH] Skipping reload because we are saving');
              return;
            }
            console.log('[WATCH] External config file change detected, sending reload-config');
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('reload-config');
            }
          }, 250);
        }
      });
      console.log('[WATCH] Started watching config for external changes');
    } catch (e) {
      console.error('[WATCH] Error setting up config watcher:', e);
    }
  };
  startConfigWatcher();
  app.once('before-quit', () => {
    try { configWatcher?.close(); } catch { /* already closed */ }
    configWatcher = null;
    if (configWatcherReloadTimer) {
      clearTimeout(configWatcherReloadTimer);
      configWatcherReloadTimer = null;
    }
  });

  // Registrar atajo global
  registerGlobalShortcut(currentShortcut);
  registerCyberBotGlobalShortcut(currentCyberBotShortcut, floatingCyberBotEnabled);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}).catch((error) => {
  // Un arranque que falla era un unhandled rejection: sin ventana y sin
  // mensaje. La causa se muestra al usuario.
  const text = error instanceof Error ? error.stack || error.message : String(error);
  console.error('[MAIN] startup failed:', text);
  dialog.showErrorBox('CyberLauncher', nativeText('native_startup_failed', { detail: text.slice(0, 600) }));
  app.exit(1);
});

app.on('window-all-closed', () => {
  // No cerrar, mantener en tray
});

app.on('before-quit', () => {
  displayDiagnostics.write('session-quit', displayWindowState());
  isQuitting = true;
  flushWindowStateSave();
  if (trayMenuPrewarmTimer) { clearTimeout(trayMenuPrewarmTimer); trayMenuPrewarmTimer = null; }
  if (trayPinTipTimer) { clearTimeout(trayPinTipTimer); trayPinTipTimer = null; }
  systemSearchService?.dispose();
  systemSearchService = null;
  desktopCyberBot?.dispose();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  stopHotspotPolling();
  windowsHotspotCursor?.stop();
  stopSystemAlerts();
  stopAutoBackupWatcher();
});

// Win+Up / Win+Down are Windows gestures: the shell performs them and the key
// never reaches the app. A frameless window can be left out of them, so the
// same action runs here when the key does arrive, instead of doing nothing.
function applyWindowsSnapFallback(window: BrowserWindow, input: Electron.Input): boolean {
  if (input.type !== 'keyDown' || !input.meta) return false;
  if (input.alt || input.control || input.shift) return false;
  if (input.key !== 'Up' && input.key !== 'Down') return false;
  if (window.isDestroyed() || window.isFullScreen()) return false;
  if (!window.isMaximizable() && !window.isMinimizable()) return false;

  if (input.key === 'Up') {
    if (window.isMaximizable() && !window.isMaximized()) window.maximize();
  } else if (window.isMaximized()) {
    window.unmaximize();
  } else if (window.isMinimizable()) {
    window.minimize();
  }
  return true;
}

// Alt+F4 is the close shortcut even when the X hides the launcher in the tray.
app.on('browser-window-created', (_event, win) => {
  // Alt+Tab (or any other focus loss) swallows the Alt keyup, so a stale flag
  // would turn a later X click into an explicit quit.
  win.on('blur', () => {
    altHeld = false;
  });
  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'Alt') altHeld = input.type !== 'keyUp';
    if (input.type === 'keyDown' && input.alt && input.key === 'F4') {
      event.preventDefault();
      isQuitting = true;
      app.quit();
      return;
    }
    if (applyWindowsSnapFallback(win, input)) event.preventDefault();
  });
});
