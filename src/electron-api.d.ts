import type { LaunchResult } from './launchFlow';
import type { StoreAppDiscoveryProgress } from '../shared/storeApps';
import type { UwpImportAppPreview } from './components/UwpImportConfirmModal';
import type { BackupItem } from '../shared/backup';
import type { DesktopCyberBotCatalog } from '../shared/desktopCyberBot';
import type { PendingUpdate, UpdateCheckResult } from './updateState';
import type { SystemSearchOptions, SystemSearchResponse } from '../shared/systemSearch';
import type { CyberBotSearchResponse } from '../shared/cyberBotSearch';
import type { TrayRecentItem, TrayRecentType } from '../shared/trayRecents';

/**
 * Contract of the bridge exposed by electron/preload.ts. The preload is the
 * source of truth; keep this interface in sync with it instead of redeclaring
 * the API inside a component.
 */
export interface ElectronAPI {
  platform: string;
  starRepository: () => Promise<'starred' | 'opened'>;
  launchApp: (path: string, isAdmin?: boolean, keepWindowOpen?: boolean) => Promise<LaunchResult>;
  getAdminLaunchSupport: (targets: string[]) => Promise<Record<string, boolean>>;
  showNotification?: (options: { title: string; body: string }) => Promise<boolean>;
  getUwpApps: (onProgress?: (progress: StoreAppDiscoveryProgress) => void) => Promise<UwpImportAppPreview[]>;
  selectFile: (options?: { filters?: Array<{ name: string; extensions: string[] }> }) => Promise<{ name: string; path: string; iconPath?: string } | null>;
  selectFolder: () => Promise<{ name: string; path: string; iconPath?: string } | null>;
  locateAppPath: (previousPath?: string) => Promise<string | null>;
  selectImage: () => Promise<string | null>;
  getMonitors: () => Promise<Array<{ id: string; label: string; isPrimary: boolean; bounds: any; size: any }>>;
  setMonitor: (monitorId: string) => Promise<void>;
  registerShortcut: (shortcut: string) => Promise<{ success: boolean; shortcut: string }>;
  registerCyberBotShortcut?: (shortcut: string, enabled: boolean) => Promise<{ success: boolean; shortcut: string }>;
  setDesktopCyberBotPreload?: (enabled: boolean) => void;
  windowMinimize: () => Promise<void>;
  windowMaximizeToggle: () => Promise<void>;
  windowClose: () => Promise<void>;
  windowHideToTray: () => Promise<void>;
  quitApp: () => void;
  isLauncherVisible?: () => Promise<boolean>;
  setAutoLaunch: (enabled: boolean, startMinimized?: boolean) => Promise<{ success: boolean; enabled: boolean; startMinimized?: boolean }>;
  setHideOnBlur: (enabled: boolean) => Promise<{ success: boolean; enabled: boolean }>;
  setUiModalOpen: (open: boolean) => Promise<{ success: boolean; open: boolean }>;
  setPowerScheduleNotice: (notice: { pending: boolean; message: string }) => Promise<boolean>;
  verifyBrokenApps: (apps: Array<{ path: string; name: string }>) => Promise<Array<{ path: string; name: string }>>;
  setShowTaskbarIcon: (enabled: boolean) => Promise<{ success: boolean; enabled: boolean }>;
  getSystemInfo: () => Promise<{ memory: { total: number; used: number; percent: number }; cpu: { model: string; cores: number }; uptime: number }>;
  getDiskInfo: () => Promise<Array<{ drive: string; total: number; free: number; used: number; percent: number }>>;
  resolveFilePath: (filePath: string) => Promise<{ name: string; path: string; ext: string; exists: boolean; iconPath: string; isDirectory?: boolean; debug?: any } | null>;
  refreshAppIcon: (appPath: string) => Promise<{ success: boolean; iconPath?: string; resolvedPath?: string; error?: string }>;
  refreshAllAppIcons: (apps: Array<{ id: number; path?: string; iconPath?: string }>, force?: boolean) => Promise<{ success: boolean; updatedIcons: Record<number, string>; cleanedCount: number; error?: string }>;
  openFileLocation: (filePath: string) => Promise<{ success: boolean; error?: string }>;
  searchSystemFiles: (query: string, options?: SystemSearchOptions) => Promise<SystemSearchResponse>;
  searchCyberBotFiles: (query: string, locale?: string) => Promise<CyberBotSearchResponse>;
  openCyberBotResult: (path: string) => Promise<LaunchResult>;
  showAllCyberBotResults: (query: string) => Promise<void>;
  onCyberBotSystemResults: (callback: (query: string) => void) => () => void;
  getIndexerSettings: () => Promise<{ enabled: boolean; maxDepth: number; paths: string[]; includeHiddenFolders?: boolean; indexHiddenContent?: boolean }>;
  saveIndexerSettings: (settings: { enabled: boolean; maxDepth: number; paths: string[]; includeHiddenFolders?: boolean; indexHiddenContent?: boolean; _migrateDotfolders2026?: boolean }) => Promise<boolean>;
  getIndexerStats: () => Promise<{ status: 'ONLINE' | 'OFFLINE' | 'INDEXING'; totalFiles: number }>;
  selectIndexerFolder: () => Promise<string | null>;
  getSystemDrives: () => Promise<string[]>;
  getPathForFile: (file: File) => string;
  getImageData: (filePath: string) => Promise<string | null>;
  setHotspots: (corners: string[], delay: number, disableInFullscreen?: boolean) => Promise<{ success: boolean }>;
  openDevTools: () => Promise<{ success: boolean }>;
  openTaskbarSettings: () => Promise<{ success: boolean; error?: string }>;
  systemPowerAction?: (action: 'shutdown' | 'restart' | 'sleep' | 'lock' | 'signout', force?: boolean) => Promise<{ success: boolean; error?: string }>;
  showTrayPinTip?: () => Promise<{ success: boolean }>;
  getSeenTrayPinTip?: () => Promise<boolean>;
  isTrayPinTipVisible?: () => Promise<boolean>;
  exportConfig: (jsonData: string) => Promise<string | null>;
  importConfig: () => Promise<string | null>;
  backupNow?: () => Promise<{ ok: boolean; file?: string; error?: string }>;
  listBackups?: () => Promise<Array<BackupItem>>;
  openBackupsFolder?: () => Promise<string>;
  selectBackupsFolder?: () => Promise<string | null>;
  restoreBackup?: (fileName: string) => Promise<{ success: boolean; content?: string; error?: string }>;
  deleteBackup?: (fileName: string) => Promise<{ success: boolean; error?: string }>;
  getBackupStatus?: () => Promise<{ config: { enabled: boolean; hours: number; keep: number; last: string | null; customFolder: string | null }; backupsDir: string; defaultBackupsDir: string }>;
  onBackupCompleted?: (callback: (data: { at: string; file: string }) => void) => () => void;
  saveConfig: (config: any) => Promise<boolean>;
  loadConfig: () => Promise<any | null>;
  getConfigPath: () => Promise<string>;
  openDataFolder: () => Promise<void>;
  onReloadConfig: (callback: () => void) => () => void;
  onLauncherShown: (callback: () => void) => () => void;
  onLauncherHidden?: (callback: () => void) => () => void;
  showCyberBotAvatarContextMenu?: () => Promise<boolean>;
  setAlwaysOnTop: (enabled: boolean) => Promise<{ success: boolean }>;
  setRendererAwake: (awake: boolean) => Promise<{ success: boolean; awake: boolean }>;
  reportDisplayHeartbeat?: (report: { visibility: 'visible' | 'hidden'; rootMounted: boolean; surfaceMounted: boolean; surfaceChildren: number; surfaceOpacity: number | null; devicePixelRatio: number }) => void;
  registerAppShortcuts: (shortcuts: Array<{ id: number; path: string; shortcut: string; isAdmin: boolean; name?: string; icon?: string }>) => Promise<{ success: boolean }>;
  onAppLaunchedViaHotkey?: (callback: (data: { id?: number; path: string; name?: string; type?: string; icon?: string; isAdmin?: boolean; adminUnsupported?: boolean; windowHidden?: boolean; pinned?: boolean; success?: boolean; error?: string; code?: LaunchResult['code']; source?: 'desktop-cyberbot' | 'integrated-cyberbot' }) => void) => () => void;
  runShellCommand: (command: string, opts?: { shellType?: 'powershell' | 'cmd'; cwd?: string }) => Promise<{ success: boolean; cmdId?: string; cwd?: string; error?: string }>;
  getConsoleCwd?: () => Promise<string>;
  setConsoleCwd?: (targetPath: string) => Promise<{ success: boolean; cwd: string; error?: string }>;
  openPath?: (targetPath: string) => Promise<string>;
  openExternalTerminal?: (targetPath?: string) => Promise<boolean>;
  killShellCommand?: (cmdId?: string) => Promise<boolean>;
  terminalStart?: (options: { id: string; shell: 'powershell' | 'cmd'; cwd: string; cols: number; rows: number }) => Promise<{ success: boolean; cwd?: string; error?: string }>;
  terminalWrite?: (id: string, data: string) => void;
  terminalResize?: (id: string, cols: number, rows: number) => void;
  terminalClose?: (id: string) => Promise<boolean>;
  onTerminalData?: (callback: (event: { id: string; data: string }) => void) => () => void;
  onTerminalExit?: (callback: (event: { id: string; exitCode: number }) => void) => () => void;
  onShellOutput: (callback: (data: { id: string; type: 'stdout' | 'stderr'; text: string }) => void) => () => void;
  onShellExit: (callback: (data: { id: string; exitCode: number; cwd?: string }) => void) => () => void;
  onAlwaysOnTopBlurAttempt: (callback: (reason: 'blur' | 'hide-attempt') => void) => () => void;
  onOpenAddApp?: (callback: () => void) => () => void;
  onOpenStoreImporter?: (callback: () => void) => () => void;
  onOpenSettings: (callback: () => void) => () => void;
  onOpenAbout: (callback: (opts?: { checkUpdates?: boolean }) => void) => () => void;
  onOpenShortcuts?: (callback: () => void) => () => void;
  setDesktopCyberBotCatalog?: (catalog: DesktopCyberBotCatalog) => void;
  setTrayRecents?: (items: Array<{ name: string; path: string; type?: TrayRecentType; isAdmin?: boolean; iconPath?: string }>) => Promise<{ success: boolean; recents?: TrayRecentItem[] }>;
  updateTraySettings?: (settings: { showTrayRecents?: boolean; showSuiteRecommendations?: boolean }) => Promise<{ success: boolean }>;
  getAppVersions: () => Promise<{
    app: string; electron: string; chrome: string; node: string;
    platform: string; arch: string; osRelease: string; osType: string;
    isPortable?: boolean;
  }>;
  copyDiagnostics: (language?: string) => Promise<boolean>;
  getUpdateStatus: () => Promise<PendingUpdate | null>;
  checkForUpdates: () => Promise<UpdateCheckResult>;
  downloadUpdate: (version: string) => Promise<void>;
  cancelUpdateDownload: (version: string) => Promise<void>;
  installUpdate: (version: string) => Promise<void>;
  setAutoUpdate: (enabled: boolean) => Promise<{ success: boolean; enabled: boolean }>;
  openExternal: (url: string) => Promise<{ success: boolean; error?: string }>;
  onUpdateStatus: (callback: (status: PendingUpdate | null) => void) => () => void;
  onSystemAlertToast?: (callback: (data: { type: 'disk' | 'ram'; title: string; message: string; level: 'warning' | 'critical' }) => void) => () => void;
  onSystemAlertAction?: (callback: (data: { type: 'disk' | 'ram' }) => void) => () => void;
  showDesktopToast?: (payload: {
    type: 'imminent' | 'success' | 'error' | 'warning' | 'info';
    taskId?: string;
    countdownSeconds?: number;
    title: string;
    detail?: string;
    level?: 'warning' | 'critical';
    brandTag?: string;
    action?: string;
    actionLabel?: string;
    actionLabelLaunch?: string;
    actionLabelCancel?: string;
    botUnavailable?: boolean;
    releaseUrl?: string;
    releaseLabel?: string;
    dismissLabel?: string;
    persistent?: boolean;
    source?: 'launch';
    essential?: boolean;
  }) => Promise<boolean>;
  setToastPreferences?: (settings: {
    botEnabled: boolean;
    bannersEnabled: boolean;
    chatterLevel: 'full' | 'minimal';
    quietHours: { enabled: boolean; from: string; to: string };
  }) => Promise<boolean>;
  hideDesktopToast?: () => Promise<boolean>;
  onCancelScheduledTask?: (callback: (taskId: string) => void) => () => void;
  onLaunchScheduledNow?: (callback: (taskId: string) => void) => () => void;
  onOpenHudAction?: (callback: (target: string) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
