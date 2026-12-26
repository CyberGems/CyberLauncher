import { changeWorkspaceLanguage, normalizeWorkspaceConfig, readWorkspaceCache, workspaceSettings } from '../shared/i18n/workspace';
import { DEFAULT_LANGUAGE, LANGUAGES, languageInfo, resolveLanguage } from '../shared/i18n/languages';
import React, { useState, useEffect, useEffectEvent, useLayoutEffect, useRef, useCallback, useMemo, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { translations, TranslationKey } from './locales';
import { formatRelativeTime } from './historyRelativeTime';
import { applyRefreshedIcons } from './iconRefresh';
import { getVisibleSettingsTabs, nextSettingsTab } from './settingsTabs';
import { createDefaultIndexerSettings, driveIndexCoverage, toggleIndexedDrive } from '../shared/indexerSettings';
import { dropShortcutName } from '../shared/drop-target.ts';
import { shortcutFromKeyEvent } from '../shared/shortcuts';
import { BrandIcon, BrandWordmark } from './components/BrandIcon';
import { IndexerDriveButton } from './components/IndexerDriveButton';
import {
  DEFAULT_BG_IMAGE,
  PRESET_IMAGES,
  normalizeBgImage,
  normalizeBgType,
  lightPresetImage,
  toPackagedAssetUrl,
  toPresetThumbnailUrl,
  toThumbnailUrl,
} from '../shared/backgrounds';
import { normalizeSurfaceTheme, type SurfaceTheme } from '../shared/surface';
import {
  ACCENT_TINT_IDS,
  DEFAULT_ACCENT_TINT,
  accentTintForSurface,
  applyAccentTint,
  normalizeAccentTint,
  type AccentTintId,
} from '../shared/tints';

const ACCENT_TINT_LABEL_KEYS = {
  cyan: 'app_tint_cyan',
  blue: 'app_tint_blue',
  violet: 'app_tint_violet',
  pink: 'app_tint_pink',
  rose: 'app_tint_rose',
  red: 'app_tint_red',
  coral: 'app_tint_coral',
  amber: 'app_tint_amber',
  green: 'app_tint_green',
  silver: 'app_tint_silver',
} as const satisfies Record<AccentTintId, string>;
import {
  ALL_CATEGORY_ID,
  UNCATEGORIZED_ID,
  getDefaultCategories,
  getPresetCategoryName,
  ensureUncategorizedCategory,
  resolveCategoryDisplayName,
  doesAppMatchCategory,
  resolveAppCategoryDisplayName,
  resolveCategoryStorageValue,
  type CategoryLang,
  type CategoryRecord,
  updateCategoryName,
} from '../shared/categories';
import Tooltip from './Tooltip';
import { ToggleSwitch } from './components/ToggleSwitch';
import { CustomSelect, type CustomSelectOption } from './components/CustomSelect';
import type { UwpImportAppPreview, UwpImportPins } from './components/UwpImportConfirmModal';
import { StoreImporterCard } from './components/StoreImporterCard';
import { StoreImporterModal } from './components/StoreImporterModal';
import { AppConfirmModals } from './components/AppConfirmModals';
import { useDialogFocusTrap } from './components/useDialogFocusTrap';
import { CyberAnalogClock } from './components/CyberAnalogClock';
import { MODAL_SHADOW_AMBER, MODAL_SHADOW_CYAN } from './components/modalTheme';

const QUIET_HOUR_OPTIONS: CustomSelectOption[] = Array.from({ length: 24 }, (_, hour) => {
  const formatted = `${String(hour).padStart(2, '0')}:00`;
  return { value: formatted, label: formatted };
});
import CyberTerminal from './CyberTerminal';
import AboutModal from './AboutModal';
import UpdateNotice from './UpdateNotice';
import { useUpdateNotice } from './useUpdateNotice';
import { EnterKeyBadge, EscKeyBadge } from './KeyBadge';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import CommandPalette, { type CommandPaletteItem } from './CommandPalette';
import {
  Terminal, Globe, Lock, MousePointer2, Star,
  Search, Grid, List as ListIcon, Plus, Clock, History, Settings, Layers,
  Minus, Square, X, ChevronRight, ChevronDown, ChevronLeft, LayoutGrid, Image as ImageIcon,
  Palette, Wallpaper, Link, Keyboard, PenBox, Pencil, Trash2,
  Wifi, BatteryMedium, Volume2, Info, Monitor, Upload, Cpu,
  HardDrive, Minimize2, Shrink, Download, Power, FileJson, Package, Hexagon,
  FolderOpen, FolderPlus, Eye, EyeOff, Pin, Play, Pause, Timer, SlidersHorizontal, TerminalSquare,
  Folder, File, Shield, ExternalLink, ArrowDownAZ, ArrowUpZA, RotateCcw,
  RefreshCw, Calculator, Activity, FileText, PackagePlus,
  MoreHorizontal, Heart, User, HelpCircle, Tag, BookOpen, Copy, Check, Calendar, ArrowDown, ChevronUp, LoaderCircle,
  Archive, Database, Sparkles, FolderSearch, Moon, LogOut, Command, PanelLeft, PanelRight, AlertTriangle,
  Bot, BotOff, Zap, BrushCleaning, Bug, Gem, ClipboardCopy, type LucideIcon
} from 'lucide-react';
import { CyberBot } from './components/companion/CyberBot';
import { CyberBotPrompt } from './components/companion/CyberBotPrompt';
import { useCyberBotFarewell } from './components/companion/useCyberBotFarewell';
import { getCyberBotMarqueeStatusMessages } from './components/companion/cyberBotBehavior';
import { createCyberBotReturnController, createCyberBotNoticeLedger, type CyberBotReturnGesture } from './components/companion/cyberBotReturn';
import { cyberBotNotificationEmotion } from './components/companion/cyberBotNotice';
import { CyberManagerRecommendation } from './components/CyberManagerRecommendation';
import { isInQuietHours, useCyberBot } from './components/companion/useCyberBot';
import { TextFieldContextMenu } from './components/TextFieldContextMenu';
import { SettingsSearch } from './components/SettingsSearch';
import { OnboardingModal } from './components/OnboardingModal';
import { MissingShortcutModal } from './components/MissingShortcutModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { OverflowMarquee } from './components/OverflowMarquee';
import { useLauncherVisibility } from './useLauncherVisibility';
import { CYBERBOT_NAME_MAX_LENGTH, isCyberBotNamePromptDue, normalizeCyberBotName } from './components/companion/cyberBotName';
import { isCyberBotDefaultSetup, isCyberBotSetupInviteDue } from './components/companion/cyberBotSetup';
import { chooseNotificationChannel } from './notificationRouting';
import {
  chooseLaunchSpeechChannel,
  PIN_BLUR_REMINDER_DELAY_MS,
  shouldMentionPinOnLaunch,
  shouldRemindPinOnBlur,
  type LaunchResult,
} from './launchFlow';
import type { CyberBotTopic } from './components/companion/cyberBotPhrases';
import {
  DEFAULT_AUTO_BACKUP_KEEP,
  parseBackupHours,
  parseBackupKeep,
  parseScheduledTasks,
  type BackupItem,
} from '../shared/backup';
import {
  DEFAULT_TASKBAR_APP_IDS,
  DEFAULT_FAVORITE_APP_IDS,
  getDefaultWindowsApps,
  localizeLaunchHistoryNames,
  localizeStockAppNames,
  type LauncherApp,
} from '../shared/defaultApps';
import { resolveEmbeddedIconsInBrowser } from '../shared/backupIconsBrowser';

export { DEFAULT_TASKBAR_APP_IDS, DEFAULT_FAVORITE_APP_IDS, getDefaultWindowsApps, localizeStockAppNames };

// (CyberTray import removed)

const DEFAULT_ACTIVATION_SHORTCUT = 'Alt+Shift+L';
const DEFAULT_CYBERBOT_SHORTCUT = 'Alt+Shift+B';

export const CyberLogo = ({ className = "w-6 h-6", animated = false }: { className?: string, animated?: boolean }) => (
  <BrandIcon className={className} animated={animated} />
);

// --- MOCK DATA ---
const UNCATEGORIZED_NAME = getPresetCategoryName(UNCATEGORIZED_ID, DEFAULT_LANGUAGE);

const getSystemLanguage = () => typeof navigator !== 'undefined' ? navigator.language : undefined;

const INITIAL_CATEGORIES: CategoryRecord[] = getDefaultCategories(DEFAULT_LANGUAGE);

const emptyEditForm = (defaultCategory: string = UNCATEGORIZED_NAME) => ({
  name: '',
  path: '',
  iconPath: '',
  category: defaultCategory,
  isAdmin: false,
  shortcut: '',
  pinToFavorites: false,
  pinToTaskbar: false,
});

function withShortcut(label: ReactNode, shortcut: string): ReactNode {
  return (
    <>
      <span>{label}</span>
      <kbd className="tooltip-shortcut">{shortcut}</kbd>
    </>
  );
}

/** Default Windows apps populated for clean installs (user removable). */
const INITIAL_APPS: LauncherApp[] = getDefaultWindowsApps(DEFAULT_LANGUAGE);
const DEFAULT_APP_ICON_BY_ID: Record<number, string> = Object.fromEntries(
  INITIAL_APPS
    .filter((app): app is LauncherApp & { icon: string } => typeof app.icon === 'string' && app.icon.length > 0)
    .map(app => [app.id, app.icon])
);
export const sanitizeAppsForSave = <T extends { icon?: any }>(list: T[]) =>
  list.map(({ icon, ...rest }) => (typeof icon === 'string' ? { ...rest, icon } : rest));
export const restoreDefaultAppIcons = <T extends { id: number; icon?: any }>(list: T[]): T[] =>
  list.map(app => (app.icon || !DEFAULT_APP_ICON_BY_ID[app.id] ? app : { ...app, icon: DEFAULT_APP_ICON_BY_ID[app.id] }));

const DEFAULT_SETUP_APP_IDS = new Set(INITIAL_APPS.map(app => app.id));
const DEFAULT_SETUP_CATEGORY_IDS = new Set(INITIAL_CATEGORIES.map(category => category.id));

const APPEARANCE_PREVIEW_IDLE_MS = 3000;

const PRESET_GRADIENTS = [
  'linear-gradient(to bottom right, #0f2027, #203a43, #2c5364)',
  'linear-gradient(to bottom right, #000000, #434343)',
  'linear-gradient(to bottom right, #141e30, #243b55)',
  'linear-gradient(to bottom right, #0f172a, #3b82f6)',
];
/** Light-surface twins, same index/order as PRESET_GRADIENTS. */
const PRESET_GRADIENTS_LIGHT = [
  'linear-gradient(to bottom right, #dcecf1, #c3d9e4, #9fc3d6)',
  'linear-gradient(to bottom right, #f4f4f5, #cfcfd6)',
  'linear-gradient(to bottom right, #dfe7f2, #c2d2e6, #9db8d4)',
  'linear-gradient(to bottom right, #d8e6fc, #a9c8f5)',
];

const CyberIcon = ({ className, style }: { className?: string, style?: React.CSSProperties }) => (
  <div className={`relative ${className} flex items-center justify-center p-0.5`} style={style}>
    <Hexagon className="absolute inset-0 w-full h-full text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" strokeWidth={1.5} />
    <div className="relative z-10 flex items-center justify-center">
      <span className="text-cyan-400 font-cyber font-bold text-[14px] leading-none -mt-0.5">&gt;_</span>
    </div>
  </div>
);

const LUCIDE_ICONS: Record<string, React.FC<any>> = {
  Calculator,
  Palette,
  Settings,
  Folder,
  Cpu,
  Activity,
  Package,
  Terminal,
  TerminalSquare,
  Wifi,
  FileText,
};

const AppIcon = ({ app, className, style, strokeWidth, broken, brokenLabel, miniBadge }: { app: any, className?: string, style?: React.CSSProperties, strokeWidth?: number, broken?: boolean, brokenLabel?: string, miniBadge?: boolean }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [app.iconPath]);

  let content: React.ReactNode;
  // 1. Usar imagen personalizada (Base64 o local) si existe
  if (app.iconPath && !imgFailed) {
    content = (
      <img
        src={app.iconPath}
        alt=""
        onError={() => setImgFailed(true)}
        className={`${className} object-contain`}
        style={style}
        draggable="false"
      />
    );
  } else {
    // 2. Usar componente de Lucide si es válido o mapear por nombre de icono
    if (typeof app.icon === 'function') {
      const IconComponent = app.icon;
      content = <IconComponent className={className} style={style} strokeWidth={strokeWidth} />;
    } else if (typeof app.icon === 'string' && LUCIDE_ICONS[app.icon]) {
      const IconComponent = LUCIDE_ICONS[app.icon];
      content = <IconComponent className={className} style={style} strokeWidth={strokeWidth} />;
    } else {
      const builtInIconName = typeof app?.id === 'number' ? DEFAULT_APP_ICON_BY_ID[app.id] : undefined;
      if (builtInIconName && LUCIDE_ICONS[builtInIconName]) {
        const IconComponent = LUCIDE_ICONS[builtInIconName];
        content = <IconComponent className={className} style={style} strokeWidth={strokeWidth} />;
      } else {
        // 3. Fallback: El ícono global de CyberLauncher (Componente SVG Real)
        content = <CyberIcon className={className} style={style} />;
      }
    }
  }

  if (!broken) return content;
  // Keep the marker inside the icon bounds so compact lists do not clip it.
  const markedIcon = (
    <span className="relative inline-flex shrink-0">
      <span className="inline-flex opacity-60">{content}</span>
      <span
        className={`absolute top-0 right-0 rounded-full bg-amber-400 border border-slate-800 ${
          miniBadge ? 'w-1.5 h-1.5' : 'w-2 h-2'
        }`}
        role="img"
        aria-label={brokenLabel}
      />
    </span>
  );

  return <Tooltip label={brokenLabel}>{markedIcon}</Tooltip>;
};

const isElectron = !!window.electronAPI;

/** Pause visual-only timers while the BrowserWindow is hidden (tray). */
function useDocumentVisible() {
  const [visible, setVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
  );
  useEffect(() => {
    const sync = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return visible;
}

const playCyberBeep = () => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1760, ctx.currentTime + 0.12);
    
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
  } catch (e) {
    console.error('Audio synthesis failed:', e);
  }
};

const RESOURCE_ALERT_THRESHOLD = 85;
const RESOURCE_CRITICAL_THRESHOLD = 95;

const resourceBadgeTone = {
  critical: 'bg-rose-500/90 hover:bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.35)] hover:shadow-[0_0_18px_rgba(244,63,94,0.7)] hover:border-rose-200/50',
  warning: 'bg-amber-400/90 hover:bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.35)] hover:shadow-[0_0_18px_rgba(251,191,36,0.7)] hover:border-amber-200/50',
  normal: 'bg-cyan-400/85 hover:bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.3)] hover:shadow-[0_0_18px_rgba(34,211,238,0.7)] hover:border-cyan-200/50',
};

function ResourceBadge({ icon: Icon, label, usage, value, tone, shortcut, onClick }: {
  icon: LucideIcon;
  label: string;
  usage: string;
  value: string;
  tone: keyof typeof resourceBadgeTone;
  shortcut: string;
  onClick: () => void;
}) {
  const usageId = React.useId();
  return (
    <>
      <Tooltip label={<><span>{label}</span><span className="text-slate-300">{usage}</span><kbd className="tooltip-shortcut">{shortcut}</kbd></>}
        placement="bottom" showOnFocus>
        <button type="button" aria-label={label} aria-describedby={usageId} aria-keyshortcuts={shortcut.replace('Ctrl', 'Control')}
          onClick={onClick}
          className={`group flex items-center gap-1 shrink-0 px-2 py-1 sm:px-2.5 sm:py-1.5 text-slate-900 rounded-lg border border-transparent cursor-pointer transition-[background-color,box-shadow,border-color,transform] duration-300 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${resourceBadgeTone[tone]}`}>
          <Icon aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 group-hover:scale-115 group-hover:rotate-12" />
          <span aria-hidden="true" className="launcher-header-resource-value text-xs font-digits font-bold tracking-wider tabular-nums">{value}</span>
        </button>
      </Tooltip>
      <span id={usageId} className="sr-only">{usage}</span>
    </>
  );
}

interface ResourceMonitorProps {
  t: (key: TranslationKey, variables?: Record<string, string>) => string;
  onClick: () => void;
}

const SystemMonitor = React.memo(({ t, onClick }: ResourceMonitorProps) => {
  const [memPercent, setMemPercent] = useState<number | null>(null);
  const visible = useDocumentVisible();

  useEffect(() => {
    if (!visible) return;
    const fetchMem = async () => {
      try {
        if (isElectron) {
          const info = await window.electronAPI!.getSystemInfo();
          setMemPercent(info.memory.percent);
        } else {
          console.warn('Electron API not found, using fallback monitor');
          if ((performance as any).memory) {
            const used = (performance as any).memory.usedJSHeapSize / (1024 * 1024);
            setMemPercent(Math.round(used / 100));
          } else {
            setMemPercent(prev => !prev ? 42 : Math.max(20, Math.min(90, prev + (Math.random() * 6 - 3))));
          }
        }
      } catch (err) {
        console.error('Error fetching RAM info:', err);
      }
    };
    fetchMem();
    const interval = setInterval(fetchMem, 10000);
    return () => clearInterval(interval);
  }, [visible]);

  const percent = memPercent === null ? null : Math.round(memPercent);
  const usage = percent === null ? t('header_resource_unavailable') : t('header_memory_usage', { percent: String(percent) });
  const tone = (memPercent ?? 0) >= RESOURCE_CRITICAL_THRESHOLD ? 'critical'
    : (memPercent ?? 0) >= RESOURCE_ALERT_THRESHOLD ? 'warning' : 'normal';

  return (
    <ResourceBadge icon={Cpu} label={t('hud_system')} usage={usage} value={percent === null ? '--' : `${percent}%`}
      tone={tone} shortcut="Ctrl+H" onClick={onClick} />
  );
});

const DiskMonitor = React.memo(({ t, onClick }: ResourceMonitorProps) => {
  const [disks, setDisks] = useState<Array<{ drive: string; total: number; free: number; used: number; percent: number }>>([]);
  const visible = useDocumentVisible();

  useEffect(() => {
    if (!visible) return;
    const fetchDisks = async () => {
      if (isElectron) {
        const info = await window.electronAPI!.getDiskInfo();
        setDisks(info);
      } else {
        // Fallback para navegador
        setDisks([
          { drive: 'C:', total: 500, free: 275, used: 225, percent: 45 },
          { drive: 'D:', total: 1000, free: 180, used: 820, percent: 82 },
        ]);
      }
    };
    fetchDisks();
    const interval = setInterval(fetchDisks, 30000);
    return () => clearInterval(interval);
  }, [visible]);

  const mainDisk = disks[0];
  const usage = mainDisk ? t('header_disk_usage', { drive: mainDisk.drive, percent: String(mainDisk.percent) }) : t('header_resource_unavailable');

  return (
    <ResourceBadge icon={HardDrive} label={t('hud_storage')} usage={usage} value={mainDisk ? `${mainDisk.percent}%` : '--'}
      tone={(mainDisk?.percent ?? 0) >= RESOURCE_ALERT_THRESHOLD ? 'warning' : 'normal'} shortcut="Ctrl+D" onClick={onClick} />
  );
});

const UptimeMonitor = React.memo(() => {
  const [uptime, setUptime] = useState<number>(0);
  const visible = useDocumentVisible();

  useEffect(() => {
    if (!visible) return;
    const fetchUptime = async () => {
      if (isElectron) {
        const info = await window.electronAPI!.getSystemInfo();
        setUptime(info.uptime);
      }
    };
    fetchUptime();
    const interval = setInterval(fetchUptime, 30000);
    return () => clearInterval(interval);
  }, [visible]);

  const h = Math.floor(uptime / 3600);
  const m = Math.floor((uptime % 3600) / 60);

  return (
    <span className="text-[13px] font-mono text-slate-400 tracking-wide tabular-nums">
      {h > 0 ? `${h}h ${m}m` : `${m}m`}
    </span>
  );
});

const TITLEBAR_TOOL_CLASS = 'relative flex items-center justify-center w-7 h-7 shrink-0 rounded-md cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400';

function ShortcutActionButton({ icon: Icon, label, disabled = false, onClick }: {
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip label={disabled ? null : label} placement="top">
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className="settings-action w-10 shrink-0 self-stretch px-0"
      >
        <Icon aria-hidden="true" className="size-4" />
      </button>
    </Tooltip>
  );
}

const HeaderClock = React.memo(({ locale, onClick, title, ariaLabel, activeTasksCount = 0 }: {
  onClick: () => void;
  title: React.ReactNode;
  ariaLabel: string;
  locale: string;
  activeTasksCount?: number;
}) => {
  const [time, setTime] = useState(() => new Date());
  const visible = useDocumentVisible();

  useEffect(() => {
    if (!visible) return;
    setTime(new Date());
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [visible]);

  return (
    <Tooltip label={title} placement="bottom" showOnFocus>
      <button
        onClick={onClick}
        type="button"
        aria-label={ariaLabel}
        aria-keyshortcuts="Control+T"
        className="focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-md flex items-center gap-1.5 text-cyan-400 font-digits font-bold text-[13px] sm:text-[14px] xl:text-[16px] tracking-wider drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] hover:drop-shadow-[0_0_12px_rgba(34,211,238,0.8)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer tabular-nums shrink-0 justify-start pl-0.5 pr-1 group"
      >
        <Clock aria-hidden="true" className="w-3.5 h-3.5 mb-0.5 shrink-0 transition-transform duration-300 group-hover:scale-115 group-hover:rotate-12" />
        <span className="inline-flex shrink-0" aria-label={time.toLocaleTimeString(locale, { hour12: false })}>
          {/* Orbitron has proportional digits; reserve each slot independently of its glyph. */}
          {time.toLocaleTimeString(locale, { hour12: false }).split('').map((character, index) => (
            <span key={index} aria-hidden="true" className={`inline-block text-center shrink-0 ${character === ':' ? 'w-[0.5em]' : 'w-[1em]'}`}>
              {character}
            </span>
          ))}
        </span>
        {activeTasksCount > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 px-1.5 py-0.5 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.4)] animate-pulse ml-0.5">
            <Timer aria-hidden="true" className="w-3 h-3 text-cyan-400" />
            <span>{activeTasksCount}</span>
          </span>
        )}
      </button>
    </Tooltip>
  );
});

/** Footer date & time — live digital time alongside formatted calendar date. */
const FooterDateTime = React.memo(({ locale, title, onClick, activeTasksCount = 0 }: { locale: string; title: string; onClick?: () => void; activeTasksCount?: number }) => {
  const [now, setNow] = useState(() => new Date());
  const visible = useDocumentVisible();

  useEffect(() => {
    if (!visible) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [visible]);

  const timeStr = now.toLocaleTimeString(locale, { hour12: false });
  const dateStr = now.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();

  return (
    <Tooltip label={title} placement="top">
      <button
        type="button"
        onClick={onClick}
        className="flex items-center gap-2 cursor-pointer text-slate-400 hover:text-slate-200 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 group select-none"
      >
        <Clock className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-300 shrink-0" />
        <span className="text-[13px] font-mono tracking-wide text-slate-400 group-hover:text-slate-300 tabular-nums shrink-0">
          {timeStr}
        </span>
        {activeTasksCount > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.3)] animate-pulse">
            <Timer className="w-2.5 h-2.5 text-cyan-400" />
            <span>{activeTasksCount}</span>
          </span>
        )}
        <span className="hidden sm:inline text-[11px] text-slate-600 font-bold shrink-0">·</span>
        <span className="hidden sm:inline text-[13px] font-mono tracking-wide text-slate-400 group-hover:text-slate-300 shrink-0">
          {dateStr}
        </span>
      </button>
    </Tooltip>
  );
});

/** Recommendation prompt to pin CyberLauncher to the Windows taskbar notification area */
const TrayOverflowText = ({ text }: { text: string }) => {
  const markerIndex = text.indexOf('(^)');
  if (markerIndex < 0) return <>{text}</>;

  const beforeMarker = text.slice(0, markerIndex);
  const afterMarkerRaw = text.slice(markerIndex + 3);
  const punctMatch = afterMarkerRaw.match(/^([.,;:!?)]+)(.*)$/s);
  const trailingPunct = punctMatch?.[1] ?? '';
  const afterMarker = punctMatch?.[2] ?? afterMarkerRaw;
  const overflowLeadMatch = beforeMarker.match(/^(.*\s)(\S+\s+\S+\s*)$/s);
  const textPrefix = overflowLeadMatch?.[1] ?? beforeMarker;
  const overflowLead = overflowLeadMatch?.[2]?.trimEnd() ?? '';

  return (
    <>
      {textPrefix}
      <span className="whitespace-nowrap">
        {overflowLead}
        <span
          aria-hidden="true"
          className="mx-0.5 inline-flex h-[1.2em] w-[1.2em] -translate-y-[0.04em] items-center justify-center rounded-[4px] border border-white/20 bg-white/[0.07] align-middle text-slate-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <ChevronUp size={11} strokeWidth={2.5} />
        </span>
        {trailingPunct}
      </span>
      {afterMarker}
    </>
  );
};



interface ScheduledTask {
  id: string;
  name: string;
  totalSeconds: number;
  remainingSeconds: number;
  targetPath?: string;
  isAdmin?: boolean;
  command?: string;
  type: 'app' | 'command';
}

interface HistoryItem {
  id: string;
  name: string;
  path: string;
  type: 'app' | 'file' | 'folder' | 'uwp';
  timestamp: number;
  icon?: string;
}

interface TaskHistoryItem {
  id: string;
  name: string;
  targetPath?: string;
  command?: string;
  type: 'app' | 'command';
  appId?: string;
  totalSeconds: number;
  timestamp: number;
}

const QUICK_PRESETS = [
  { label: '5m', totalSecs: 300 },
  { label: '15m', totalSecs: 900 },
  { label: '30m', totalSecs: 1800 },
  { label: '1h', totalSecs: 3600 },
  { label: '2h', totalSecs: 7200 },
];

const ClockHUD = ({
  locale,
  isOpen, 
  onClose, 
  apps, 
  scheduledTasks, 
  setScheduledTasks,
  preselectedAppId,
  onClearPreselectedAppId,
  getCategoryDisplayName,
  t
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  apps: Array<any>; 
  scheduledTasks: Array<ScheduledTask>; 
  setScheduledTasks: React.Dispatch<React.SetStateAction<Array<ScheduledTask>>>;
  preselectedAppId?: string;
  onClearPreselectedAppId?: () => void;
  locale: string;
  getCategoryDisplayName: (catName: string) => string;
  t: (key: TranslationKey, variables?: Record<string, string>) => string;
}) => {
  const [selectedType, setSelectedType] = useState<'app' | 'command'>('app');
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [customCommand, setCustomCommand] = useState('');
  const [isAppDropdownOpen, setIsAppDropdownOpen] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const appDropdownRef = useRef<HTMLDivElement>(null);
  const appSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isAppDropdownOpen) {
      setAppSearchQuery('');
      return;
    }
    const focusTimer = window.requestAnimationFrame(() => {
      appSearchInputRef.current?.focus();
    });
    const handleClickOutside = (e: MouseEvent) => {
      if (appDropdownRef.current && !appDropdownRef.current.contains(e.target as Node)) {
        setIsAppDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAppDropdownOpen]);
  
  const [timerMinutes, setTimerMinutes] = useState<number>(5);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);

  const [taskHistory, setTaskHistory] = useState<Array<TaskHistoryItem>>(() => {
    try {
      const saved = localStorage.getItem('cl_task_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const saveToHistory = (item: TaskHistoryItem) => {
    setTaskHistory(prev => {
      const filtered = prev.filter(h => !(h.name === item.name && h.totalSeconds === item.totalSeconds && h.type === item.type));
      const updated = [item, ...filtered].slice(0, 8);
      try {
        localStorage.setItem('cl_task_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleClearHistory = () => {
    setTaskHistory([]);
    try {
      localStorage.removeItem('cl_task_history');
    } catch {}
  };

  const handleRepeatHistoryItem = (item: TaskHistoryItem) => {
    const newTask: ScheduledTask = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: item.name,
      totalSeconds: item.totalSeconds,
      remainingSeconds: item.totalSeconds,
      targetPath: item.targetPath || '',
      isAdmin: false,
      command: item.command || '',
      type: item.type
    };

    saveToHistory({
      ...item,
      id: newTask.id,
      timestamp: Date.now()
    });

    setScheduledTasks(prev => [...prev, newTask]);
  };

  const handleLoadHistoryItem = (item: TaskHistoryItem) => {
    setSelectedType(item.type);
    if (item.type === 'app' && item.appId) {
      setSelectedAppId(item.appId);
    } else if (item.command) {
      setCustomCommand(item.command);
    }
    setTimerMinutes(Math.floor(item.totalSeconds / 60));
    setTimerSeconds(item.totalSeconds % 60);
  };

  const adjustTimer = (deltaSeconds: number) => {
    const next = Math.max(0, timerMinutes * 60 + timerSeconds + deltaSeconds);
    setTimerMinutes(Math.floor(next / 60));
    setTimerSeconds(next % 60);
  };

  // Consume preselected app if passed
  useEffect(() => {
    if (isOpen && preselectedAppId) {
      setSelectedType('app');
      setSelectedAppId(preselectedAppId);
      onClearPreselectedAppId?.();
    }
  }, [isOpen, preselectedAppId, onClearPreselectedAppId]);

  const selectedApp = useMemo(() => {
    return apps.find(a => a.id.toString() === selectedAppId);
  }, [apps, selectedAppId]);

  const sortedApps = useMemo(
    () =>
      [...apps].sort((a, b) =>
        a.name.localeCompare(b.name, locale, { numeric: true, sensitivity: 'base' })
      ),
    [apps, locale]
  );

  const filteredDropdownApps = useMemo(() => {
    const q = appSearchQuery.trim().toLowerCase();
    if (!q) return sortedApps;
    return sortedApps.filter((app) => {
      const catLabel = getCategoryDisplayName(app.category).toLowerCase();
      return app.name.toLowerCase().includes(q) || catLabel.includes(q);
    });
  }, [sortedApps, appSearchQuery, getCategoryDisplayName]);

  const handleResetForm = () => {
    setSelectedAppId('');
    setCustomCommand('');
    setTimerMinutes(0);
    setTimerSeconds(0);
    setAppSearchQuery('');
    setIsAppDropdownOpen(false);
  };

  const totalSecs = (timerMinutes * 60) + timerSeconds;
  const canSchedule = totalSecs > 0 && (selectedType === 'app' ? !!selectedAppId : !!customCommand.trim());

  const handleAddTask = () => {
    if (!canSchedule) return;

    let taskName = '';
    let targetPath = '';
    let isAdmin = false;
    let command = '';

    if (selectedType === 'app') {
      const appObj = apps.find(a => a.id.toString() === selectedAppId);
      if (!appObj) return;
      taskName = `${t('hud_clock_task_launch_prefix')} ${appObj.name}`;
      targetPath = appObj.path;
      isAdmin = !!appObj.isAdmin;
    } else {
      if (!customCommand.trim()) return;
      taskName = `${t('hud_clock_task_cmd_prefix')}: "${customCommand.trim().substring(0, 15)}${customCommand.trim().length > 15 ? '...' : ''}"`;
      command = customCommand.trim();
    }

    const newTask: ScheduledTask = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: taskName,
      totalSeconds: totalSecs,
      remainingSeconds: totalSecs,
      targetPath,
      isAdmin,
      command,
      type: selectedType
    };

    saveToHistory({
      id: newTask.id,
      name: taskName,
      targetPath,
      command,
      type: selectedType,
      appId: selectedType === 'app' ? selectedAppId : undefined,
      totalSeconds: totalSecs,
      timestamp: Date.now()
    });

    setScheduledTasks(prev => [...prev, newTask]);
    setCustomCommand('');
  };

  const handleRemoveTask = (taskId: string) => {
    setScheduledTasks(prev => prev.filter(t => t.id !== taskId));
  };

  // Reads the latest form state on each key press without re-subscribing the listener.
  const onTimerKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    // If dropdown is open, don't trigger add
    if (isAppDropdownOpen) return;
    if (!canSchedule) return;

    e.preventDefault();
    e.stopPropagation();
    handleAddTask();
  });

  useEffect(() => {
    if (!isOpen) return;

    window.addEventListener('keydown', onTimerKeyDown);
    return () => window.removeEventListener('keydown', onTimerKeyDown);
  }, [isOpen]);

  const formatRemaining = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const [statusPanelOpen, setStatusPanelOpen] = useState(() => {
    try { return localStorage.getItem('cl_clock_panel_open') !== 'false'; } catch { return true; }
  });

  useEffect(() => {
    try { localStorage.setItem('cl_clock_panel_open', statusPanelOpen ? 'true' : 'false'); } catch { /* ignore */ }
  }, [statusPanelOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            data-cyberbot-obstacle="right"
            className="fixed right-0 top-0 bottom-0 z-50 flex shadow-2xl select-none"
          >
            {/* Left status panel: clock + active tasks */}
            <motion.div
              initial={false}
              animate={{ width: statusPanelOpen ? 300 : 0, opacity: statusPanelOpen ? 1 : 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className={`h-full overflow-hidden shrink-0 bg-surface-3/95 backdrop-blur-2xl ${statusPanelOpen ? 'border-l border-cyan-500/15' : ''}`}
            >
              <div className="w-[300px] h-full flex flex-col overflow-hidden">
                <div className="px-4 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Timer className="w-4 h-4 text-cyan-400 shrink-0" />
                    <h3 className="text-xs font-cyber font-bold text-white tracking-widest truncate">{t('hud_clock_status_title')}</h3>
                  </div>
                  <Tooltip label={t('hud_clock_status_hide')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setStatusPanelOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </Tooltip>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
                  <CyberAnalogClock locale={locale} />

                  <div className="text-left mt-8 pt-6 border-t border-cyan-500/10">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-cyber font-bold text-slate-300 tracking-widest uppercase">{t('hud_clock_active_tasks')}</h3>
                      <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                        {t('hud_clock_active_count', { count: scheduledTasks.length.toString() })}
                      </span>
                    </div>

                    {scheduledTasks.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-6 border border-dashed border-cyan-500/10 rounded-xl bg-cyan-500/[0.02] opacity-70">
                        <Timer className="w-7 h-7 text-cyan-500/30 mb-2" />
                        <p className="text-[11px] font-mono text-slate-400 tracking-wide text-center px-2">{t('hud_clock_no_tasks')}</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {scheduledTasks.map((task) => {
                          const percent = (task.remainingSeconds / task.totalSeconds) * 100;
                          return (
                            <div 
                              key={task.id} 
                              className="relative overflow-hidden bg-slate-950/80 border border-cyan-500/15 rounded-xl p-3 flex items-center justify-between shadow-lg"
                            >
                              <div 
                                className="absolute bottom-0 left-0 top-0 bg-cyan-500/5 transition-all duration-1000 ease-linear pointer-events-none"
                                style={{ width: `${percent}%` }}
                              />
                              <div className="relative z-10 flex-1 min-w-0 pr-2 text-left">
                                <div className="flex items-center gap-1.5 mb-1 min-w-0">
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${task.type === 'app' ? 'bg-cyan-400' : 'bg-orange-400 animate-pulse'}`} />
                                  <Tooltip label={task.name} placement="top">
                                    <h4 className="text-[11px] font-cyber font-bold text-white truncate uppercase tracking-wider cursor-default">{task.name}</h4>
                                  </Tooltip>
                                </div>
                                <p className="text-[11px] font-mono text-slate-500 truncate">
                                  {task.type === 'app' ? t('hud_clock_task_type_local') : `${t('hud_clock_task_type_cmd')}: ${task.command}`}
                                </p>
                              </div>
                              <div className="relative z-10 flex items-center gap-2 shrink-0">
                                <div className="w-[84px] shrink-0 text-right">
                                  <span className="block text-sm font-digits font-bold text-cyan-400 tracking-wider tabular-nums leading-none">
                                    {formatRemaining(task.remainingSeconds)}
                                  </span>
                                  <span className="block text-[8px] font-mono text-slate-500 uppercase tracking-widest truncate">
                                    {t('hud_clock_countdown')}
                                  </span>
                                </div>
                                <Tooltip label={t('hud_clock_cancel')} placement="left">
                                  <button
                                    onClick={() => handleRemoveTask(task.id)}
                                    className="w-7 h-7 shrink-0 rounded-lg border border-red-500/10 hover:border-red-500/40 text-red-500/70 hover:text-red-400 hover:bg-red-500/10 transition-all flex items-center justify-center focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </Tooltip>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Historial Reciente Section */}
                  <div className="text-left mt-6 pt-5 border-t border-cyan-500/10">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-cyber font-bold text-slate-300 tracking-widest uppercase">
                        {t('hud_clock_history')}
                      </h3>
                      {taskHistory.length > 0 && (
                        <Tooltip label={t('hud_clock_clear_history')} placement="left">
                          <button
                            type="button"
                            onClick={handleClearHistory}
                            className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </Tooltip>
                      )}
                    </div>

                    {taskHistory.length === 0 ? (
                      <p className="text-[11px] font-mono text-slate-500 italic py-2 text-center">
                        {t('hud_clock_history_empty')}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {taskHistory.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => handleLoadHistoryItem(item)}
                            className="group/hist relative flex items-center justify-between p-2 rounded-lg bg-slate-950/60 hover:bg-cyan-500/10 border border-white/5 hover:border-cyan-500/30 transition-all cursor-pointer"
                          >
                            <div className="flex-1 min-w-0 pr-2">
                              <p className="text-[11px] font-medium text-slate-200 group-hover/hist:text-cyan-300 truncate">
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[11px] font-mono text-cyan-400/80 bg-cyan-500/10 px-1 py-0.2 rounded border border-cyan-500/20 tabular-nums">
                                  {formatRemaining(item.totalSeconds)}
                                </span>
                                <span className="text-[8px] font-mono text-slate-500 uppercase">
                                  {item.type === 'app' ? t('hud_clock_task_type_local') : t('hud_clock_task_type_cmd')}
                                </span>
                              </div>
                            </div>
                            <Tooltip label={t('hud_clock_repeat')} placement="left">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRepeatHistoryItem(item);
                                }}
                                className="p-1.5 rounded-md bg-cyan-500/10 hover:bg-cyan-500/25 text-cyan-400 hover:text-cyan-200 border border-cyan-500/20 hover:border-cyan-400/50 transition-all cursor-pointer shrink-0"
                              >
                                <Play className="w-3 h-3 fill-current" />
                              </button>
                            </Tooltip>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Main panel: schedule form */}
            <div className="w-[420px] max-w-[100vw] h-full bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Tooltip label={statusPanelOpen ? t('hud_clock_status_hide') : t('hud_clock_status_show')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setStatusPanelOpen(prev => !prev)}
                      className={`p-1.5 rounded-lg border transition-all shrink-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                        statusPanelOpen
                          ? 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10'
                          : 'border-white/10 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/10'
                      }`}
                    >
                      {statusPanelOpen
                        ? <Timer className="w-4 h-4" />
                        : <ChevronLeft className="w-4 h-4" />}
                    </button>
                  </Tooltip>
                  <h2 className="text-sm font-cyber font-bold text-white tracking-widest truncate">
                    {t('hud_clock_title')}
                  </h2>
                </div>
                <Tooltip label={t('tooltip_close')} placement="bottom">
                  <button 
                    type="button"
                    onClick={onClose}
                    className="p-1.5 px-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                    aria-label={t('tooltip_close')}
                  >
                    <EscKeyBadge label={t('key_escape')} />
                    <X className="w-4 h-4" />
                  </button>
                </Tooltip>
              </div>

              <div className="flex-1 min-h-0 flex flex-col p-5">
                <div 
                  className="flex-1 min-h-0 flex flex-col bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-5 text-left overflow-y-auto custom-scrollbar"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isAppDropdownOpen && canSchedule) {
                      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
                      e.preventDefault();
                      handleAddTask();
                    }
                  }}
                >
                  <div className="shrink-0 mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-cyber font-bold text-cyan-400 tracking-widest">{t('hud_clock_new_timer')}</h3>
                      <p className="text-[11px] text-slate-500 leading-snug mt-1.5">{t('hud_clock_helper')}</p>
                    </div>
                    <Tooltip label={t('hud_clock_reset_form')} placement="left">
                      <button
                        type="button"
                        onClick={handleResetForm}
                        className="p-1.5 rounded-lg border border-white/10 hover:border-cyan-500/40 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-all cursor-pointer shrink-0 mt-0.5"
                        aria-label={t('hud_clock_reset_form')}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </Tooltip>
                  </div>

                  <div className="flex gap-2 mb-5 shrink-0">
                    <button
                      onClick={() => setSelectedType('app')}
                      className={`flex-1 py-2.5 px-3 rounded-lg border text-xs font-bold font-cyber tracking-wider transition-all text-center ${
                        selectedType === 'app'
                          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30 shadow-[0_0_8px_rgba(34,211,238,0.25)]'
                          : 'bg-transparent text-slate-400 border-white/5 hover:text-slate-200 hover:border-white/10'
                      }`}
                    >
                      {t('hud_clock_launch_app')}
                    </button>
                    <button
                      onClick={() => setSelectedType('command')}
                      className={`flex-1 py-2.5 px-3 rounded-lg border text-xs font-bold font-cyber tracking-wider transition-all text-center ${
                        selectedType === 'command'
                          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30 shadow-[0_0_8px_rgba(34,211,238,0.25)]'
                          : 'bg-transparent text-slate-400 border-white/5 hover:text-slate-200 hover:border-white/10'
                      }`}
                    >
                      {t('hud_clock_console_cmd')}
                    </button>
                  </div>

                  {selectedType === 'app' ? (
                    <div className="relative mb-5 shrink-0" ref={appDropdownRef}>
                      <label className="block text-[11px] font-cyber font-bold text-slate-400 mb-2 tracking-wider">{t('hud_clock_select_app')}</label>
                      <button
                        type="button"
                        onClick={() => setIsAppDropdownOpen(prev => !prev)}
                        className={`w-full bg-slate-950/80 border rounded-lg px-3 py-2.5 text-sm text-left flex items-center justify-between transition-all cursor-pointer focus:outline-none focus:ring-1 focus:ring-cyan-500/40 ${
                          isAppDropdownOpen 
                            ? 'border-cyan-400 text-white shadow-[0_0_12px_rgba(34,211,238,0.2)]' 
                            : 'border-cyan-500/20 text-slate-200 hover:border-cyan-500/40'
                        }`}
                      >
                        <span className={`truncate mr-2 ${!selectedAppId ? 'text-slate-500 italic' : 'text-slate-200 font-medium'}`}>
                          {selectedApp
                            ? `${selectedApp.name} (${getCategoryDisplayName(selectedApp.category)})`
                            : t('hud_clock_select_placeholder')}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-cyan-400 shrink-0 transition-transform duration-200 ${isAppDropdownOpen ? 'rotate-180 text-cyan-300' : ''}`} />
                      </button>

                      {isAppDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#070b13] border border-cyan-500/30 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-2xl max-h-60 overflow-y-auto custom-scrollbar p-1.5">
                          <div className="sticky -top-1.5 z-10 bg-[#070b13] pt-0.5 pb-1.5 mb-1 border-b border-white/[0.06]">
                            <div className="relative flex items-center">
                              <Search className="w-3.5 h-3.5 text-cyan-400/75 absolute left-2.5 pointer-events-none" />
                              <input
                                ref={appSearchInputRef}
                                type="text"
                                value={appSearchQuery}
                                onChange={(e) => setAppSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setIsAppDropdownOpen(false);
                                  } else if (e.key === 'Enter' && filteredDropdownApps.length > 0) {
                                    e.preventDefault();
                                    setSelectedAppId(filteredDropdownApps[0].id.toString());
                                    setIsAppDropdownOpen(false);
                                  }
                                }}
                                placeholder={t('hud_clock_search_apps')}
                                aria-label={t('hud_clock_search_apps')}
                                className="w-full bg-slate-950/90 border border-cyan-500/20 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
                              />
                              {appSearchQuery && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppSearchQuery('');
                                    appSearchInputRef.current?.focus();
                                  }}
                                  aria-label={t('app_cancel')}
                                  className="absolute right-1.5 p-0.5 rounded text-slate-500 hover:text-slate-200 hover:bg-white/10 transition-colors"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          {apps.length === 0 ? (
                            <div className="px-3 py-2 text-xs text-slate-500 italic text-center">
                              {t('hud_clock_no_apps')}
                            </div>
                          ) : filteredDropdownApps.length === 0 ? (
                            <div className="px-3 py-2 text-xs text-slate-500 italic text-center">
                              {t('hud_clock_no_matching_apps')}
                            </div>
                          ) : (
                            filteredDropdownApps.map(app => {
                              const isSelected = selectedAppId === app.id.toString();
                              return (
                                <button
                                  key={app.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedAppId(app.id.toString());
                                    setIsAppDropdownOpen(false);
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between mb-0.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-cyan-500/25 text-cyan-200 font-bold border border-cyan-500/40 shadow-[0_0_10px_rgba(34,211,238,0.2)]'
                                      : 'text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-300'
                                  }`}
                                >
                                  <span className="truncate mr-2 font-medium">{app.name}</span>
                                  <span className="text-[11px] text-slate-500 font-mono shrink-0">
                                    {getCategoryDisplayName(app.category)}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mb-5 shrink-0">
                      <label className="block text-[11px] font-cyber font-bold text-slate-400 mb-2 tracking-wider">{t('hud_clock_console_command')}</label>
                      <input
                        type="text"
                        placeholder={t('hud_clock_command_placeholder')}
                        value={customCommand}
                        onChange={(e) => setCustomCommand(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && canSchedule) {
                            e.preventDefault();
                            handleAddTask();
                          }
                        }}
                        className="w-full bg-slate-950/80 border border-cyan-500/20 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
                      />
                    </div>
                  )}

                  <div className="flex-1 flex flex-col justify-center min-h-[220px] mb-5">
                    <label className="block text-[11px] font-cyber font-bold text-slate-400 mb-3 tracking-wider">{t('hud_clock_wait_time')}</label>
                    <div className="flex items-center gap-4 bg-slate-950/60 border border-cyan-500/10 rounded-xl px-4 py-5 mb-4">
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[11px] font-mono text-slate-500 uppercase tracking-widest">{t('hud_clock_minutes')}</span>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          value={timerMinutes}
                          onChange={(e) => setTimerMinutes(Math.max(0, parseInt(e.target.value, 10) || 0))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && canSchedule) {
                              e.preventDefault();
                              handleAddTask();
                            }
                          }}
                          className="bg-transparent text-center text-white font-digits font-bold text-4xl w-full focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 tabular-nums leading-none"
                        />
                      </div>
                      <div className="text-cyan-500/50 font-digits font-bold text-3xl pb-1">:</div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[11px] font-mono text-slate-500 uppercase tracking-widest">{t('hud_clock_seconds')}</span>
                        <input
                          type="number"
                          min="0"
                          max="59"
                          value={timerSeconds}
                          onChange={(e) => setTimerSeconds(Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0)))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && canSchedule) {
                              e.preventDefault();
                              handleAddTask();
                            }
                          }}
                          className="bg-transparent text-center text-white font-digits font-bold text-4xl w-full focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 tabular-nums leading-none"
                        />
                      </div>
                    </div>

                    {/* Quick 1-click Presets */}
                    <div className="mb-4">
                      <div className="text-[11px] font-cyber font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                        {t('hud_clock_quick_presets')}
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {QUICK_PRESETS.map((preset) => {
                          const isSelected = timerMinutes * 60 + timerSeconds === preset.totalSecs;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                setTimerMinutes(Math.floor(preset.totalSecs / 60));
                                setTimerSeconds(preset.totalSecs % 60);
                              }}
                              className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
                                  : 'bg-slate-900/90 border-cyan-500/20 text-slate-300 hover:text-cyan-300 hover:bg-cyan-500/10 hover:border-cyan-500/40'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 mb-2">
                      {[
                        { l: '+30s', v: 30 },
                        { l: '+1m', v: 60 },
                        { l: '+5m', v: 300 },
                        { l: '+15m', v: 900 },
                      ].map((preset) => (
                        <button
                          key={preset.l}
                          type="button"
                          onClick={() => adjustTimer(preset.v)}
                          className="py-3 rounded-lg bg-slate-900/90 border border-cyan-500/20 text-xs text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-500/40 transition-all font-mono font-bold cursor-pointer"
                        >
                          {preset.l}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { l: '-30s', v: -30 },
                        { l: '-1m', v: -60 },
                        { l: '-5m', v: -300 },
                        { l: '-15m', v: -900 },
                      ].map((preset) => (
                        <button
                          key={preset.l}
                          type="button"
                          onClick={() => adjustTimer(preset.v)}
                          className="py-3 rounded-lg bg-slate-900/90 border border-red-500/20 text-xs text-red-400 hover:bg-red-500/10 hover:border-red-500/40 transition-all font-mono font-bold cursor-pointer"
                        >
                          {preset.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddTask}
                    disabled={!canSchedule}
                    className="w-full shrink-0 mt-auto py-3.5 bg-cyan-400/90 hover:bg-cyan-300 disabled:bg-cyan-500/10 disabled:border disabled:border-white/5 disabled:text-slate-500 disabled:hover:shadow-none disabled:cursor-not-allowed text-slate-950 font-cyber font-bold text-xs tracking-widest rounded-xl hover:shadow-[0_0_15px_rgba(34,211,238,0.5)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('hud_clock_schedule_btn')}</span>
                    <EnterKeyBadge label={t('key_enter')} variant="primary" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const SystemHUD = ({ isOpen, onClose, activationShortcut, dailyLaunchCount, showSuiteRecommendations, openExternalUrl, t }: { isOpen: boolean, onClose: () => void, activationShortcut: string, dailyLaunchCount: number, showSuiteRecommendations: boolean, openExternalUrl: (url: string) => void, t: (key: any, variables?: any) => string }) => {
  const [memPercent, setMemPercent] = useState<number>(0);
  const [memUsed, setMemUsed] = useState<number>(0);
  const [cpuInfo, setCpuInfo] = useState<{ model: string; cores: number } | null>(null);
  const [uptime, setUptime] = useState<number>(0);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(panelRef, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    const fetchStats = async () => {
      try {
        if (isElectron) {
          const info = await window.electronAPI!.getSystemInfo();
          setMemPercent(info.memory.percent);
          setMemUsed(info.memory.used);
          setCpuInfo(info.cpu);
          setUptime(info.uptime);
        } else {
          setMemPercent(prev => prev === 0 ? 42 : Math.max(20, Math.min(90, prev + (Math.random() * 6 - 3))));
          setMemUsed(prev => prev === 0 ? 8.2 : prev);
          setCpuInfo({ model: 'AMD Ryzen 9 7950X3D 16-Core Processor', cores: 16 });
          setUptime(3600 * 2.5);
        }
      } catch (err) {
        console.error('Error fetching system metrics:', err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const formatUptime = (seconds: number) => {
    const total = Math.max(0, Math.floor(seconds));
    if (total <= 0) return '00:00:00';
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const memTotalGb = memPercent > 0 ? Math.round(memUsed / (memPercent / 100)) : 0;
  const platformLabel = typeof navigator !== 'undefined'
    ? `${navigator.platform || t('system_unknown')}${/\bwow64|win64|x64\b/i.test(navigator.userAgent) ? ' x64' : ''}`
    : '—';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div 
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="system-hud-title"
            tabIndex={-1}
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            data-cyberbot-obstacle="right"
            className="fixed right-0 top-0 bottom-0 w-[420px] max-w-[100vw] z-50 bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 shadow-2xl flex flex-col overflow-hidden select-none outline-none"
          >
            <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
              <h2 id="system-hud-title" className="text-sm font-cyber font-bold text-white tracking-widest truncate flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                {t('hud_system_title')}
              </h2>
              <Tooltip label={t('tooltip_close')} placement="bottom">
                <button 
                  type="button"
                  onClick={onClose}
                  aria-label={t('tooltip_close')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5 text-left">
              <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-4 space-y-4">
                <h3 className="text-xs font-cyber font-bold text-cyan-400 tracking-wider flex items-center gap-2">
                  <Monitor className="w-3.5 h-3.5" /> {t('hud_system_performance')}
                </h3>
                
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-slate-400">{t('hud_system_ram')}</span>
                      <span className="text-cyan-400 font-bold tabular-nums">{Math.round(memPercent)}%</span>
                    </div>
                    <div className="h-2 bg-slate-950/80 rounded-full border border-cyan-500/10 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, Math.max(0, memPercent))}%` }}
                        className="h-full bg-cyan-500/80 rounded-full"
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-500">
                      <span>{t('hud_system_used', { used: memUsed.toFixed(1) })}</span>
                      <span>{t('hud_system_total', { total: memTotalGb.toString() })}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-cyan-500/10">
                    <div className="flex justify-between text-[11px] font-mono">
                      <span className="text-slate-400">{t('hud_system_cpu')}</span>
                      <span className="text-cyan-400 font-bold">{t('hud_system_cores', { cores: (cpuInfo?.cores || 0).toString() })}</span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-300 truncate bg-slate-950/60 px-3 py-2 rounded-lg border border-cyan-500/10">
                      {cpuInfo?.model || '—'}
                    </p>
                  </div>

                  <div className="flex justify-between items-center text-[11px] font-mono pt-3 border-t border-cyan-500/10">
                    <span className="text-slate-400">{t('hud_system_uptime')}</span>
                    <span className="text-white font-bold font-digits tabular-nums tracking-wider">{formatUptime(uptime)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-cyber font-bold text-cyan-400 tracking-wider flex items-center gap-2">
                  <TerminalSquare className="w-3.5 h-3.5" /> {t('hud_system_parameters')}
                </h3>
                <div className="space-y-2.5 text-[11px] font-mono">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 shrink-0">{t('hud_system_launches_label')}</span>
                    <span className="text-slate-200 text-right tabular-nums">{t('hud_system_launches_value', { count: dailyLaunchCount.toString() })}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 shrink-0">{t('hud_system_shortcut_label')}</span>
                    <span className="text-slate-200 text-right">{activationShortcut || t('shortcut_disabled')}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 shrink-0">{t('hud_system_platform_label')}</span>
                    <span className="text-slate-200 text-right truncate">{platformLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            {showSuiteRecommendations && (
              <div className="shrink-0 px-5 py-3 border-t border-cyan-500/10 bg-[#070b13]">
                <CyberManagerRecommendation t={t} openExternalUrl={openExternalUrl} />
              </div>
            )}

            <div className="px-5 py-4 border-t border-cyan-500/20 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl text-[11px] font-cyber font-bold tracking-widest text-slate-400 hover:text-slate-200 bg-black/30 hover:bg-white/[0.04] border border-white/10 hover:border-white/15 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t('tooltip_close').toUpperCase()}</span>
                <EscKeyBadge label={t('key_escape')} />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const StorageHUD = ({ isOpen, onClose, t }: { isOpen: boolean, onClose: () => void, t: (key: any, variables?: any) => string }) => {
  const [disksList, setDisksList] = useState<Array<{ drive: string; total: number; free: number; used: number; percent: number }>>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(panelRef, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    const fetchStats = async () => {
      try {
        if (isElectron) {
          const disks = await window.electronAPI!.getDiskInfo();
          setDisksList(disks);
        } else {
          setDisksList([
            { drive: 'C:', total: 500, free: 230, used: 270, percent: 54 },
            { drive: 'D:', total: 1000, free: 620, used: 380, percent: 38 },
          ]);
        }
      } catch (err) {
        console.error('Error fetching storage metrics:', err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div 
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="storage-hud-title"
            tabIndex={-1}
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            data-cyberbot-obstacle="right"
            className="fixed right-0 top-0 bottom-0 w-[420px] max-w-[100vw] z-50 bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 shadow-2xl flex flex-col overflow-hidden select-none outline-none"
          >
            <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
              <h2 id="storage-hud-title" className="text-sm font-cyber font-bold text-white tracking-widest truncate flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-cyan-400 shrink-0" />
                {t('hud_storage_title')}
              </h2>
              <Tooltip label={t('tooltip_close')} placement="bottom">
                <button 
                  type="button"
                  onClick={onClose}
                  aria-label={t('tooltip_close')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5 text-left">
              <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-4 space-y-4">
                <h3 className="text-xs font-cyber font-bold text-cyan-400 tracking-wider flex items-center gap-2">
                  <HardDrive className="w-3.5 h-3.5" /> {t('hud_storage_drives')}
                </h3>
                
                <div className="space-y-4">
                  {disksList.map((disk) => {
                    const isAlert = disk.percent >= RESOURCE_ALERT_THRESHOLD;
                    return (
                      <div key={disk.drive} className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-slate-300 font-bold">{t('hud_storage_drive', { drive: disk.drive })}</span>
                          <span className={`font-bold tabular-nums ${isAlert ? 'text-amber-400' : 'text-cyan-400'}`}>
                            {Math.round(disk.percent)}%
                          </span>
                        </div>
                        <div className="h-2 bg-slate-950/80 rounded-full border border-cyan-500/10 overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Math.max(0, disk.percent))}%` }}
                            className={`h-full rounded-full ${isAlert ? 'bg-amber-500/80' : 'bg-cyan-500/80'}`}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] font-mono text-slate-500">
                          <span>{t('hud_storage_free', { free: disk.free.toFixed(1) })}</span>
                          <span>{t('hud_storage_total', { total: disk.total.toFixed(1) })}</span>
                        </div>
                      </div>
                    );
                  })}
                  {disksList.length === 0 && (
                    <p className="text-xs text-slate-500 font-mono">{t('hud_storage_scanning')}</p>
                  )}
                </div>
              </div>

            </div>

            <div className="px-5 py-4 border-t border-cyan-500/20 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl text-[11px] font-cyber font-bold tracking-widest text-slate-400 hover:text-slate-200 bg-black/30 hover:bg-white/[0.04] border border-white/10 hover:border-white/15 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t('tooltip_close').toUpperCase()}</span>
                <EscKeyBadge label={t('key_escape')} />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

let globalAudioCtx: AudioContext | null = null;

const SETTINGS_TABS = {
  general: { label: 'tab_general', description: 'tab_general_desc', icon: Keyboard },
  appearance: { label: 'tab_appearance', description: 'tab_appearance_desc', icon: Palette },
  system: { label: 'tab_system', description: 'tab_system_desc', icon: Settings },
  cyberbot: { label: 'tab_cyberbot', description: 'tab_cyberbot_desc', icon: Bot },
  backup: { label: 'tab_backup', description: 'tab_backup_desc', icon: HardDrive },
  indexer: { label: 'tab_indexer', description: 'tab_indexer_desc', icon: Search },
} as const;

type SettingsTab = keyof typeof SETTINGS_TABS;
const SETTINGS_TAB_IDS = Object.keys(SETTINGS_TABS) as SettingsTab[];

const HOTSPOT_CORNER_LABEL_KEYS = {
  'top-left': 'hotspot_corner_top_left',
  'top-right': 'hotspot_corner_top_right',
  'bottom-left': 'hotspot_corner_bottom_left',
  'bottom-right': 'hotspot_corner_bottom_right',
} as const;

export default function App() {
  const [cachedWorkspace] = useState(() => readWorkspaceCache(localStorage, getSystemLanguage()));
  const [language, setLanguage] = useState<CategoryLang>(cachedWorkspace.language);
  const intlLocale = languageInfo(language).intlLocale;
  useEffect(() => { document.documentElement.lang = languageInfo(language).htmlLang; }, [language]);
  const [categories, setCategories] = useState<CategoryRecord[]>(cachedWorkspace.categories);
  const [apps, setApps] = useState<LauncherApp[]>(() => restoreDefaultAppIcons(cachedWorkspace.apps));
  const [favoriteIds, setFavoriteIds] = useState<number[]>(cachedWorkspace.favoriteIds);
  const [isFavoritesCollapsed, setIsFavoritesCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('cl_favorites_collapsed') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    try {
      localStorage.setItem('cl_favorites_collapsed', String(isFavoritesCollapsed));
    } catch {}
  }, [isFavoritesCollapsed]);
  const [draggedFavId, setDraggedFavId] = useState<number | null>(null);
  const [favDropTarget, setFavDropTarget] = useState<number | null>(null);
  const isDraggingFavRef = useRef(false);
  const isFavReorderingRef = useRef(false);
  const favContainerRef = useRef<HTMLDivElement>(null);
  const slotRectsRef = useRef<{
    index: number;
    left: number;
    right: number;
    top: number;
    bottom: number;
    centerX: number;
    centerY: number;
  }[]>([]);

  // Taskbar State
  const [taskbarAppIds, setTaskbarAppIds] = useState<number[]>(cachedWorkspace.taskbarAppIds);

  const [draggedTaskbarId, setDraggedTaskbarId] = useState<number | null>(null);
  const [taskbarDropTarget, setTaskbarDropTarget] = useState<number | null>(null);
  const isTaskbarDraggingRef = useRef(false);
  const taskbarContainerRef = useRef<HTMLDivElement>(null);
  const taskbarLastWheelTime = useRef(0);
  const taskbarMousePos = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    isFavReorderingRef.current = false;
  });

  // Restore taskbar hover effects only after wheel scrolling has stopped AND the mouse physically moves
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      const container = taskbarContainerRef.current;
      if (!container) return;

      if (!container.classList.contains('taskbar-scrolling')) {
        taskbarMousePos.current = { x: e.clientX, y: e.clientY };
        return;
      }

      // Ignore mouse events if wheeling was active in the last 80ms (filters wheel jitter)
      if (Date.now() - taskbarLastWheelTime.current < 80) {
        taskbarMousePos.current = { x: e.clientX, y: e.clientY };
        return;
      }

      // Check for actual cursor repositioning (at least 2px movement)
      const prev = taskbarMousePos.current;
      const dx = prev ? Math.abs(e.clientX - prev.x) : 0;
      const dy = prev ? Math.abs(e.clientY - prev.y) : 0;

      if (dx >= 2 || dy >= 2) {
        container.classList.remove('taskbar-scrolling');
        taskbarMousePos.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleWindowMouseDown = () => {
      taskbarContainerRef.current?.classList.remove('taskbar-scrolling');
    };

    window.addEventListener('mousemove', handleWindowMouseMove, { passive: true });
    window.addEventListener('mousedown', handleWindowMouseDown, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mousedown', handleWindowMouseDown);
    };
  }, []);

  // Bandera para evitar guardar antes de que la carga inicial desde disco termine
  const [isConfigLoaded, setIsConfigLoaded] = useState(false);
  useEffect(() => {
    if (isConfigLoaded) localStorage.setItem('cyber_lang', language);
  }, [isConfigLoaded, language]);

  const handleLanguageChange = useCallback((choice: CategoryLang) => {
    const next = changeWorkspaceLanguage({ apps, categories }, choice);
    setLanguage(next.language);
    setCategories(next.categories);
    setApps(next.apps);
    // History entries store the app name at launch time. Re-resolve the ones
    // that still point at a known app so Recents, the tray and CyberBot do not
    // keep the previous language.
    setLaunchHistory(prev => {
      const localized = localizeLaunchHistoryNames(prev, next.apps);
      try { localStorage.setItem('cyber_launch_history', JSON.stringify(localized)); } catch {}
      return localized;
    });
  }, [apps, categories]);

  const [selectedMonitor, setSelectedMonitor] = useState(() => localStorage.getItem('selectedMonitor') || '');
  const [monitors, setMonitors] = useState<Array<{ id: string; label: string; isPrimary: boolean }>>([]);
  const [cardScale, setCardScale] = useState(100);

  const [dailyLaunchCount, setDailyLaunchCount] = useState(() => {
    const now = Date.now();
    const raw = localStorage.getItem('cl_launch_timestamps_24h');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((t: number) => typeof t === 'number' && now - t < 24 * 60 * 60 * 1000);
          return valid.length;
        }
      } catch {}
    }
    const saved = localStorage.getItem('dailyLaunchCount');
    const savedDate = localStorage.getItem('dailyLaunchDate');
    const legacyCount = savedDate === new Date().toDateString() ? (saved ? parseInt(saved, 10) : 0) : 0;
    if (legacyCount > 0) {
      const seeded = Array(legacyCount).fill(now);
      localStorage.setItem('cl_launch_timestamps_24h', JSON.stringify(seeded));
      return legacyCount;
    }
    return 0;
  });

  const record24hLaunch = useCallback(() => {
    const now = Date.now();
    let timestamps: number[] = [];
    try {
      const raw = localStorage.getItem('cl_launch_timestamps_24h');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          timestamps = parsed.filter((t: number) => typeof t === 'number' && now - t < 24 * 60 * 60 * 1000);
        }
      }
    } catch {}
    timestamps.push(now);
    localStorage.setItem('cl_launch_timestamps_24h', JSON.stringify(timestamps));
    setDailyLaunchCount(timestamps.length);
  }, []);
  
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'cyber' | 'system'>('cyber');
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [systemSearchResults, setSystemSearchResults] = useState<Array<{ name: string; path: string; ext: string; type: 'app' | 'file' | 'folder'; icon?: string }>>([]);
  const [isSearchingSystem, setIsSearchingSystem] = useState(false);

  const [searchTypeFilter, setSearchTypeFilter] = useState<'all' | 'apps' | 'folders' | 'files'>(() => {
    const saved = localStorage.getItem('search_type_filter');
    return (saved === 'all' || saved === 'apps' || saved === 'folders' || saved === 'files') ? saved : 'all';
  });
  const [searchSortOrder, setSearchSortOrder] = useState<'asc' | 'desc'>(() => {
    const saved = localStorage.getItem('search_sort_order');
    return (saved === 'asc' || saved === 'desc') ? saved : 'asc';
  });
  const [systemSearchSelectedIndex, setSystemSearchSelectedIndex] = useState(0);

  useEffect(() => {
    localStorage.setItem('search_type_filter', searchTypeFilter);
  }, [searchTypeFilter]);

  useEffect(() => {
    localStorage.setItem('search_sort_order', searchSortOrder);
  }, [searchSortOrder]);

  const SEARCH_TYPE_FILTERS = ['all', 'apps', 'folders', 'files'] as const;

  const searchBaseName = (name: string) => {
    // ".codex" / ".git" — no tratar el nombre completo como extensión
    if (name.startsWith('.') && name.indexOf('.', 1) === -1) return name;
    return name.replace(/\.[^.]+$/, '') || name;
  };

  const searchTypeCounts = React.useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    let all = 0, apps = 0, folders = 0, files = 0;
    for (const item of systemSearchResults) {
      const name = item.name.toLowerCase();
      const base = searchBaseName(name);
      if (!name.includes(query) && !base.includes(query)) continue;
      all++;
      if (item.type === 'folder') folders++;
      else if (item.type === 'app') apps++;
      else files++;
    }
    return { all, apps, folders, files };
  }, [systemSearchResults, searchQuery]);

  const displayedResults = React.useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const filtered = systemSearchResults.filter(item => {
      if (searchTypeFilter === 'folders' && item.type !== 'folder') return false;
      if (searchTypeFilter === 'apps' && item.type !== 'app') return false;
      if (searchTypeFilter === 'files' && item.type !== 'file') return false;
      const name = item.name.toLowerCase();
      const base = searchBaseName(name);
      return name.includes(query) || base.includes(query);
    });

    const typeRank = (item: typeof filtered[0]) => {
      if (item.type === 'app') {
        if (item.ext === '.lnk') return 0;
        if (item.ext === '.exe') return 1;
        return 2;
      }
      if (item.type === 'folder') return 3;
      return 4;
    };

    filtered.sort((a, b) => {
      const aName = searchBaseName(a.name);
      const bName = searchBaseName(b.name);
      const cmp = aName.localeCompare(bName, intlLocale, { numeric: true, sensitivity: 'base' });
      if (cmp !== 0) {
        return searchSortOrder === 'asc' ? cmp : -cmp;
      }
      // Si el nombre base es idéntico, desempatar por tipo/extensión
      const tr = typeRank(a) - typeRank(b);
      if (tr !== 0) {
        return searchSortOrder === 'asc' ? tr : -tr;
      }
      const pathCmp = a.path.localeCompare(b.path, intlLocale, { numeric: true, sensitivity: 'base' });
      return searchSortOrder === 'asc' ? pathCmp : -pathCmp;
    });

    return filtered;
  }, [systemSearchResults, searchQuery, searchTypeFilter, searchSortOrder, intlLocale]);

  useEffect(() => {
    setSystemSearchSelectedIndex(0);
  }, [searchQuery, searchScope, searchTypeFilter, systemSearchResults, searchSortOrder]);

  useEffect(() => {
    if (searchScope !== 'system' || displayedResults.length === 0) return;
    const el = document.querySelector(`[data-search-result-index="${systemSearchSelectedIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [systemSearchSelectedIndex, displayedResults.length, searchScope]);

  useEffect(() => {
    if (searchScope !== 'system' || !searchQuery.trim() || isTerminalOpen) {
      setSystemSearchResults([]);
      return;
    }

    let active = true;
    const trimmed = searchQuery.trim();
    // Queries de 1 carácter son caras: esperar un poco más por si el usuario sigue escribiendo
    const debounceMs = trimmed.length <= 1 ? 280 : 120;

    const delayDebounce = setTimeout(async () => {
      setIsSearchingSystem(true);
      try {
        if (isElectron) {
          const results = await window.electronAPI!.searchSystemFiles(searchQuery);
          if (active) {
            setSystemSearchResults(results || []);
          }
        } else {
          if (active) {
            setSystemSearchResults([
              { name: `Documento_${searchQuery}.pdf`, path: `C:\\Users\\Mock\\Documents\\Documento_${searchQuery}.pdf`, ext: '.pdf', type: 'file' },
              { name: `Carpeta_${searchQuery}`, path: `C:\\Users\\Mock\\Downloads\\Carpeta_${searchQuery}`, ext: '', type: 'folder' },
              { name: `Aplicacion_${searchQuery}.exe`, path: `C:\\Program Files\\Aplicacion_${searchQuery}.exe`, ext: '.exe', type: 'app' },
              { name: `App_${searchQuery}.lnk`, path: `C:\\Users\\Mock\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\App_${searchQuery}.lnk`, ext: '.lnk', type: 'app' },
            ]);
          }
        }
      } catch (err) {
        console.error('System search failed:', err);
      } finally {
        if (active) {
          setIsSearchingSystem(false);
        }
      }
    }, debounceMs);

    return () => {
      active = false;
      clearTimeout(delayDebounce);
    };
  }, [searchQuery, searchScope, isTerminalOpen]);



  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    const saved = localStorage.getItem('app_launcher_view_mode');
    return (saved === 'list' || saved === 'grid') ? saved : 'grid';
  });
  
  useEffect(() => {
    localStorage.setItem('app_launcher_view_mode', viewMode);
  }, [viewMode]);

  const [appsSortOrder, setAppsSortOrder] = useState<'asc' | 'desc'>(() => {
    const saved = localStorage.getItem('app_launcher_sort_order');
    return (saved === 'desc' || saved === 'asc') ? saved : 'asc';
  });

  useEffect(() => {
    localStorage.setItem('app_launcher_sort_order', appsSortOrder);
  }, [appsSortOrder]);

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    app: LauncherApp | null;
    source?: 'most-used' | 'recent' | 'grid' | 'favorites' | 'taskbar';
    recentItem?: HistoryItem;
  } | null>(null);
  const [categoryContextMenu, setCategoryContextMenu] = useState<{ x: number; y: number; category: typeof INITIAL_CATEGORIES[0] } | null>(null);
  const [footerContextMenu, setFooterContextMenu] = useState<{ x: number; y: number; target: 'uptime' | 'launches' | 'datetime' } | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<typeof INITIAL_CATEGORIES[0] | null>(null);
  const [confirmResetType, setConfirmResetType] = useState<'most-used' | 'recent' | null>(null);
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [powerConfirmAction, setPowerConfirmAction] = useState<'shutdown' | 'restart' | 'sleep' | 'lock' | 'signout' | null>(null);
  const [powerScheduleChoice, setPowerScheduleChoice] = useState<'now' | 5 | 10 | 15 | 30 | 'custom'>('now');
  const [powerScheduleCustomMinutes, setPowerScheduleCustomMinutes] = useState<string>('');
  const [powerSchedule, setPowerSchedule] = useState<{ action: 'shutdown' | 'restart' | 'sleep' | 'lock' | 'signout'; secondsLeft: number; force: boolean } | null>(null);
  const [powerForceClose, setPowerForceClose] = useState<boolean>(false);
  const [confirmBeforeDeletingApps, setConfirmBeforeDeletingApps] = useState<boolean>(() => localStorage.getItem('confirmBeforeDeletingApps') !== 'false');
  const [appToDelete, setAppToDelete] = useState<LauncherApp | null>(null);
  const [dontAskAgainOnAppDelete, setDontAskAgainOnAppDelete] = useState(false);
  const powerForceCloseRef = useRef(powerForceClose);
  powerForceCloseRef.current = powerForceClose;
  const powerMenuRef = useRef<HTMLDivElement>(null);
  const lastContextMenuDismissedRef = useRef(0);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isCyberBotPromptOpen, setIsCyberBotPromptOpen] = useState(false);
  const [isCyberBotAvatarHidden, setIsCyberBotAvatarHidden] = useState(false);

  // Launcher Activity State
  const [activationShortcut, setActivationShortcut] = useState(() => localStorage.getItem('activationShortcut')?.trim() ?? DEFAULT_ACTIVATION_SHORTCUT);
  const [cyberBotShortcut, setCyberBotShortcut] = useState(() => localStorage.getItem('cyberBotShortcut')?.trim() ?? DEFAULT_CYBERBOT_SHORTCUT);
  const [isRecordingCyberBotShortcut, setIsRecordingCyberBotShortcut] = useState(false);
  const lastWorkingActivationShortcutRef = useRef(DEFAULT_ACTIVATION_SHORTCUT);
  const lastWorkingCyberBotShortcutRef = useRef(DEFAULT_CYBERBOT_SHORTCUT);
  const [hotspotCorners, setHotspotCorners] = useState<string[]>(() => {
    const saved = localStorage.getItem('hotspotCorners');
    return saved ? JSON.parse(saved) : [];
  });
  const [hotspotDelay, setHotspotDelay] = useState<number>(() => {
    const saved = localStorage.getItem('hotspotDelay');
    return saved ? parseInt(saved, 10) : 300;
  });
  const [hotspotsDisableInFullscreen, setHotspotsDisableInFullscreen] = useState<boolean>(() => {
    const saved = localStorage.getItem('hotspotsDisableInFullscreen');
    return saved !== null ? saved === 'true' : true;
  });
  const searchInputRef = useRef<HTMLInputElement>(null);
  // True when a modal dialog currently owns focus. Delayed autofocus of
  // the main search must not steal focus back behind an open modal: the
  // search input sits behind the overlay, and once focused there the
  // dialog trap can no longer recover it with Tab (KB-001).
  const modalOwnsFocus = () => {
    const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
    const active = document.activeElement;
    return !!modal && !!active && modal.contains(active);
  };
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const shortcutsOpenerRef = useRef<HTMLElement | null>(null);
  const shortcutsSheetChord = ['Ctrl', '/'].join('+');
  const openShortcutsSheet = useCallback((opener?: HTMLElement | null) => {
    const active = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : null;
    // The Help submenu item unmounts when the menu closes, so callers may
    // name a persistent opener such as the More options button.
    shortcutsOpenerRef.current = opener ?? active ?? searchInputRef.current;
    setIsShortcutsOpen(true);
  }, []);
  const launcherHeaderRef = useRef<HTMLElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const [newlyAddedAppId, setNewlyAddedAppId] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const isAltHeldRef = useRef(false);
  const altNumpadBlockedRef = useRef(false);
  const altNumpadTimerRef = useRef<NodeJS.Timeout | null>(null);

  useLayoutEffect(() => {
    const content = scrollContainerRef.current;
    const main = content?.parentElement;
    const header = launcherHeaderRef.current;
    const search = header?.querySelector<HTMLElement>('.launcher-header-search');
    const resources = header?.querySelector<HTMLElement>('.launcher-header-tools');
    if (!content || !main || !header || !search || !resources) return;

    let frame = 0;
    const updateHeaderLayout = () => {
      frame = 0;
      main.style.setProperty('--launcher-scrollbar-width', `${content.offsetWidth - content.clientWidth}px`);
      // Let the flex layout test the full badges before choosing the compact row.
      header.removeAttribute('data-compact-resources');
      const resourcesWrap = resources.offsetTop >= search.offsetTop + search.offsetHeight;
      header.toggleAttribute('data-compact-resources', resourcesWrap);
    };
    const observer = new ResizeObserver(() => {
      if (!frame) frame = requestAnimationFrame(updateHeaderLayout);
    });
    for (const element of [content, header, resources, ...resources.querySelectorAll('.launcher-header-resource-value')]) {
      observer.observe(element);
    }
    updateHeaderLayout();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      main.style.removeProperty('--launcher-scrollbar-width');
      header.removeAttribute('data-compact-resources');
    };
  }, []);

  type KeyboardNavTarget = { section: 'favorites' | 'apps'; index: number };
  const [keyboardNav, setKeyboardNav] = useState<KeyboardNavTarget | null>(null);

  useEffect(() => {
    if (keyboardNav) {
      searchInputRef.current?.blur();
    }
  }, [keyboardNav]);

  // Customization State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);


  const t = useCallback((key: TranslationKey, variables?: Record<string, string>) => {
    let text = translations[language]?.[key] || translations[DEFAULT_LANGUAGE]?.[key] || String(key);
    if (variables) {
      Object.entries(variables).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, v);
      });
    }
    return text;
  }, [language]);

  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [settingsSearchMatches, setSettingsSearchMatches] = useState<Record<string, number>>({});
  const settingsContentRef = useRef<HTMLDivElement>(null);
  const settingsSearchInputRef = useRef<HTMLInputElement>(null);
  const settingsSearching = settingsSearchQuery.trim().length > 0;
  const visibleSettingsTabIds = getVisibleSettingsTabs(SETTINGS_TAB_IDS, settingsTab, settingsSearching, settingsSearchMatches);
  const handleSettingsTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentTab: SettingsTab) => {
    const next = nextSettingsTab(visibleSettingsTabIds, currentTab, event.key);
    if (!next) return;
    event.preventDefault();
    if (next !== currentTab) setSettingsTab(next);
    document.getElementById(`settings-tab-${next}`)?.focus();
  };
  const settingsSearchTabs = useMemo(() => SETTINGS_TAB_IDS.map(id => ({ id, label: t(SETTINGS_TABS[id].label) })), [t]);
  const handleSettingsSearchMatches = useCallback((counts: Record<string, number>) => {
    setSettingsSearchMatches(previous => Object.keys(counts).length === Object.keys(previous).length
      && Object.keys(counts).every(key => counts[key] === previous[key]) ? previous : counts);
  }, []);
  useEffect(() => {
    if (!isSettingsOpen) { setSettingsSearchQuery(''); setSettingsSearchMatches({}); }
  }, [isSettingsOpen]);
  const { label: settingsTabLabel, description: settingsTabDescription, icon: SettingsTabIcon } = SETTINGS_TABS[settingsTab];
  const [settingsAppVersion, setSettingsAppVersion] = useState('');
  // Installed version for the update-notice header (independent of the
  // settings modal so the notice can show installed → available any time).
  const [installedVersion, setInstalledVersion] = useState('');
  useEffect(() => {
    if (!isElectron) return;
    window.electronAPI?.getAppVersions?.().then((v) => {
      if (v?.app) setInstalledVersion(v.app);
    }).catch(() => {});
  }, []);
  // "Guardado" feedback: bumped on every successful settings write so the pill
  // and its separator pulse replay their animation on each save action.
  const [settingsSavePulse, setSettingsSavePulse] = useState(0);
  const settingsSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifySettingsSaved = useCallback(() => {
    setSettingsSavePulse(p => p + 1);
    if (settingsSaveTimerRef.current) clearTimeout(settingsSaveTimerRef.current);
    settingsSaveTimerRef.current = setTimeout(() => setSettingsSavePulse(0), 2200);
  }, []);

  const [systemContextMenu, setSystemContextMenu] = useState<{ x: number; y: number; item: any } | null>(null);
  const [systemContextMenuIndex, setSystemContextMenuIndex] = useState(0);
  const systemContextMenuIndexRef = React.useRef(0);
  const SYSTEM_MENU_ACTION_COUNT = 6;

  React.useEffect(() => {
    systemContextMenuIndexRef.current = systemContextMenuIndex;
  }, [systemContextMenuIndex]);

  const isAnyContextMenuOpen = !!(contextMenu || systemContextMenu || categoryContextMenu);

  useEffect(() => {
    if (isAnyContextMenuOpen) {
      document.body.setAttribute('data-context-menu-active', 'true');
      window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));
    } else {
      document.body.removeAttribute('data-context-menu-active');
    }
  }, [isAnyContextMenuOpen]);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'info' | 'error' | 'warning';
    level?: 'warning' | 'critical';
    essential?: boolean;
    brandTag?: string;
    action?: 'open-hud-storage' | 'open-hud-system' | 'open-hud-clock' | 'search-store';
    detail?: string;
    source?: 'system-alert';
    persistent?: boolean;
    /** Skip the desktop toast: the in-window UI already shows this feedback. */
    suppressToast?: boolean;
  } | null>(null);
  const [missingShortcut, setMissingShortcut] = useState<{ app: LauncherApp; path: string; uwp?: boolean } | null>(null);
  const [brokenAppIds, setBrokenAppIds] = useState<Map<number, 'uwp' | 'normal'>>(new Map());
  const storeSearchQueryRef = useRef('');
  const [isRelinkingShortcut, setIsRelinkingShortcut] = useState(false);
  const launchingAppsRef = useRef(new Set<number>());
  const [launchingAppIds, setLaunchingAppIds] = useState<Set<number>>(() => new Set());

  const [autoCheckIconsOnStartup, setAutoCheckIconsOnStartup] = useState<boolean>(() => {
    return localStorage.getItem('cyber_auto_check_icons') !== 'false';
  });
  const [verifyBrokenAppsOnStartup, setVerifyBrokenAppsOnStartup] = useState<boolean>(() => {
    return localStorage.getItem('cyber_verify_broken_apps') !== 'false';
  });
  const [isRefreshingIcons, setIsRefreshingIcons] = useState(false);
  const [iconRefreshFeedback, setIconRefreshFeedback] = useState<string | null>(null);
  const [refreshingAppId, setRefreshingAppId] = useState<number | null>(null);
  const [indexerSettings, setIndexerSettings] = useState(() => createDefaultIndexerSettings([]));
  const [indexerStats, setIndexerStats] = useState<{ status: 'ONLINE' | 'OFFLINE' | 'INDEXING'; totalFiles: number }>({
    status: 'OFFLINE',
    totalFiles: 0
  });
  const [systemDrives, setSystemDrives] = useState<string[]>([]);

  // --- Scheduled Auto Backup State ---
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);
  const [autoBackupHours, setAutoBackupHours] = useState(24);
  const [autoBackupKeep, setAutoBackupKeep] = useState(DEFAULT_AUTO_BACKUP_KEEP);
  const [autoBackupLast, setAutoBackupLast] = useState<string | null>(null);
  const [autoBackupFolder, setAutoBackupFolder] = useState<string>('');
  const [resolvedBackupsDir, setResolvedBackupsDir] = useState<string>('');
  const [defaultBackupsDir, setDefaultBackupsDir] = useState<string>('');
  const [backupsList, setBackupsList] = useState<BackupItem[]>([]);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupToRestore, setBackupToRestore] = useState<BackupItem | null>(null);
  const [backupToDelete, setBackupToDelete] = useState<BackupItem | null>(null);
  const [isFactoryResetModalOpen, setIsFactoryResetModalOpen] = useState(false);
  const [factoryResetIncludeApps, setFactoryResetIncludeApps] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(() => localStorage.getItem('cyber_onboarding_done') === 'true');
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  // Capture before mount effects persist starter apps/categories into localStorage
  const hadBrowserWorkspaceOnBootRef = useRef<boolean>(
    typeof window !== 'undefined' &&
    Boolean(localStorage.getItem('apps') || localStorage.getItem('categories'))
  );

  // Search Guide Tooltip State
  const [showSearchGuide, setShowSearchGuide] = useState(false);
  const searchGuideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isHoveringRightActionsRef = useRef(false);

  const triggerShowGuide = useCallback((currentQuery?: string) => {
    if (isHoveringRightActionsRef.current) return;
    const query = currentQuery !== undefined ? currentQuery : searchQuery;
    if (query.length > 0) {
      setShowSearchGuide(false);
      return;
    }
    setShowSearchGuide(true);
    if (searchGuideTimeoutRef.current) {
      clearTimeout(searchGuideTimeoutRef.current);
    }
    searchGuideTimeoutRef.current = setTimeout(() => {
      setShowSearchGuide(false);
    }, 6000);
  }, [searchQuery]);

  useEffect(() => {
    return () => {
      if (searchGuideTimeoutRef.current) {
        clearTimeout(searchGuideTimeoutRef.current);
      }
      if (searchHoverTimeoutRef.current) {
        clearTimeout(searchHoverTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!notification) return;
    if (notification.persistent) return;
    if (!isElectron && typeof document !== 'undefined' && document.hidden) return;

    const isLongToast = notification.action === 'open-hud-storage' || notification.action === 'open-hud-system' || notification.action === 'open-hud-clock';
    const ms = isLongToast ? 8000 : 4500;
    const timer = setTimeout(() => {
      setNotification(null);
    }, ms);

    const handleVisibilityChange = () => {
      if (!isElectron && document.hidden) {
        clearTimeout(timer);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [notification]);

  useEffect(() => {
    const fetchIndexerData = async () => {
      try {
        if (isElectron) {
          const settings = await window.electronAPI!.getIndexerSettings();
          setIndexerSettings({
            ...createDefaultIndexerSettings([]),
            ...(settings || {})
          });
          const stats = await window.electronAPI!.getIndexerStats();
          setIndexerStats(stats || { status: 'OFFLINE', totalFiles: 0 });
          const drives = await window.electronAPI!.getSystemDrives();
          setSystemDrives(drives || []);
        }
      } catch (err) {
        console.error('Error fetching indexer settings:', err);
      }
    };
    fetchIndexerData();
  }, []);

  useEffect(() => {
    if (!isSettingsOpen) return;
    window.electronAPI?.getAppVersions?.().then((v) => {
      if (v?.app) setSettingsAppVersion(v.app);
    }).catch(() => {});
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!isSettingsOpen) return;
    const interval = setInterval(async () => {
      try {
        if (isElectron) {
          const stats = await window.electronAPI!.getIndexerStats();
          setIndexerStats(stats || { status: 'OFFLINE', totalFiles: 0 });
        }
      } catch (err) {
        console.error('Error fetching indexer stats:', err);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [isSettingsOpen]);

  const handleAddFolder = async () => {
    try {
      if (isElectron) {
        const selected = await window.electronAPI!.selectIndexerFolder();
        if (selected && !indexerSettings.paths.includes(selected)) {
          const updated = {
            ...indexerSettings,
            paths: [...indexerSettings.paths, selected]
          };
          setIndexerSettings(updated);
          await window.electronAPI!.saveIndexerSettings(updated);
          notifySettingsSaved();
          setNotification({ message: t('notif_folder_added'), type: 'success' });
        }
      }
    } catch (err) {
      console.error('Error selecting indexer folder:', err);
    }
  };

  const handleRemoveFolder = async (pathToRemove: string) => {
    try {
      const updated = {
        ...indexerSettings,
        paths: indexerSettings.paths.filter(p => p !== pathToRemove)
      };
      setIndexerSettings(updated);
      if (isElectron) {
        await window.electronAPI!.saveIndexerSettings(updated);
        notifySettingsSaved();
      }
      setNotification({ message: t('notif_folder_removed'), type: 'info' });
    } catch (err) {
      console.error('Error removing indexer folder:', err);
    }
  };

  const handleToggleIndexer = async (enabled: boolean) => {
    try {
      const updated = { ...indexerSettings, enabled };
      setIndexerSettings(updated);
      if (isElectron) {
        await window.electronAPI!.saveIndexerSettings(updated);
        notifySettingsSaved();
      }
      setNotification({ 
        message: enabled ? t('notif_indexer_enabled') : t('notif_indexer_disabled'), 
        type: enabled ? 'success' : 'info' 
      });
    } catch (err) {
      console.error('Error toggling indexer:', err);
    }
  };

  const handleDepthChange = async (maxDepth: number) => {
    try {
      const updated = { ...indexerSettings, maxDepth };
      setIndexerSettings(updated);
      if (isElectron) {
        await window.electronAPI!.saveIndexerSettings(updated);
        notifySettingsSaved();
      }
    } catch (err) {
      console.error('Error changing indexer depth:', err);
    }
  };

  const handleToggleHiddenFolders = async (includeHiddenFolders: boolean) => {
    try {
      const updated = { ...indexerSettings, includeHiddenFolders };
      setIndexerSettings(updated);
      if (isElectron) {
        await window.electronAPI!.saveIndexerSettings(updated);
        notifySettingsSaved();
      }
      setNotification({ message: includeHiddenFolders ? t('notif_hidden_folders_included') : t('notif_hidden_folders_excluded'), type: 'success' });
    } catch (err) {
      console.error('Error toggling hidden folders:', err);
    }
  };

  const handleToggleHiddenContent = async (indexHiddenContent: boolean) => {
    try {
      const updated = { ...indexerSettings, indexHiddenContent };
      setIndexerSettings(updated);
      if (isElectron) {
        await window.electronAPI!.saveIndexerSettings(updated);
        notifySettingsSaved();
      }
      setNotification({ message: indexHiddenContent ? t('notif_hidden_content_included') : t('notif_hidden_content_excluded'), type: 'success' });
    } catch (err) {
      console.error('Error toggling hidden content indexing:', err);
    }
  };

  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [aboutAutoCheckSeq, setAboutAutoCheckSeq] = useState(0);
  const [autoUpdate, setAutoUpdate] = useState(true);
  const updateNotice = useUpdateNotice(isConfigLoaded && autoUpdate);
  const openUpdateNotice = updateNotice.open;
  const desktopUpdateSeen = useRef<string | null>(null);
  const [editingApp, setEditingApp] = useState<LauncherApp | null>(null);
  const [isAddingApp, setIsAddingApp] = useState(false);
  const [openedViaDrop, setOpenedViaDrop] = useState(false);
  const [isAddGuideExpanded, setIsAddGuideExpanded] = useState(false);
  const [isEditingAppTarget, setIsEditingAppTarget] = useState(false);
  useLayoutEffect(() => {
    if (isAddingApp) setIsAddGuideExpanded(false);
  }, [isAddingApp]);
  useLayoutEffect(() => setIsEditingAppTarget(false), [isAddingApp, editingApp]);
  const [editForm, setEditForm] = useState(emptyEditForm);
  // Packaged apps use a package family name followed by the application ID.
  const hasPackagedAppTarget = /^[\w.-]+_[a-z0-9]{13}![\w.-]+$/i.test(editForm.path.trim());
  const [isResolvingIcon, setIsResolvingIcon] = useState(false);
  const [browseDropdownOpen, setBrowseDropdownOpen] = useState(false);
  const [lastBrowseMode, setLastBrowseMode] = useState<'file' | 'folder'>(() => {
    try {
      const saved = localStorage.getItem('cl_last_browse_mode');
      return saved === 'folder' ? 'folder' : 'file';
    } catch {
      return 'file';
    }
  });
  const browseDropdownRef = useRef<HTMLDivElement>(null);
  const browseDropdownMenuRef = useRef<HTMLDivElement>(null);
  const modalScrollContainerRef = useRef<HTMLDivElement>(null);
  const browseHoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isBrowsePinnedRef = useRef(false);
  const webFileInputRef = useRef<HTMLInputElement>(null);
  const webFolderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!browseDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (browseDropdownRef.current && !browseDropdownRef.current.contains(e.target as Node)) {
        isBrowsePinnedRef.current = false;
        setBrowseDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [browseDropdownOpen]);

  useEffect(() => {
    if (!browseDropdownOpen) return;
    const timer = setTimeout(() => {
      if (browseDropdownMenuRef.current && modalScrollContainerRef.current) {
        const container = modalScrollContainerRef.current;
        const menuRect = browseDropdownMenuRef.current.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        const overflowBottom = menuRect.bottom - containerRect.bottom + 16;
        if (overflowBottom > 4) {
          container.scrollBy({
            top: overflowBottom,
            behavior: 'smooth',
          });
        }
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [browseDropdownOpen]);

  useEffect(() => {
    return () => {
      if (browseHoverTimeoutRef.current) clearTimeout(browseHoverTimeoutRef.current);
    };
  }, []);

  const handleBrowseContainerMouseEnter = useCallback(() => {
    if (browseHoverTimeoutRef.current) {
      clearTimeout(browseHoverTimeoutRef.current);
      browseHoverTimeoutRef.current = null;
    }
  }, []);

  const handleBrowseContainerMouseLeave = useCallback(() => {
    if (browseHoverTimeoutRef.current) clearTimeout(browseHoverTimeoutRef.current);
    if (isBrowsePinnedRef.current) return;
    browseHoverTimeoutRef.current = setTimeout(() => {
      setBrowseDropdownOpen(false);
    }, 450);
  }, []);

  const handleBrowseFile = useCallback(async () => {
    setLastBrowseMode('file');
    try { localStorage.setItem('cl_last_browse_mode', 'file'); } catch {}
    if (!isElectron) {
      webFileInputRef.current?.click();
      return;
    }
    const fileInfo = await window.electronAPI?.selectFile();
    if (!fileInfo || typeof fileInfo !== 'object') return;
    setEditForm(prev => ({
      ...prev,
      path: fileInfo.path,
      name: prev.name || fileInfo.name,
    }));
    setIsResolvingIcon(true);
    try {
      const resolved = await window.electronAPI!.resolveFilePath(fileInfo.path);
      if (resolved) {
        setEditForm(prev => ({
          ...prev,
          path: resolved.path || prev.path,
          name: prev.name || resolved.name,
          iconPath: prev.iconPath || resolved.iconPath || '',
        }));
      }
    } finally {
      setIsResolvingIcon(false);
    }
  }, []);

  const handleBrowseFolder = useCallback(async () => {
    setLastBrowseMode('folder');
    try { localStorage.setItem('cl_last_browse_mode', 'folder'); } catch {}
    if (!isElectron) {
      webFolderInputRef.current?.click();
      return;
    }
    const folderInfo = await window.electronAPI?.selectFolder();
    if (!folderInfo || typeof folderInfo !== 'object') return;
    setEditForm(prev => ({
      ...prev,
      path: folderInfo.path,
      name: prev.name || folderInfo.name,
    }));
    setIsResolvingIcon(true);
    try {
      const resolved = await window.electronAPI!.resolveFilePath(folderInfo.path);
      if (resolved) {
        setEditForm(prev => ({
          ...prev,
          path: resolved.path || prev.path,
          name: prev.name || resolved.name,
          iconPath: prev.iconPath || resolved.iconPath || '',
        }));
      }
    } finally {
      setIsResolvingIcon(false);
    }
  }, []);

  const selectBrowseMode = useCallback((mode: 'file' | 'folder') => {
    if (browseHoverTimeoutRef.current) {
      clearTimeout(browseHoverTimeoutRef.current);
      browseHoverTimeoutRef.current = null;
    }
    isBrowsePinnedRef.current = false;
    setBrowseDropdownOpen(false);
    if (mode === 'folder') {
      handleBrowseFolder();
    } else {
      handleBrowseFile();
    }
  }, [handleBrowseFile, handleBrowseFolder]);

  const handleMainBrowseClick = useCallback(() => {
    if (browseHoverTimeoutRef.current) {
      clearTimeout(browseHoverTimeoutRef.current);
      browseHoverTimeoutRef.current = null;
    }
    isBrowsePinnedRef.current = false;
    setBrowseDropdownOpen(false);
    if (lastBrowseMode === 'folder') {
      handleBrowseFolder();
    } else {
      handleBrowseFile();
    }
  }, [lastBrowseMode, handleBrowseFolder, handleBrowseFile]);

  const [isRecordingAppShortcut, setIsRecordingAppShortcut] = useState(false);
  const [advancedOptionsOpen, setAdvancedOptionsOpen] = useState(() => {
    try { return localStorage.getItem('cl_advanced_open') === 'true'; } catch { return false; }
  });
  const [editingCategory, setEditingCategory] = useState<typeof INITIAL_CATEGORIES[0] | null>(null);
  const [editCategoryForm, setEditCategoryForm] = useState({ name: '', color: '' });
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryForm, setNewCategoryForm] = useState({ name: '', color: '#38bdf8' });
  const appDrawerPanelRef = useRef<HTMLDivElement>(null);
  const settingsPanelRef = useRef<HTMLDivElement>(null);
  const addCategoryPanelRef = useRef<HTMLDivElement>(null);
  const editCategoryPanelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(appDrawerPanelRef, Boolean(editingApp || isAddingApp));
  useDialogFocusTrap(settingsPanelRef, isSettingsOpen);
  useDialogFocusTrap(addCategoryPanelRef, isAddingCategory);
  useDialogFocusTrap(editCategoryPanelRef, Boolean(editingCategory));
  const [isRecordingShortcut, setIsRecordingShortcut] = useState(false);
  const [isAppActive, setIsAppActive] = useState(true);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isHelpSubmenuOpen, setIsHelpSubmenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuButtonRef = useRef<HTMLButtonElement>(null);
  const focusMoreMenuOnOpen = useRef(false);
  const helpItemRef = useRef<HTMLDivElement>(null);
  const helpSubmenuRef = useRef<HTMLDivElement>(null);
  const helpLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [helpSubmenuPos, setHelpSubmenuPos] = useState<{ top: number; left: number } | null>(null);

  const getMoreMenuItems = useCallback(() => {
    if (!moreMenuRef.current) return [];
    return Array.from(moreMenuRef.current.querySelectorAll<HTMLButtonElement>('.more-menu-item:not([disabled])'));
  }, []);

  const toggleMoreMenu = useCallback((fromKeyboard: boolean) => {
    focusMoreMenuOnOpen.current = fromKeyboard;
    setIsMoreMenuOpen(open => !open);
  }, []);

  const focusMoreMenuItem = useCallback((index: number) => {
    const items = getMoreMenuItems();
    if (items.length === 0) return false;
    const nextIndex = (index + items.length) % items.length;
    items[nextIndex]?.focus();
    return true;
  }, [getMoreMenuItems]);

  const getHelpSubmenuItems = useCallback(() => {
    if (!helpSubmenuRef.current) return [];
    return Array.from(helpSubmenuRef.current.querySelectorAll<HTMLButtonElement>('.help-submenu-item:not([disabled])'));
  }, []);

  const keepHelpSubmenuOpen = useCallback(() => {
    if (helpLeaveTimerRef.current) clearTimeout(helpLeaveTimerRef.current);
    setIsHelpSubmenuOpen(true);
  }, []);

  const scheduleHelpSubmenuClose = useCallback(() => {
    helpLeaveTimerRef.current = setTimeout(() => setIsHelpSubmenuOpen(false), 180);
  }, []);

  const openExternalUrl = useCallback((url: string) => {
    if (isElectron && window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const closeMoreHelp = useCallback(() => {
    setIsMoreMenuOpen(false);
    setIsHelpSubmenuOpen(false);
  }, []);

  const copyDiagnosticInfo = useCallback(async () => {
    closeMoreHelp();
    try {
      await window.electronAPI?.copyDiagnostics?.(language);
    } catch (error) {
      console.error('[HELP] Could not copy diagnostic info:', error);
    }
  }, [closeMoreHelp, language]);

  useEffect(() => {
    if (isMoreMenuOpen && focusMoreMenuOnOpen.current) focusMoreMenuItem(0);
  }, [isMoreMenuOpen, focusMoreMenuItem]);

  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleClickOutside = (e: MouseEvent | PointerEvent) => {
      const target = e.target as Node;
      const inMore = moreMenuRef.current?.contains(target);
      const inHelp = helpSubmenuRef.current?.contains(target);
      if (!inMore && !inHelp) {
        setIsMoreMenuOpen(false);
        setIsHelpSubmenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (isHelpSubmenuOpen) {
          setIsHelpSubmenuOpen(false);
          const helpBtn = helpItemRef.current?.querySelector<HTMLButtonElement>('button');
          helpBtn?.focus();
          return;
        }
        setIsMoreMenuOpen(false);
        moreMenuButtonRef.current?.focus();
        return;
      }

      if (isHelpSubmenuOpen) {
        const subItems = getHelpSubmenuItems();
        if (subItems.length > 0) {
          const currentIdx = subItems.indexOf(document.activeElement as HTMLButtonElement);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            const next = currentIdx >= 0 ? (currentIdx + 1) % subItems.length : 0;
            subItems[next]?.focus();
            return;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation();
            const next = currentIdx >= 0 ? (currentIdx - 1 + subItems.length) % subItems.length : subItems.length - 1;
            subItems[next]?.focus();
            return;
          }
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            e.stopPropagation();
            setIsHelpSubmenuOpen(false);
            const helpBtn = helpItemRef.current?.querySelector<HTMLButtonElement>('button');
            helpBtn?.focus();
            return;
          }
        }
      } else {
        const items = getMoreMenuItems();
        if (items.length > 0) {
          const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            focusMoreMenuItem(currentIdx + 1);
            return;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation();
            focusMoreMenuItem(currentIdx < 0 ? items.length - 1 : currentIdx - 1);
            return;
          }
          if (e.key === 'Home') {
            e.preventDefault();
            e.stopPropagation();
            focusMoreMenuItem(0);
            return;
          }
          if (e.key === 'End') {
            e.preventDefault();
            e.stopPropagation();
            focusMoreMenuItem(items.length - 1);
            return;
          }
          if (e.key === 'ArrowRight') {
            const active = document.activeElement as HTMLButtonElement | null;
            if (active && helpItemRef.current?.contains(active)) {
              e.preventDefault();
              e.stopPropagation();
              setIsHelpSubmenuOpen(true);
              setTimeout(() => {
                const subItems = getHelpSubmenuItems();
                subItems[0]?.focus();
              }, 40);
              return;
            }
          }
        }
      }

      if (e.key === 'Enter' || e.key === ' ') {
        const active = document.activeElement as HTMLButtonElement | null;
        if (active && (moreMenuRef.current?.contains(active) || helpSubmenuRef.current?.contains(active))) {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) active.click();
          return;
        }
      }
    };
    const handleBlurOrHide = () => {
      setIsMoreMenuOpen(false);
      setIsHelpSubmenuOpen(false);
    };
    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleBlurOrHide);
    document.addEventListener('visibilitychange', handleBlurOrHide);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', handleBlurOrHide);
      document.removeEventListener('visibilitychange', handleBlurOrHide);
    };
  }, [isMoreMenuOpen, isHelpSubmenuOpen, getMoreMenuItems, getHelpSubmenuItems, focusMoreMenuItem]);

  useEffect(() => {
    if (!isMoreMenuOpen) setIsHelpSubmenuOpen(false);
  }, [isMoreMenuOpen]);

  useLayoutEffect(() => {
    if (!isHelpSubmenuOpen) {
      setHelpSubmenuPos(null);
      return;
    }
    const place = () => {
      const el = helpItemRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Anchor horizontally to the More menu card, not the row inside it: the
      // card border and padding would otherwise eat into the suite's 6px gap.
      const menuRect = moreMenuRef.current?.querySelector<HTMLElement>('[role="menu"]')?.getBoundingClientRect() ?? rect;
      const width = Math.min(360, Math.max(0, window.innerWidth - 16));
      const gap = 6;
      let left = menuRect.left - width - gap;
      if (left < 8) left = Math.min(menuRect.right + gap, window.innerWidth - width - 8);
      left = Math.max(8, left);
      const maxTop = window.innerHeight - 8;
      const panelHeight = helpSubmenuRef.current?.offsetHeight || 0;
      let top = Math.max(8, rect.top);
      if (panelHeight > 0) top = Math.max(8, Math.min(top, maxTop - panelHeight));
      setHelpSubmenuPos({ top, left });
    };
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
    };
  }, [isHelpSubmenuOpen]);

  const [isStoreImporterOpen, setIsStoreImporterOpen] = useState(false);
  const [uwpImportCategory, setUwpImportCategory] = useState('');
  const addedStorePaths = useMemo(() => new Set(apps.map(app => app.path?.toLowerCase() || '')), [apps]);
  const openStoreImporter = useCallback(() => setIsStoreImporterOpen(true), []);
  const closeStoreImporter = useCallback(() => setIsStoreImporterOpen(false), []);

  // Declared before the handlers that depend on them; both only read t, categories and language.
  const getCatDisplayName = useCallback((cat: Pick<CategoryRecord, 'id' | 'name' | 'nameCustomized'>) => {
    return resolveCategoryDisplayName(cat, t, categories);
  }, [t, categories]);

  const getUncategorizedStorageName = useCallback(() => {
    return categories.find(c => c.id === UNCATEGORIZED_ID)?.name || getPresetCategoryName(UNCATEGORIZED_ID, language);
  }, [categories, language]);

  const submitAppForm = useCallback(() => {
    if (isAddingApp) {
      const name = editForm.name.trim();
      const path = editForm.path.trim();
      if (!name || !path) return;

      const newId = Date.now();
      const newApp = {
        id: newId,
        name,
        path,
        iconPath: editForm.iconPath,
        icon: Package,
        category: resolveCategoryStorageValue(editForm.category || getUncategorizedStorageName(), categories, language),
        color: 'text-cyan-400',
        isFav: false,
        usage: 0,
        isAdmin: editForm.isAdmin,
        shortcut: editForm.shortcut
      };
      // @ts-ignore
      setApps(prev => [...prev, newApp]);
      setActiveCategory('all');
      setSearchQuery('');
      setSearchScope('cyber');
      setNewlyAddedAppId(newId);
      if (editForm.pinToFavorites) {
        setFavoriteIds(prev => [...prev, newId]);
      }
      if (editForm.pinToTaskbar) {
        setTaskbarAppIds(prev => [...prev, newId]);
      }
      setIsAddingApp(false);
      setBrowseDropdownOpen(false);
    } else if (editingApp) {
      setApps(prev => prev.map(a => {
        if (a.id === editingApp.id) {
          return {
            ...a,
            name: editForm.name,
            // @ts-ignore
            path: editForm.path,
            // @ts-ignore
            iconPath: editForm.iconPath,
            category: resolveCategoryStorageValue(editForm.category || getUncategorizedStorageName(), categories, language),
            isAdmin: editForm.isAdmin,
            shortcut: editForm.shortcut
          };
        }
        return a;
      }));
      setFavoriteIds(prev => {
        const has = prev.includes(editingApp.id);
        if (editForm.pinToFavorites && !has) return [...prev, editingApp.id];
        if (!editForm.pinToFavorites && has) return prev.filter(id => id !== editingApp.id);
        return prev;
      });
      setTaskbarAppIds(prev => {
        const has = prev.includes(editingApp.id);
        if (editForm.pinToTaskbar && !has) return [...prev, editingApp.id];
        if (!editForm.pinToTaskbar && has) return prev.filter(id => id !== editingApp.id);
        return prev;
      });
      setEditingApp(null);
      setBrowseDropdownOpen(false);
    }
  }, [isAddingApp, editForm, editingApp, categories, language, getUncategorizedStorageName]);

  const canSubmitAppForm = !isAddingApp || (editForm.name.trim().length > 0 && editForm.path.trim().length > 0);

  const deleteApp = (app: LauncherApp) => {
    setApps(prev => prev.filter(item => item.id !== app.id));
    setFavoriteIds(prev => prev.filter(id => id !== app.id));
    setTaskbarAppIds(prev => prev.filter(id => id !== app.id));
  };

  const setAppDeleteConfirmationPreference = (enabled: boolean) => {
    setConfirmBeforeDeletingApps(enabled);
    localStorage.setItem('confirmBeforeDeletingApps', String(enabled));
    notifySettingsSaved();
  };

  const handleCreateCategory = useCallback((e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedName = newCategoryForm.name.trim();
    if (!trimmedName) return;
    const newId = 'cat-' + Date.now();
    const newCat = {
      id: newId,
      name: trimmedName,
      color: newCategoryForm.color || '#38bdf8'
    };
    setCategories(prev => [...prev, newCat]);
    setActiveCategory(newId);
    setIsAddingCategory(false);
    setNewCategoryForm({ name: '', color: '#38bdf8' });
    setNotification({
      message: t('category_created_notif', { name: trimmedName }),
      type: 'success'
    });
  }, [newCategoryForm, t]);

  const handleSaveCategory = useCallback(() => {
    if (!editingCategory || editingCategory.id === ALL_CATEGORY_ID || editingCategory.id === UNCATEGORIZED_ID) return;
    const trimmedName = editCategoryForm.name.trim();
    if (!trimmedName) return;
    const oldName = editingCategory.name;
    setCategories(cats => cats.map(c => c.id === editingCategory.id ? updateCategoryName(c, trimmedName, editCategoryForm.color) : c));
    if (trimmedName !== oldName) {
      setApps(apps => apps.map(app => (
        doesAppMatchCategory(app.category, editingCategory, categories) || app.category === oldName
          ? { ...app, category: trimmedName }
          : app
      )));
    }
    setEditingCategory(null);
  }, [editingCategory, editCategoryForm, categories]);

  const handleConfirmDeleteCategory = useCallback((targetCategory: CategoryRecord) => {
    if (!targetCategory || targetCategory.id === ALL_CATEGORY_ID || targetCategory.id === UNCATEGORIZED_ID) return;
    const deletedName = targetCategory.name;
    const deletedDisplayName = getCatDisplayName(targetCategory);
    const uncategorizedStorageName = getUncategorizedStorageName();
    setCategories(cats => cats.filter(c => c.id !== targetCategory.id));
    setApps(apps => apps.map(app => (
      doesAppMatchCategory(app.category, targetCategory, categories) || app.category === deletedName
        ? { ...app, category: uncategorizedStorageName }
        : app
    )));
    if (activeCategory === targetCategory.id) setActiveCategory(ALL_CATEGORY_ID);
    setCategoryToDelete(null);
    setCategoryContextMenu(null);
    setNotification({
      message: t('category_deleted_notif', { name: deletedDisplayName }),
      type: 'info'
    });
  }, [getCatDisplayName, getUncategorizedStorageName, categories, activeCategory, t]);

  const handleDeleteCategory = () => {
    if (!editingCategory || editingCategory.id === 'all' || editingCategory.id === UNCATEGORIZED_ID) return;
    const target = editingCategory;
    setEditingCategory(null);
    setCategoryToDelete(target);
  };

  const handleExecutePowerAction = useCallback((action: 'shutdown' | 'restart' | 'sleep' | 'lock' | 'signout', force?: boolean) => {
    setPowerConfirmAction(null);
    setIsPowerMenuOpen(false);
    if (isElectron && window.electronAPI?.systemPowerAction) {
      void window.electronAPI.systemPowerAction(action, force);
    } else {
      console.log(`[POWER DEMO] Executed ${action} (force: ${force})`);
      setNotification({
        message: t(force ? 'power_demo_forced' : 'power_demo', { action: t(`power_action_${action}` as TranslationKey) }),
        type: 'info'
      });
    }
  }, [t]);

  // Reiniciar la elección de tiempo cada vez que se abre el modal de una acción.
  useEffect(() => {
    if (powerConfirmAction) {
      setPowerScheduleChoice('now');
      setPowerScheduleCustomMinutes('');
    }
  }, [powerConfirmAction]);

  // Cuenta atrás de la acción de energía programada (junto a setRendererAwake).
  const hasPowerSchedule = !!powerSchedule;
  useEffect(() => {
    if (!hasPowerSchedule) return;
    const timer = setInterval(() => {
      setPowerSchedule(prev => (prev ? { ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) } : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [hasPowerSchedule]);

  useEffect(() => {
    if (powerSchedule && powerSchedule.secondsLeft === 0) {
      const { action, force } = powerSchedule;
      setPowerSchedule(null);
      handleExecutePowerAction(action, force);
    }
  }, [powerSchedule, handleExecutePowerAction]);

  // Aplica la elección del modal: de inmediato o programada con retardo.
  const handleConfirmPowerAction = useCallback(() => {
    if (!powerConfirmAction) return;
    const force = powerForceCloseRef.current;
    if (powerScheduleChoice === 'now') {
      handleExecutePowerAction(powerConfirmAction, force);
      return;
    }
    let minutes: number;
    if (powerScheduleChoice === 'custom') {
      minutes = parseInt(powerScheduleCustomMinutes, 10);
      if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return;
    } else {
      minutes = powerScheduleChoice;
    }
    setPowerSchedule({ action: powerConfirmAction, secondsLeft: minutes * 60, force });
    setPowerConfirmAction(null);
    setNotification({
      message: t('power_schedule_scheduled', {
        action: t(`power_action_${powerConfirmAction}` as TranslationKey),
        time: `${minutes} min`,
      }),
      type: 'info',
      // El chip de cuenta atrás ya muestra esta información en la ventana.
      suppressToast: true,
    });
  }, [powerConfirmAction, powerScheduleChoice, powerScheduleCustomMinutes, handleExecutePowerAction, t]);

  // Avisar al proceso principal cuando hay una programación pendiente para
  // notificar en Windows al ocultar la ventana en la bandeja.
  useEffect(() => {
    if (!isElectron || !window.electronAPI?.setPowerScheduleNotice) return;
    window.electronAPI.setPowerScheduleNotice(
      hasPowerSchedule ? { pending: true, message: t('power_schedule_tray_notice') } : { pending: false, message: '' }
    );
  }, [hasPowerSchedule, t]);

  useEffect(() => {
    if (!isPowerMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent | PointerEvent) => {
      if (powerMenuRef.current && !powerMenuRef.current.contains(e.target as Node)) {
        setIsPowerMenuOpen(false);
        lastContextMenuDismissedRef.current = Date.now();
        suppressDeadSpotHideRef.current = true;
        setTimeout(() => {
          suppressDeadSpotHideRef.current = false;
        }, 300);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick, true);
    };
  }, [isPowerMenuOpen]);

  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(() => localStorage.getItem('isAlwaysOnTop') === 'true');
  const [isSystemHUDOpen, setIsSystemHUDOpen] = useState(false);
  const [isStorageHUDOpen, setIsStorageHUDOpen] = useState(false);
  const toggleSystemHUD = useCallback(() => setIsSystemHUDOpen(open => !open), []);
  const toggleStorageHUD = useCallback(() => setIsStorageHUDOpen(open => !open), []);
  const [isClockHUDOpen, setIsClockHUDOpen] = useState(false);
  const [schedulerPreselectedAppId, setSchedulerPreselectedAppId] = useState<string>('');
  const normalizeHistoryKey = (str?: string) => (str || '').trim().toLowerCase().replace(/\\/g, '/');

  const [launchHistory, setLaunchHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('cyber_launch_history');
    if (!saved) return [];
    try {
      const parsed: HistoryItem[] = JSON.parse(saved);
      const seen = new Set<string>();
      const valid = parsed.filter(item => {
        if (!item || !item.name) return false;
        const key = normalizeHistoryKey(item.path) || normalizeHistoryKey(item.name);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return valid.slice(0, 10);
    } catch {
      return [];
    }
  });

  const cyberBot = useCyberBot({ t, language, dailyLaunchCount, playCyberBeep, ready: isConfigLoaded });
  // Stable members of the CyberBot controller, bound once so effects can depend
  // on exactly what they read instead of on the object recreated every render.
  const {
    dismissMessage: botDismissMessage,
    enabled: botEnabled,
    toggleEnabled: botToggleEnabled,
    bannersEnabled: botBannersEnabled,
    chatterLevel: botChatterLevel,
    quietHours: botQuietHours,
    sayPhrase: botSayPhrase,
    reactTo: botReactTo,
    deliverPhrase: botDeliverPhrase,
    say: botSay,
    activeMessage: botActiveMessage,
    advanceNamePrompt: botAdvanceNamePrompt,
    updatePreferredName: botUpdatePreferredName,
    confirmName: botConfirmName,
    dismissNamePromptForever: botDismissNamePromptForever,
    preferredName: botPreferredName,
    namePromptState: botNamePromptState,
    namePromptAfter: botNamePromptAfter,
    settings: botSettings,
  } = cyberBot;
  const openCyberBotPrompt = useCallback(() => {
    setIsCyberBotAvatarHidden(false);
    botDismissMessage();
    playCyberBeep();
    setIsCyberBotPromptOpen(true);
  }, [botDismissMessage]);

  const [cyberBotNameDraft, setCyberBotNameDraft] = useState(cyberBot.preferredName);
  const [nameEntryRequested, setNameEntryRequested] = useState(false);
  useEffect(() => {
    setCyberBotNameDraft(cyberBot.preferredName);
    if (cyberBot.preferredName) setNameEntryRequested(false);
  }, [cyberBot.preferredName]);
  const saveCyberBotName = () => {
    const name = normalizeCyberBotName(cyberBotNameDraft);
    if (name === cyberBot.preferredName) return;
    cyberBot.updatePreferredName(name);
    setCyberBotNameDraft(name);
    setNameEntryRequested(!name);
    if (name) botConfirmName(name);
  };
  const [isCyberBotSpeechVisible, setIsCyberBotSpeechVisible] = useState(true);
  const [isCyberBotContextParked, setIsCyberBotContextParked] = useState(false);
  const cyberBotContextParkedRef = useRef(false);
  const handleCyberBotContextParked = useCallback((parked: boolean) => {
    cyberBotContextParkedRef.current = parked;
    setIsCyberBotContextParked(parked);
  }, []);
  const isWindowVisible = useLauncherVisibility();
  const cyberBotFarewell = useCyberBotFarewell(cyberBot.enabled);
  const { start: botFarewellStart, cancel: botFarewellCancel } = cyberBotFarewell;
  const [suppressCyberBotHoverPreview, setSuppressCyberBotHoverPreview] = useState(false);
  const canPreviewCyberBotDisable = cyberBot.enabled && !suppressCyberBotHoverPreview;
  const handleCyberBotToggle = useCallback(() => {
    if (botEnabled) {
      const control = document.querySelector<HTMLElement>('[data-cyberbot-control]');
      const avatar = control?.querySelector<HTMLElement>('[data-cyberbot-presence]');
      const assembly = control?.querySelector<SVGElement>('[data-part="botAssembly"]');
      // Read actual presence at the user's click: hidden/retiring portraits stay hidden.
      const visible = isWindowVisible && !document.hidden && !!control && !!avatar && !!assembly
        && control.getAttribute('aria-hidden') !== 'true'
        && getComputedStyle(control).visibility === 'visible'
        && avatar.dataset.cyberbotPresence === 'awake'
        && Number(getComputedStyle(assembly).opacity) > 0.9;
      botFarewellStart(t('cyberbot_farewell'), visible);
    } else botFarewellCancel();
    setIsCyberBotAvatarHidden(false);
    setIsCyberBotPromptOpen(false);
    botToggleEnabled();
  }, [botEnabled, botToggleEnabled, botFarewellStart, botFarewellCancel, isWindowVisible, t]);
  useEffect(() => {
    if (isConfigLoaded) window.electronAPI?.setDesktopCyberBotPreload?.(cyberBot.preloadFloating);
  }, [isConfigLoaded, cyberBot.preloadFloating]);
  useEffect(() => {
    if (!isConfigLoaded || !window.electronAPI) return;
    let cancelled = false;
    void Promise.resolve(window.electronAPI.registerShortcut(activationShortcut)).then((result) => {
      if (cancelled || !result) return;
      if (result.success) {
        lastWorkingActivationShortcutRef.current = activationShortcut;
        return;
      }
      const fallback = lastWorkingActivationShortcutRef.current;
      setNotification({
        message: t('notif_shortcut_register_failed', { shortcut: activationShortcut || t('shortcut_disabled') }),
        type: 'error',
      });
      if (fallback !== activationShortcut) setActivationShortcut(fallback);
    }).catch((error) => {
      console.error('[SHORTCUT] Failed to register activation shortcut:', error);
    });
    return () => { cancelled = true; };
  }, [isConfigLoaded, activationShortcut, t]);
  useEffect(() => {
    if (!isConfigLoaded || !window.electronAPI?.registerCyberBotShortcut) return;
    let cancelled = false;
    void Promise.resolve(window.electronAPI.registerCyberBotShortcut(cyberBotShortcut, cyberBot.floatingEnabled)).then((result) => {
      if (cancelled || !result) return;
      if (result.success) {
        lastWorkingCyberBotShortcutRef.current = cyberBotShortcut;
        return;
      }
      const fallback = lastWorkingCyberBotShortcutRef.current;
      setNotification({
        message: t('notif_shortcut_register_failed', { shortcut: cyberBotShortcut || t('shortcut_disabled') }),
        type: 'error',
      });
      if (fallback !== cyberBotShortcut) setCyberBotShortcut(fallback);
    }).catch((error) => {
      console.error('[SHORTCUT] Failed to register CyberBot shortcut:', error);
    });
    return () => { cancelled = true; };
  }, [isConfigLoaded, cyberBotShortcut, cyberBot.floatingEnabled, t]);
  useEffect(() => { if (!isWindowVisible) botFarewellCancel(); }, [isWindowVisible, botFarewellCancel]);

  const lastPinnedLaunchAtRef = useRef(0);
  const lastPinnedLaunchHintAtRef = useRef(0);
  const lastPinBlurReminderAtRef = useRef(0);
  const pendingPinBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPendingPinBlurReminder = useCallback(() => {
    if (pendingPinBlurTimerRef.current === null) return;
    window.clearTimeout(pendingPinBlurTimerRef.current);
    pendingPinBlurTimerRef.current = null;
  }, []);

  useEffect(() => {
    if (isAlwaysOnTop) return;
    cancelPendingPinBlurReminder();
    lastPinnedLaunchAtRef.current = 0;
    lastPinnedLaunchHintAtRef.current = 0;
    lastPinBlurReminderAtRef.current = 0;
  }, [isAlwaysOnTop, cancelPendingPinBlurReminder]);

  const announceSuccessfulLaunch = useCallback((name: string, isAdmin: boolean, windowHidden: boolean, pinned: boolean) => {
    const now = Date.now();
    if (pinned && !windowHidden) {
      lastPinnedLaunchAtRef.current = now;
      cancelPendingPinBlurReminder();
    }
    const channel = chooseLaunchSpeechChannel({
      botEnabled: botEnabled,
      bannersEnabled: botBannersEnabled,
      chatterLevel: botChatterLevel,
      quietHours: botQuietHours,
    }, windowHidden, isCyberBotSpeechVisible, !!window.electronAPI?.showDesktopToast);
    const pinHintDue = pinned && !windowHidden && shouldMentionPinOnLaunch(now, lastPinnedLaunchHintAtRef.current);
    const topic = pinHintDue
      ? (isAdmin ? 'launch_admin_pinned' : 'launch_pinned')
      : (isAdmin ? 'launch_admin' : 'launch');
    if (channel === 'inline') {
      const shown = botSayPhrase(topic, { params: { name }, durationMs: pinHintDue ? 6500 : 4000, priority: 'normal' });
      if (shown && pinHintDue) lastPinnedLaunchHintAtRef.current = now;
    } else if (channel === 'floating') {
      botDeliverPhrase(topic, { name }, text => {
        void window.electronAPI!.showDesktopToast!({
          type: 'info',
          source: 'launch',
          title: text,
          dismissLabel: t('cyberbot_close_message'),
        });
        return true;
      });
    }
  }, [botEnabled, botBannersEnabled, botChatterLevel, botQuietHours, botSayPhrase, botDeliverPhrase, isCyberBotSpeechVisible, cancelPendingPinBlurReminder, t]);

  const reportLaunchFailure = useCallback((name: string, detail: string, action?: 'open-hud-clock' | 'search-store', code?: LaunchResult['code']) => {
    setNotification({
      message: t('launch_failed_message', { name }),
      detail: code === 'not-found'
        ? t('launch_missing_path_detail')
        : code === 'uwp-not-found'
        ? t('launch_missing_uwp_detail')
        : detail,
      type: 'error',
      essential: true,
      action,
    });
  }, [t]);

  // Abre la búsqueda de la Microsoft Store para el último paquete UWP fallido.
  const openStoreSearchAction = useCallback(() => {
    const query = storeSearchQueryRef.current.trim();
    if (!query) return;
    void window.electronAPI?.openExternal?.(`ms-windows-store://search/?query=${encodeURIComponent(query)}`);
  }, []);

  // Contextual CyberBot commentary on panel opening & settings navigation
  const topicCooldownsRef = useRef<Record<string, number>>({});
  const settingsTeleportRef = useRef(false);

  useEffect(() => {
    if (!isSettingsOpen) settingsTeleportRef.current = false;
    if (!botEnabled) return;

    let targetTopic: CyberBotTopic | null = null;

    if (isTerminalOpen) {
      targetTopic = 'terminal';
    } else if (isAboutOpen) {
      targetTopic = 'about';
    } else if (isSettingsOpen) {
      if (settingsTab === 'cyberbot') {
        targetTopic = 'settings_cyberbot';
      } else if (settingsTab === 'backup') {
        targetTopic = 'settings_backup';
      } else {
        targetTopic = 'settings_general';
      }
    } else if (isSystemHUDOpen) {
      targetTopic = 'hud_system';
    } else if (isStorageHUDOpen) {
      targetTopic = 'hud_storage';
    } else if (isCommandPaletteOpen) {
      targetTopic = 'command_palette';
    } else if (isAddingApp) {
      targetTopic = openedViaDrop ? 'add_app_drop' : 'add_app';
    } else if (isAddingCategory) {
      targetTopic = 'add_category';
    }

    if (!targetTopic || cyberBotContextParkedRef.current) return;

    // Snappy debounce (160ms): fast and fluid when navigating, prevents flicker on sub-frame clicks
    const timer = window.setTimeout(() => {
      const now = Date.now();
      if (cyberBotContextParkedRef.current) return;
      const teleported = settingsTeleportRef.current;
      settingsTeleportRef.current = false;
      const lastSpoken = topicCooldownsRef.current[targetTopic] || 0;
      // Per-topic cooldown (18s) to avoid repeating the exact same message if user toggles the same panel
      // Switching between DIFFERENT panels triggers immediately!
      if (now - lastSpoken < 18000) return;

      // Use the existing panel speech slot so the two lines never compete.
      if (teleported && targetTopic === 'settings_general' && botReactTo('teleport')) {
        topicCooldownsRef.current[targetTopic] = now;
        return;
      }
      const shown = botSayPhrase(targetTopic, {
        priority: 'low',
        durationMs: 5000,
      });
      if (shown) topicCooldownsRef.current[targetTopic] = now;
    }, 160);

    return () => window.clearTimeout(timer);
  }, [
    isSettingsOpen,
    settingsTab,
    isAboutOpen,
    isSystemHUDOpen,
    isStorageHUDOpen,
    isCommandPaletteOpen,
    isTerminalOpen,
    isAddingApp,
    openedViaDrop,
    isAddingCategory,
    botEnabled,
    botSayPhrase,
    botReactTo,
  ]);

  const addToHistory = useCallback((name: string, path: string, type: 'app' | 'file' | 'folder' | 'uwp', icon?: string, preferProvidedPath = false) => {
    setLaunchHistory(prev => {
      const normPath = normalizeHistoryKey(path);
      const normName = normalizeHistoryKey(name);
      const now = Date.now();

      // Find any known app matching this item to ensure consistent name/path comparison
      const matchedApp = apps.find(a => 
        (normPath && normalizeHistoryKey(a.path) === normPath) || 
        (normName && normalizeHistoryKey(a.name) === normName)
      );
      const finalNormPath = matchedApp?.path ? normalizeHistoryKey(matchedApp.path) : normPath;
      const finalNormName = matchedApp?.name ? normalizeHistoryKey(matchedApp.name) : normName;

      // Filter out any previous occurrences of this app (by path or name)
      const filtered = prev.filter(item => {
        const itemNormPath = normalizeHistoryKey(item.path);
        const itemNormName = normalizeHistoryKey(item.name);

        const isSamePath = Boolean(
          (normPath && itemNormPath && normPath === itemNormPath) || 
          (finalNormPath && itemNormPath && finalNormPath === itemNormPath)
        );
        const isSameName = Boolean(
          (normName && itemNormName && normName === itemNormName) ||
          (finalNormName && itemNormName && finalNormName === itemNormName)
        );

        if (isSamePath || isSameName) return false;
        return true;
      });

      const newItem: HistoryItem = {
        id: `${now}-${Math.random()}`,
        name: matchedApp?.name || name,
        path: preferProvidedPath ? path : (matchedApp?.path || path),
        type: (matchedApp as any)?.type || type,
        timestamp: now,
        icon: (matchedApp as any)?.iconPath || (matchedApp as any)?.icon || icon || ''
      };

      const updated = [newItem, ...filtered].slice(0, 10);
      localStorage.setItem('cyber_launch_history', JSON.stringify(updated));
      return updated;
    });
  }, [apps]);

  const [scheduledTasks, setScheduledTasks] = useState<Array<ScheduledTask>>([]);
  const [isPinFlashing, setIsPinFlashing] = useState(false);
  const executedScheduledTaskIdsRef = useRef(new Set<string>());
  const alertedScheduledTaskIdsRef = useRef(new Set<string>());

  const executeScheduledTask = useCallback(async (task: ScheduledTask) => {
    if (task.type === 'app' && task.targetPath) {
      if (isElectron) {
        try {
          // A scheduled launch must not hide a launcher the user left open.
          const result = await window.electronAPI!.launchApp(task.targetPath, task.isAdmin, true);
          if (!result.success) {
            reportLaunchFailure(task.name, result.error || '', 'open-hud-clock', result.code);
            return;
          }
        } catch (err: any) {
          reportLaunchFailure(task.name, err?.message || String(err), 'open-hud-clock');
          return;
        }
      } else {
        console.log(`[WEB SIMULATOR] Launching scheduled app: ${task.name} path: ${task.targetPath}`);
      }
      const matchedApp = apps.find(app => normalizeHistoryKey(app.path) === normalizeHistoryKey(task.targetPath));
      if (matchedApp) {
        setApps(prev => prev.map(app => app.id === matchedApp.id ? { ...app, usage: (app.usage || 0) + 1 } : app));
      }
      record24hLaunch();
      addToHistory(task.name, task.targetPath, 'app');
      setNotification({
        message: t('notif_scheduled_app_launched'),
        detail: t('notif_scheduled_app_launched_detail', { name: task.name }),
        type: 'success',
        action: 'open-hud-clock',
      });
    } else if (task.type === 'command' && task.command) {
      if (isElectron) {
        window.electronAPI!.runShellCommand(task.command);
      } else {
        console.log(`[WEB SIMULATOR] Running scheduled command: ${task.command}`);
      }
      setNotification({
        message: t('notif_scheduled_cmd_executed'),
        detail: task.command,
        type: 'success',
        action: 'open-hud-clock',
      });
    }
    playCyberBeep();
  }, [apps, addToHistory, record24hLaunch, reportLaunchFailure, t]);
  const executeScheduledTaskRef = useRef(executeScheduledTask);
  executeScheduledTaskRef.current = executeScheduledTask;
  const hasScheduledTasks = scheduledTasks.length > 0;

  // Background Scheduler — only tick while there are active tasks (avoids 1 Hz App re-renders when idle)
  useEffect(() => {
    if (!hasScheduledTasks) return;

    const timer = setInterval(() => {
      setScheduledTasks(prev => {
        if (prev.length === 0) return prev;
        return prev.map(task => task.remainingSeconds > 0
          ? { ...task, remainingSeconds: task.remainingSeconds - 1 }
          : task);
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [hasScheduledTasks]);

  useEffect(() => {
    const due = scheduledTasks.filter(task => task.remainingSeconds <= 0);
    for (const task of due) {
      if (executedScheduledTaskIdsRef.current.has(task.id)) continue;
      executedScheduledTaskIdsRef.current.add(task.id);
      void executeScheduledTaskRef.current(task);
    }
    if (due.length > 0) setScheduledTasks(prev => prev.filter(task => task.remainingSeconds > 0));

    for (const task of scheduledTasks) {
      const atWarningPoint = task.remainingSeconds === 10
        || (task.totalSeconds < 10 && task.remainingSeconds === task.totalSeconds);
      if (!atWarningPoint || alertedScheduledTaskIdsRef.current.has(task.id)) continue;
      alertedScheduledTaskIdsRef.current.add(task.id);
      playCyberBeep();
    }
  }, [scheduledTasks]);

  // Scheduled-task countdowns live in the renderer — keep Chromium awake in the tray while any are pending.
  useEffect(() => {
    if (!isElectron || !window.electronAPI?.setRendererAwake) return;
    const awake = hasScheduledTasks || hasPowerSchedule;
    window.electronAPI.setRendererAwake(awake);
    return () => {
      window.electronAPI?.setRendererAwake(false);
    };
  }, [hasScheduledTasks, hasPowerSchedule]);

  const imminentTask = useMemo(() => {
    const candidates = scheduledTasks.filter(t => t.remainingSeconds > 0 && t.remainingSeconds <= 10);
    if (candidates.length === 0) return null;
    return [...candidates].sort((a, b) => a.remainingSeconds - b.remainingSeconds)[0];
  }, [scheduledTasks]);

  const handleCancelImminentTask = useCallback((taskId: string, taskName?: string) => {
    const task = scheduledTasks.find(t => t.id === taskId);
    const resolvedName = taskName || task?.name || 'Task';
    setScheduledTasks(prev => prev.filter(t => t.id !== taskId));
    setNotification({
      message: t('notif_scheduled_cancelled'),
      detail: t('notif_scheduled_cancelled_detail', { name: resolvedName }),
      type: 'info',
      action: 'open-hud-clock'
    });
  }, [scheduledTasks, t]);

  const handleLaunchImminentNow = useCallback((task: ScheduledTask) => {
    if (!executedScheduledTaskIdsRef.current.has(task.id)) {
      executedScheduledTaskIdsRef.current.add(task.id);
      void executeScheduledTask(task);
    }
    setScheduledTasks(prev => prev.filter(t => t.id !== task.id));
  }, [executeScheduledTask]);

  const handleLaunchById = useCallback((taskId: string) => {
    const task = scheduledTasks.find(t => t.id === taskId);
    if (task) {
      handleLaunchImminentNow(task);
    }
  }, [scheduledTasks, handleLaunchImminentNow]);

  useEffect(() => {
    if (!isElectron || !isConfigLoaded) return;
    void window.electronAPI?.setToastPreferences?.({
      botEnabled: cyberBot.enabled,
      bannersEnabled: cyberBot.bannersEnabled,
      chatterLevel: cyberBot.chatterLevel,
      quietHours: cyberBot.quietHours,
    });
  }, [isConfigLoaded, cyberBot.enabled, cyberBot.bannersEnabled, cyberBot.chatterLevel, cyberBot.quietHours]);

  const updateIsReadyToAnnounce = updateNotice.visible &&
    (updateNotice.pending?.state === 'available' || updateNotice.pending?.state === 'downloaded');
  const desktopUpdateStage = updateIsReadyToAnnounce ? updateNotice.stage : null;
  const desktopUpdateTitle = updateIsReadyToAnnounce && updateNotice.pending
    ? t(updateNotice.pending.state === 'available' ? 'about_notif_available' : 'about_notif_downloaded',
        { version: updateNotice.pending.release.version })
    : null;

  const toastLanguageRef = useRef(language);

  // A single delivery path chooses speech in the launcher or a floating presentation outside it.
  useEffect(() => {
    if (toastLanguageRef.current !== language) {
      toastLanguageRef.current = language;
      setNotification(null);
      if (!imminentTask) {
        if (isElectron) void window.electronAPI?.hideDesktopToast?.();
        return;
      }
    }
    const deliverySettings = {
      botEnabled: botEnabled,
      bannersEnabled: botBannersEnabled,
      chatterLevel: botChatterLevel,
      quietHours: botQuietHours,
    };
    const botAvailable = isWindowVisible && isCyberBotSpeechVisible;
    const showFloating = isElectron && window.electronAPI?.showDesktopToast;

    if (imminentTask) {
      let countdownSpoken = false;
      if (botAvailable && chooseNotificationChannel(deliverySettings, { critical: false, essential: true }) === 'bot') {
        countdownSpoken = botSay({
          id: `scheduled_countdown_${imminentTask.id}`,
          presentation: 'notice',
          text: t('notif_scheduled_imminent', { seconds: imminentTask.remainingSeconds.toString() }),
          detail: imminentTask.name,
          emotion: 'alert',
          tag: t('toast_brand_timer'),
          action: {
            label: t('notif_action_launch_now'),
            onClick: () => handleLaunchImminentNow(imminentTask),
          },
          secondaryAction: {
            label: t('notif_action_cancel_launch'),
            onClick: () => handleCancelImminentTask(imminentTask.id, imminentTask.name),
          },
          durationMs: 1200,
          priority: 'normal',
          essential: true,
        });
      }
      if (countdownSpoken) {
        if (showFloating) void window.electronAPI?.hideDesktopToast?.();
        return;
      }
      if (showFloating) void window.electronAPI!.showDesktopToast!({
        type: 'imminent',
        taskId: imminentTask.id,
        countdownSeconds: imminentTask.remainingSeconds,
        title: t('notif_scheduled_imminent', { seconds: imminentTask.remainingSeconds.toString() }),
        detail: imminentTask.name,
        actionLabelLaunch: t('notif_action_launch_now'),
        actionLabelCancel: t('notif_action_cancel_launch'),
        brandTag: t('toast_brand_timer') || 'TIMER',
        botUnavailable: !isCyberBotSpeechVisible || (botAvailable && !countdownSpoken),
        dismissLabel: t('cyberbot_close_message'),
      });
      return;
    }

    if (notification) {
      const ongoing = notification.persistent || notification.level === 'critical';
      if (!notification.persistent && noticeLedgerRef.current.has(notification)) return;
      let actionLabel = '';
      let brandTag = notification.brandTag;
      if (notification.action === 'open-hud-clock') {
        actionLabel = t('toast_action_view_clock');
        if (!brandTag) brandTag = t('toast_brand_scheduler');
      } else if (notification.action === 'open-hud-storage') {
        actionLabel = t('toast_action_view_storage');
        if (!brandTag) brandTag = t('toast_brand_storage');
      } else if (notification.action === 'open-hud-system') {
        actionLabel = t('toast_action_view_system');
        if (!brandTag) brandTag = t('toast_brand_memory');
      } else if (notification.action === 'search-store') {
        actionLabel = t('missing_uwp_store_search');
        if (!brandTag) brandTag = t('toast_brand_system');
      }

      const actionHandler = notification.action === 'open-hud-system'
        ? () => setIsSystemHUDOpen(true)
        : notification.action === 'open-hud-storage'
        ? () => setIsStorageHUDOpen(true)
        : notification.action === 'open-hud-clock'
        ? () => setIsClockHUDOpen(true)
        : notification.action === 'search-store'
        ? () => {
          setNotification(null);
          openStoreSearchAction();
        }
        : undefined;
      if (botAvailable && chooseNotificationChannel(deliverySettings, { critical: notification.level === 'critical', essential: notification.essential }) === 'bot') {
        const accepted = botSay({
          id: noticeLedgerRef.current.id(notification),
          presentation: 'notice',
          text: notification.message,
          detail: notification.detail,
          emotion: cyberBotNotificationEmotion(notification),
          tag: brandTag,
          action: actionHandler ? { label: actionLabel, onClick: actionHandler } : undefined,
          onDismiss: () => setNotification(null),
          durationMs: notification.persistent ? 0 : notification.type === 'error' || notification.type === 'warning' ? 8000 : 5500,
          priority: notification.level === 'critical' ? 'high' : 'normal',
          essential: notification.essential,
        });
        if (accepted) {
          noticeLedgerRef.current.mark(notification);
          if (showFloating) void window.electronAPI?.hideDesktopToast?.();
          return;
        }
      }

      if (showFloating && !notification.suppressToast && (notification.source !== 'system-alert' || isWindowVisible || ongoing)) void window.electronAPI!.showDesktopToast!({
        type: notification.type,
        level: notification.level,
        essential: notification.essential,
        title: notification.message,
        detail: notification.detail || '',
        action: notification.action,
        actionLabel,
        brandTag: brandTag || t('toast_brand_system') || 'SISTEMA',
        botUnavailable: !isCyberBotSpeechVisible,
        dismissLabel: t('cyberbot_close_message'),
        persistent: notification.persistent,
      }).then(delivered => {
        if (delivered) noticeLedgerRef.current.mark(notification);
      }).catch(error => console.error('[CYBERBOT] Notice delivery failed:', error));
      return;
    }

    // The desktop reminder opens the launcher and its single update notice.
    if (showFloating && !isWindowVisible && desktopUpdateStage && desktopUpdateTitle) {
      let previouslySeen = desktopUpdateSeen.current;
      try { previouslySeen ??= localStorage.getItem('update_notif_seen'); }
      catch { /* Keep delivery available when storage is inaccessible. */ }
      if (previouslySeen === desktopUpdateStage) return;
      desktopUpdateSeen.current = desktopUpdateStage;
      void window.electronAPI!.showDesktopToast!({
        type: 'info',
        essential: true,
        title: desktopUpdateTitle,
        action: 'open-update',
        actionLabel: t('update_open_notice'),
        brandTag: t('toast_brand_system'),
        dismissLabel: t('cyberbot_close_message'),
        persistent: true,
      }).then(delivered => {
        if (!delivered) {
          if (desktopUpdateSeen.current === desktopUpdateStage) desktopUpdateSeen.current = null;
          return;
        }
        try { localStorage.setItem('update_notif_seen', desktopUpdateStage); }
        catch (error) { console.warn('[Updater] Could not save the desktop reminder state:', error); }
      }).catch(error => {
        if (desktopUpdateSeen.current === desktopUpdateStage) desktopUpdateSeen.current = null;
        console.warn('[Updater] Desktop reminder could not be delivered:', error);
      });
      return;
    }

    if (isElectron) void window.electronAPI?.hideDesktopToast?.();
  }, [language, imminentTask, notification, desktopUpdateStage, desktopUpdateTitle, t, botEnabled, botBannersEnabled, botChatterLevel, botQuietHours, botSay, isWindowVisible, isCyberBotSpeechVisible, handleLaunchImminentNow, handleCancelImminentTask, openStoreSearchAction]);

  // Register desktop toast IPC action listeners (Cancel, Launch now, Open HUD)
  useEffect(() => {
    if (!isElectron || !window.electronAPI) return;
    const unsubs: Array<() => void> = [];

    if (window.electronAPI.onCancelScheduledTask) {
      unsubs.push(window.electronAPI.onCancelScheduledTask((taskId) => {
        handleCancelImminentTask(taskId);
      }));
    }

    if (window.electronAPI.onLaunchScheduledNow) {
      unsubs.push(window.electronAPI.onLaunchScheduledNow((taskId) => {
        handleLaunchById(taskId);
      }));
    }

    if (window.electronAPI.onOpenHudAction) {
      unsubs.push(window.electronAPI.onOpenHudAction((target) => {
        if (target === 'open-hud-clock') {
          setIsClockHUDOpen(true);
        } else if (target === 'open-hud-storage') {
          setIsStorageHUDOpen(true);
        } else if (target === 'open-hud-system') {
          setIsSystemHUDOpen(true);
        } else if (target === 'open-update') {
          openUpdateNotice();
        } else if (target === 'search-store') {
          openStoreSearchAction();
          setNotification(null);
        }
      }));
    }

    return () => {
      unsubs.forEach(u => u());
    };
  }, [handleCancelImminentTask, handleLaunchById, openUpdateNotice, openStoreSearchAction]);

  const playPinBlockSound = useCallback(() => {
    try {
      if (!globalAudioCtx) {
        globalAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (globalAudioCtx.state === 'suspended') {
        globalAudioCtx.resume();
      }
      const osc = globalAudioCtx.createOscillator();
      const gain = globalAudioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, globalAudioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, globalAudioCtx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.12, globalAudioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, globalAudioCtx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(globalAudioCtx.destination);

      osc.start();
      osc.stop(globalAudioCtx.currentTime + 0.15);
    } catch {}
  }, []);

  const triggerPinFlash = useCallback(() => {
    playPinBlockSound();
    setIsPinFlashing(true);
    setTimeout(() => setIsPinFlashing(false), 1200);
  }, [playPinBlockSound]);

  useEffect(() => {
    localStorage.setItem('isAlwaysOnTop', isAlwaysOnTop.toString());
    if (isElectron) {
      window.electronAPI!.setAlwaysOnTop(isAlwaysOnTop);
    }
  }, [isAlwaysOnTop]);

  // Listen to always-on-top blur attempts
  const pinAssistContextRef = useRef({
    pinned: isAlwaysOnTop,
    windowVisible: isWindowVisible,
    speechVisible: isCyberBotSpeechVisible,
    sayPhrase: cyberBot.sayPhrase,
  });
  pinAssistContextRef.current = {
    pinned: isAlwaysOnTop,
    windowVisible: isWindowVisible,
    speechVisible: isCyberBotSpeechVisible,
    sayPhrase: cyberBot.sayPhrase,
  };
  useEffect(() => {
    if (isElectron && window.electronAPI.onAlwaysOnTopBlurAttempt) {
      const unsub = window.electronAPI.onAlwaysOnTopBlurAttempt(reason => {
        triggerPinFlash();
        if (reason !== 'blur' || !pinAssistContextRef.current.pinned) return;
        cancelPendingPinBlurReminder();
        pendingPinBlurTimerRef.current = window.setTimeout(() => {
          pendingPinBlurTimerRef.current = null;
          const now = Date.now();
          const context = pinAssistContextRef.current;
          if (!context.pinned || !context.windowVisible || !context.speechVisible) return;
          if (!shouldRemindPinOnBlur(now, lastPinnedLaunchAtRef.current, lastPinBlurReminderAtRef.current)) return;
          const shown = context.sayPhrase('pin_blur', { durationMs: 6000, priority: 'low' });
          if (shown) lastPinBlurReminderAtRef.current = now;
        }, PIN_BLUR_REMINDER_DELAY_MS);
      });
      return () => { unsub(); cancelPendingPinBlurReminder(); };
    }
  }, [triggerPinFlash, cancelPendingPinBlurReminder]);

  // Listen to tray Nuevo acceso / Configuración / Acerca de
  useEffect(() => {
    if (!isElectron || !window.electronAPI) return;
    const unsubs: Array<() => void> = [];
    if (window.electronAPI.onOpenAddApp) {
      unsubs.push(window.electronAPI.onOpenAddApp(() => {
        setIsSettingsOpen(false);
        setIsAboutOpen(false);
        setIsSystemHUDOpen(false);
        setIsStorageHUDOpen(false);
        setEditingCategory(null);
        setCategoryToDelete(null);
        setConfirmResetType(null);
        setContextMenu(null);
        setSystemContextMenu(null);
        setCategoryContextMenu(null);
        setEditingApp(null);
        setEditForm(emptyEditForm());
        setIsResolvingIcon(false);
        setIsAddingApp(true);
        setOpenedViaDrop(false);
      }));
    }
    if (window.electronAPI.onOpenSettings) {
      unsubs.push(window.electronAPI.onOpenSettings(() => {
        setIsSettingsOpen(true);
      }));
    }
    if (window.electronAPI.onOpenAbout) {
      unsubs.push(window.electronAPI.onOpenAbout((opts) => {
        if (opts?.checkUpdates) {
          setAboutAutoCheckSeq(prev => prev + 1);
        }
        setIsAboutOpen(true);
      }));
    }
    if (window.electronAPI.onOpenShortcuts) {
      unsubs.push(window.electronAPI.onOpenShortcuts(() => {
        openShortcutsSheet(searchInputRef.current);
      }));
    }
    return () => unsubs.forEach((u) => u());
  }, [openShortcutsSheet]);

  // Synchronize dynamic custom app shortcuts with Electron main process
  useEffect(() => {
    if (isConfigLoaded && isElectron && window.electronAPI) {
      const shortcutList = apps
        .filter(app => (app as any).path && (app as any).shortcut)
        .map(app => ({
          id: app.id,
          name: app.name,
          icon: (app as any).iconPath || (app as any).icon || '',
          path: (app as any).path,
          shortcut: (app as any).shortcut,
          isAdmin: !!(app as any).isAdmin
        }));
      window.electronAPI.registerAppShortcuts(shortcutList);
    }
  }, [apps, isConfigLoaded]);

  // Handle hotkey launches triggered natively in main process
  useEffect(() => {
    if (!isElectron || !window.electronAPI?.onAppLaunchedViaHotkey) return;
    const unsub = window.electronAPI.onAppLaunchedViaHotkey((data) => {
      if (data.success === false) {
        reportLaunchFailure(data.name || 'App', data.error || '', undefined, data.code);
        return;
      }
      const targetApp = apps.find(a => (data.id && a.id === data.id) || (data.path && a.path === data.path) || (data.name && a.name === data.name));
      if (targetApp) {
        setApps(prevApps => prevApps.map(a => a.id === targetApp.id ? { ...a, usage: (a.usage || 0) + 1 } : a));
        record24hLaunch();
        addToHistory(targetApp.name, targetApp.path || data.path, (targetApp as any).type || 'app', (targetApp as any).iconPath || (targetApp as any).icon || '');
      } else {
        record24hLaunch();
        addToHistory(data.name || 'App', data.path, 'app', data.icon || '');
      }
      if (data.source !== 'desktop-cyberbot') {
        announceSuccessfulLaunch(targetApp?.name || data.name || 'App', !!data.isAdmin, !!data.windowHidden, data.pinned ?? isAlwaysOnTop);
      }
    });
    return unsub;
  }, [apps, addToHistory, record24hLaunch, announceSuccessfulLaunch, reportLaunchFailure, isAlwaysOnTop]);

  useEffect(() => {
    if (!isElectron || !window.electronAPI?.setTrayRecents) return;
    const payload = launchHistory.slice(0, 10).map((item) => {
      const appInfo = apps.find(a => a.path === item.path || a.name === item.name);
      return {
        name: item.name,
        path: item.path,
        isAdmin: !!(appInfo as any)?.isAdmin,
        iconPath: typeof (appInfo as any)?.iconPath === 'string'
          ? (appInfo as any).iconPath
          : (typeof item.icon === 'string' ? item.icon : undefined),
      };
    });
    void window.electronAPI.setTrayRecents(payload);
  }, [launchHistory, apps]);

  // Cyber Terminal retains its shell and last working directory between openings.
  const [consoleCwd, setConsoleCwd] = useState<string>('~');
  const [consoleShell, setConsoleShell] = useState<'powershell' | 'cmd'>(() =>
    localStorage.getItem('cyber_console_shell') === 'cmd' ? 'cmd' : 'powershell'
  );
  useEffect(() => {
    if (!isElectron || !window.electronAPI?.getConsoleCwd) return;
    void window.electronAPI.getConsoleCwd().then(cwd => { if (cwd) setConsoleCwd(cwd); }).catch(console.error);
  }, []);

  const [bgType, setBgType] = useState<'image' | 'gradient'>(() => {
    return normalizeBgType(localStorage.getItem('bgType'));
  });
  const [bgImage, setBgImage] = useState(() => {
    return normalizeBgImage(localStorage.getItem('bgImage'));
  });
  const [customImageUrl, setCustomImageUrl] = useState(() => {
    const saved = localStorage.getItem('customImageUrl') || '';
    // Ignore leftover non-URL junk (e.g. old "CyberLauncher" text in the field)
    if (!saved || (!/^https?:\/\//i.test(saved) && !saved.includes('.') && !saved.includes('/'))) {
      return '';
    }
    return saved;
  });
  /** 4th grid slot: user-picked image (persists until cleared with X). */
  const [customSlotImage, setCustomSlotImage] = useState(() => {
    const resolveCustomSlot = (raw: string | null) => {
      if (!raw) return '';
      const normalized = normalizeBgImage(raw);
      // Artifact/absolute paths that map to current presets belong in the preset grid
      if (PRESET_IMAGES.includes(normalized)) return '';
      return normalized;
    };
    return (
      resolveCustomSlot(localStorage.getItem('customSlotImage')) ||
      resolveCustomSlot(localStorage.getItem('bgImage'))
    );
  });
  const [startWithWindows, setStartWithWindows] = useState(() => localStorage.getItem('startWithWindows') === 'true');
  const [startMinimized, setStartMinimized] = useState(() => localStorage.getItem('startMinimized') === 'true');
  const [hideOnClickDeadSpot, setHideOnClickDeadSpot] = useState(() => localStorage.getItem('hideOnClickDeadSpot') === 'true');
  const [hideOnBlur, setHideOnBlur] = useState(() => localStorage.getItem('hideOnBlur') === 'true');
  const [showTaskbarIcon, setShowTaskbarIcon] = useState(() => localStorage.getItem('showTaskbarIcon') === 'true');
  const [resetOnLaunch, setResetOnLaunch] = useState(() => localStorage.getItem('resetOnLaunch') !== 'false');
  const [enableTooltips, setEnableTooltips] = useState(() => {
    try {
      return localStorage.getItem('cl_enable_tooltips') !== 'false';
    } catch {
      return true;
    }
  });
  const [systemAlertsEnabled, setSystemAlertsEnabled] = useState(() => localStorage.getItem('systemAlertsEnabled') !== 'false');
  const [diskAlertsEnabled, setDiskAlertsEnabled] = useState(() => localStorage.getItem('diskAlertsEnabled') !== 'false');
  const [ramAlertsEnabled, setRamAlertsEnabled] = useState(() => localStorage.getItem('ramAlertsEnabled') !== 'false');
  const [ramThresholdPercent, setRamThresholdPercent] = useState<number>(() => {
    const saved = localStorage.getItem('ramThresholdPercent');
    return saved ? parseInt(saved, 10) : 80;
  });
  const [ramLowAbsoluteAlertEnabled, setRamLowAbsoluteAlertEnabled] = useState(() => localStorage.getItem('ramLowAbsoluteAlertEnabled') !== 'false');
  const [showHeaderClock, setShowHeaderClock] = useState(() => localStorage.getItem('showHeaderClock') === 'true');
  const [showFooterDateTime, setShowFooterDateTime] = useState(() => localStorage.getItem('showFooterDateTime') !== 'false');
  const [showFooterUptime, setShowFooterUptime] = useState(() => localStorage.getItem('showFooterUptime') !== 'false');
  const [showFooterLaunches, setShowFooterLaunches] = useState(() => localStorage.getItem('showFooterLaunches') !== 'false');
  const [showTrayRecents, setShowTrayRecents] = useState(() => localStorage.getItem('showTrayRecents') !== 'false');
  const [showSuiteRecommendations, setShowSuiteRecommendations] = useState(() => localStorage.getItem('showSuiteRecommendations') !== 'false');
  const [sidebarStatsCollapsed, setSidebarStatsCollapsed] = useState(() => localStorage.getItem('sidebarStatsCollapsed') === 'true');
  const [bgGradient, setBgGradient] = useState(() => localStorage.getItem('bgGradient') || PRESET_GRADIENTS[0]);
  const [glassIntensity, setGlassIntensity] = useState(() => {
    const saved = localStorage.getItem('glassIntensity');
    return saved ? parseInt(saved, 10) : 70;
  });
  const [bgOpacity, setBgOpacity] = useState(() => {
    const saved = localStorage.getItem('bgOpacity');
    return saved ? parseInt(saved, 10) : 70;
  });
  const [surfaceTheme, setSurfaceTheme] = useState<SurfaceTheme>(() => {
    return normalizeSurfaceTheme(localStorage.getItem('surfaceTheme'));
  });
  const [accentTint, setAccentTint] = useState<AccentTintId>(() => {
    return normalizeAccentTint(localStorage.getItem('accentTint'));
  });
  // (CyberTray state removed)

  // Temporarily reveal the launcher background after an appearance setting changes.
  const [isPeeking, setIsPeeking] = useState(false);
  const peekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerPeek = useCallback(() => {
    setIsPeeking(true);
    if (peekTimer.current) clearTimeout(peekTimer.current);
    peekTimer.current = setTimeout(() => {
      setIsPeeking(false);
      peekTimer.current = null;
    }, APPEARANCE_PREVIEW_IDLE_MS);
  }, []);

  useEffect(() => {
    if (!isSettingsOpen || settingsTab !== 'appearance') {
      if (peekTimer.current) clearTimeout(peekTimer.current);
      peekTimer.current = null;
      setIsPeeking(false);
    }
  }, [isSettingsOpen, settingsTab]);

  useEffect(() => {
    return () => {
      if (peekTimer.current) clearTimeout(peekTimer.current);
    };
  }, []);

  useEffect(() => { localStorage.setItem('bgType', bgType); }, [bgType]);
  useEffect(() => { localStorage.setItem('bgImage', bgImage); }, [bgImage]);
  useEffect(() => { localStorage.setItem('customImageUrl', customImageUrl); }, [customImageUrl]);
  useEffect(() => { localStorage.setItem('customSlotImage', customSlotImage); }, [customSlotImage]);
  useEffect(() => { localStorage.setItem('resetOnLaunch', resetOnLaunch.toString()); }, [resetOnLaunch]);
  useEffect(() => { localStorage.setItem('startWithWindows', startWithWindows.toString()); }, [startWithWindows]);
  useEffect(() => { localStorage.setItem('startMinimized', startMinimized.toString()); }, [startMinimized]);
  useEffect(() => { localStorage.setItem('hideOnClickDeadSpot', hideOnClickDeadSpot.toString()); }, [hideOnClickDeadSpot]);
  useEffect(() => { localStorage.setItem('bgGradient', bgGradient); }, [bgGradient]);
  useEffect(() => { localStorage.setItem('glassIntensity', glassIntensity.toString()); }, [glassIntensity]);
  useEffect(() => { localStorage.setItem('bgOpacity', bgOpacity.toString()); }, [bgOpacity]);
  useEffect(() => { localStorage.setItem('surfaceTheme', surfaceTheme); }, [surfaceTheme]);
  useEffect(() => { localStorage.setItem('accentTint', accentTint); }, [accentTint]);
  // Carrier on <html> (not the root div) so body portals inherit both surface & tint tokens.
  useEffect(() => {
    document.documentElement.dataset.surface = surfaceTheme;
    applyAccentTint(document.documentElement, accentTint, surfaceTheme);
  }, [surfaceTheme, accentTint]);
  useEffect(() => { localStorage.setItem('activationShortcut', activationShortcut); }, [activationShortcut]);
  useEffect(() => { localStorage.setItem('cyberBotShortcut', cyberBotShortcut); }, [cyberBotShortcut]);
  useEffect(() => { 
    localStorage.setItem('hotspotCorners', JSON.stringify(hotspotCorners)); 
    localStorage.setItem('hotspotsDisableInFullscreen', hotspotsDisableInFullscreen.toString());
    if (isElectron) window.electronAPI!.setHotspots(hotspotCorners, hotspotDelay, hotspotsDisableInFullscreen);
  }, [hotspotCorners, hotspotDelay, hotspotsDisableInFullscreen]);
  useEffect(() => { localStorage.setItem('hotspotDelay', hotspotDelay.toString()); }, [hotspotDelay]);
  useEffect(() => { 
    try {
      localStorage.setItem('cl_enable_tooltips', enableTooltips.toString());
    } catch {}
    document.body.setAttribute('data-tooltips-enabled', enableTooltips.toString());
  }, [enableTooltips]);

  // Layout Resizing State
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(() => {
    const saved = localStorage.getItem('leftSidebarWidth');
    return saved ? parseInt(saved, 10) : 280;
  });
  const [rightSidebarWidth, setRightSidebarWidth] = useState(() => {
    const saved = localStorage.getItem('rightSidebarWidth');
    return saved ? parseInt(saved, 10) : 320;
  });
  const [leftSidebarCollapsed, setLeftSidebarCollapsed] = useState(() => localStorage.getItem('leftSidebarCollapsed') === 'true');
  const [rightSidebarCollapsed, setRightSidebarCollapsed] = useState(() => localStorage.getItem('rightSidebarCollapsed') === 'true');
  // Viewport-driven rail collapse: effective state only, the manually chosen
  // (persisted) preference is kept and restored as soon as the window widens.
  const [isNarrowViewport, setIsNarrowViewport] = useState(() => window.innerWidth < 1150);
  const [isVeryNarrowViewport, setIsVeryNarrowViewport] = useState(() => window.innerWidth < 900);
  useEffect(() => {
    const narrowQuery = window.matchMedia('(max-width: 1149px)');
    const veryNarrowQuery = window.matchMedia('(max-width: 899px)');
    const syncViewport = () => {
      setIsNarrowViewport(narrowQuery.matches);
      setIsVeryNarrowViewport(veryNarrowQuery.matches);
    };
    syncViewport();
    narrowQuery.addEventListener('change', syncViewport);
    veryNarrowQuery.addEventListener('change', syncViewport);
    return () => {
      narrowQuery.removeEventListener('change', syncViewport);
      veryNarrowQuery.removeEventListener('change', syncViewport);
    };
  }, []);
  const isLeftSidebarRailCollapsed = leftSidebarCollapsed || isVeryNarrowViewport;
  const isRightSidebarRailCollapsed = rightSidebarCollapsed || isNarrowViewport;
  const titlebarTooltipPlacement = isRightSidebarRailCollapsed ? 'left' : 'bottom';
  const LEFT_SIDEBAR_RAIL_WIDTH = 52;
  const RIGHT_SIDEBAR_RAIL_WIDTH = 52;
  const [isDraggingLeft, setIsDraggingLeft] = useState(false);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const leftAsideRef = useRef<HTMLElement>(null);
  const rightAsideRef = useRef<HTMLElement>(null);
  const pendingLeftWidth = useRef<number | null>(null);
  const pendingRightWidth = useRef<number | null>(null);
  /** Suppress hide-on-dead-spot for the click that follows a column resize mouseup. */
  const suppressDeadSpotHideRef = useRef(false);
  /** Tracks where mousedown initiated to distinguish genuine dead-spot clicks from cancelled drags/clicks. */
  const deadSpotMouseDownRef = useRef<{ x: number; y: number; isDeadSpot: boolean }>({ x: 0, y: 0, isDeadSpot: false });

  useEffect(() => {
    localStorage.setItem('leftSidebarWidth', leftSidebarWidth.toString());
  }, [leftSidebarWidth]);

  useEffect(() => {
    localStorage.setItem('rightSidebarWidth', rightSidebarWidth.toString());
  }, [rightSidebarWidth]);

  useEffect(() => {
    localStorage.setItem('leftSidebarCollapsed', leftSidebarCollapsed.toString());
  }, [leftSidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('rightSidebarCollapsed', rightSidebarCollapsed.toString());
  }, [rightSidebarCollapsed]);

  // Carga de imagen de fondo desde el disco
  const [bgDataUrl, setBgDataUrl] = useState('');

  useEffect(() => {
    const loadBg = async () => {
      if (bgType === 'image' && bgImage) {
        const target = surfaceTheme === 'light' ? lightPresetImage(bgImage) : bgImage;
        if (target.startsWith('http') || target.startsWith('data:')) {
          setBgDataUrl(target);
        } else if (!target.includes(':') && !target.includes('\\')) {
          // Packaged relative asset from dist/public — use ./ for file:// / loadFile
          setBgDataUrl(toPackagedAssetUrl(target));
        } else if (isElectron) {
          // Es una ruta física absoluta, pedir a Electron el Base64
          const dataUrl = await window.electronAPI!.getImageData(target);
          if (dataUrl) setBgDataUrl(dataUrl);
        }
      }
    };
    loadBg();
  }, [bgImage, bgType, surfaceTheme]);

  // Carga de miniatura del 4to slot personalizado desde el disco
  const [customSlotDataUrl, setCustomSlotDataUrl] = useState('');
  const [customSlotImgError, setCustomSlotImgError] = useState(false);

  useEffect(() => {
    setCustomSlotImgError(false);
  }, [customSlotDataUrl]);

  useEffect(() => {
    let active = true;
    setCustomSlotImgError(false);
    const loadSlotThumb = async () => {
      if (!customSlotImage) {
        setCustomSlotDataUrl('');
        return;
      }
      if (customSlotImage.startsWith('http') || customSlotImage.startsWith('data:')) {
        setCustomSlotDataUrl(customSlotImage);
        return;
      }
      if (!customSlotImage.includes(':') && !customSlotImage.includes('\\')) {
        setCustomSlotDataUrl(toPackagedAssetUrl(customSlotImage));
        return;
      }
      if (isElectron && window.electronAPI?.getImageData) {
        try {
          const dataUrl = await window.electronAPI.getImageData(customSlotImage);
          if (active && dataUrl) {
            setCustomSlotDataUrl(dataUrl);
            return;
          }
        } catch (e) {
          console.error('Error cargando miniatura personalizada:', e);
        }
      }
      if (active) {
        setCustomSlotDataUrl(toThumbnailUrl(customSlotImage));
      }
    };
    loadSlotThumb();
    return () => { active = false; };
  }, [customSlotImage]);

  // Persistencia de Apps y Categorías
  useEffect(() => {
    if (!isConfigLoaded) return;
    localStorage.setItem('apps', JSON.stringify(apps));
  }, [apps, isConfigLoaded]);

  const handleOpenTaskbarSettings = useCallback(() => {
    if (isElectron && window.electronAPI?.showTrayPinTip) {
      void window.electronAPI.showTrayPinTip();
    } else if (isElectron && window.electronAPI?.openTaskbarSettings) {
      window.electronAPI.openTaskbarSettings();
    } else {
      setNotification({ message: t('notif_opening_windows_settings'), type: 'info' });
    }
  }, [t]);

  useEffect(() => {
    if (!isConfigLoaded) return;
    localStorage.setItem('categories', JSON.stringify(categories));
  }, [categories, isConfigLoaded]);

  useEffect(() => {
    if (!isConfigLoaded) return;
    localStorage.setItem('favoriteIds', JSON.stringify(favoriteIds));
  }, [favoriteIds, isConfigLoaded]);

  useEffect(() => {
    if (!isConfigLoaded) return;
    localStorage.setItem('taskbarAppIds', JSON.stringify(taskbarAppIds));
  }, [taskbarAppIds, isConfigLoaded]);

  useEffect(() => {
    localStorage.setItem('cl_advanced_open', advancedOptionsOpen ? 'true' : 'false');
  }, [advancedOptionsOpen]);

  useEffect(() => {
    localStorage.setItem('dailyLaunchCount', dailyLaunchCount.toString());
    const refresh24hCount = () => {
      const now = Date.now();
      try {
        const raw = localStorage.getItem('cl_launch_timestamps_24h');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((t: number) => typeof t === 'number' && now - t < 24 * 60 * 60 * 1000);
            if (valid.length !== parsed.length) {
              localStorage.setItem('cl_launch_timestamps_24h', JSON.stringify(valid));
            }
            setDailyLaunchCount(valid.length);
          }
        }
      } catch {}
    };
    const interval = setInterval(refresh24hCount, 60000);
    return () => clearInterval(interval);
  }, [dailyLaunchCount]);

  // --- PERSISTENCIA CENTRALIZADA ---
  // Intentamos cargar la configuracion inicial desde el archivo de Electron
  // Siempre preferimos la fuente con mas datos (evita perdida por race condition)
  const restoreCyberBotSettings = cyberBot.restoreSettings;
  // Reads the latest t without making the one-time bootstrap depend on it.
  const reportConfigLoadError = useEffectEvent((error: unknown) => {
    console.error('[CONFIG] Initial configuration load failed; saving stays disabled:', error);
    setNotification({ message: t('notif_config_load_failed'), detail: String((error as any)?.message || error), type: 'error', essential: true });
  });
  const notifyPowerScheduleExpired = useEffectEvent(() => {
    setNotification({ message: t('power_schedule_expired'), type: 'info' });
  });
  useEffect(() => {
    const initConfig = async () => {
      if (isElectron) {
        const configPath = await window.electronAPI!.getConfigPath();
        console.log('[CONFIG] Ruta:', configPath);
        const config = await window.electronAPI!.loadConfig();
        // Recuperar backup de beforeunload si existe (fallback de emergencia)
        const pendingJson = localStorage.getItem('__pending_config__');
        const pending = !config && pendingJson ? JSON.parse(pendingJson) : null;

        // El archivo de disco es la fuente unica de verdad compartida entre
        // dev e instalada. localStorage (incluido __pending_config__) es
        // diferente por origen (localhost vs file://), por eso NUNCA debe
        // tener prioridad sobre el archivo.
        const rawSource = config || pending;
        const source = rawSource ? normalizeWorkspaceConfig(rawSource, getSystemLanguage(), cachedWorkspace.language) : null;
        if (source) {
          console.log('CONFIGURACIÓN CENTRALIZADA CARGADA - apps:', source.apps?.length, 'favs:', source.favoriteIds?.length, 'taskbar:', source.taskbarAppIds?.length);
          if (source.apps) { console.log('  apps names:', source.apps.map((a: any) => a.name).join(', ')); setApps(restoreDefaultAppIcons(source.apps)); }
          if (source.categories) setCategories(ensureUncategorizedCategory(source.categories, source.language));
          if (source.favoriteIds) setFavoriteIds(source.favoriteIds);
          if (source.taskbarAppIds) setTaskbarAppIds(source.taskbarAppIds);
          if (Array.isArray(source.scheduledTasks)) setScheduledTasks(parseScheduledTasks(source.scheduledTasks));
          if (source.powerSchedule && typeof source.powerSchedule === 'object') {
            const ps = source.powerSchedule as { action?: string; secondsLeft?: number; force?: boolean };
            const validActions = ['shutdown', 'restart', 'sleep', 'lock', 'signout'];
            if (validActions.includes(ps.action as string) && typeof ps.secondsLeft === 'number' && ps.secondsLeft > 0 && ps.secondsLeft <= 24 * 60 * 60) {
              // Semántica congelada: la cuenta atrás continúa con el tiempo restante guardado.
              setPowerSchedule({ action: ps.action as 'shutdown' | 'restart' | 'sleep' | 'lock' | 'signout', secondsLeft: Math.floor(ps.secondsLeft), force: ps.force === true });
            } else if (ps.action) {
              // Vencida o inválida: se descarta al arrancar (nunca dispara con la app recién abierta).
              notifyPowerScheduleExpired();
            }
          }
          // Datos de UI pueden variar entre versiones sin problema
          if (source.bgType !== undefined) setBgType(normalizeBgType(source.bgType));
          if (source.bgImage) setBgImage(normalizeBgImage(source.bgImage));
          if (source.customImageUrl !== undefined) setCustomImageUrl(source.customImageUrl);
          if (source.customSlotImage !== undefined) {
            const slot = normalizeBgImage(source.customSlotImage);
            setCustomSlotImage(PRESET_IMAGES.includes(slot) ? '' : (source.customSlotImage ? slot : ''));
          } else if (source.bgImage) {
            const normalized = normalizeBgImage(source.bgImage);
            if (!PRESET_IMAGES.includes(normalized)) setCustomSlotImage(normalized);
          }
          if (source.bgGradient) setBgGradient(source.bgGradient);
          if (source.glassIntensity !== undefined) setGlassIntensity(source.glassIntensity);
          if (source.bgOpacity !== undefined) setBgOpacity(source.bgOpacity);
          if (source.surfaceTheme !== undefined) setSurfaceTheme(normalizeSurfaceTheme(source.surfaceTheme));
          if (source.accentTint !== undefined) setAccentTint(normalizeAccentTint(source.accentTint));
          if (source.startWithWindows !== undefined) setStartWithWindows(source.startWithWindows);
          if (source.startMinimized !== undefined) setStartMinimized(source.startMinimized);
          if (source.hideOnClickDeadSpot !== undefined) setHideOnClickDeadSpot(source.hideOnClickDeadSpot);
          if (source.hideOnBlur !== undefined && source.hideOnBlur !== null) {
            const val = typeof source.hideOnBlur === 'boolean' ? source.hideOnBlur : source.hideOnBlur !== 'false';
            setHideOnBlur(val);
            if (isElectron) window.electronAPI!.setHideOnBlur(val);
          }
          if (typeof source.activationShortcut === 'string') setActivationShortcut(source.activationShortcut.trim());
          if (typeof source.cyberBotShortcut === 'string') {
            setCyberBotShortcut(source.cyberBotShortcut.trim());
          }
          if (source.hotspotCorners) setHotspotCorners(source.hotspotCorners);
          if (source.hotspotDelay !== undefined) setHotspotDelay(source.hotspotDelay);
          if (source.leftSidebarWidth !== undefined) setLeftSidebarWidth(source.leftSidebarWidth);
          if (source.leftSidebarCollapsed !== undefined) setLeftSidebarCollapsed(!!source.leftSidebarCollapsed);
          if (source.rightSidebarWidth !== undefined) setRightSidebarWidth(source.rightSidebarWidth);
          if (source.rightSidebarCollapsed !== undefined) setRightSidebarCollapsed(!!source.rightSidebarCollapsed);
          if (source.showTaskbarIcon !== undefined) { setShowTaskbarIcon(source.showTaskbarIcon); if (isElectron) window.electronAPI!.setShowTaskbarIcon(source.showTaskbarIcon); }
          if (source.resetOnLaunch !== undefined) setResetOnLaunch(source.resetOnLaunch);
          if (source.enableTooltips !== undefined) setEnableTooltips(!!source.enableTooltips);
          if (source.autoUpdate !== undefined) setAutoUpdate(!!source.autoUpdate);
          setLanguage(source.language);
          if (source.showHeaderClock !== undefined) setShowHeaderClock(!!source.showHeaderClock);
          if (source.showFooterDateTime !== undefined) setShowFooterDateTime(source.showFooterDateTime !== false);
          if (source.showFooterUptime !== undefined) setShowFooterUptime(source.showFooterUptime !== false);
          if (source.showFooterLaunches !== undefined) setShowFooterLaunches(source.showFooterLaunches !== false);
          if (source.systemAlertsEnabled !== undefined) setSystemAlertsEnabled(!!source.systemAlertsEnabled);
          if (source.diskAlertsEnabled !== undefined) setDiskAlertsEnabled(!!source.diskAlertsEnabled);
          if (source.ramAlertsEnabled !== undefined) setRamAlertsEnabled(!!source.ramAlertsEnabled);
          if (source.ramThresholdPercent !== undefined) setRamThresholdPercent(Number(source.ramThresholdPercent) || 80);
          if (source.ramLowAbsoluteAlertEnabled !== undefined) setRamLowAbsoluteAlertEnabled(!!source.ramLowAbsoluteAlertEnabled);
          if (source.autoBackupEnabled !== undefined) setAutoBackupEnabled(source.autoBackupEnabled !== false);
          if (source.autoBackupHours !== undefined) setAutoBackupHours(parseBackupHours(source.autoBackupHours));
          if (source.autoBackupKeep !== undefined) setAutoBackupKeep(parseBackupKeep(source.autoBackupKeep));
          if (source.autoBackupLast !== undefined) setAutoBackupLast(typeof source.autoBackupLast === 'string' ? source.autoBackupLast : null);
          if (source.autoBackupFolder !== undefined && typeof source.autoBackupFolder === 'string') {
            setAutoBackupFolder(source.autoBackupFolder);
          }
          if (source.showTrayRecents !== undefined) setShowTrayRecents(source.showTrayRecents !== false);
          if (source.showSuiteRecommendations !== undefined) setShowSuiteRecommendations(source.showSuiteRecommendations !== false);
          if (source.cyberBotSettings) restoreCyberBotSettings(source.cyberBotSettings);
          if (source.onboardingCompleted === false) {
            setOnboardingCompleted(false);
            setIsOnboardingOpen(true);
          } else if (source.onboardingCompleted === true || (source.apps && source.apps.length > 0) || (source.categories && source.categories.length > 0)) {
            setOnboardingCompleted(true);
            try { localStorage.setItem('cyber_onboarding_done', 'true'); } catch {}
          } else if (localStorage.getItem('cyber_onboarding_done') !== 'true') {
            setIsOnboardingOpen(true);
          }
          if (source.selectedMonitor !== undefined && source.selectedMonitor !== null) {
            const normalizedMonitor = String(source.selectedMonitor).trim();
            if (normalizedMonitor) {
              setSelectedMonitor(normalizedMonitor);
              localStorage.setItem('selectedMonitor', normalizedMonitor);
            }
          }
          // Mantener el login item de Windows alineado con la preferencia (incl. --start-minimized)
          {
            const auto = source.startWithWindows !== undefined
              ? !!source.startWithWindows
              : localStorage.getItem('startWithWindows') === 'true';
            const mini = source.startMinimized !== undefined
              ? !!source.startMinimized
              : localStorage.getItem('startMinimized') === 'true';
            window.electronAPI!.setAutoLaunch(auto, auto && mini);
          }
        } else if (localStorage.getItem('cyber_onboarding_done') !== 'true') {
          setIsOnboardingOpen(true);
        }
        localStorage.removeItem('__pending_config__');
        setIsConfigLoaded(true);
        console.log('[CONFIG] Carga inicial completada, guardado habilitado');
      } else {
        // En navegador siempre marcar como cargado
        if (localStorage.getItem('cyber_onboarding_done') === 'true') {
          setOnboardingCompleted(true);
        } else if (hadBrowserWorkspaceOnBootRef.current) {
          setOnboardingCompleted(true);
          try { localStorage.setItem('cyber_onboarding_done', 'true'); } catch {}
        } else {
          setIsOnboardingOpen(true);
        }
        setIsConfigLoaded(true);
      }
    };
    void initConfig().catch(reportConfigLoadError);
  }, [cachedWorkspace.language, restoreCyberBotSettings]);

  // Verificación en segundo plano de iconos modificados al iniciar
  const initialIconCheckDone = useRef(false);
  useEffect(() => {
    if (!isConfigLoaded || !isElectron || !autoCheckIconsOnStartup || initialIconCheckDone.current) return;
    if (!apps || apps.length === 0) return;
    initialIconCheckDone.current = true;

    const timer = setTimeout(async () => {
      try {
        const payload = apps
          .filter((a: any) => a.path)
          .map((a: any) => ({ id: a.id, path: a.path, iconPath: a.iconPath }));
        if (payload.length === 0) return;
        const res = await window.electronAPI!.refreshAllAppIcons(payload, false);
        if (res && res.success && res.updatedIcons && Object.keys(res.updatedIcons).length > 0) {
          console.log('[ICONS] Auto-check refreshed icons for', Object.keys(res.updatedIcons).length, 'apps');
          setApps(prev => applyRefreshedIcons(prev, res.updatedIcons));
        }
      } catch (err) {
        console.warn('[ICONS] Startup auto-check error:', err);
      }
    }, 4000);

    return () => clearTimeout(timer);
  }, [isConfigLoaded, autoCheckIconsOnStartup, apps]);

  // Verificación silenciosa de accesos de la Microsoft Store al iniciar: avisa si un
  // paquete ya no está instalado para que el usuario decida antes de pulsar el acceso.
  const brokenAppsVerifyDoneRef = useRef(false);
  useEffect(() => {
    if (!isConfigLoaded || !isElectron || !verifyBrokenAppsOnStartup || brokenAppsVerifyDoneRef.current) return;
    const candidates = apps.filter(app => typeof app.path === 'string' && app.path.trim().length > 0);
    if (candidates.length === 0) return;
    brokenAppsVerifyDoneRef.current = true;
    const timer = setTimeout(async () => {
      try {
        const missing = await window.electronAPI!.verifyBrokenApps(candidates.map(app => ({ path: app.path, name: app.name })));
        if (missing.length > 0) {
          const missingPaths = new Set(missing.map(entry => entry.path));
          setBrokenAppIds(new Map(candidates
            .filter(app => missingPaths.has(app.path))
            .map(app => [app.id, app.path.includes('!') && app.path.includes('_') ? 'uwp' as const : 'normal' as const])));
          setNotification({
            message: t('notif_broken_apps_title', { count: String(missing.length) }),
            detail: t('notif_broken_apps_detail', { names: missing.map(entry => entry.name).join(', ') }),
            type: 'warning',
            essential: true,
          });
        }
      } catch (err) {
        console.warn('[APPS] Startup verification failed:', err);
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, [isConfigLoaded, verifyBrokenAppsOnStartup, apps, t]);

  // Guardar automáticamente cada vez que algo cambie
  const configRef = useRef({ apps, categories, favoriteIds, taskbarAppIds, scheduledTasks, bgType, bgImage, customImageUrl, customSlotImage, bgGradient, glassIntensity, bgOpacity, surfaceTheme, accentTint, startWithWindows, startMinimized, activationShortcut, cyberBotShortcut, hotspotCorners, hotspotDelay, hotspotsDisableInFullscreen, leftSidebarWidth, leftSidebarCollapsed, rightSidebarWidth, rightSidebarCollapsed, hideOnClickDeadSpot, hideOnBlur, showTaskbarIcon, resetOnLaunch, enableTooltips, showHeaderClock, showFooterDateTime, showFooterUptime, showFooterLaunches, systemAlertsEnabled, diskAlertsEnabled, ramAlertsEnabled, ramThresholdPercent, ramLowAbsoluteAlertEnabled, selectedMonitor, autoUpdate, language, autoBackupEnabled, autoBackupHours, autoBackupKeep, autoBackupLast, autoBackupFolder, showTrayRecents, showSuiteRecommendations, cyberBotSettings: cyberBot.settings, onboardingCompleted, powerSchedule });
  configRef.current = { apps: sanitizeAppsForSave(apps), categories, favoriteIds, taskbarAppIds, scheduledTasks, bgType, bgImage, customImageUrl, customSlotImage, bgGradient, glassIntensity, bgOpacity, surfaceTheme, accentTint, startWithWindows, startMinimized, activationShortcut, cyberBotShortcut, hotspotCorners, hotspotDelay, hotspotsDisableInFullscreen, leftSidebarWidth, leftSidebarCollapsed, rightSidebarWidth, rightSidebarCollapsed, hideOnClickDeadSpot, hideOnBlur, showTaskbarIcon, resetOnLaunch, enableTooltips, showHeaderClock, showFooterDateTime, showFooterUptime, showFooterLaunches, systemAlertsEnabled, diskAlertsEnabled, ramAlertsEnabled, ramThresholdPercent, ramLowAbsoluteAlertEnabled, selectedMonitor, autoUpdate, language, autoBackupEnabled, autoBackupHours, autoBackupKeep, autoBackupLast, autoBackupFolder, showTrayRecents, showSuiteRecommendations, cyberBotSettings: cyberBot.settings, onboardingCompleted, powerSchedule };

  const forceSaveConfig = useCallback(async () => {
    if (!isElectron || !isConfigLoaded) return;
    try {
      const clean = JSON.parse(JSON.stringify(configRef.current));
      await window.electronAPI!.saveConfig(clean);
    } catch (e) {
      console.error('[SAVE] Error en forceSave:', e);
    }
  }, [isConfigLoaded]);

  // Persist scheduled tasks on structural changes only (add / remove). Countdown
  // ticks stay in memory so the config file is not rewritten every second; the
  // stored remainingSeconds resume on the next launch.
  const scheduledTasksSignature = scheduledTasks.map(task => task.id).join(',');
  useEffect(() => {
    if (!isElectron || !isConfigLoaded) return;
    void forceSaveConfig();
  }, [scheduledTasksSignature, forceSaveConfig, isConfigLoaded]);

  // Persistir la programación de energía en cambios estructurales (crear / cancelar);
  // los ticks no escriben a disco y el cierre guarda el snapshot final vía beforeunload.
  const powerScheduleSignature = powerSchedule ? `${powerSchedule.action}:${powerSchedule.force}` : '';
  useEffect(() => {
    if (!isElectron || !isConfigLoaded) return;
    void forceSaveConfig();
  }, [powerScheduleSignature, forceSaveConfig, isConfigLoaded]);

  useEffect(() => {
    const saveAll = async () => {
      if (!isElectron || !isConfigLoaded) return;
      // Sanitizar: JSON.stringify elimina funciones/undefined, luego reconstruye objeto limpio
      let cleanConfig;
      try {
        const appsClean = sanitizeAppsForSave(apps);
        cleanConfig = JSON.parse(JSON.stringify({
          apps: appsClean, categories, favoriteIds, taskbarAppIds,
          bgType, bgImage, customImageUrl, customSlotImage,
          bgGradient, glassIntensity, bgOpacity, surfaceTheme, accentTint,
          startWithWindows, startMinimized, activationShortcut, cyberBotShortcut,
          hotspotCorners, hotspotDelay, hotspotsDisableInFullscreen,
          leftSidebarWidth, leftSidebarCollapsed, rightSidebarWidth, rightSidebarCollapsed,
          hideOnClickDeadSpot, hideOnBlur, showTaskbarIcon, resetOnLaunch, enableTooltips,
          showHeaderClock, showFooterDateTime, showFooterUptime, showFooterLaunches,
          systemAlertsEnabled, diskAlertsEnabled, ramAlertsEnabled, ramThresholdPercent, ramLowAbsoluteAlertEnabled,
          selectedMonitor, autoUpdate, language,
          autoBackupEnabled, autoBackupHours, autoBackupKeep, autoBackupLast, autoBackupFolder,
          showTrayRecents, showSuiteRecommendations, cyberBotSettings: cyberBot.settings, onboardingCompleted, powerSchedule
        }));
      } catch (e) {
        console.error('[SAVE] Error sanitizando config:', e);
        return;
      }
      console.log('[SAVE] Guardando', cleanConfig.apps?.length, 'apps al archivo...');
      try {
        const ok = await window.electronAPI!.saveConfig(cleanConfig);
        if (ok) notifySettingsSaved();
        console.log('[SAVE] Resultado:', ok ? 'OK' : 'FALLÓ', '- apps:', cleanConfig.apps?.length);
      } catch (e) {
        console.error('[SAVE] Error guardando config:', e);
      }
    };
    const timer = setTimeout(saveAll, 200);
    return () => clearTimeout(timer);
    // powerSchedule ticks every second, so it stays out of the deps on purpose:
    // structural changes are persisted by the powerScheduleSignature effect and
    // the final countdown snapshot is written on beforeunload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    apps, categories, favoriteIds, taskbarAppIds,
    bgType, bgImage, customImageUrl, customSlotImage,
    bgGradient, glassIntensity, bgOpacity, surfaceTheme, accentTint,
    startWithWindows, startMinimized, activationShortcut, cyberBotShortcut,
    hotspotCorners, hotspotDelay,
    leftSidebarWidth, leftSidebarCollapsed, rightSidebarWidth, rightSidebarCollapsed,
    hideOnClickDeadSpot, hideOnBlur, showTaskbarIcon, resetOnLaunch, enableTooltips,
    showHeaderClock, showFooterDateTime, showFooterUptime, showFooterLaunches,
    systemAlertsEnabled, diskAlertsEnabled, ramAlertsEnabled, ramThresholdPercent, ramLowAbsoluteAlertEnabled,
    selectedMonitor, autoUpdate, language,
    autoBackupEnabled, autoBackupHours, autoBackupKeep, autoBackupLast, autoBackupFolder,
    showTrayRecents, showSuiteRecommendations, cyberBot.settings, onboardingCompleted,
    isConfigLoaded, notifySettingsSaved
  ]);

  // Sincronizar hideOnBlur con el proceso principal de Electron
  useEffect(() => {
    if (isElectron && window.electronAPI) {
      window.electronAPI.setHideOnBlur(hideOnBlur);
    }
    localStorage.setItem('hideOnBlur', hideOnBlur.toString());
  }, [hideOnBlur]);

  // While Add/Edit App, Onboarding or HUD modals are open, block hide-on-blur (separate from native dialogs).
  // The complete overlay list lives in isAnyModalOpen (declared below); the sync effect runs there too.

  // Sincronizar showTaskbarIcon con el proceso principal de Electron
  useEffect(() => {
    if (isElectron && window.electronAPI) {
      window.electronAPI.setShowTaskbarIcon(showTaskbarIcon);
    }
    localStorage.setItem('showTaskbarIcon', showTaskbarIcon.toString());
  }, [showTaskbarIcon]);

  // Sincronizar ajustes del tray con el proceso principal de Electron
  useEffect(() => {
    localStorage.setItem('showTrayRecents', showTrayRecents.toString());
    localStorage.setItem('showSuiteRecommendations', showSuiteRecommendations.toString());
    if (isElectron && window.electronAPI?.updateTraySettings) {
      void window.electronAPI.updateTraySettings({ showTrayRecents, showSuiteRecommendations });
    }
  }, [showTrayRecents, showSuiteRecommendations]);

  useEffect(() => {
    localStorage.setItem('showHeaderClock', showHeaderClock.toString());
  }, [showHeaderClock]);

  useEffect(() => {
    localStorage.setItem('showFooterDateTime', showFooterDateTime.toString());
  }, [showFooterDateTime]);

  useEffect(() => {
    localStorage.setItem('showFooterUptime', showFooterUptime.toString());
  }, [showFooterUptime]);

  useEffect(() => {
    localStorage.setItem('showFooterLaunches', showFooterLaunches.toString());
  }, [showFooterLaunches]);

  // Guardar inmediatamente al cerrar la ventana (beforeunload)
  useEffect(() => {
    const onBeforeUnload = () => {
      if (!isElectron || !isConfigLoaded) return;
      try {
        const config = configRef.current;
        // Solo guardamos en localStorage como fallback de emergencia.
        // El archivo es la fuente unica de verdad.
        localStorage.setItem('__pending_config__', JSON.stringify(config));
        if (window.electronAPI) {
          window.electronAPI.saveConfig(JSON.parse(JSON.stringify(config)));
        }
      } catch (e) {
        console.error('[SAVE] Error en beforeunload:', e);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isConfigLoaded]);

  // Al mostrar el launcher: reset ligero de vista (sin releer config del disco)
  const noticeLedgerRef = useRef(createCyberBotNoticeLedger());
  const returnControllerRef = useRef(createCyberBotReturnController());
  const [cyberBotReturnGesture, setCyberBotReturnGesture] = useState<CyberBotReturnGesture>();
  const launcherShownContextRef = useRef<{
    enabled: boolean; blocked: boolean; allowSpeech: boolean;
    tasks: readonly ScheduledTask[];
    say: typeof cyberBot.say; sayPhrase: typeof cyberBot.sayPhrase; t: typeof t;
  } | null>(null);
  useEffect(() => {
    if (!isElectron || !window.electronAPI?.onLauncherShown) return;
    let returnTimer: number | null = null;
    const hidden = () => {
      returnControllerRef.current.hidden();
      setCyberBotReturnGesture(undefined);
      if (returnTimer !== null) window.clearTimeout(returnTimer);
      returnTimer = null;
    };
    const cleanupHidden = window.electronAPI.onLauncherHidden?.(hidden);
    const visibility = () => { if (document.hidden) hidden(); };
    // Older hosts and browser visibility provide a fallback; native hide remains authoritative.
    if (!window.electronAPI.onLauncherHidden) document.addEventListener('visibilitychange', visibility);
    const cleanup = window.electronAPI.onLauncherShown(() => {
      setTimeout(() => {
        // An open terminal owns the keyboard: focusing the search field would
        // close it (its onFocus handler) and kill the running shell session.
        const terminalInput = document.querySelector<HTMLElement>('[data-cyber-terminal] .xterm-helper-textarea');
        if (terminalInput) {
          terminalInput.focus();
          return;
        }
        if (modalOwnsFocus()) return;
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 50);
      setKeyboardNav(null);
      setIsMoreMenuOpen(false);
      setIsHelpSubmenuOpen(false);
      setIsCommandPaletteOpen(false);
      setIsCyberBotPromptOpen(false);

      if (returnTimer !== null) window.clearTimeout(returnTimer);
      // Let visibility, countdowns and pending notices settle before a decorative welcome.
      returnTimer = window.setTimeout(() => {
        returnTimer = null;
        const context = launcherShownContextRef.current;
        if (!context) return;
        const gesture = returnControllerRef.current.shown({
          enabled: context.enabled, blocked: context.blocked, allowSpeech: context.allowSpeech,
          tasks: context.tasks,
          greet: () => context.sayPhrase('return', { durationMs: 4500, priority: 'low' }),
          announceTask: task => context.say({
            id: 'return_task_' + task.id,
            text: task.remainingSeconds <= 60
              ? context.t('cyberbot_return_task_seconds', { name: task.name, seconds: String(Math.ceil(task.remainingSeconds)) })
              : context.t('cyberbot_return_task_minutes', { name: task.name, minutes: String(Math.ceil(task.remainingSeconds / 60)) }),
            emotion: 'terminal', priority: 'normal', durationMs: 6500,
            action: { label: context.t('toast_action_view_clock'), onClick: () => setIsClockHUDOpen(true) },
          }),
        });
        setCyberBotReturnGesture(gesture ?? undefined);
      }, 120);

      if (localStorage.getItem('resetOnLaunch') === 'false') return;

      setActiveCategory(prev => (prev === 'all' ? prev : 'all'));
      setEditingCategory(null);
      setSearchQuery(prev => (prev === '' ? prev : ''));
      setSearchScope(prev => (prev === 'cyber' ? prev : 'cyber'));
      setSearchTypeFilter(prev => (prev === 'all' ? prev : 'all'));
      setSearchSortOrder(prev => (prev === 'asc' ? prev : 'asc'));
      setSystemContextMenu(null);
      setSystemSearchSelectedIndex(0);
      if (scrollContainerRef.current && scrollContainerRef.current.scrollTop !== 0) {
        scrollContainerRef.current.scrollTop = 0;
      }
    });
    return () => {
      cleanup(); cleanupHidden?.();
      document.removeEventListener('visibilitychange', visibility);
      if (returnTimer !== null) window.clearTimeout(returnTimer);
    };
  }, []);

  useEffect(() => {
    if (!isElectron || !window.electronAPI?.reportDisplayHeartbeat) return;
    const report = () => {
      const surface = rootRef.current?.querySelector<HTMLElement>('[data-cl-main-surface]');
      const opacity = surface ? Number.parseFloat(window.getComputedStyle(surface).opacity) : NaN;
      window.electronAPI?.reportDisplayHeartbeat?.({
        visibility: document.visibilityState === 'visible' ? 'visible' : 'hidden',
        rootMounted: rootRef.current !== null,
        surfaceMounted: !!surface,
        surfaceChildren: surface?.childElementCount ?? 0,
        surfaceOpacity: Number.isFinite(opacity) ? Math.round(opacity * 100) / 100 : null,
        devicePixelRatio: window.devicePixelRatio,
      });
    };
    report();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') report();
    }, 30_000);
    document.addEventListener('visibilitychange', report);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', report);
    };
  }, []);

  const handleAutoUpdateChange = useCallback((enabled: boolean) => {
    setAutoUpdate(enabled);
    if (isElectron) {
      window.electronAPI?.setAutoUpdate?.(enabled);
    }
  }, []);

  // Sync config desde disco (watcher / otra instancia) — sin resetear la vista
  useEffect(() => {
    if (!isElectron) return;

    const stateKeys = [
      'apps', 'categories', 'favoriteIds', 'taskbarAppIds', 'scheduledTasks',
      'bgType', 'bgImage', 'customImageUrl', 'customSlotImage',
      'bgGradient', 'glassIntensity', 'bgOpacity', 'surfaceTheme', 'accentTint',
      'startWithWindows', 'startMinimized', 'activationShortcut',
      'hotspotCorners', 'hotspotDelay',
      'leftSidebarWidth', 'leftSidebarCollapsed', 'rightSidebarWidth', 'rightSidebarCollapsed',
      'hideOnClickDeadSpot', 'hideOnBlur', 'showTaskbarIcon', 'resetOnLaunch', 'selectedMonitor',
      'systemAlertsEnabled', 'diskAlertsEnabled', 'ramAlertsEnabled', 'ramThresholdPercent', 'ramLowAbsoluteAlertEnabled',
      'autoBackupEnabled', 'autoBackupHours', 'autoBackupKeep', 'autoBackupLast', 'autoBackupFolder',
      'showTrayRecents', 'showSuiteRecommendations', 'cyberBotSettings', 'language'
    ] as const;

    const cleanup = window.electronAPI!.onReloadConfig(async () => {
      console.log('[CONFIG] Recargando desde disco...');
      let config: any = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          config = await window.electronAPI!.loadConfig();
          if (config && config.apps) {
            console.log('[CONFIG] Cargado en intento', attempt, '- apps:', config.apps.length);
            break;
          }
        } catch (e) {
          console.warn('[CONFIG] Error leyendo config en intento', attempt, e);
        }
        if (attempt < 3) {
          await new Promise(r => setTimeout(r, 100));
        }
      }

      if (!config) {
        console.warn('[CONFIG] No se pudo recargar config tras 3 intentos');
        return;
      }

      config = normalizeWorkspaceConfig(config, getSystemLanguage(), configRef.current.language);

      // Comparar con estado actual para evitar bucles y renders innecesarios
      const current = configRef.current;
      let hasChanges = false;
      for (const key of stateKeys) {
        if (key === 'cyberBotSettings' && config[key] === undefined) continue;
        if (JSON.stringify(current[key]) !== JSON.stringify(config[key])) {
          hasChanges = true;
          break;
        }
      }

      if (!hasChanges) {
        console.log('[CONFIG] Datos en disco identicos al estado actual, ignorando recarga');
        return;
      }

      setLanguage(config.language);
      localStorage.setItem('cyber_lang', config.language);
      if (config.apps) {
        const restoredApps = restoreDefaultAppIcons(config.apps);
        setApps(restoredApps);
        localStorage.setItem('apps', JSON.stringify(restoredApps));
      }
      if (config.categories) {
        const cats = ensureUncategorizedCategory(config.categories, config.language);
        setCategories(cats);
        localStorage.setItem('categories', JSON.stringify(cats));
      }
      if (config.favoriteIds) {
        setFavoriteIds(config.favoriteIds);
        localStorage.setItem('favoriteIds', JSON.stringify(config.favoriteIds));
      }
      if (config.taskbarAppIds) {
        setTaskbarAppIds(config.taskbarAppIds);
        localStorage.setItem('taskbarAppIds', JSON.stringify(config.taskbarAppIds));
      }
      if (config.bgType !== undefined) {
        const cleanBgType = normalizeBgType(config.bgType);
        setBgType(cleanBgType);
        localStorage.setItem('bgType', cleanBgType);
      }
      if (config.bgImage) {
        const cleanBgImage = normalizeBgImage(config.bgImage);
        setBgImage(cleanBgImage);
        localStorage.setItem('bgImage', cleanBgImage);
      }
      if (config.customImageUrl !== undefined) {
        setCustomImageUrl(config.customImageUrl);
        localStorage.setItem('customImageUrl', config.customImageUrl);
      }
      if (config.customSlotImage !== undefined) {
        const slot = config.customSlotImage
          ? normalizeBgImage(config.customSlotImage)
          : '';
        const resolved = slot && !PRESET_IMAGES.includes(slot) ? slot : '';
        setCustomSlotImage(resolved);
        localStorage.setItem('customSlotImage', resolved);
      } else if (config.bgImage) {
        const cleanBgImage = normalizeBgImage(config.bgImage);
        if (!PRESET_IMAGES.includes(cleanBgImage)) {
          setCustomSlotImage(cleanBgImage);
          localStorage.setItem('customSlotImage', cleanBgImage);
        }
      }
      if (config.bgGradient) {
        setBgGradient(config.bgGradient);
        localStorage.setItem('bgGradient', config.bgGradient);
      }
      if (config.glassIntensity !== undefined) {
        setGlassIntensity(config.glassIntensity);
        localStorage.setItem('glassIntensity', config.glassIntensity.toString());
      }
      if (config.bgOpacity !== undefined) {
        setBgOpacity(config.bgOpacity);
        localStorage.setItem('bgOpacity', config.bgOpacity.toString());
      }
      if (config.surfaceTheme !== undefined) {
        const surface = normalizeSurfaceTheme(config.surfaceTheme);
        setSurfaceTheme(surface);
        localStorage.setItem('surfaceTheme', surface);
      }
      if (config.accentTint !== undefined) {
        const tint = normalizeAccentTint(config.accentTint);
        setAccentTint(tint);
        localStorage.setItem('accentTint', tint);
      }

      if (config.startWithWindows !== undefined) {
        setStartWithWindows(config.startWithWindows);
        localStorage.setItem('startWithWindows', config.startWithWindows.toString());
      }
      if (config.startMinimized !== undefined) {
        setStartMinimized(config.startMinimized);
        localStorage.setItem('startMinimized', config.startMinimized.toString());
      }
      if (config.hideOnClickDeadSpot !== undefined) {
        setHideOnClickDeadSpot(config.hideOnClickDeadSpot);
        localStorage.setItem('hideOnClickDeadSpot', config.hideOnClickDeadSpot.toString());
      }
      if (config.enableTooltips !== undefined) {
        setEnableTooltips(!!config.enableTooltips);
        localStorage.setItem('cl_enable_tooltips', config.enableTooltips.toString());
      }
      if (config.hideOnBlur !== undefined && config.hideOnBlur !== null) {
        const val = typeof config.hideOnBlur === 'boolean' ? config.hideOnBlur : config.hideOnBlur !== 'false';
        setHideOnBlur(val);
        localStorage.setItem('hideOnBlur', val.toString());
        if (isElectron) window.electronAPI!.setHideOnBlur(val);
      }
      if (typeof config.activationShortcut === 'string') {
        setActivationShortcut(config.activationShortcut.trim());
      }
      if (typeof config.cyberBotShortcut === 'string') {
        setCyberBotShortcut(config.cyberBotShortcut.trim());
      }
      if (config.hotspotCorners) {
        setHotspotCorners(config.hotspotCorners);
        localStorage.setItem('hotspotCorners', JSON.stringify(config.hotspotCorners));
      }
      if (config.hotspotDelay !== undefined) {
        setHotspotDelay(config.hotspotDelay);
        localStorage.setItem('hotspotDelay', config.hotspotDelay.toString());
      }
      if (config.hotspotsDisableInFullscreen !== undefined) {
        setHotspotsDisableInFullscreen(!!config.hotspotsDisableInFullscreen);
        localStorage.setItem('hotspotsDisableInFullscreen', (!!config.hotspotsDisableInFullscreen).toString());
      }
      if (config.scheduledTasks !== undefined) {
        setScheduledTasks(parseScheduledTasks(config.scheduledTasks));
      }
      if (config.leftSidebarWidth !== undefined) {
        setLeftSidebarWidth(config.leftSidebarWidth);
        localStorage.setItem('leftSidebarWidth', config.leftSidebarWidth.toString());
      }
      if (config.leftSidebarCollapsed !== undefined) {
        setLeftSidebarCollapsed(!!config.leftSidebarCollapsed);
        localStorage.setItem('leftSidebarCollapsed', config.leftSidebarCollapsed.toString());
      }
      if (config.rightSidebarWidth !== undefined) {
        setRightSidebarWidth(config.rightSidebarWidth);
        localStorage.setItem('rightSidebarWidth', config.rightSidebarWidth.toString());
      }
      if (config.rightSidebarCollapsed !== undefined) {
        setRightSidebarCollapsed(!!config.rightSidebarCollapsed);
        localStorage.setItem('rightSidebarCollapsed', config.rightSidebarCollapsed.toString());
      }
      if (config.showTaskbarIcon !== undefined) {
        setShowTaskbarIcon(config.showTaskbarIcon);
        localStorage.setItem('showTaskbarIcon', config.showTaskbarIcon.toString());
        if (isElectron) window.electronAPI!.setShowTaskbarIcon(config.showTaskbarIcon);
      }
      if (config.resetOnLaunch !== undefined) {
        setResetOnLaunch(config.resetOnLaunch);
        localStorage.setItem('resetOnLaunch', config.resetOnLaunch.toString());
      }
      if (config.showHeaderClock !== undefined) {
        setShowHeaderClock(!!config.showHeaderClock);
        localStorage.setItem('showHeaderClock', config.showHeaderClock.toString());
      }
      if (config.showFooterDateTime !== undefined) {
        setShowFooterDateTime(config.showFooterDateTime !== false);
        localStorage.setItem('showFooterDateTime', config.showFooterDateTime.toString());
      }
      if (config.showFooterUptime !== undefined) {
        setShowFooterUptime(config.showFooterUptime !== false);
        localStorage.setItem('showFooterUptime', config.showFooterUptime.toString());
      }
      if (config.showFooterLaunches !== undefined) {
        setShowFooterLaunches(config.showFooterLaunches !== false);
        localStorage.setItem('showFooterLaunches', config.showFooterLaunches.toString());
      }
      if (config.autoUpdate !== undefined) {
        setAutoUpdate(!!config.autoUpdate);
      }
      if (config.systemAlertsEnabled !== undefined) {
        setSystemAlertsEnabled(!!config.systemAlertsEnabled);
        localStorage.setItem('systemAlertsEnabled', config.systemAlertsEnabled.toString());
      }
      if (config.diskAlertsEnabled !== undefined) {
        setDiskAlertsEnabled(!!config.diskAlertsEnabled);
        localStorage.setItem('diskAlertsEnabled', config.diskAlertsEnabled.toString());
      }
      if (config.ramAlertsEnabled !== undefined) {
        setRamAlertsEnabled(!!config.ramAlertsEnabled);
        localStorage.setItem('ramAlertsEnabled', config.ramAlertsEnabled.toString());
      }
      if (config.autoBackupEnabled !== undefined) {
        setAutoBackupEnabled(config.autoBackupEnabled !== false);
      }
      if (config.autoBackupHours !== undefined) {
        setAutoBackupHours(parseBackupHours(config.autoBackupHours));
      }
      if (config.autoBackupKeep !== undefined) {
        setAutoBackupKeep(parseBackupKeep(config.autoBackupKeep));
      }
      if (config.autoBackupLast !== undefined) {
        setAutoBackupLast(typeof config.autoBackupLast === 'string' ? config.autoBackupLast : null);
      }
      if (config.autoBackupFolder !== undefined) {
        setAutoBackupFolder(typeof config.autoBackupFolder === 'string' ? config.autoBackupFolder : '');
      }
      if (config.cyberBotSettings) restoreCyberBotSettings(config.cyberBotSettings);
      if (config.showTrayRecents !== undefined) {
        setShowTrayRecents(config.showTrayRecents !== false);
        localStorage.setItem('showTrayRecents', (config.showTrayRecents !== false).toString());
      }
      if (config.showSuiteRecommendations !== undefined) {
        setShowSuiteRecommendations(config.showSuiteRecommendations !== false);
        localStorage.setItem('showSuiteRecommendations', (config.showSuiteRecommendations !== false).toString());
      }
      if (config.ramThresholdPercent !== undefined) {
        setRamThresholdPercent(Number(config.ramThresholdPercent) || 80);
        localStorage.setItem('ramThresholdPercent', config.ramThresholdPercent.toString());
      }
      if (config.ramLowAbsoluteAlertEnabled !== undefined) {
        setRamLowAbsoluteAlertEnabled(!!config.ramLowAbsoluteAlertEnabled);
        localStorage.setItem('ramLowAbsoluteAlertEnabled', config.ramLowAbsoluteAlertEnabled.toString());
      }
      if (config.selectedMonitor !== undefined && config.selectedMonitor !== null) {
        const normalizedMonitor = String(config.selectedMonitor).trim();
        if (normalizedMonitor) {
          setSelectedMonitor(normalizedMonitor);
          localStorage.setItem('selectedMonitor', normalizedMonitor);
        }
      }
      console.log('[CONFIG] Estado actualizado desde disco');
    });
    return cleanup;
  }, [restoreCyberBotSettings]);

  // Listen for system health alerts (toast and notification action clicks)
  useEffect(() => {
    if (!isElectron || !window.electronAPI) return;

    const cleanupToast = window.electronAPI.onSystemAlertToast?.((data) => {
      const notice = {
        message: data.title,
        detail: data.message,
        type: data.level === 'critical' ? 'error' as const : 'warning' as const,
        level: data.level,
        brandTag: data.type === 'disk' ? (t('toast_brand_storage') || 'DISCO') : (t('toast_brand_memory') || 'MEMORIA'),
        action: data.type === 'disk' ? 'open-hud-storage' as const : 'open-hud-system' as const,
        source: 'system-alert' as const,
      };
      setNotification(notice);
    });

    const cleanupAction = window.electronAPI.onSystemAlertAction?.((data) => {
      if (data.type === 'disk') {
        setIsStorageHUDOpen(true);
      } else if (data.type === 'ram') {
        setIsSystemHUDOpen(true);
      }
    });

    return () => {
      cleanupToast?.();
      cleanupAction?.();
    };
  }, [t]);

  const startResizingLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    suppressDeadSpotHideRef.current = true;
    setIsDraggingLeft(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    pendingLeftWidth.current = leftSidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const w = Math.max(200, Math.min(500, moveEvent.clientX));
      pendingLeftWidth.current = w;
      if (leftAsideRef.current) leftAsideRef.current.style.width = `${w}px`;
    };

    const handleMouseUp = () => {
      if (pendingLeftWidth.current != null) {
        setLeftSidebarWidth(pendingLeftWidth.current);
      }
      setIsDraggingLeft(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      // Clear after the synthetic click that follows mouseup in the same gesture.
      setTimeout(() => { suppressDeadSpotHideRef.current = false; }, 0);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const startResizingRight = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    suppressDeadSpotHideRef.current = true;
    setIsDraggingRight(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    pendingRightWidth.current = rightSidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const w = Math.max(240, Math.min(600, window.innerWidth - moveEvent.clientX));
      pendingRightWidth.current = w;
      if (rightAsideRef.current) rightAsideRef.current.style.width = `${w}px`;
    };

    const handleMouseUp = () => {
      if (pendingRightWidth.current != null) {
        setRightSidebarWidth(pendingRightWidth.current);
      }
      setIsDraggingRight(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      // Clear after the synthetic click that follows mouseup in the same gesture.
      setTimeout(() => { suppressDeadSpotHideRef.current = false; }, 0);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Auto-hide scrollbars independently per container on hover-move and scroll
  useEffect(() => {
    const hoverTimeouts = new Map<HTMLElement, number>();
    const scrollTimeouts = new Map<HTMLElement, number>();
    let activeHoverEl: HTMLElement | null = null;

    const clearHover = (el: HTMLElement | null) => {
      if (!el) return;
      el.classList.remove('scrollbar-active');
      const existing = hoverTimeouts.get(el);
      if (existing) {
        clearTimeout(existing);
        hoverTimeouts.delete(el);
      }
      if (activeHoverEl === el) activeHoverEl = null;
    };

    const findScrollableContainer = (target: EventTarget | null): HTMLElement | null => {
      let node = target instanceof HTMLElement ? target : (target instanceof Node ? target.parentElement : null);
      while (node) {
        if (
          node.classList.contains('custom-scrollbar') &&
          (node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1)
        ) {
          return node;
        }
        node = node.parentElement;
      }
      return null;
    };

    const onMouseMove = (e: MouseEvent) => {
      const targetEl = findScrollableContainer(e.target);
      if (activeHoverEl && activeHoverEl !== targetEl) {
        clearHover(activeHoverEl);
      }
      if (!targetEl) return;

      activeHoverEl = targetEl;
      targetEl.classList.add('scrollbar-active');
      const existing = hoverTimeouts.get(targetEl);
      if (existing) clearTimeout(existing);
      hoverTimeouts.set(targetEl, window.setTimeout(() => {
        clearHover(targetEl);
      }, 900));
    };

    const onMouseLeaveWindow = () => {
      clearHover(activeHoverEl);
    };

    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement) || !el.classList.contains('custom-scrollbar')) return;
      el.classList.add('scrolling');
      const existing = scrollTimeouts.get(el);
      if (existing) clearTimeout(existing);
      scrollTimeouts.set(el, window.setTimeout(() => {
        el.classList.remove('scrolling');
        scrollTimeouts.delete(el);
      }, 800));
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeaveWindow);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeaveWindow);
      window.removeEventListener('scroll', onScroll, true);
      hoverTimeouts.forEach(t => clearTimeout(t));
      scrollTimeouts.forEach(t => clearTimeout(t));
      if (activeHoverEl) activeHoverEl.classList.remove('scrollbar-active');
    };
  }, []);

  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu || systemContextMenu || categoryContextMenu || footerContextMenu) {
        lastContextMenuDismissedRef.current = Date.now();
        if (contextMenu) setContextMenu(null);
        if (systemContextMenu) setSystemContextMenu(null);
        if (categoryContextMenu) setCategoryContextMenu(null);
        if (footerContextMenu) setFooterContextMenu(null);
      }
      setKeyboardNav(null);
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu, systemContextMenu, categoryContextMenu, footerContextMenu]);

  const handleLaunchApp = useCallback(async (app: LauncherApp, replacementPath?: string) => {
    if (launchingAppsRef.current.has(app.id)) return;
    launchingAppsRef.current.add(app.id);
    const launchIndicatorTimer = window.setTimeout(() => {
      setLaunchingAppIds(prev => new Set(prev).add(app.id));
    }, 150);

    const appPath = replacementPath ?? app.path ?? `mock://${app.name}`;
    const isRelink = replacementPath !== undefined;
    try {
      if (isAlwaysOnTop) lastPinnedLaunchAtRef.current = Date.now();
      let windowHidden = false;
      let pinned = isAlwaysOnTop;
      if (isElectron) {
        if (!app.path && !replacementPath) {
          reportLaunchFailure(app.name, t('launch_missing_path_detail'));
          return;
        }
        let result: Awaited<ReturnType<NonNullable<typeof window.electronAPI>['launchApp']>>;
        try {
          result = await window.electronAPI!.launchApp(appPath, !!app.isAdmin, isAlwaysOnTop);
        } catch (err: any) {
          console.error(`Error al lanzar ${app.name}:`, err);
          reportLaunchFailure(app.name, err?.message || String(err));
          return;
        }

        if (!result.success) {
          if (result.code === 'not-found') {
            setMissingShortcut({ app, path: appPath });
            setBrokenAppIds(prev => new Map(prev).set(app.id, 'normal'));
          } else if (result.code === 'uwp-not-found') {
            setMissingShortcut({ app, path: appPath, uwp: true });
            setBrokenAppIds(prev => new Map(prev).set(app.id, 'uwp'));
          } else {
            reportLaunchFailure(app.name, result.error || '', undefined, result.code);
          }
          return;
        }
        windowHidden = !!result.windowHidden;
        pinned = result.pinned ?? isAlwaysOnTop;
        // Un lanzamiento exitoso limpia la marca de destino faltante (p. ej. se reinstaló o reubicó).
        if (brokenAppIds.has(app.id)) {
          setBrokenAppIds(prev => {
            const next = new Map(prev);
            next.delete(app.id);
            return next;
          });
        }
      }

      // Solo los lanzamientos aceptados cuentan en uso, historial y estadísticas.
      setApps(prevApps => prevApps.map(a => a.id === app.id
        ? { ...a, ...(isRelink ? { path: appPath } : {}), usage: (a.usage || 0) + 1 }
        : a));
      record24hLaunch();
      addToHistory(app.name, appPath, (app as any).type || 'app', (app as any).iconPath || '', isRelink);

      announceSuccessfulLaunch(app.name, !!app.isAdmin, windowHidden, pinned);
    } finally {
      window.clearTimeout(launchIndicatorTimer);
      setLaunchingAppIds(prev => {
        if (!prev.has(app.id)) return prev;
        const next = new Set(prev);
        next.delete(app.id);
        return next;
      });
      launchingAppsRef.current.delete(app.id);
    }
  }, [isAlwaysOnTop, reportLaunchFailure, t, brokenAppIds, record24hLaunch, addToHistory, announceSuccessfulLaunch]);

  const handleRelinkShortcut = async () => {
    const missing = missingShortcut;
    if (!missing || !isElectron || !window.electronAPI) return;

    setIsRelinkingShortcut(true);
    try {
      const replacementPath = await window.electronAPI.locateAppPath(missing.path);
      if (!replacementPath) return;
      setApps(prevApps => prevApps.map(app => app.id === missing.app.id
        ? { ...app, path: replacementPath }
        : app));
      setMissingShortcut(null);
      await handleLaunchApp(missing.app, replacementPath);
    } catch (err: any) {
      reportLaunchFailure(missing.app.name, err?.message || String(err));
    } finally {
      setIsRelinkingShortcut(false);
    }
  };

  const handleLaunchExternalItem = async (
    item: Pick<HistoryItem, 'name' | 'path' | 'type' | 'icon'>,
    isAdmin = false,
  ) => {
    if (isAlwaysOnTop) lastPinnedLaunchAtRef.current = Date.now();
    let windowHidden = false;
    let pinned = isAlwaysOnTop;
    if (isElectron) {
      try {
        const result = await window.electronAPI!.launchApp(item.path, isAdmin, isAlwaysOnTop);
        if (!result.success) {
          if (result.code === 'uwp-not-found') {
            storeSearchQueryRef.current = item.name;
            reportLaunchFailure(item.name, '', 'search-store', result.code);
          } else {
            reportLaunchFailure(item.name, result.error || '', undefined, result.code);
          }
          return;
        }
        windowHidden = !!result.windowHidden;
        pinned = result.pinned ?? isAlwaysOnTop;
      } catch (err: any) {
        reportLaunchFailure(item.name, err?.message || String(err));
        return;
      }
    }

    const matchedApp = apps.find(app => normalizeHistoryKey(app.path) === normalizeHistoryKey(item.path));
    if (matchedApp) {
      setApps(prev => prev.map(app => app.id === matchedApp.id ? { ...app, usage: (app.usage || 0) + 1 } : app));
    }
    record24hLaunch();
    addToHistory(item.name, item.path, item.type, item.icon);
    announceSuccessfulLaunch(item.name, isAdmin, windowHidden, pinned);
  };

  const handleLaunchHistoryItem = async (item: HistoryItem) => {
    const appInfo = apps.find(a => a.path === item.path || a.name === item.name);
    if (appInfo) {
      await handleLaunchApp(appInfo);
    } else {
      await handleLaunchExternalItem(item);
    }
  };

  const handleRefreshSingleAppIcon = useCallback(async (app: LauncherApp) => {
    const targetPath = (app as any).path;
    if (!targetPath || !isElectron) return;
    setRefreshingAppId(app.id);
    try {
      const res = await window.electronAPI!.refreshAppIcon(targetPath);
      if (res && res.success && res.iconPath) {
        setApps(prev => prev.map(a => a.id === app.id ? { ...a, iconPath: res.iconPath } : a));
        setNotification({
          message: `${t('ctx_icon_refreshed')}: ${app.name}`,
          type: 'success'
        });
      } else {
        setNotification({
          message: res?.error || (t('notif_icon_update_failed')),
          type: 'error'
        });
      }
    } catch (err: any) {
      console.error('[ICONS] Single refresh error:', err);
    } finally {
      setRefreshingAppId(null);
    }
  }, [t]);

  const handleRefreshAllIcons = useCallback(async () => {
    if (!isElectron || isRefreshingIcons) return;
    setIsRefreshingIcons(true);
    setIconRefreshFeedback(null);
    try {
      const payload = apps
        .filter((a: any) => a.path)
        .map((a: any) => ({ id: a.id, path: a.path, iconPath: a.iconPath }));
      const res = await window.electronAPI!.refreshAllAppIcons(payload, true);
      if (res && res.success) {
        const updatedCount = res.updatedIcons ? Object.keys(res.updatedIcons).length : 0;
        if (updatedCount > 0) {
          setApps(prev => applyRefreshedIcons(prev, res.updatedIcons));
        }
        const feedbackMsg = t('settings_icons_success', {
          count: String(updatedCount),
          cleaned: String(res.cleanedCount || 0)
        });
        setIconRefreshFeedback(feedbackMsg);
        setNotification({
          message: feedbackMsg,
          type: 'success'
        });
      } else {
        setNotification({
          message: res?.error || (t('notif_icons_update_failed')),
          type: 'error'
        });
      }
    } catch (err: any) {
      console.error('[ICONS] Bulk refresh error:', err);
      setNotification({
        message: String(err?.message || err),
        type: 'error'
      });
    } finally {
      setIsRefreshingIcons(false);
    }
  }, [apps, isRefreshingIcons, t]);

  const handleResetMostUsed = useCallback(() => {
    setApps(prev => prev.map(a => ({ ...a, usage: 0 })));
    setNotification({
      message: t('notif_most_used_reset'),
      type: 'success'
    });
  }, [t]);

  const handleResetRecents = useCallback(() => {
    setLaunchHistory([]);
    localStorage.removeItem('cyber_launch_history');
    setNotification({
      message: t('notif_recents_reset'),
      type: 'success'
    });
  }, [t]);

  const handleRestoreDefaultApps = useCallback(() => {
    const curLang = language;
    const defaults = getDefaultWindowsApps(curLang);
    setApps(prev => {
      const existingPaths = new Set(prev.map(a => a.path?.toLowerCase()).filter(Boolean));
      const existingIds = new Set(prev.map(a => a.id));
      const toAdd = defaults.filter(d => !existingPaths.has(d.path?.toLowerCase()) && !existingIds.has(d.id));
      return [...prev, ...toAdd];
    });
    setFavoriteIds(prev => {
      const merged = new Set([...prev, ...DEFAULT_FAVORITE_APP_IDS]);
      return Array.from(merged);
    });
    setTaskbarAppIds(prev => {
      const merged = new Set([...prev, ...DEFAULT_TASKBAR_APP_IDS]);
      return Array.from(merged);
    });
    setNotification({
      message: t('notif_default_apps_restored'),
      type: 'success'
    });
  }, [language, t]);

  const handleFactoryReset = useCallback((includeAppsAndData: boolean) => {
    const sysLang = resolveLanguage(undefined, getSystemLanguage());
    const primaryMonitor = monitors.find(m => m.isPrimary) || monitors[0];
    const defaultMonitorId = primaryMonitor ? primaryMonitor.id : '';

    // General & layout
    handleLanguageChange(sysLang);
    setActivationShortcut(DEFAULT_ACTIVATION_SHORTCUT);
    setCyberBotShortcut(DEFAULT_CYBERBOT_SHORTCUT);
    setIsRecordingShortcut(false);
    setIsRecordingCyberBotShortcut(false);
    setCardScale(100);
    setSelectedMonitor(defaultMonitorId);
    setHotspotCorners([]);
    setHotspotDelay(300);
    setHotspotsDisableInFullscreen(true);
    setEnableTooltips(true);
    setLeftSidebarWidth(280);
    setLeftSidebarCollapsed(false);
    setRightSidebarWidth(320);
    setRightSidebarCollapsed(false);
    setSidebarStatsCollapsed(false);
    setViewMode('grid');
    setAppsSortOrder('asc');
    setSearchTypeFilter('all');
    setSearchSortOrder('asc');
    setConfirmBeforeDeletingApps(true);
    setIsAlwaysOnTop(false);
    setAdvancedOptionsOpen(false);

    // Appearance
    setBgType('image');
    setBgImage(DEFAULT_BG_IMAGE);
    setCustomImageUrl('');
    setCustomSlotImage('');
    setBgGradient(PRESET_GRADIENTS[0]);
    setGlassIntensity(70);
    setBgOpacity(70);
    setSurfaceTheme('default');
    setAccentTint(DEFAULT_ACCENT_TINT);

    // System, clock & alerts
    setStartWithWindows(false);
    setStartMinimized(false);
    setHideOnClickDeadSpot(false);
    setHideOnBlur(false);
    setShowTaskbarIcon(false);
    setResetOnLaunch(true);
    setAutoUpdate(true);
    setShowHeaderClock(false);
    setShowFooterDateTime(true);
    setShowFooterUptime(true);
    setShowFooterLaunches(true);
    setShowTrayRecents(true);
    setShowSuiteRecommendations(true);
    setSystemAlertsEnabled(true);
    setDiskAlertsEnabled(true);
    setRamAlertsEnabled(true);
    setRamThresholdPercent(80);
    setRamLowAbsoluteAlertEnabled(true);
    setAutoCheckIconsOnStartup(true);
    setIsAddGuideExpanded(false);
    setLastBrowseMode('file');

    // Auto backup preferences (keeps existing .json files on disk intact)
    setAutoBackupEnabled(true);
    setAutoBackupHours(24);
    setAutoBackupKeep(DEFAULT_AUTO_BACKUP_KEEP);
    setAutoBackupFolder('');
    if (defaultBackupsDir) {
      setResolvedBackupsDir(defaultBackupsDir);
    }

    // CyberBot companion
    cyberBot.resetSettings();
    setCyberBotNameDraft('');
    setNameEntryRequested(!includeAppsAndData);
    setSetupInviteLastShownAt(0);
    setupInviteShownThisSessionRef.current = false;

    // Clear keys written only on explicit user interaction
    [
      'cyberBotShortcut',
      'cyberbot_setup_invite_at',
      'systemAlertsEnabled',
      'diskAlertsEnabled',
      'ramAlertsEnabled',
      'ramThresholdPercent',
      'ramLowAbsoluteAlertEnabled',
      'sidebarStatsCollapsed',
      'hide_add_app_guide_card',
      'cl_last_browse_mode',
      'update_notif_seen',
      'cl_clock_panel_open',
    ].forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore storage restrictions
      }
    });
    try {
      localStorage.setItem('activationShortcut', DEFAULT_ACTIVATION_SHORTCUT);
      localStorage.setItem('confirmBeforeDeletingApps', 'true');
      localStorage.setItem('cyber_auto_check_icons', 'true');
      if (defaultMonitorId) {
        localStorage.setItem('selectedMonitor', defaultMonitorId);
      } else {
        localStorage.removeItem('selectedMonitor');
      }
    } catch {
      // ignore storage restrictions
    }

    if (includeAppsAndData) {
      setCategories(ensureUncategorizedCategory(getDefaultCategories(sysLang), sysLang));
      setApps(getDefaultWindowsApps(sysLang));
      setFavoriteIds([...DEFAULT_FAVORITE_APP_IDS]);
      setTaskbarAppIds([...DEFAULT_TASKBAR_APP_IDS]);
      setActiveCategory('all');
      setLaunchHistory([]);
      setDailyLaunchCount(0);
      setOnboardingCompleted(false);
      [
        'cyber_launch_history',
        'cl_launch_timestamps_24h',
        'dailyLaunchCount',
        'dailyLaunchDate',
        'cl_task_history',
        'cyber_onboarding_done',
      ].forEach((key) => {
        try {
          localStorage.removeItem(key);
        } catch {
          // ignore storage restrictions
        }
      });
    }

    if (isElectron && window.electronAPI) {
      window.electronAPI.registerShortcut(DEFAULT_ACTIVATION_SHORTCUT);
      window.electronAPI.registerCyberBotShortcut?.(DEFAULT_CYBERBOT_SHORTCUT, true);
      if (defaultMonitorId) {
        window.electronAPI.setMonitor(defaultMonitorId);
      }
      window.electronAPI.setHotspots([], 300, true);
      window.electronAPI.setAutoLaunch(false, false);
      window.electronAPI.setHideOnBlur(false);
      window.electronAPI.setShowTaskbarIcon(false);
      window.electronAPI.setAlwaysOnTop?.(false);
      window.electronAPI.listBackups?.().then((list) => {
        if (list) setBackupsList(list);
      }).catch(() => {});
    }

    setIsFactoryResetModalOpen(false);
    setFactoryResetIncludeApps(false);
    if (includeAppsAndData) {
      setIsSettingsOpen(false);
      setIsOnboardingOpen(true);
    }
    setNotification({
      message: translations[sysLang][includeAppsAndData ? 'notif_factory_reset_full_done' : 'notif_factory_reset_done'],
      type: 'success',
    });
  }, [monitors, defaultBackupsDir, cyberBot, handleLanguageChange]);

  const handleOnboardingLanguageSelect = handleLanguageChange;

  const handleOnboardingComplete = useCallback(({ language: chosenLang, cyberBotEnabled, preferredName }: { language: CategoryLang; cyberBotEnabled: boolean; preferredName: string; skipped: boolean }) => {
    handleLanguageChange(chosenLang);
    cyberBot.updateEnabled(cyberBotEnabled);
    if (cyberBotEnabled && preferredName) {
      cyberBot.updatePreferredName(preferredName);
    }
    setNameEntryRequested(false);
    setOnboardingCompleted(true);
    try {
      localStorage.setItem('cyber_onboarding_done', 'true');
    } catch {
      // ignore storage restrictions
    }
    setIsOnboardingOpen(false);
    setNotification({
      message: translations[chosenLang].onboarding_welcome_toast,
      type: 'success',
    });
  }, [handleLanguageChange, cyberBot]);

  const handleRemoveSingleRecent = useCallback((target: HistoryItem | LauncherApp) => {
    setLaunchHistory(prev => {
      const filtered = prev.filter(item => {
        const isSamePath = (target as any).path && item.path && normalizeHistoryKey((target as any).path) === normalizeHistoryKey(item.path);
        const isSameName = target.name && item.name && normalizeHistoryKey(target.name) === normalizeHistoryKey(item.name);
        return !isSamePath && !isSameName;
      });
      localStorage.setItem('cyber_launch_history', JSON.stringify(filtered));
      return filtered;
    });
    setNotification({
      message: t('notif_recent_removed'),
      type: 'success'
    });
  }, [t]);

  const handleContextMenu = (
    e: React.MouseEvent,
    app: LauncherApp,
    source?: 'most-used' | 'recent' | 'grid' | 'favorites' | 'taskbar'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setCategoryContextMenu(null);
    setSystemContextMenu(null);
    setContextMenu({ x: e.clientX, y: e.clientY, app, source });
  };

  const handleFavDragStart = useCallback((id: number) => {
    isDraggingFavRef.current = true;
    setDraggedFavId(id);
    window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));

    const container = favContainerRef.current;
    if (!container) return;

    const elements = Array.from(container.querySelectorAll('[data-fav-id]')) as HTMLElement[];
    if (elements.length <= 1) return;

    const containerRect = container.getBoundingClientRect();
    const GAP_HALF = 6;
    slotRectsRef.current = elements.map((el, idx) => {
      const rect = el.getBoundingClientRect();
      const relLeft = rect.left - containerRect.left;
      const relTop = rect.top - containerRect.top;
      const width = rect.width;
      const height = rect.height;
      return {
        index: idx,
        left: relLeft - GAP_HALF,
        right: relLeft + width + GAP_HALF,
        top: relTop - GAP_HALF,
        bottom: relTop + height + GAP_HALF,
        centerX: relLeft + width / 2,
        centerY: relTop + height / 2,
      };
    });
  }, []);

  const handleFavLiveDrag = useCallback((draggedId: number, pointerX: number, pointerY: number) => {
    const container = favContainerRef.current;
    if (!container) return;

    const slots = slotRectsRef.current;
    if (!slots || slots.length <= 1) return;

    const containerRect = container.getBoundingClientRect();
    const relX = pointerX - containerRect.left;
    const relY = pointerY - containerRect.top;

    // 1. Direct bounding box check across all slots (seamless gap coverage)
    let targetIdx: number | null = null;
    for (const slot of slots) {
      if (
        relX >= slot.left &&
        relX <= slot.right &&
        relY >= slot.top &&
        relY <= slot.bottom
      ) {
        targetIdx = slot.index;
        break;
      }
    }

    // 2. Fallback: If dragged slightly beyond edge or diagonal gap, find closest slot
    if (targetIdx === null) {
      let minDistance = Infinity;
      for (const slot of slots) {
        const dist = Math.hypot(relX - slot.centerX, relY - slot.centerY);
        if (dist < minDistance) {
          minDistance = dist;
          targetIdx = slot.index;
        }
      }
    }

    if (targetIdx !== null) {
      setFavoriteIds((prev) => {
        const currentIdx = prev.indexOf(draggedId);
        if (currentIdx === -1 || currentIdx === targetIdx) return prev;

        const next = [...prev];
        const [moved] = next.splice(currentIdx, 1);
        next.splice(targetIdx!, 0, moved);
        return next;
      });
    }
  }, []);

  const handleExport = useCallback(async () => {
    const data = {
      version: 2,
      apps: sanitizeAppsForSave(apps),
      categories,
      favoriteIds,
      taskbarAppIds,
      launchHistory,
      viewMode,
      cardScale,
      onboardingCompleted,
      scheduledTasks,
      settings: {
        bgType,
        bgImage,
        customImageUrl,
        customSlotImage,
        bgGradient,
        glassIntensity,
        bgOpacity,
        surfaceTheme,
        accentTint,
        startWithWindows,
        startMinimized,
        leftSidebarWidth,
        leftSidebarCollapsed,
        rightSidebarWidth,
        rightSidebarCollapsed,
        hideOnClickDeadSpot,
        hideOnBlur,
        showTaskbarIcon,
        resetOnLaunch,
        enableTooltips,
        showHeaderClock,
        showFooterDateTime,
        showFooterUptime,
        showFooterLaunches,
        systemAlertsEnabled,
        diskAlertsEnabled,
        ramAlertsEnabled,
        ramThresholdPercent,
        ramLowAbsoluteAlertEnabled,
        selectedMonitor,
        autoUpdate,
        language,
        autoBackupEnabled,
        autoBackupHours,
        autoBackupKeep,
        autoBackupLast,
        autoBackupFolder,
        showTrayRecents,
        showSuiteRecommendations,
        activationShortcut,
        cyberBotShortcut,
        hotspotCorners,
        hotspotDelay,
        hotspotsDisableInFullscreen,
        cyberBot: botSettings
      }
    };
    
    const jsonString = JSON.stringify(data, null, 2);
    
    if (isElectron) {
      // Usar diálogo nativo de guardar archivo
      await window.electronAPI!.exportConfig(jsonString);
    } else {
      // Fallback para navegador
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cyber-launcher-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }, [
    apps, categories, favoriteIds, taskbarAppIds, launchHistory, viewMode, cardScale,
    onboardingCompleted, scheduledTasks, bgType, bgImage, customImageUrl, customSlotImage,
    bgGradient, glassIntensity, bgOpacity, surfaceTheme, accentTint, startWithWindows, startMinimized,
    leftSidebarWidth, leftSidebarCollapsed, rightSidebarWidth, rightSidebarCollapsed,
    hideOnClickDeadSpot, hideOnBlur, showTaskbarIcon, resetOnLaunch, enableTooltips,
    showHeaderClock, showFooterDateTime, showFooterUptime, showFooterLaunches,
    systemAlertsEnabled, diskAlertsEnabled, ramAlertsEnabled, ramThresholdPercent,
    ramLowAbsoluteAlertEnabled, selectedMonitor, autoUpdate, language, autoBackupEnabled,
    autoBackupHours, autoBackupKeep, autoBackupLast, autoBackupFolder, showTrayRecents,
    showSuiteRecommendations, activationShortcut, cyberBotShortcut, hotspotCorners,
    hotspotDelay, hotspotsDisableInFullscreen, botSettings,
  ]);

  const applyImportData = (content: string) => {
    try {
      const parsed = JSON.parse(content);
      const data = isElectron ? parsed : resolveEmbeddedIconsInBrowser(parsed);
      const s = workspaceSettings(data);
      const restored = normalizeWorkspaceConfig({
        ...s,
        apps: Array.isArray(data.apps) ? restoreDefaultAppIcons(data.apps) : apps,
        categories: Array.isArray(data.categories) ? data.categories : categories,
      }, getSystemLanguage(), language);
      setLanguage(restored.language);
      localStorage.setItem('cyber_lang', restored.language);
      setApps(restored.apps);
      setCategories(restored.categories);
      localStorage.setItem('apps', JSON.stringify(restored.apps));
      localStorage.setItem('categories', JSON.stringify(restored.categories));
      if (Array.isArray(data.favoriteIds)) {
        setFavoriteIds(data.favoriteIds);
        try { localStorage.setItem('favoriteIds', JSON.stringify(data.favoriteIds)); } catch {}
      }
      if (Array.isArray(data.taskbarAppIds)) {
        setTaskbarAppIds(data.taskbarAppIds);
        try { localStorage.setItem('taskbarAppIds', JSON.stringify(data.taskbarAppIds)); } catch {}
      }
      if (Array.isArray(data.launchHistory)) {
        setLaunchHistory(data.launchHistory);
        try { localStorage.setItem('cyber_launch_history', JSON.stringify(data.launchHistory)); } catch {}
      }
      if (Array.isArray(data.scheduledTasks)) {
        setScheduledTasks(parseScheduledTasks(data.scheduledTasks));
      }
      if (
        data.indexerSettings &&
        typeof data.indexerSettings === 'object' &&
        !Array.isArray(data.indexerSettings)
      ) {
        const idx = data.indexerSettings as { enabled: boolean; maxDepth: number; paths: string[] };
        if (typeof idx.enabled === 'boolean' && typeof idx.maxDepth === 'number' && Array.isArray(idx.paths)) {
          void window.electronAPI?.saveIndexerSettings?.(idx);
        }
      }
      if (data.viewMode) setViewMode(data.viewMode);
      if (data.cardScale !== undefined) setCardScale(data.cardScale);
      if (data.cyberBotSettings) cyberBot.restoreSettings(data.cyberBotSettings);
      if (s.cyberBot) cyberBot.restoreSettings(s.cyberBot);
      if (s.onboardingCompleted !== undefined) {
        const completed = !!s.onboardingCompleted;
        setOnboardingCompleted(completed);
        try {
          if (completed) localStorage.setItem('cyber_onboarding_done', 'true');
          else localStorage.removeItem('cyber_onboarding_done');
        } catch {}
      } else if (Array.isArray(data.apps) && data.apps.length > 0) {
        setOnboardingCompleted(true);
        try { localStorage.setItem('cyber_onboarding_done', 'true'); } catch {}
      }

      if (s.bgType !== undefined) setBgType(normalizeBgType(s.bgType));
      if (s.bgImage !== undefined) setBgImage(normalizeBgImage(s.bgImage));
      if (s.customImageUrl !== undefined) setCustomImageUrl(s.customImageUrl);
      if (s.customSlotImage !== undefined) {
        const slot = s.customSlotImage
          ? normalizeBgImage(s.customSlotImage)
          : '';
        setCustomSlotImage(slot && !PRESET_IMAGES.includes(slot) ? slot : '');
      } else if (s.bgImage !== undefined) {
        const normalized = normalizeBgImage(s.bgImage);
        if (!PRESET_IMAGES.includes(normalized)) setCustomSlotImage(normalized);
      }
      if (s.bgGradient !== undefined) setBgGradient(s.bgGradient);
      if (s.glassIntensity !== undefined) setGlassIntensity(s.glassIntensity);
      if (s.bgOpacity !== undefined) setBgOpacity(s.bgOpacity);
      if (s.surfaceTheme !== undefined) setSurfaceTheme(normalizeSurfaceTheme(s.surfaceTheme));
      if (s.accentTint !== undefined) setAccentTint(normalizeAccentTint(s.accentTint));
      if (s.startWithWindows !== undefined) setStartWithWindows(s.startWithWindows);
      if (s.startMinimized !== undefined) setStartMinimized(s.startMinimized);
      if (s.leftSidebarWidth !== undefined) setLeftSidebarWidth(s.leftSidebarWidth);
      if (s.leftSidebarCollapsed !== undefined) setLeftSidebarCollapsed(!!s.leftSidebarCollapsed);
      if (s.rightSidebarWidth !== undefined) setRightSidebarWidth(s.rightSidebarWidth);
      if (s.rightSidebarCollapsed !== undefined) setRightSidebarCollapsed(!!s.rightSidebarCollapsed);
      if (s.hideOnClickDeadSpot !== undefined) setHideOnClickDeadSpot(!!s.hideOnClickDeadSpot);
      if (s.hideOnBlur !== undefined && s.hideOnBlur !== null) {
        const hideBlurVal = typeof s.hideOnBlur === 'boolean' ? s.hideOnBlur : s.hideOnBlur !== 'false';
        setHideOnBlur(hideBlurVal);
        try { localStorage.setItem('hideOnBlur', hideBlurVal.toString()); } catch {}
        if (isElectron) window.electronAPI!.setHideOnBlur(hideBlurVal);
      }
      if (s.showTaskbarIcon !== undefined) setShowTaskbarIcon(!!s.showTaskbarIcon);
      if (s.resetOnLaunch !== undefined) setResetOnLaunch(!!s.resetOnLaunch);
      if (s.enableTooltips !== undefined) setEnableTooltips(!!s.enableTooltips);
      if (s.showHeaderClock !== undefined) setShowHeaderClock(!!s.showHeaderClock);
      if (s.showFooterDateTime !== undefined) setShowFooterDateTime(!!s.showFooterDateTime);
      if (s.showFooterUptime !== undefined) setShowFooterUptime(!!s.showFooterUptime);
      if (s.showFooterLaunches !== undefined) setShowFooterLaunches(!!s.showFooterLaunches);
      if (s.systemAlertsEnabled !== undefined) setSystemAlertsEnabled(!!s.systemAlertsEnabled);
      if (s.diskAlertsEnabled !== undefined) setDiskAlertsEnabled(!!s.diskAlertsEnabled);
      if (s.ramAlertsEnabled !== undefined) setRamAlertsEnabled(!!s.ramAlertsEnabled);
      if (s.ramThresholdPercent !== undefined) setRamThresholdPercent(Number(s.ramThresholdPercent) || 80);
      if (s.ramLowAbsoluteAlertEnabled !== undefined) setRamLowAbsoluteAlertEnabled(!!s.ramLowAbsoluteAlertEnabled);
      if (s.selectedMonitor !== undefined && s.selectedMonitor !== null) {
        const normalizedMonitor = String(s.selectedMonitor).trim();
        if (normalizedMonitor) {
          setSelectedMonitor(normalizedMonitor);
          try { localStorage.setItem('selectedMonitor', normalizedMonitor); } catch {}
        }
      }
      if (s.autoUpdate !== undefined) setAutoUpdate(!!s.autoUpdate);
      if (s.showTrayRecents !== undefined) setShowTrayRecents(s.showTrayRecents !== false);
      if (s.showSuiteRecommendations !== undefined) setShowSuiteRecommendations(s.showSuiteRecommendations !== false);
      if (typeof s.activationShortcut === 'string') setActivationShortcut(s.activationShortcut.trim());
      if (typeof s.cyberBotShortcut === 'string') setCyberBotShortcut(s.cyberBotShortcut.trim());
      if (s.hotspotCorners !== undefined) setHotspotCorners(s.hotspotCorners);
      if (s.hotspotCorner !== undefined && s.hotspotCorner !== 'none') {
        setHotspotCorners([s.hotspotCorner]);
      }
      if (s.hotspotDelay !== undefined) setHotspotDelay(s.hotspotDelay);
      if (s.hotspotsDisableInFullscreen !== undefined) {
        setHotspotsDisableInFullscreen(!!s.hotspotsDisableInFullscreen);
      }
      if (s.autoBackupEnabled !== undefined) setAutoBackupEnabled(s.autoBackupEnabled !== false);
      if (s.autoBackupHours !== undefined) setAutoBackupHours(parseBackupHours(s.autoBackupHours));
      if (s.autoBackupKeep !== undefined) setAutoBackupKeep(parseBackupKeep(s.autoBackupKeep));
      if (s.autoBackupLast !== undefined) setAutoBackupLast(s.autoBackupLast || null);
      if (s.autoBackupFolder !== undefined) {
        setAutoBackupFolder(typeof s.autoBackupFolder === 'string' ? s.autoBackupFolder : '');
      }
      if (isElectron && (s.startWithWindows !== undefined || s.startMinimized !== undefined)) {
        const auto = s.startWithWindows !== undefined ? !!s.startWithWindows : startWithWindows;
        const mini = s.startMinimized !== undefined ? !!s.startMinimized : startMinimized;
        window.electronAPI!.setAutoLaunch(auto, auto && mini);
      }
    } catch (error) {
      console.error('Error al importar:', error);
    }
  };

  // Latest-value ref: applyImportData reads most of the workspace state, so
  // memoizing it would cascade through half the component.
  const applyImportDataRef = useRef(applyImportData);
  applyImportDataRef.current = applyImportData;

  const handleImportNative = useCallback(async () => {
    if (isElectron) {
      const content = await window.electronAPI!.importConfig();
      if (content) applyImportDataRef.current(content);
    }
  }, []);

  // --- Scheduled Auto Backup Handlers & Sync ---
  useEffect(() => {
    if (!isElectron || !window.electronAPI?.onBackupCompleted) return;
    const cleanup = window.electronAPI.onBackupCompleted((data) => {
      setAutoBackupLast(data.at);
      if (botEnabled) {
        botSayPhrase('backup_success', {
          priority: 'normal',
          durationMs: 5000,
        });
      }
      if (settingsTab === 'backup') {
        window.electronAPI?.listBackups?.().then(list => setBackupsList(list || [])).catch(() => {});
      }
    });
    return cleanup;
  }, [settingsTab, botEnabled, botSayPhrase]);

  useEffect(() => {
    if (settingsTab === 'backup' && isElectron) {
      window.electronAPI?.listBackups?.().then(list => setBackupsList(list || [])).catch(console.error);
      window.electronAPI?.getBackupStatus?.().then(status => {
        if (status) {
          if (status.backupsDir) setResolvedBackupsDir(status.backupsDir);
          if (status.defaultBackupsDir) setDefaultBackupsDir(status.defaultBackupsDir);
          if (status.config?.customFolder !== undefined) {
            setAutoBackupFolder(status.config.customFolder || '');
          }
        }
      }).catch(console.error);
    }
  }, [settingsTab]);

  const handleToggleAutoBackup = (enabled: boolean) => {
    setAutoBackupEnabled(enabled);
  };

  const handleBackupNow = useCallback(async () => {
    if (!isElectron || !window.electronAPI?.backupNow || isBackingUp) return;
    setIsBackingUp(true);
    try {
      await forceSaveConfig();
      const res = await window.electronAPI.backupNow();
      if (res?.ok && res.file) {
        setAutoBackupLast(new Date().toISOString());
        setNotification({
          message: t('backup_auto_notif_success', { file: res.file }),
          type: 'success'
        });
        const list = await window.electronAPI.listBackups?.();
        if (list) setBackupsList(list);
      } else {
        setNotification({
          message: res?.error || (t('notif_backup_create_failed')),
          type: 'error'
        });
      }
    } catch (err: any) {
      setNotification({
        message: err?.message || String(err),
        type: 'error'
      });
    } finally {
      setIsBackingUp(false);
    }
  }, [isBackingUp, forceSaveConfig, t]);

  const handleSelectBackupFolder = async () => {
    if (!isElectron || !isConfigLoaded || !window.electronAPI?.selectBackupsFolder) return;
    try {
      const selected = await window.electronAPI.selectBackupsFolder();
      if (selected && selected !== autoBackupFolder) {
        setAutoBackupFolder(selected);
        setResolvedBackupsDir(selected);
        if (window.electronAPI?.saveConfig) {
          const clean = JSON.parse(JSON.stringify({ ...configRef.current, autoBackupFolder: selected }));
          await window.electronAPI.saveConfig(clean);
        }
        const list = await window.electronAPI.listBackups?.();
        if (list) setBackupsList(list);
        setNotification({
          message: t('backup_auto_folder_notif_changed'),
          type: 'info'
        });
      }
    } catch (err: any) {
      console.error('Error selecting backup folder:', err);
    }
  };

  const handleResetBackupFolder = async () => {
    if (!isElectron || !isConfigLoaded) return;
    try {
      setAutoBackupFolder('');
      if (defaultBackupsDir) {
        setResolvedBackupsDir(defaultBackupsDir);
      }
      if (window.electronAPI?.saveConfig) {
        const clean = JSON.parse(JSON.stringify({ ...configRef.current, autoBackupFolder: '' }));
        await window.electronAPI.saveConfig(clean);
      }
      const list = await window.electronAPI?.listBackups?.();
      if (list) setBackupsList(list);
      setNotification({
        message: t('backup_auto_folder_notif_changed'),
        type: 'info'
      });
    } catch (err: any) {
      console.error('Error resetting backup folder:', err);
    }
  };

  const handleOpenBackupsFolder = useCallback(() => {
    if (isElectron && window.electronAPI?.openBackupsFolder) {
      window.electronAPI.openBackupsFolder();
    }
  }, []);

  const handleConfirmRestoreBackup = useCallback(async (item: BackupItem) => {
    if (!isElectron || !window.electronAPI?.restoreBackup) return;
    try {
      const res = await window.electronAPI.restoreBackup(item.file);
      if (res?.success && res.content) {
        applyImportDataRef.current(res.content);
        setNotification({
          message: t('backup_auto_notif_restored', { file: item.file }),
          type: 'success'
        });
      } else {
        setNotification({
          message: res?.error || (t('notif_backup_restore_failed')),
          type: 'error'
        });
      }
    } catch (err: any) {
      setNotification({
        message: err?.message || String(err),
        type: 'error'
      });
    } finally {
      setBackupToRestore(null);
    }
  }, [t]);

  const handleConfirmDeleteBackup = useCallback(async (item: BackupItem) => {
    if (!isElectron || !window.electronAPI?.deleteBackup) return;
    try {
      const res = await window.electronAPI.deleteBackup(item.file);
      if (res?.success) {
        setNotification({
          message: t('backup_auto_notif_deleted', { file: item.file }),
          type: 'info'
        });
        const list = await window.electronAPI.listBackups?.();
        if (list) setBackupsList(list);
      } else {
        setNotification({
          message: res?.error || (t('notif_backup_delete_failed')),
          type: 'error'
        });
      }
    } catch (err: any) {
      setNotification({
        message: err?.message || String(err),
        type: 'error'
      });
    } finally {
      setBackupToDelete(null);
    }
  }, [t]);

  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatBackupDate = (iso: string | null | undefined): string => {
    if (!iso) return t('backup_auto_last_never');
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return t('backup_auto_last_never');
      return d.toLocaleString(intlLocale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return t('backup_auto_last_never');
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      applyImportData(content);
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset the input
  };

  useEffect(() => {
    setSearchQuery('');
    setTimeout(() => {
      if (!modalOwnsFocus()) searchInputRef.current?.focus();
    }, 100);

    // Fetch monitors
    const fetchMonitors = async () => {
      const resolveMonitor = (mons: Array<{ id: string; label: string; isPrimary: boolean }>) => {
        const savedMonitor = (localStorage.getItem('selectedMonitor') || '').trim();
        if (savedMonitor === 'follow-cursor') return 'follow-cursor';
        if (savedMonitor && mons.some(m => m.id === savedMonitor)) return savedMonitor;
        const primary = mons.find(m => m.isPrimary) || mons[0];
        return primary ? primary.id : '';
      };

      if (isElectron) {
        const mons = await window.electronAPI!.getMonitors();
        setMonitors(mons);
        const resolved = resolveMonitor(mons);
        if (resolved) {
          setSelectedMonitor(resolved);
          localStorage.setItem('selectedMonitor', resolved);
        }
      } else {
        const mockMonitors = [
          { id: '1', label: '1', isPrimary: true },
          { id: '2', label: '2', isPrimary: false },
          { id: '3', label: '3', isPrimary: false },
        ];
        setMonitors(mockMonitors);
        const resolved = resolveMonitor(mockMonitors);
        if (resolved) {
          setSelectedMonitor(resolved);
          localStorage.setItem('selectedMonitor', resolved);
        }
      }
    };
    fetchMonitors();
  }, []);

  useEffect(() => {
    if (monitors.length === 0) return;
    const isValid =
      selectedMonitor === 'follow-cursor' ||
      monitors.some(m => m.id === selectedMonitor);
    if (isValid) return;

    const fallback = (monitors.find(m => m.isPrimary) || monitors[0])?.id || '';
    if (fallback) {
      setSelectedMonitor(fallback);
      localStorage.setItem('selectedMonitor', fallback);
    }
  }, [monitors, selectedMonitor]);

  useEffect(() => {
    if (!isSettingsOpen || !isElectron) return;
    window.electronAPI!.getMonitors().then(setMonitors).catch(() => {});
  }, [isSettingsOpen]);

  const getAppCategoryLabel = useCallback((rawCategoryName: string) => {
    return resolveAppCategoryDisplayName(rawCategoryName, categories, t);
  }, [categories, t]);

  useEffect(() => {
    if (!isConfigLoaded || !window.electronAPI?.setDesktopCyberBotCatalog) return;
    window.electronAPI.setDesktopCyberBotCatalog({
      language, surfaceTheme, favoriteIds, enableTooltips,
      rememberPosition: cyberBot.rememberFloatingPosition,
      apps: apps.flatMap(shortcut => {
        if (!shortcut.path?.trim()) return [];
        return [{
          id: shortcut.id, name: shortcut.name, path: shortcut.path,
          category: getAppCategoryLabel(shortcut.category), usage: shortcut.usage,
          iconPath: shortcut.iconPath, isAdmin: shortcut.isAdmin,
        }];
      }),
    });
  }, [isConfigLoaded, apps, favoriteIds, language, surfaceTheme, enableTooltips, getAppCategoryLabel, cyberBot.rememberFloatingPosition]);

  const editableCategoryOptions = useMemo<CustomSelectOption[]>(() => {
    const locale = intlLocale;
    return categories
      .filter(c => c.id !== ALL_CATEGORY_ID)
      .sort((a, b) => {
        if (a.id === UNCATEGORIZED_ID) return -1;
        if (b.id === UNCATEGORIZED_ID) return 1;
        return getCatDisplayName(a).localeCompare(getCatDisplayName(b), locale, {
          numeric: true,
          sensitivity: 'base',
        });
      })
      .map(cat => ({ value: cat.name, label: getCatDisplayName(cat) }));
  }, [categories, getCatDisplayName, intlLocale]);

  const resolvedUwpImportCategory = useMemo(() => {
    const candidate = uwpImportCategory
      ? resolveCategoryStorageValue(uwpImportCategory, categories, language)
      : '';
    const exists = Boolean(candidate) && editableCategoryOptions.some(opt => opt.value === candidate);
    return exists ? candidate : getUncategorizedStorageName();
  }, [uwpImportCategory, categories, language, editableCategoryOptions, getUncategorizedStorageName]);

  const confirmUwpImport = useCallback((app: UwpImportAppPreview, pins: UwpImportPins) => {
    if (addedStorePaths.has(app.aumid.toLowerCase())) return;

    const newApp: LauncherApp = {
      id: Date.now(),
      name: app.name,
      category: resolvedUwpImportCategory,
      path: app.aumid,
      iconPath: app.icon,
      color: 'text-cyan-400',
      isFav: false,
      usage: 0,
    };
    setUwpImportCategory(resolvedUwpImportCategory);
    setApps(prev => [...prev, newApp]);
    if (pins.pinToFavorites) setFavoriteIds(prev => [...prev, newApp.id]);
    if (pins.pinToTaskbar) setTaskbarAppIds(prev => [...prev, newApp.id]);
  }, [addedStorePaths, resolvedUwpImportCategory]);

  const categoriesWithCount = useMemo(() => {
    const locale = intlLocale;

    return categories.map(cat => ({
      ...cat,
      count: cat.id === ALL_CATEGORY_ID ? apps.length : apps.filter(app => doesAppMatchCategory(app.category, cat, categories)).length
    }))
      .filter(cat => cat.id !== UNCATEGORIZED_ID || cat.count > 0)
      .sort((a, b) => {
        if (a.id === ALL_CATEGORY_ID) return -1;
        if (b.id === ALL_CATEGORY_ID) return 1;
        if (a.id === UNCATEGORIZED_ID) return 1;
        if (b.id === UNCATEGORIZED_ID) return -1;
        const nameA = getCatDisplayName(a);
        const nameB = getCatDisplayName(b);
        return nameA.localeCompare(nameB, locale, { numeric: true, sensitivity: 'base' });
      });
  }, [categories, apps, intlLocale, getCatDisplayName]);

  useEffect(() => {
    if (activeCategory === UNCATEGORIZED_ID && !categoriesWithCount.some(c => c.id === UNCATEGORIZED_ID)) {
      setActiveCategory(ALL_CATEGORY_ID);
    }
  }, [activeCategory, categoriesWithCount]);

  const filteredApps = useMemo(() => {
    const locale = intlLocale;
    const selectedCategory = activeCategory === ALL_CATEGORY_ID ? null : categories.find(c => c.id === activeCategory);
    return apps.filter(app => {
      const matchesCategory = activeCategory === ALL_CATEGORY_ID || (selectedCategory ? doesAppMatchCategory(app.category, selectedCategory, categories) : false);
      const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    }).sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, locale, { numeric: true, sensitivity: 'base' });
      return appsSortOrder === 'asc' ? cmp : -cmp;
    });
  }, [apps, activeCategory, categories, searchQuery, intlLocale, appsSortOrder]);

  useEffect(() => {
    if (newlyAddedAppId === null) return;

    const appIndex = filteredApps.findIndex(app => app.id === newlyAddedAppId);
    if (appIndex === -1) return;

    const appCard = gridContainerRef.current?.querySelector<HTMLElement>(`[data-app-id="${newlyAddedAppId}"]`);
    appCard?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

    const timeout = window.setTimeout(() => {
      setNewlyAddedAppId(current => current === newlyAddedAppId ? null : current);
    }, 2800);

    return () => window.clearTimeout(timeout);
  }, [filteredApps, newlyAddedAppId]);

  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const [catScrollState, setCatScrollState] = useState<{ canScrollTop: boolean; canScrollBottom: boolean }>({
    canScrollTop: false,
    canScrollBottom: false,
  });

  const updateCategoryScrollState = useCallback(() => {
    const el = categoriesScrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const canScrollBottom = scrollHeight - scrollTop - clientHeight > 4;
    const canScrollTop = scrollTop > 4;
    setCatScrollState(prev => {
      if (prev.canScrollTop === canScrollTop && prev.canScrollBottom === canScrollBottom) return prev;
      return { canScrollTop, canScrollBottom };
    });
  }, []);

  useEffect(() => {
    updateCategoryScrollState();
    const el = categoriesScrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => updateCategoryScrollState());
    ro.observe(el);
    return () => ro.disconnect();
  }, [categoriesWithCount, sidebarStatsCollapsed, isLeftSidebarRailCollapsed, updateCategoryScrollState]);

  const categoryMaskClass = catScrollState.canScrollTop && catScrollState.canScrollBottom
    ? 'categories-fade-mask-both'
    : catScrollState.canScrollBottom
    ? 'categories-fade-mask-bottom'
    : catScrollState.canScrollTop
    ? 'categories-fade-mask-top'
    : '';

  const appNameLetter = (name: string) => {
    const ch = (name || '').normalize('NFD').replace(/\p{M}/gu, '').charAt(0).toUpperCase();
    return /[A-Z0-9]/i.test(ch) ? ch : '#';
  };

  const favorites = useMemo(
    () => favoriteIds.map(id => apps.find(a => a.id === id)).filter(Boolean) as LauncherApp[],
    [favoriteIds, apps]
  );
  const mostUsed = useMemo(
    () => apps.filter(a => (a.usage || 0) > 0).sort((a, b) => (b.usage || 0) - (a.usage || 0)).slice(0, 10),
    [apps]
  );
  const recentLaunches = useMemo(
    () => launchHistory.slice(0, 10),
    [launchHistory]
  );
  const animateAppCards = filteredApps.length <= 48;

  const isFavoritesVisible = !searchQuery && activeCategory === 'all' && favorites.length > 0 && !isFavoritesCollapsed;
  const isAnyModalOpen = isOnboardingOpen || isCyberBotPromptOpen || isCommandPaletteOpen || isSettingsOpen || isAboutOpen || isShortcutsOpen || !!editingApp || isAddingApp || !!missingShortcut || isRecordingShortcut || isRecordingCyberBotShortcut || isRecordingAppShortcut || isClockHUDOpen || isSystemHUDOpen || isStorageHUDOpen || !!editingCategory || isAddingCategory || !!categoryToDelete || !!appToDelete || !!confirmResetType || isMoreMenuOpen || !!backupToRestore || !!backupToDelete || isFactoryResetModalOpen || isStoreImporterOpen || isPowerMenuOpen || !!powerConfirmAction;

  // While any modal or blocking overlay is open, block hide-on-blur (separate from native dialogs).
  useEffect(() => {
    if (!isElectron || !window.electronAPI) return;
    window.electronAPI.setUiModalOpen(isAnyModalOpen);
    return () => {
      window.electronAPI?.setUiModalOpen(false);
    };
  }, [isAnyModalOpen]);

  const [setupInviteLastShownAt, setSetupInviteLastShownAt] = useState(() => {
    try { return Number(localStorage.getItem('cyberbot_setup_invite_at')) || 0; }
    catch { return 0; }
  });
  const setupInviteShownThisSessionRef = useRef(false);
  const setupInviteDue = isCyberBotDefaultSetup(apps, categories, DEFAULT_SETUP_APP_IDS, DEFAULT_SETUP_CATEGORY_IDS)
    && !setupInviteShownThisSessionRef.current
    && isCyberBotSetupInviteDue(setupInviteLastShownAt);

  const namePromptDue = isCyberBotNamePromptDue(cyberBot.preferredName, cyberBot.namePromptState, cyberBot.namePromptAfter);

  useEffect(() => {
    if (!setupInviteDue || namePromptDue || !isConfigLoaded || !botEnabled || botChatterLevel !== 'full'
      || !isWindowVisible || !isCyberBotSpeechVisible || isAnyModalOpen || notification || botActiveMessage) return;
    if (botQuietHours.enabled && isInQuietHours(botQuietHours.from, botQuietHours.to)) return;

    let disposed = false;
    let timer: number;
    const offer = async () => {
      if (isElectron && window.electronAPI?.isTrayPinTipVisible) {
        try {
          if (await window.electronAPI.isTrayPinTipVisible()) {
            if (!disposed) timer = window.setTimeout(offer, 3000);
            return;
          }
        } catch {
          if (!disposed) timer = window.setTimeout(offer, 5000);
          return;
        }
      }
      if (disposed) return;
      const shown = botSay({
        id: 'cyberbot_setup_invitation',
        text: t('cyberbot_setup_invite'),
        emotion: 'launcher',
        priority: 'low',
        durationMs: 12000,
        action: {
          label: t('cyberbot_setup_add_app'),
          onClick: () => {
            setOpenedViaDrop(false);
            setEditForm(emptyEditForm(getUncategorizedStorageName()));
            setIsResolvingIcon(false);
            setIsAddingApp(true);
          },
        },
        secondaryAction: {
          label: t('cyberbot_setup_add_category'),
          onClick: () => {
            setNewCategoryForm({ name: '', color: '#38bdf8' });
            setIsAddingCategory(true);
          },
        },
      });
      if (shown) {
        setupInviteShownThisSessionRef.current = true;
        const now = Date.now();
        setSetupInviteLastShownAt(now);
        try { localStorage.setItem('cyberbot_setup_invite_at', String(now)); } catch {}
      } else {
        timer = window.setTimeout(offer, 15000);
      }
    };
    timer = window.setTimeout(offer, 8000);
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [setupInviteDue, namePromptDue, isConfigLoaded, botEnabled, botChatterLevel, botQuietHours,
    botActiveMessage, botSay, isWindowVisible, isCyberBotSpeechVisible, isAnyModalOpen, notification, t, getUncategorizedStorageName]);

  // Opening a work context suspends optional name entry without spending an opt-out.
  useEffect(() => {
    if ((isAnyModalOpen || isTerminalOpen) && botActiveMessage?.id === 'cyberbot_name_invitation') botDismissMessage();
  }, [isAnyModalOpen, isTerminalOpen, botActiveMessage?.id, botDismissMessage]);

  const [namePromptCheckTick, setNamePromptCheckTick] = useState(0);
  useEffect(() => {
    if (!cyberBot.enabled || cyberBot.preferredName || cyberBot.namePromptState === 'completed' || cyberBot.namePromptState === 'dismissed') return;
    const timer = window.setInterval(() => setNamePromptCheckTick(value => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, [cyberBot.enabled, cyberBot.preferredName, cyberBot.namePromptState]);

  useEffect(() => {
    if (!isConfigLoaded || !botEnabled || !isWindowVisible || !isCyberBotSpeechVisible || isAnyModalOpen || isTerminalOpen || isCyberBotContextParked || notification) return;
    if (botActiveMessage && (!nameEntryRequested || botActiveMessage.priority !== 'low')) return;
    if (!nameEntryRequested && (botChatterLevel !== 'full'
      || (botQuietHours.enabled && isInQuietHours(botQuietHours.from, botQuietHours.to)))) return;
    if (!namePromptDue) return;

    let disposed = false;
    let timer: number;
    const offer = async () => {
      if (!nameEntryRequested && isElectron && window.electronAPI?.isTrayPinTipVisible) {
        try {
          if (await window.electronAPI.isTrayPinTipVisible()) {
            if (!disposed) timer = window.setTimeout(offer, 3000);
            return;
          }
        } catch {
          if (!disposed) timer = window.setTimeout(offer, 5000);
          return;
        }
      }
      if (disposed) return;
      const shown = botSay({
        id: 'cyberbot_name_invitation',
        text: t('cyberbot_name_invite'),
        detail: t('cyberbot_name_invite_detail'),
        emotion: 'curious',
        priority: 'normal',
        durationMs: 0,
        essential: nameEntryRequested,
        onDismiss: botAdvanceNamePrompt,
        nameEntry: {
          label: t('cyberbot_name_title'),
          placeholder: t('cyberbot_name_placeholder'),
          submitLabel: t('cyberbot_name_save'),
          onSubmit: (value) => {
            const name = normalizeCyberBotName(value);
            if (!name) return;
            botUpdatePreferredName(name);
            botConfirmName(name, true);
          },
        },
        secondaryAction: { label: t('cyberbot_name_invite_later'), onClick: botAdvanceNamePrompt },
        tertiaryAction: { label: t('cyberbot_name_invite_never'), onClick: botDismissNamePromptForever },
      });
      if (shown) setNameEntryRequested(false);
      else timer = window.setTimeout(offer, 15000);
    };

    timer = window.setTimeout(offer, nameEntryRequested ? 1500 : 8000);
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [isConfigLoaded, botEnabled, botChatterLevel, botQuietHours, botPreferredName, botNamePromptState, botNamePromptAfter, namePromptDue, botActiveMessage, botSay, botAdvanceNamePrompt, botUpdatePreferredName, botConfirmName, botDismissNamePromptForever, isWindowVisible, isCyberBotSpeechVisible, isAnyModalOpen, isTerminalOpen, isCyberBotContextParked, notification, namePromptCheckTick, nameEntryRequested, t]);

  launcherShownContextRef.current = {
    enabled: cyberBot.enabled,
    blocked: isAnyModalOpen || isTerminalOpen || isCyberBotContextParked || !isCyberBotSpeechVisible
      || (!!cyberBot.activeMessage && cyberBot.activeMessage.priority !== 'low') || !!notification || !!imminentTask,
    allowSpeech: !isTerminalOpen && cyberBot.chatterLevel === 'full'
      && (!cyberBot.quietHours.enabled || !isInQuietHours(cyberBot.quietHours.from, cyberBot.quietHours.to)),
    tasks: scheduledTasks, say: cyberBot.say, sayPhrase: cyberBot.sayPhrase, t,
  };

  const openTerminal = useCallback(() => {
    searchInputRef.current?.blur();
    setSearchQuery('');
    setKeyboardNav(null);
    setShowSearchGuide(false);
    setIsTerminalOpen(true);
  }, []);

  const closeTerminal = useCallback(() => {
    setIsTerminalOpen(false);
    setSearchQuery('');
    window.setTimeout(() => searchInputRef.current?.focus(), 0);
  }, []);

  const paletteCommands = useMemo<CommandPaletteItem[]>(() => {
    const items: CommandPaletteItem[] = [
      // 1. Acciones Rápidas (Quick Actions)
      {
        id: 'action-add-app',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_add_app'),
        description: t('cmd_palette_action_add_app_desc'),
        shortcut: 'Ctrl+N',
        keywords: 'new nuevo shortcut add agregar acceso directo app executable exe link',
        icon: <Plus className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setOpenedViaDrop(false);
          setEditForm(emptyEditForm(getUncategorizedStorageName()));
          setIsResolvingIcon(false);
          setIsAddingApp(true);
        },
      },
      {
        id: 'action-add-cat',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_add_cat'),
        description: t('cmd_palette_action_add_cat_desc'),
        shortcut: 'Ctrl+Shift+N',
        keywords: 'category categoria new nueva folder carpeta group grupo',
        icon: <FolderPlus className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setNewCategoryForm({ name: '', color: '#38bdf8' });
          setIsAddingCategory(true);
        },
      },
      {
        id: 'action-uwp',
        group: t('cmd_palette_group_actions'),
        label: t('uwp_header_title'),
        description: t('cmd_palette_action_uwp_desc'),
        keywords: 'uwp store windows microsoft games juegos import importar tienda scan escanear',
        icon: <PackagePlus className="w-4 h-4 text-cyan-400" />,
        onSelect: openStoreImporter,
      },
      {
        id: 'action-refresh-icons',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_refresh_icons'),
        description: t('cmd_palette_action_refresh_icons_desc'),
        keywords: 'icons iconos refresh actualizar reload cache extraer',
        icon: <RefreshCw className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          void handleRefreshAllIcons();
        },
      },
      {
        id: 'action-terminal',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_terminal'),
        description: t('cmd_palette_action_terminal_desc'),
        shortcut: 'Ctrl+J',
        keywords: 'terminal console consola cmd powershell cli shell',
        icon: <Terminal className="w-4 h-4 text-emerald-400" />,
        onSelect: openTerminal,
      },
      {
        id: 'action-toggle-left-sidebar',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_toggle_left_sidebar'),
        shortcut: 'Alt+B',
        keywords: 'sidebar panel izquierdo categories categorias collapse expand alternar colapsar',
        icon: <PanelLeft className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setLeftSidebarCollapsed(prev => !prev);
        },
      },
      {
        id: 'action-toggle-right-sidebar',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_toggle_right_sidebar'),
        shortcut: 'Ctrl+B',
        keywords: 'sidebar panel derecho shortcuts accesos recents most used collapse expand alternar colapsar',
        icon: <PanelRight className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setRightSidebarCollapsed(prev => !prev);
        },
      },
      {
        id: 'action-cyberbot-prompt',
        group: t('cmd_palette_group_actions'),
        label: t('cyberbot_prompt_tag'),
        description: t('cyberbot_prompt_placeholder'),
        keywords: 'cyberbot bot prompt comandos commands asistente assistant companion casilla',
        icon: <Bot className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          if (!botEnabled) botToggleEnabled();
          openCyberBotPrompt();
        },
      },
      {
        id: 'action-onboarding',
        group: t('cmd_palette_group_actions'),
        label: t('cmd_palette_action_onboarding'),
        description: t('cmd_palette_action_onboarding_desc'),
        keywords: 'onboarding wizard setup welcome bienvenida asistente idioma language',
        icon: <Sparkles className="w-4 h-4 text-cyan-400" />,
        onSelect: () => setIsOnboardingOpen(true),
      },

      // 2. Navegación y Categorías (Navigation & Categories)
      {
        id: 'view-all',
        group: t('cmd_palette_group_views'),
        label: t('cmd_palette_view_all'),
        keywords: 'all todas apps aplicaciones view ver',
        icon: <LayoutGrid className="w-4 h-4 text-blue-400" />,
        onSelect: () => {
          setActiveCategory('all');
          setSearchQuery('');
        },
      },
      {
        id: 'view-favorites',
        group: t('cmd_palette_group_views'),
        label: t('cmd_palette_view_favs'),
        keywords: 'favorites favoritos stars estrellas pinned fijados',
        icon: <Star className="w-4 h-4 text-amber-400" />,
        onSelect: () => {
          setActiveCategory('all');
          setSearchQuery('');
        },
      },
      {
        id: 'view-most-used',
        group: t('cmd_palette_group_views'),
        label: t('cmd_palette_view_most_used'),
        keywords: 'most used mas usadas frecuentes top',
        icon: <Activity className="w-4 h-4 text-purple-400" />,
        onSelect: () => {
          setActiveCategory('all');
        },
      },
      {
        id: 'view-recents',
        group: t('cmd_palette_group_views'),
        label: t('cmd_palette_view_recents'),
        keywords: 'recents recientes historial history launches',
        icon: <History className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setActiveCategory('all');
        },
      },
      ...(categoriesWithCount.some(c => c.id === UNCATEGORIZED_ID)
        ? [{
            id: 'view-uncategorized',
            group: t('cmd_palette_group_views'),
            label: t('cmd_palette_view_uncategorized'),
            shortcut: 'Alt+0',
            keywords: 'uncategorized sin categoria otros',
            icon: <Tag className="w-4 h-4 text-slate-400" />,
            onSelect: () => {
              setActiveCategory(UNCATEGORIZED_ID);
            },
          }]
        : []),
    ];

    // Dynamic user categories
    categoriesWithCount.forEach((cat, index) => {
      if (cat.id === 'all' || cat.id === UNCATEGORIZED_ID) return;
      const hotkey = index < 9 ? `Alt+${index + 1}` : undefined;
      items.push({
        id: `cat-${cat.id}`,
        group: t('cmd_palette_group_views'),
        label: t('cmd_palette_view_category', { name: getCatDisplayName(cat) }),
        shortcut: hotkey,
        keywords: `categoria category ${cat.name} ${getCatDisplayName(cat)}`,
        icon: (
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: cat.color, boxShadow: `0 0 8px ${cat.color}` }}
          />
        ),
        onSelect: () => {
          setActiveCategory(cat.id);
        },
      });
    });

    // 3. Herramientas y HUDs (Tools & HUDs)
    items.push(
      {
        id: 'tool-clock',
        group: t('cmd_palette_group_tools'),
        label: t('cmd_palette_tool_clock'),
        description: t('cmd_palette_tool_clock_desc'),
        shortcut: 'Ctrl+T',
        keywords: 'clock reloj scheduler programador timer temporizador cron alarmas tareas',
        icon: <Clock className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setIsClockHUDOpen(true);
        },
      },
      {
        id: 'tool-system',
        group: t('cmd_palette_group_tools'),
        label: t('cmd_palette_tool_system'),
        description: t('cmd_palette_tool_system_desc'),
        shortcut: 'Ctrl+H',
        keywords: 'system sistema monitor cpu ram memory memoria hardware recursos metrics',
        icon: <Cpu className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setIsSystemHUDOpen(true);
        },
      },
      {
        id: 'tool-storage',
        group: t('cmd_palette_group_tools'),
        label: t('cmd_palette_tool_storage'),
        description: t('cmd_palette_tool_storage_desc'),
        shortcut: 'Ctrl+D',
        keywords: 'storage almacenamiento disco hard drive disk space espacio',
        icon: <HardDrive className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setIsStorageHUDOpen(true);
        },
      },
      {
        id: 'tool-ext-terminal',
        group: t('cmd_palette_group_tools'),
        label: t('cmd_palette_tool_ext_terminal'),
        description: t('cmd_palette_tool_ext_terminal_desc'),
        keywords: 'wt windows terminal powershell external externa cmd consola',
        icon: <ExternalLink className="w-4 h-4 text-slate-300" />,
        onSelect: () => {
          if (isElectron && window.electronAPI?.openExternalTerminal) {
            window.electronAPI.openExternalTerminal(consoleCwd);
          }
        },
      }
    );

    // 4. Configuración y Respaldos (Settings & Backups)
    items.push(
      {
        id: 'setting-general',
        group: t('cmd_palette_group_settings'),
        label: t('cmd_palette_setting_general'),
        description: t('cmd_palette_setting_general_desc'),
        shortcut: 'Ctrl+,',
        keywords: 'settings configuracion opciones preferences tema background hotkeys',
        icon: <Settings className="w-4 h-4 text-slate-300" />,
        onSelect: () => {
          setSettingsTab('general');
          setIsSettingsOpen(true);
        },
      },
      {
        id: 'setting-backup-now',
        group: t('cmd_palette_group_settings'),
        label: t('cmd_palette_setting_backup_now'),
        description: t('cmd_palette_setting_backup_now_desc'),
        keywords: 'backup respaldo snapshot copia seguridad ahora now',
        icon: <Archive className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          void handleBackupNow();
        },
      },
      {
        id: 'setting-open-backups',
        group: t('cmd_palette_group_settings'),
        label: t('cmd_palette_setting_open_backups'),
        description: t('cmd_palette_setting_open_backups_desc'),
        keywords: 'backups carpeta folder explorer abrir copias',
        icon: <FolderOpen className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          handleOpenBackupsFolder();
        },
      },
      {
        id: 'setting-export',
        group: t('cmd_palette_group_settings'),
        label: t('cmd_palette_setting_export'),
        description: t('cmd_palette_setting_export_desc'),
        keywords: 'export exportar json backup archivo guardar',
        icon: <Download className="w-4 h-4 text-emerald-400" />,
        onSelect: () => {
          handleExport();
        },
      },
      {
        id: 'setting-import',
        group: t('cmd_palette_group_settings'),
        label: t('cmd_palette_setting_import'),
        description: t('cmd_palette_setting_import_desc'),
        keywords: 'import importar json restaurar cargar load',
        icon: <Upload className="w-4 h-4 text-purple-400" />,
        onSelect: () => {
          if (isElectron) {
            handleImportNative();
          }
        },
      },
      {
        id: 'setting-about',
        group: t('cmd_palette_group_settings'),
        label: t('cmd_palette_setting_about'),
        description: t('cmd_palette_setting_about_desc'),
        shortcut: 'F1',
        keywords: 'about acerca version updates creditos ayuda docs wiki',
        icon: <Info className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setIsAboutOpen(true);
        },
      },
      {
        id: 'setting-cyberbot',
        group: t('cmd_palette_group_settings'),
        label: t('cyberbot_settings_title'),
        description: t('cyberbot_settings_desc'),
        keywords: 'cyberbot bot settings configuracion asistente avatar compañero companion',
        icon: <Bot className="w-4 h-4 text-cyan-400" />,
        onSelect: () => {
          setSettingsTab('cyberbot');
          setIsSettingsOpen(true);
        },
      }
    );

    // 5. Opciones de Energía (Power Actions)
    items.push(
      {
        id: 'power-lock',
        group: t('cmd_palette_group_power'),
        label: t('power_action_lock'),
        description: t('power_action_lock_desc'),
        keywords: 'power energia lock bloquear sesion pantalla',
        icon: <Lock className="w-4 h-4 text-amber-400" />,
        onSelect: () => {
          setPowerConfirmAction('lock');
        },
      },
      {
        id: 'power-sleep',
        group: t('cmd_palette_group_power'),
        label: t('power_action_sleep'),
        description: t('power_action_sleep_desc'),
        keywords: 'power energia sleep suspender reposo',
        icon: <Moon className="w-4 h-4 text-indigo-400" />,
        onSelect: () => {
          setPowerConfirmAction('sleep');
        },
      },
      {
        id: 'power-signout',
        group: t('cmd_palette_group_power'),
        label: t('power_action_signout'),
        description: t('power_action_signout_desc'),
        keywords: 'power energia signout logout cerrar sesion usuario',
        icon: <LogOut className="w-4 h-4 text-orange-400" />,
        onSelect: () => {
          setPowerConfirmAction('signout');
        },
      },
      {
        id: 'power-restart',
        group: t('cmd_palette_group_power'),
        label: t('power_action_restart'),
        description: t('power_action_restart_desc'),
        keywords: 'power energia restart reiniciar reboot windows',
        icon: <RotateCcw className="w-4 h-4 text-emerald-400" />,
        onSelect: () => {
          setPowerConfirmAction('restart');
        },
      },
      {
        id: 'power-shutdown',
        group: t('cmd_palette_group_power'),
        label: t('power_action_shutdown'),
        description: t('power_action_shutdown_desc'),
        keywords: 'power energia shutdown apagar turn off pc equipo',
        icon: <Power className="w-4 h-4 text-rose-400" />,
        onSelect: () => {
          setPowerConfirmAction('shutdown');
        },
      }
    );

    // 6. Aplicaciones (Applications)
    for (const app of apps) {
      items.push({
        id: `app-${app.id}`,
        group: t('cmd_palette_group_apps'),
        label: app.name,
        description: app.category ? getAppCategoryLabel(app.category) : undefined,
        keywords: `${app.name} ${app.path || ''} ${app.arguments || ''}`,
        icon: <AppIcon app={app} className="w-5 h-5 rounded object-contain shrink-0" />,
        onSelect: () => {
          handleLaunchApp(app);
        },
      });
    }

    return items;
  }, [
    t,
    apps,
    categoriesWithCount,
    getCatDisplayName,
    getAppCategoryLabel,
    handleRefreshAllIcons,
    consoleCwd,
    handleBackupNow,
    handleOpenBackupsFolder,
    handleExport,
    handleImportNative,
    openTerminal,
    handleLaunchApp,
    getUncategorizedStorageName,
    openCyberBotPrompt,
    openStoreImporter,
    botEnabled,
    botToggleEnabled,
  ]);

  const getGridColumnCount = useCallback((): number => {
    if (!gridContainerRef.current) return 1;
    const cards = gridContainerRef.current.querySelectorAll<HTMLElement>('[data-app-card]');
    if (cards.length <= 1) return 1;
    const firstTop = cards[0].offsetTop;
    let cols = 0;
    for (let i = 0; i < cards.length; i++) {
      if (Math.abs(cards[i].offsetTop - firstTop) < 8) {
        cols++;
      } else {
        break;
      }
    }
    return Math.max(1, cols);
  }, []);

  // Auto-scroll cuando cambia la selección por teclado
  useEffect(() => {
    if (!keyboardNav) return;
    const selector = keyboardNav.section === 'favorites'
      ? `[data-nav-fav-index="${keyboardNav.index}"]`
      : `[data-nav-app-index="${keyboardNav.index}"]`;
    const el = document.querySelector(selector);
    if (el) {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [keyboardNav]);

  // Reset keyboardNav cuando cambia categoría activa o modo de búsqueda
  useEffect(() => {
    setKeyboardNav(null);
  }, [activeCategory, searchScope]);

  const handleCyberKeyboardNav = useCallback((e: React.KeyboardEvent | KeyboardEvent): boolean => {
    if (isAnyModalOpen || contextMenu || systemContextMenu || categoryContextMenu) return false;
    if (searchScope !== 'cyber' || isTerminalOpen) return false;

    const totalApps = filteredApps.length;
    const totalFavs = isFavoritesVisible ? favorites.length : 0;
    const cols = getGridColumnCount();

    const stopNavEvent = () => {
      e.preventDefault();
      e.stopPropagation();
      if ('nativeEvent' in e && (e as any).nativeEvent?.stopImmediatePropagation) {
        (e as any).nativeEvent.stopImmediatePropagation();
      }
    };

    // Context Menu (tecla ContextMenu o Shift+F10)
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      if (keyboardNav) {
        stopNavEvent();
        const app = keyboardNav.section === 'favorites'
          ? favorites[keyboardNav.index]
          : filteredApps[keyboardNav.index];
        if (app) {
          const selector = keyboardNav.section === 'favorites'
            ? `[data-nav-fav-index="${keyboardNav.index}"]`
            : `[data-nav-app-index="${keyboardNav.index}"]`;
          const el = document.querySelector(selector);
          const rect = el?.getBoundingClientRect();
          setContextMenu({
            x: rect ? Math.min(rect.right - 10, window.innerWidth - 220) : 200,
            y: rect ? Math.min(rect.bottom - 10, window.innerHeight - 250) : 200,
            app
          });
        }
        return true;
      }
      return false;
    }

    // Escape con elemento seleccionado: deselecciona y regresa el foco al buscador
    if (e.key === 'Escape') {
      if (keyboardNav) {
        stopNavEvent();
        setKeyboardNav(null);
        searchInputRef.current?.focus();
        return true;
      }
      return false;
    }

    // Enter
    if (e.key === 'Enter') {
      if (keyboardNav) {
        stopNavEvent();
        const app = keyboardNav.section === 'favorites'
          ? favorites[keyboardNav.index]
          : filteredApps[keyboardNav.index];
        if (app) {
          handleLaunchApp(app);
          setKeyboardNav(null);
        }
        return true;
      } else if (searchQuery.trim() !== '' && totalApps > 0) {
        stopNavEvent();
        handleLaunchApp(filteredApps[0]);
        return true;
      }
      return false;
    }

    // Sin elemento seleccionado aún
    if (!keyboardNav) {
      if (e.key === 'ArrowDown') {
        stopNavEvent();
        searchInputRef.current?.blur();
        if (totalFavs > 0) {
          setKeyboardNav({ section: 'favorites', index: 0 });
        } else if (totalApps > 0) {
          setKeyboardNav({ section: 'apps', index: 0 });
        }
        return true;
      }

      if (e.key === 'ArrowUp') {
        // Sin loop: el foco ya está en el extremo superior (buscador)
        return false;
      }

      if (e.key === 'ArrowRight') {
        if (searchQuery === '') {
          stopNavEvent();
          searchInputRef.current?.blur();
          if (totalFavs > 0) {
            setKeyboardNav({ section: 'favorites', index: 0 });
          } else if (totalApps > 0) {
            setKeyboardNav({ section: 'apps', index: 0 });
          }
          return true;
        }
        return false;
      }

      if (e.key === 'ArrowLeft') {
        // Sin loop hacia el final
        return false;
      }

      if (e.key === 'Home') {
        if (searchQuery === '') {
          stopNavEvent();
          searchInputRef.current?.blur();
          if (totalFavs > 0) {
            setKeyboardNav({ section: 'favorites', index: 0 });
          } else if (totalApps > 0) {
            setKeyboardNav({ section: 'apps', index: 0 });
          }
          return true;
        }
        return false;
      }

      if (e.key === 'End') {
        if (searchQuery === '') {
          stopNavEvent();
          searchInputRef.current?.blur();
          if (totalApps > 0) {
            setKeyboardNav({ section: 'apps', index: totalApps - 1 });
          } else if (totalFavs > 0) {
            setKeyboardNav({ section: 'favorites', index: totalFavs - 1 });
          }
          return true;
        }
        return false;
      }

      if (e.key === 'PageDown') {
        stopNavEvent();
        searchInputRef.current?.blur();
        if (totalApps > 0) {
          setKeyboardNav({ section: 'apps', index: 0 });
        } else if (totalFavs > 0) {
          setKeyboardNav({ section: 'favorites', index: 0 });
        }
        return true;
      }

      if (e.key === 'PageUp') {
        return false;
      }

      return false;
    }

    // Navegación en FAVORITOS
    if (keyboardNav.section === 'favorites') {
      const idx = keyboardNav.index;

      if (e.key === 'ArrowRight') {
        stopNavEvent();
        if (idx < totalFavs - 1) {
          setKeyboardNav({ section: 'favorites', index: idx + 1 });
        }
        return true;
      }

      if (e.key === 'ArrowLeft') {
        stopNavEvent();
        if (idx > 0) {
          setKeyboardNav({ section: 'favorites', index: idx - 1 });
        }
        return true;
      }

      if (e.key === 'ArrowDown') {
        stopNavEvent();
        if (totalApps > 0) {
          setKeyboardNav({ section: 'apps', index: Math.min(idx, totalApps - 1, cols - 1) });
        }
        return true;
      }

      if (e.key === 'ArrowUp') {
        stopNavEvent();
        setKeyboardNav(null);
        searchInputRef.current?.focus();
        if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
        return true;
      }

      if (e.key === 'Home') {
        stopNavEvent();
        setKeyboardNav({ section: 'favorites', index: 0 });
        return true;
      }

      if (e.key === 'End') {
        stopNavEvent();
        setKeyboardNav({ section: 'favorites', index: totalFavs - 1 });
        return true;
      }

      if (e.key === 'PageDown') {
        stopNavEvent();
        if (totalApps > 0) {
          setKeyboardNav({ section: 'apps', index: 0 });
        }
        return true;
      }

      if (e.key === 'PageUp') {
        stopNavEvent();
        setKeyboardNav(null);
        searchInputRef.current?.focus();
        if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
        return true;
      }

      return false;
    }

    // Navegación en APPS
    if (keyboardNav.section === 'apps') {
      const idx = keyboardNav.index;

      if (e.key === 'ArrowRight') {
        stopNavEvent();
        if (idx < totalApps - 1) {
          setKeyboardNav({ section: 'apps', index: idx + 1 });
        }
        return true;
      }

      if (e.key === 'ArrowLeft') {
        stopNavEvent();
        if (idx > 0) {
          setKeyboardNav({ section: 'apps', index: idx - 1 });
        }
        return true;
      }

      if (e.key === 'ArrowDown') {
        stopNavEvent();
        const currentRow = Math.floor(idx / cols);
        const totalRows = Math.ceil(totalApps / cols);
        // Si no estamos en la última fila, avanzar a la siguiente fila
        if (currentRow < totalRows - 1) {
          const next = Math.min(totalApps - 1, idx + cols);
          setKeyboardNav({ section: 'apps', index: next });
        }
        // Si ya estamos en la última fila, no hacer nada (tope sin loop)
        return true;
      }

      if (e.key === 'ArrowUp') {
        stopNavEvent();
        const prev = idx - cols;
        if (prev >= 0) {
          setKeyboardNav({ section: 'apps', index: prev });
        } else {
          if (totalFavs > 0) {
            setKeyboardNav({ section: 'favorites', index: Math.min(idx, totalFavs - 1) });
          } else {
            setKeyboardNav(null);
            searchInputRef.current?.focus();
            if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
          }
        }
        return true;
      }

      if (e.key === 'Home') {
        stopNavEvent();
        setKeyboardNav({ section: 'apps', index: 0 });
        return true;
      }

      if (e.key === 'End') {
        stopNavEvent();
        setKeyboardNav({ section: 'apps', index: totalApps - 1 });
        return true;
      }

      if (e.key === 'PageDown') {
        stopNavEvent();
        const pageSize = Math.max(cols * 4, 8);
        setKeyboardNav({ section: 'apps', index: Math.min(totalApps - 1, idx + pageSize) });
        return true;
      }

      if (e.key === 'PageUp') {
        stopNavEvent();
        const pageSize = Math.max(cols * 4, 8);
        const target = idx - pageSize;
        if (target >= 0) {
          setKeyboardNav({ section: 'apps', index: target });
        } else if (totalFavs > 0) {
          setKeyboardNav({ section: 'favorites', index: 0 });
        } else {
          setKeyboardNav({ section: 'apps', index: 0 });
        }
        return true;
      }

      return false;
    }

    return false;
  }, [
    isAnyModalOpen, contextMenu, systemContextMenu, categoryContextMenu, searchScope, searchQuery, isTerminalOpen,
    filteredApps, favorites, isFavoritesVisible, getGridColumnCount, keyboardNav,
    handleLaunchApp
  ]);

  // Keyboard Shortcuts globales
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isRecordingShortcut || isStoreImporterOpen) return;
      // Local shortcut (one modifier): open or close the keyboard shortcuts sheet.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === '/' || e.code === 'Slash')) {
        if (isShortcutsOpen) {
          e.preventDefault();
          setIsShortcutsOpen(false);
          return;
        }
        if (!isAnyModalOpen && !isTerminalOpen) {
          e.preventDefault();
          openShortcutsSheet();
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === 'KeyJ' && !isAnyModalOpen) {
        e.preventDefault();
        if (isTerminalOpen) closeTerminal();
        else openTerminal();
        return;
      }
      if ((e.target as HTMLElement | null)?.closest?.('[data-cyber-terminal]')) return;
      if (isTerminalOpen && !isAnyModalOpen && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyQ') {
        e.preventDefault();
        closeTerminal();
        return;
      }

      // Global Command Palette shortcut: Ctrl+K / Cmd+K
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      if (e.key === 'Alt') {
        isAltHeldRef.current = true;
      }

      // Category speed dialing: Alt + number (1 to 9) or Alt + 0 for Uncategorized
      if (e.altKey) {
        let num: number | null = null;
        if (e.code.startsWith('Digit') && e.code.length === 6 && e.code[5] >= '0' && e.code[5] <= '9') {
          num = parseInt(e.code[5], 10);
        } else if (e.code.startsWith('Numpad') && e.code.length === 7 && e.code[6] >= '0' && e.code[6] <= '9') {
          num = parseInt(e.code[6], 10);
        } else if (e.key >= '0' && e.key <= '9') {
          num = parseInt(e.key, 10);
        }

        if (num !== null) {
          e.preventDefault();
          e.stopPropagation();
          altNumpadBlockedRef.current = true;
          searchInputRef.current?.blur();
          if (num === 0) {
            if (categoriesWithCount.some(c => c.id === UNCATEGORIZED_ID)) {
              setActiveCategory(UNCATEGORIZED_ID);
              setKeyboardNav(null);
            }
            return;
          }
          const index = num - 1;
          if (index < categoriesWithCount.length) {
            setActiveCategory(categoriesWithCount[index].id);
            setKeyboardNav(null);
          }
          return;
        }

        if (e.code.startsWith('Numpad')) {
          e.preventDefault();
          e.stopPropagation();
          altNumpadBlockedRef.current = true;
          searchInputRef.current?.blur();
          return;
        }
      }

      // With a modal open, Ctrl+F belongs to that surface (Settings
      // captures it for its own search); never pull focus behind it.
      if (e.code === 'KeyF' && (e.ctrlKey || e.metaKey) && !isAnyModalOpen) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !isAnyModalOpen) {
        if (e.code === 'Digit1' || e.code === 'Numpad1' || e.code === 'KeyG') {
          e.preventDefault();
          setViewMode('grid');
          return;
        }
        if (e.code === 'Digit2' || e.code === 'Numpad2' || e.code === 'KeyL') {
          e.preventDefault();
          setViewMode('list');
          return;
        }
      }

      // Title-bar menu, pin and the left rail use a single Alt modifier, the suite convention.
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const altKey = e.key.toLowerCase();
        if (altKey === 'm') {
          e.preventDefault();
          toggleMoreMenu(true);
          return;
        }
        if (altKey === 'p') {
          e.preventDefault();
          setIsAlwaysOnTop(prev => !prev);
          return;
        }
        if (altKey === 'b') {
          e.preventDefault();
          setLeftSidebarCollapsed(prev => !prev);
          return;
        }
      }

      // Top bar keyboard shortcuts (single modifier: Ctrl)
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
        const key = e.key.toLowerCase();

        // Ctrl+, -> Settings
        if (e.key === ',' || key === ',') {
          e.preventDefault();
          setIsSettingsOpen(prev => !prev);
          return;
        }

        // Ctrl+B -> Toggle right sidebar
        if (key === 'b') {
          e.preventDefault();
          setIsMoreMenuOpen(false);
          setRightSidebarCollapsed(prev => !prev);
          return;
        }

        // Ctrl+H -> System HUD
        if (key === 'h') {
          e.preventDefault();
          setIsSystemHUDOpen(prev => !prev);
          return;
        }

        // Ctrl+D -> Storage HUD
        if (key === 'd') {
          e.preventDefault();
          setIsStorageHUDOpen(prev => !prev);
          return;
        }

        // Ctrl+T -> Clock HUD
        if (key === 't') {
          e.preventDefault();
          setIsClockHUDOpen(prev => !prev);
          return;
        }

        // Ctrl+U opens the pending update.
        if (key === 'u' && updateNotice.pending) {
          e.preventDefault();
          openUpdateNotice();
          return;
        }
      }

      // F1 opens About / Help modal
      if (e.key === 'F1' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        setIsAboutOpen(prev => !prev);
        return;
      }

      // Hotkey para nuevo acceso: Ctrl + N (o Alt + +)
      if (((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N') && !e.altKey && !e.shiftKey) ||
          (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === '+' || e.code === 'NumpadAdd' || (e.code === 'Equal' && e.shiftKey)))) {
        if (!isAnyModalOpen) {
          e.preventDefault();
          setOpenedViaDrop(false);
          setEditForm(emptyEditForm());
          setIsResolvingIcon(false);
          setIsAddingApp(true);
          return;
        }
      }

      // Hotkey para nueva categoría: Ctrl + Shift + N
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && !isAnyModalOpen) {
        if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          setNewCategoryForm({ name: '', color: '#38bdf8' });
          setIsAddingCategory(true);
          return;
        }
      }

      // Confirmar modales activos con Enter
      if (e.key === 'Enter') {
        if (powerConfirmAction) {
          e.preventDefault();
          handleConfirmPowerAction();
          return;
        }
        if (backupToRestore) {
          e.preventDefault();
          const target = backupToRestore;
          setBackupToRestore(null);
          void handleConfirmRestoreBackup(target);
          return;
        }
        if (backupToDelete) {
          e.preventDefault();
          const target = backupToDelete;
          setBackupToDelete(null);
          void handleConfirmDeleteBackup(target);
          return;
        }
        if (confirmResetType) {
          e.preventDefault();
          if (confirmResetType === 'most-used') {
            handleResetMostUsed();
          } else {
            handleResetRecents();
          }
          setConfirmResetType(null);
          return;
        }
        if (categoryToDelete) {
          e.preventDefault();
          handleConfirmDeleteCategory(categoryToDelete);
          return;
        }
        if (editingCategory) {
          e.preventDefault();
          handleSaveCategory();
          return;
        }
        if (isAddingCategory) {
          e.preventDefault();
          handleCreateCategory();
          return;
        }
        if (isAddingApp || editingApp) {
          e.preventDefault();
          submitAppForm();
          return;
        }
      }

      if (isMoreMenuOpen && e.key === 'Escape') {
        e.preventDefault();
        setIsMoreMenuOpen(false);
        return;
      }

      if (contextMenu && e.key === 'Escape') {
        e.preventDefault();
        setContextMenu(null);
        return;
      }

      if (systemContextMenu && e.key === 'Escape') {
        e.preventDefault();
        setSystemContextMenu(null);
        return;
      }

      if (categoryContextMenu && e.key === 'Escape') {
        e.preventDefault();
        setCategoryContextMenu(null);
        return;
      }

      if (e.code === 'Escape') {
        if (isCyberBotPromptOpen) {
          setIsCyberBotPromptOpen(false);
          return;
        }
        if (isCommandPaletteOpen) {
          setIsCommandPaletteOpen(false);
          return;
        }
        if (appToDelete) {
          setAppToDelete(null);
        } else if (missingShortcut) {
          if (!isRelinkingShortcut) setMissingShortcut(null);
        } else if (powerConfirmAction) {
          setPowerConfirmAction(null);
        } else if (isPowerMenuOpen) {
          setIsPowerMenuOpen(false);
        } else if (browseDropdownOpen) {
          setBrowseDropdownOpen(false);
        } else if (backupToDelete) {
          setBackupToDelete(null);
        } else if (backupToRestore) {
          setBackupToRestore(null);
        } else if (isFactoryResetModalOpen) {
          setIsFactoryResetModalOpen(false);
          setFactoryResetIncludeApps(false);
        } else if (confirmResetType) {
          setConfirmResetType(null);
        } else if (categoryToDelete) {
          setCategoryToDelete(null);
        } else if (isAddingCategory) {
          setIsAddingCategory(false);
        } else if (editingCategory) {
          setEditingCategory(null);
        } else if (isRecordingAppShortcut) {
          setIsRecordingAppShortcut(false);
        } else if (keyboardNav) {
          e.preventDefault();
          setKeyboardNav(null);
          searchInputRef.current?.focus();
        } else if (isClockHUDOpen) {
          setIsClockHUDOpen(false);
        } else if (isSystemHUDOpen) {
          setIsSystemHUDOpen(false);
        } else if (isStorageHUDOpen) {
          setIsStorageHUDOpen(false);
        } else if (isSettingsOpen) {
          if (settingsSearchQuery) {
            setSettingsSearchQuery('');
            settingsSearchInputRef.current?.focus();
          } else setIsSettingsOpen(false);
        } else if (isAboutOpen) {
          setIsAboutOpen(false);
        } else if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
        } else if (editingApp) {
          setEditingApp(null);
        } else if (isAddingApp) {
          setIsAddingApp(false);
          setOpenedViaDrop(false);
        } else if (isTerminalOpen) {
          setIsTerminalOpen(false);
          setSearchQuery('');
        } else if (searchQuery) {
          setSearchQuery('');
        } else if (isElectron) {
          if (isAlwaysOnTop) {
            triggerPinFlash();
          } else {
            window.electronAPI!.windowHideToTray();
          }
        }
        return;
      }

      // Si el foco no está en un input/textarea:
      const activeEl = document.activeElement as HTMLElement | null;
      const isInputFocused = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
      if (activeEl?.closest('[data-cyberbot-control]')) return;

      if (!isInputFocused && !isAnyModalOpen) {
        if (handleCyberKeyboardNav(e)) {
          return;
        }

        if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === 'Backspace')) {
          searchInputRef.current?.focus();
        }
      }
    };

    const handleGlobalKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        isAltHeldRef.current = false;
        if (altNumpadTimerRef.current) clearTimeout(altNumpadTimerRef.current);
        altNumpadTimerRef.current = setTimeout(() => {
          altNumpadBlockedRef.current = false;
        }, 150);
      }
    };

    const resetAltState = () => {
      isAltHeldRef.current = false;
      altNumpadBlockedRef.current = false;
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('keyup', handleGlobalKeyUp);
    window.addEventListener('focus', resetAltState);
    window.addEventListener('blur', resetAltState);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('keyup', handleGlobalKeyUp);
      window.removeEventListener('focus', resetAltState);
      window.removeEventListener('blur', resetAltState);
      if (altNumpadTimerRef.current) clearTimeout(altNumpadTimerRef.current);
    };
  }, [
    isCommandPaletteOpen, isSettingsOpen, settingsSearchQuery, isStoreImporterOpen, isRecordingShortcut, isAboutOpen, isShortcutsOpen, editingApp, isAddingApp,
    editingCategory, isAddingCategory, newCategoryForm, categoryToDelete, appToDelete, confirmResetType, isFactoryResetModalOpen,
    searchQuery, categoriesWithCount, isRecordingAppShortcut, isSystemHUDOpen, isStorageHUDOpen,
    contextMenu, systemContextMenu, categoryContextMenu, keyboardNav, isAnyModalOpen, isTerminalOpen, handleCyberKeyboardNav,
    openShortcutsSheet,
    handleCreateCategory, handleSaveCategory, handleConfirmDeleteCategory, handleResetMostUsed, handleResetRecents,
    submitAppForm, openTerminal, closeTerminal, handleConfirmPowerAction, toggleMoreMenu, updateNotice.pending, openUpdateNotice,
    backupToDelete, backupToRestore, browseDropdownOpen, handleConfirmDeleteBackup, handleConfirmRestoreBackup,
    isAlwaysOnTop, isClockHUDOpen, isCyberBotPromptOpen, isMoreMenuOpen, isPowerMenuOpen, isRelinkingShortcut,
    missingShortcut, powerConfirmAction, triggerPinFlash,
  ]);

  const getBackgroundStyle = () => {
    if (bgType === 'image') {
      const activeBgImage = surfaceTheme === 'light' ? lightPresetImage(bgImage) : bgImage;
      return {
        backgroundImage: `url("${bgDataUrl || activeBgImage}")`,
        backgroundSize: 'cover', 
        backgroundPosition: 'center'
      };
    }
    const lightIndex = PRESET_GRADIENTS.indexOf(bgGradient);
    const gradient = surfaceTheme === 'light' && lightIndex >= 0 ? PRESET_GRADIENTS_LIGHT[lightIndex] : bgGradient;
    return { backgroundImage: gradient };
  };

  const getGlassStyle = (baseAlpha: number, isBlurry: boolean = false) => {
    // Adjust opacity based on 'glassIntensity' slider when an image is used,
    // or keep it more solid if a gradient is used to maintain contrast.
    const alpha = bgType === 'image' 
      ? Math.max(0.1, baseAlpha * (glassIntensity / 100)) 
      : baseAlpha * 1.5; // Make more solid without an image
    
    return {
      backgroundColor: `color-mix(in srgb, var(--cl-glass) ${(alpha * 100).toFixed(4)}%, transparent)`,
      transition: isPeeking ? 'none' : 'background-color 0.25s ease, backdrop-filter 0.25s ease',
      ...(isBlurry && bgType === 'image' ? { 
        backdropFilter: glassIntensity === 0 ? 'none' : `blur(${((glassIntensity / 100) * 24).toFixed(1)}px)`,
        WebkitBackdropFilter: glassIntensity === 0 ? 'none' : `blur(${((glassIntensity / 100) * 24).toFixed(1)}px)`
      } : {})
    };
  };

  const handleInputContextMenu = useCallback((_e: React.MouseEvent) => {
    // Handled globally by TextFieldContextMenu in document capture phase
  }, []);

  const [isDraggingFromOS, setIsDraggingFromOS] = useState(false);

  // --- Handlers para Drag & Drop desde Windows/OS ---
  const handleSystemDragOver = (e: React.DragEvent) => {
    const dragKind = document.body.getAttribute('data-cl-drag');
    if (dragKind) {
      // Reorden interno: solo zonas data-cl-drop del mismo tipo; fuera → cursor prohibido
      const zone = (e.target as HTMLElement | null)?.closest?.(`[data-cl-drop="${dragKind}"]`);
      e.preventDefault();
      e.dataTransfer.dropEffect = zone ? 'move' : 'none';
      if (!zone) {
        setFavDropTarget(null);
        setTaskbarDropTarget(null);
      }
      return;
    }
    e.preventDefault();
    if (e.dataTransfer.types?.includes('Files')) {
      setIsDraggingFromOS(true);
    }
  };

  const handleSystemDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Prevenir cerrar el overlay si entramos a un nodo hijo
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingFromOS(false);
  };


  useEffect(() => {
    const handleGlobalDragStart = () => {
      // Fallback genérico; los handlers tipan favorites/taskbar después
      if (!document.body.hasAttribute('data-cl-drag')) {
        document.body.setAttribute('data-cl-drag', 'internal');
      }
    };

    const handleGlobalDragEnd = () => {
      document.body.removeAttribute('data-cl-drag');
      setDraggedFavId(null);
      setFavDropTarget(null);
      setDraggedTaskbarId(null);
      setTaskbarDropTarget(null);
    };

    const handleInternalDragOver = (e: DragEvent) => {
      const dragKind = document.body.getAttribute('data-cl-drag');
      if (!dragKind || dragKind === 'internal') {
        if (dragKind) {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
        }
        return;
      }
      if (dragKind !== 'favorites' && dragKind !== 'taskbar') return;

      const zone = (e.target as HTMLElement | null)?.closest?.(`[data-cl-drop="${dragKind}"]`);
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = zone ? 'move' : 'none';
      if (!zone) {
        setFavDropTarget(null);
        setTaskbarDropTarget(null);
      }
    };

    window.addEventListener('dragstart', handleGlobalDragStart, true);
    window.addEventListener('dragend', handleGlobalDragEnd, true);
    window.addEventListener('dragover', handleInternalDragOver, true);

    return () => {
      window.removeEventListener('dragstart', handleGlobalDragStart, true);
      window.removeEventListener('dragend', handleGlobalDragEnd, true);
      window.removeEventListener('dragover', handleInternalDragOver, true);
    };
  }, []);

  // Latest-value ref: the drop listener registers once but must use the current
  // handler, which reads categories and language.
  const handleSystemDropRef = useRef<(e: React.DragEvent) => void>(() => {});

  useEffect(() => {
    if (!isElectron) return;

    const handleGlobalDragOver = (e: DragEvent) => {
      if (document.body.hasAttribute('data-cl-drag')) return;
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingFromOS(true);
      }
    };

    const handleGlobalDrop = (e: DragEvent) => {
      if (document.body.hasAttribute('data-cl-drag')) return;
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingFromOS(false);
        void handleSystemDropRef.current(e as any);
      }
    };

    // Usar 'capture' (true) para asegurarnos de que atrapamos el evento antes que nadie
    window.addEventListener('dragover', handleGlobalDragOver, true);
    window.addEventListener('drop', handleGlobalDrop, true);
    
    return () => {
      window.removeEventListener('dragover', handleGlobalDragOver, true);
      window.removeEventListener('drop', handleGlobalDrop, true);
    };
  }, []);

  const handleSystemDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFromOS(false);
    if (document.body.hasAttribute('data-cl-drag')) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      setIsEditingAppTarget(false);
      
      let filePath = '';
      if (isElectron && window.electronAPI?.getPathForFile) {
        try {
          filePath = window.electronAPI.getPathForFile(file);
        } catch (err) {
          filePath = (file as any).path;
        }
      } else {
        filePath = (file as any).path;
      }
      
      if (filePath && isElectron) {
        const defaultCat = getUncategorizedStorageName();
        setEditForm({
          name: dropShortcutName(null, file.name),
          path: filePath,
          iconPath: '',
          category: defaultCat,
          isAdmin: false,
          shortcut: '',
          pinToFavorites: false,
          pinToTaskbar: false
        });
        setOpenedViaDrop(true);
        setIsAddingApp(true);
        setIsResolvingIcon(true);
        try {
          const resolved = await window.electronAPI!.resolveFilePath(filePath);
          if (resolved) {
            console.log('[ICON] Resuelto:', resolved.name, '| iconSize:', resolved.iconPath?.length || 0, '| isDirectory:', resolved.isDirectory === true, '| debug:', JSON.stringify(resolved.debug));
            setEditForm({
              name: dropShortcutName(resolved, file.name),
              path: resolved.path,
              iconPath: resolved.iconPath || '',
              category: defaultCat,
              // A folder has no elevation target, and its path is the shortcut target itself.
              isAdmin: false,
              shortcut: '',
              pinToFavorites: false,
              pinToTaskbar: false
            });
          } else {
            console.error('La API de resolución devolvió null para:', filePath);
          }
        } finally {
          setIsResolvingIcon(false);
        }
      } else {
        // Fallback para navegador
        const fileName = file.name.replace(/\.[^/.]+$/, "");
        setEditForm({
          name: fileName,
          path: filePath || `C:\\Program Files\\${fileName}\\${file.name}`,
          iconPath: '',
          category: getUncategorizedStorageName(),
          isAdmin: false,
          shortcut: '',
          pinToFavorites: false,
          pinToTaskbar: false
        });
        setOpenedViaDrop(true);
        setIsAddingApp(true);
      }
    }
  };
  handleSystemDropRef.current = handleSystemDrop;

  return (
    <div 
      ref={rootRef}
      className="fixed inset-0 flex w-full h-full text-slate-300 font-sans overflow-hidden selection:bg-blue-500/30"
      style={{ backgroundColor: 'var(--color-surface-0)', ...getBackgroundStyle() }}
      onDragOver={handleSystemDragOver}
      onDragLeave={handleSystemDragLeave}
      onDrop={handleSystemDrop}
      onMouseDownCapture={(e) => {
        if (e.button !== 0) {
          deadSpotMouseDownRef.current = { x: e.clientX, y: e.clientY, isDeadSpot: false };
          return;
        }
        const target = e.target as HTMLElement | null;
        const isInteractive = !!target?.closest(
          'button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="menuitem"], [contenteditable], [data-no-hide], [data-app-card], [data-nav-app-index], [data-search-result-index], .cursor-pointer'
        );
        deadSpotMouseDownRef.current = {
          x: e.clientX,
          y: e.clientY,
          isDeadSpot: !isInteractive,
        };
      }}
      onClick={(e) => {
        if (!hideOnClickDeadSpot || !isElectron) return;
        if (suppressDeadSpotHideRef.current || isDraggingFavRef.current || isTaskbarDraggingRef.current) return;
        if (isAnyModalOpen || isAnyContextMenuOpen || (Date.now() - lastContextMenuDismissedRef.current < 300)) return;
        
        // If mousedown didn't start on a dead spot, this was an aborted click from an interactive element (e.g. dragging off an app card)
        if (!deadSpotMouseDownRef.current.isDeadSpot) return;

        // If the mouse moved between mousedown and mouseup (e.g. dragging a scrollbar or drag-selecting), don't hide
        const dragDist = Math.hypot(e.clientX - deadSpotMouseDownRef.current.x, e.clientY - deadSpotMouseDownRef.current.y);
        if (dragDist > 8) return;

        const target = e.target as HTMLElement;
        if (target.closest('button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="menuitem"], [contenteditable], [data-no-hide], [data-app-card], [data-nav-app-index], [data-search-result-index], .cursor-pointer')) return;
        if (isAlwaysOnTop) {
          triggerPinFlash();
          return;
        }
        window.electronAPI!.windowHideToTray();
      }}
    >
      {/* --- OVERLAYS FOR IMAGE BACKGROUND --- */}
      {bgType === 'image' && (
        <div 
          className={`absolute inset-0 pointer-events-none z-0 ${isPeeking ? 'transition-none' : 'transition-all duration-300'}`} 
          style={{ 
            backgroundColor: surfaceTheme === 'light'
              ? `rgba(238, 241, 246, ${bgOpacity / 100})`
              : `rgba(0, 0, 0, ${bgOpacity / 100})`,
            backdropFilter: glassIntensity === 0 ? 'none' : `blur(${((glassIntensity / 100) * 24).toFixed(1)}px)`,
            WebkitBackdropFilter: glassIntensity === 0 ? 'none' : `blur(${((glassIntensity / 100) * 24).toFixed(1)}px)`
          }}
        />
      )}

      {/* --- OS DRAG OVERLAY --- */}
      <AnimatePresence>
        {isDraggingFromOS && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-blue-900/40 backdrop-blur-sm border-4 border-blue-500 border-dashed rounded-xl m-4 flex flex-col items-center justify-center pointer-events-none"
          >
            <div className="bg-black/50 p-6 rounded-2xl flex flex-col items-center shadow-2xl backdrop-blur-md border border-white/10">
              <Upload className="w-16 h-16 text-blue-400 mb-4" />
              <h2 className="text-2xl font-cyber font-bold text-white tracking-widest drop-shadow-md">
                {t('drag_overlay_title')}
              </h2>
              <p className="text-slate-300 mt-2 text-sm text-center max-w-xs">
                {t('drag_overlay_desc')}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.12, ease: 'easeOut' }}
        data-cl-main-surface
        className="flex flex-col w-full h-full relative z-10"
      >
        <div 
          className="flex-1 min-h-0 flex overflow-hidden relative z-10"
          style={getGlassStyle(0.4)}
        >
            {/* --- LEFT SIDEBAR (Categories) --- */}
            <aside 
              ref={leftAsideRef}
              className={`flex flex-col min-w-0 border-r border-white/5 z-10 ${isLeftSidebarRailCollapsed ? 'shrink-0' : 'shrink'} ${!isDraggingLeft && 'transition-[width,background-color] duration-200'}`}
              style={{ ...getGlassStyle(0.8), width: isLeftSidebarRailCollapsed ? LEFT_SIDEBAR_RAIL_WIDTH : leftSidebarWidth }}
            >
        {!isLeftSidebarRailCollapsed ? (
          <div className="pt-3 pb-2 px-3 flex items-center justify-between min-w-0">
            <Tooltip label={withShortcut(t('tooltip_about'), 'F1')} placement="bottom">
              <button 
                type="button"
                aria-label={t('tooltip_about')}
                onClick={() => setIsAboutOpen(true)}
                className="group relative flex items-center gap-2.5 min-w-0 cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
              >
                <span className="relative flex-shrink-0">
                  <CyberLogo className="w-[26.6px] h-[26.6px] [filter:drop-shadow(0_0_5px_color-mix(in_srgb,var(--brand-bright)_30%,transparent))]" />
                  {updateNotice.pending && (
                    <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)] animate-pulse" />
                  )}
                </span>
                <BrandWordmark className="truncate leading-none" />
              </button>
            </Tooltip>
            <Tooltip label={withShortcut(t('tooltip_left_sidebar_collapse'), 'Alt+B')} placement="bottom">
              <button
                type="button"
                aria-label={t('tooltip_left_sidebar_collapse')}
                aria-keyshortcuts="Alt+B"
                onClick={() => setLeftSidebarCollapsed(true)}
                className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
              </button>
            </Tooltip>
          </div>
        ) : (
          <div className="pt-3 pb-1 flex flex-col items-center gap-1 shrink-0 px-1">
            <Tooltip label={withShortcut(t('tooltip_about'), 'F1')} placement="right">
              <button 
                type="button"
                aria-label={t('tooltip_about')}
                onClick={() => setIsAboutOpen(true)}
                className="group relative flex items-center justify-center w-7 h-7 cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
              >
                <CyberLogo className="w-[22.8px] h-[22.8px] [filter:drop-shadow(0_0_5px_color-mix(in_srgb,var(--brand-bright)_30%,transparent))]" />
                {updateNotice.pending && (
                  <span aria-hidden="true" className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)] animate-pulse" />
                )}
              </button>
            </Tooltip>
            <Tooltip label={withShortcut(t('tooltip_left_sidebar_expand'), 'Alt+B')} placement="right">
              <button
                type="button"
                aria-label={t('tooltip_left_sidebar_expand')}
                aria-keyshortcuts="Alt+B"
                onClick={() => setLeftSidebarCollapsed(false)}
                className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
              >
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
              </button>
            </Tooltip>
            <div className="w-5 h-px bg-white/10 my-0.5" />
          </div>
        )}

        {!isLeftSidebarRailCollapsed ? (
          <div className="px-3 pb-2 flex items-center justify-between">
            <span className="text-[11px] font-cyber font-semibold text-slate-400/80 tracking-wider">
              {t('title_categories')}
            </span>
            <Tooltip 
              label={
                <span className="flex items-center gap-1.5">
                  <span>{t('tooltip_add_category')}</span>
                  <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+Shift+N</kbd>
                </span>
              } 
              placement="bottom"
            >
              <button 
                onClick={() => {
                  setNewCategoryForm({ name: '', color: '#38bdf8' });
                  setIsAddingCategory(true);
                }}
                aria-label={`${t('tooltip_add_category')} (Ctrl+Shift+N)`}
                aria-keyshortcuts="Control+Shift+N"
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        ) : (
          <div className="pb-1.5 flex justify-center">
            <Tooltip 
              label={
                <span className="flex items-center gap-1.5">
                  <span>{t('tooltip_add_category')}</span>
                  <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+Shift+N</kbd>
                </span>
              } 
              placement="right"
            >
              <button 
                onClick={() => {
                  setNewCategoryForm({ name: '', color: '#38bdf8' });
                  setIsAddingCategory(true);
                }}
                aria-label={`${t('tooltip_add_category')} (Ctrl+Shift+N)`}
                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          </div>
        )}

        <div 
          ref={categoriesScrollRef}
          onScroll={updateCategoryScrollState}
          data-categories-scroll="true"
          className={`flex-1 overflow-y-auto ${
            isLeftSidebarRailCollapsed ? 'px-1 pt-1 pb-4 flex flex-col items-center gap-1.5' : 'px-4 pt-2 pb-5 space-y-0.5'
          } custom-scrollbar ${categoryMaskClass}`}
        >
          {categoriesWithCount.map((cat, index) => {
            const isAllCategory = cat.id === ALL_CATEGORY_ID;
            const isUncategorized = cat.id === UNCATEGORIZED_ID;
            const isCanEditOrDelete = !isAllCategory && !isUncategorized;
            const isCatContextActive = categoryContextMenu?.category?.id === cat.id;
            const isCatActive = activeCategory === cat.id;
            const hotkey = isUncategorized ? 'Alt+0' : (index < 9 ? `Alt+${index + 1}` : null);
            const displayName = getCatDisplayName(cat);

            if (isLeftSidebarRailCollapsed) {
              return (
                <Tooltip
                  key={cat.id}
                  placement="right"
                  label={
                    <div className="flex items-center gap-2 font-medium text-xs">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color, boxShadow: `0 0 6px ${cat.color}` }} />
                      <span>{displayName}</span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-cyan-200 tabular-nums font-mono font-semibold">
                        {cat.count}
                      </span>
                      {hotkey && (
                        <kbd className="px-1 py-0.5 text-[11px] font-mono bg-cyan-500/20 border border-cyan-400/40 rounded text-cyan-300 font-bold">
                          {hotkey}
                        </kbd>
                      )}
                    </div>
                  }
                >
                  <button
                    type="button"
                    aria-label={`${displayName} (${cat.count})`}
                    aria-current={isCatActive || undefined}
                    aria-keyshortcuts={hotkey || undefined}
                    onClick={() => setActiveCategory(cat.id)}
                    onContextMenu={(e) => {
                      if (isCanEditOrDelete) {
                        e.preventDefault();
                        e.stopPropagation();
                        setContextMenu(null);
                        setSystemContextMenu(null);
                        setCategoryContextMenu({
                          x: e.clientX,
                          y: e.clientY,
                          category: cat
                        });
                      }
                    }}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer group relative ${
                      isCatContextActive
                        ? 'bg-blue-500/35 border border-cyan-400/80 shadow-[0_0_12px_rgba(34,211,238,0.5)] ring-1 ring-cyan-400/70'
                        : isCatActive
                        ? 'bg-blue-500/25 border border-blue-400/40 shadow-[0_0_8px_rgba(59,130,246,0.35)]'
                        : 'border border-transparent hover:bg-white/10 hover:border-white/10'
                    }`}
                  >
                    {cat.id === 'all' ? (
                      <LayoutGrid className={`w-3.5 h-3.5 transition-colors ${isCatActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-white'}`} />
                    ) : (
                      <div 
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0 transition-transform duration-150 group-hover:scale-125"
                        style={{
                          backgroundColor: cat.color,
                          boxShadow: isCatActive || isCatContextActive ? `0 0 10px ${cat.color}` : `0 0 5px ${cat.color}60`
                        }}
                      />
                    )}
                    {isCatActive && (
                      <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-3 rounded-r-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]" />
                    )}
                  </button>
                </Tooltip>
              );
            }

            const buttonEl = (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                onContextMenu={(e) => {
                  if (isCanEditOrDelete) {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu(null);
                    setSystemContextMenu(null);
                    setCategoryContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      category: cat
                    });
                  }
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg transition-all duration-200 group border cursor-pointer ${
                  isCatContextActive
                    ? 'bg-blue-500/30 text-white border-cyan-400/70 shadow-[inset_2px_0_0_0_#22d3ee,0_0_12px_rgba(34,211,238,0.35)] ring-1 ring-cyan-400/60'
                    : isCatActive 
                      ? 'bg-blue-500/20 text-white border-blue-500/20 shadow-[inset_2px_0_0_0_#3b82f6]' 
                      : 'border-transparent hover:bg-white/5 hover:text-white hover:border-white/5 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-3.5 flex items-center justify-center flex-shrink-0">
                    {isAllCategory ? (
                      <LayoutGrid className={`w-3.5 h-3.5 transition-colors ${isCatActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-white'}`} />
                    ) : (
                      <div 
                        className="w-2 h-2 rounded-full transition-shadow" 
                        style={{ 
                          backgroundColor: cat.color,
                          boxShadow: isCatContextActive ? `0 0 12px ${cat.color}` : `0 0 8px ${cat.color}`
                        }} 
                      />
                    )}
                  </div>
                  <span className={`${isAllCategory ? 'text-[15px]' : 'text-sm'} truncate transition-colors ${
                    isCatContextActive
                      ? 'font-semibold text-white drop-shadow-md'
                      : isAllCategory
                        ? 'font-semibold tracking-wide drop-shadow-sm'
                      : isUncategorized
                        ? 'italic text-slate-400 font-normal tracking-wide'
                        : 'font-medium drop-shadow-sm'
                  }`}>
                    {displayName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {isCanEditOrDelete && (
                    <Tooltip label={t('tooltip_edit_category')} placement="top">
                      <Pencil className={`w-3 h-3 ${isCatContextActive ? 'opacity-100 text-blue-400' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 text-slate-500 hover:text-blue-400'} transition-all cursor-pointer`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditCategoryForm({ name: cat.name, color: cat.color });
                          setEditingCategory(cat);
                        }}
                      />
                    </Tooltip>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded-md border tabular-nums font-medium transition-colors ${
                    isCatContextActive
                      ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                      : isCatActive
                        ? 'bg-blue-500/[0.08] border-blue-500/25 text-blue-300'
                        : 'bg-white/[0.03] border-white/10 text-slate-500 group-hover:border-white/15 group-hover:text-slate-400'
                  }`}>
                    {cat.count}
                  </span>
                </div>
              </button>
            );

            if (hotkey) {
              return (
                <Tooltip
                  key={cat.id}
                  placement="right"
                  label={
                    <div className="flex items-center gap-2 font-medium text-xs">
                      <span>{displayName}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono bg-cyan-500/20 border border-cyan-400/40 rounded text-cyan-300 font-bold tracking-wide">
                        {hotkey}
                      </kbd>
                    </div>
                  }
                >
                  {buttonEl}
                </Tooltip>
              );
            }

            return buttonEl;
          })}
        </div>

        {!isLeftSidebarRailCollapsed && (
          <div className="px-6 pt-4 pb-6">
            <Tooltip label={sidebarStatsCollapsed ? t('tooltip_sidebar_stats_expand') : t('tooltip_sidebar_stats_collapse')} placement="right">
              <button
                type="button"
                aria-label={sidebarStatsCollapsed ? t('tooltip_sidebar_stats_expand') : t('tooltip_sidebar_stats_collapse')}
                aria-expanded={!sidebarStatsCollapsed}
                onClick={() => {
                  const next = !sidebarStatsCollapsed;
                  setSidebarStatsCollapsed(next);
                  localStorage.setItem('sidebarStatsCollapsed', next.toString());
                }}
                className="flex items-center justify-center gap-2 w-full opacity-30 hover:opacity-60 transition-opacity cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 group"
              >
                <div className="h-px bg-gradient-to-r from-transparent via-slate-400 to-transparent flex-1" />
                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-300 ${sidebarStatsCollapsed ? 'rotate-180' : 'rotate-0'}`} />
                <div className="h-px bg-gradient-to-r from-transparent via-slate-400 to-transparent flex-1" />
              </button>
            </Tooltip>

            <AnimatePresence initial={false}>
              {!sidebarStatsCollapsed && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="space-y-4 pt-4">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400/80 shrink-0 shadow-[0_0_4px_rgba(148,163,184,0.3)]" />
                        {t('title_apps')}
                      </div>
                      <Tooltip label={t('tooltip_sidebar_apps')} placement="right">
                        <span className="text-cyan-400/90 font-digits font-bold tracking-wider tabular-nums bg-cyan-500/[0.07] px-2 py-0.5 rounded-md border border-cyan-500/20 cursor-default">
                          {apps.length}
                        </span>
                      </Tooltip>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400/80 shrink-0 shadow-[0_0_4px_rgba(148,163,184,0.3)]" />
                        {t('title_categories')}
                      </div>
                      <Tooltip label={t('tooltip_sidebar_categories')} placement="right">
                        <span className="text-cyan-400/90 font-digits font-bold tracking-wider tabular-nums bg-cyan-500/[0.07] px-2 py-0.5 rounded-md border border-cyan-500/20 cursor-default">
                          {Math.max(0, categoriesWithCount.filter(c => c.id !== ALL_CATEGORY_ID).length)}
                        </span>
                      </Tooltip>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400/80 shrink-0 shadow-[0_0_4px_rgba(148,163,184,0.3)]" />
                        {t('title_launches')}
                      </div>
                      <Tooltip label={t('tooltip_sidebar_launches')} placement="right">
                        <span className="text-cyan-400/90 font-digits font-bold tracking-wider tabular-nums bg-cyan-500/[0.07] px-2 py-0.5 rounded-md border border-cyan-500/20 cursor-default">
                          {apps.reduce((acc, app) => acc + (app.usage || 0), 0)}
                        </span>
                      </Tooltip>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </aside>

      {/* Resize Handle Left */}
      {!isLeftSidebarRailCollapsed && (
        <div 
          data-no-hide
          className="launcher-column-divider z-30"
          data-dragging={isDraggingLeft}
          style={getGlassStyle(0.6)}
          onMouseDown={startResizingLeft}
        />
      )}

      {/* --- CENTER MAIN CONTENT --- */}
      <main 
        className="launcher-main flex flex-col min-w-0 relative z-10"
        style={getGlassStyle(0.4)}
      >
        {/* Decorative background element (only visible if not using image) */}
        {bgType !== 'image' && (
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none" />
        )}

        {/* Top Bar */}
        <header ref={launcherHeaderRef} className="launcher-header min-h-16 flex flex-wrap content-center items-center py-2 shrink-0 relative z-30 border-b border-transparent gap-2 sm:gap-2.5 min-w-0">
          <div 
            className="launcher-header-search relative group"
            onMouseEnter={() => {
              if (isHoveringRightActionsRef.current) return;
              if (searchHoverTimeoutRef.current) clearTimeout(searchHoverTimeoutRef.current);
              searchHoverTimeoutRef.current = setTimeout(() => {
                if (!isHoveringRightActionsRef.current) {
                  triggerShowGuide();
                }
              }, 500);
            }}
            onMouseLeave={() => {
              if (searchHoverTimeoutRef.current) clearTimeout(searchHoverTimeoutRef.current);
              setShowSearchGuide(false);
              if (searchGuideTimeoutRef.current) clearTimeout(searchGuideTimeoutRef.current);
            }}
          >
            {/* Sleek holographic tooltip showing full instruction guide */}
            <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-surface-3/95 border border-cyan-500/30 px-3.5 py-2 rounded-xl text-left z-50 w-max max-w-[360px] transition-all duration-300 ease-out shadow-[0_0_20px_rgba(34,211,238,0.2)] pointer-events-none ${
              showSearchGuide 
                ? 'opacity-100 scale-100 translate-y-0' 
                : 'opacity-0 scale-95 -translate-y-1'
            }`}>
              {/* Tech grid bg overlay inside tooltip */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,18,18,0)_95%,rgba(34,211,238,0.03)_95%),linear-gradient(90deg,rgba(18,18,18,0)_95%,rgba(34,211,238,0.03)_95%)] bg-[size:10px_10px] pointer-events-none rounded-xl" />
              <div className="relative z-10 flex flex-col gap-1 text-[13px] font-sans leading-normal">
                <span className="font-semibold text-slate-100">
                  {t(searchScope === 'system' ? 'search_guide_system' : 'search_guide_launcher')}
                </span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span>{t('search_guide_press')}</span>
                  <kbd className="tooltip-shortcut">Tab</kbd>
                  <span>{t(searchScope === 'system' ? 'search_guide_switch_to_launcher' : 'search_guide_switch_to_system')}</span>
                </span>
              </div>
              {/* Sleek triangle pointing up */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-2 h-2 border-l border-t border-cyan-500/30 bg-[#070b13] rotate-45 -mb-1" />
            </div>

            <div
              className={`relative flex flex-wrap items-center w-full bg-black/20 backdrop-blur-md rounded-xl shadow-inner border transition-all ${
                searchScope === 'system'
                  ? 'border-emerald-500/30 focus-within:border-emerald-500/50 focus-within:shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                  : 'border-white/10 focus-within:border-cyan-500/50 focus-within:shadow-[0_0_15px_rgba(34,211,238,0.15)]'
              }`}
            >
              <div className="launcher-search-icon pl-4 pr-2.5 flex items-center pointer-events-none shrink-0">
                {searchScope === 'system' ? (
                  <Search className="w-4 h-4 text-emerald-400/85 animate-caret-breathe transition-colors shrink-0" />
                ) : (
                  <Search className="w-4 h-4 text-slate-400 group-focus-within:text-cyan-400 transition-colors drop-shadow-sm shrink-0" />
                )}
              </div>

              <div className="launcher-search-field relative flex-1">
                <input 
                  ref={searchInputRef}
                  type="text" 
                  placeholder={t('search_placeholder')}
                  aria-label={t(searchScope === 'system' ? 'search_guide_system' : 'search_guide_launcher')}
                  value={searchQuery}
              onFocus={() => {
                setKeyboardNav(null);
                if (isTerminalOpen) setIsTerminalOpen(false);
              }}
              onBlur={() => {
                setShowSearchGuide(false);
                if (searchHoverTimeoutRef.current) clearTimeout(searchHoverTimeoutRef.current);
                if (searchGuideTimeoutRef.current) clearTimeout(searchGuideTimeoutRef.current);
              }}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setKeyboardNav(null);
                if (val.length > 0) {
                  setShowSearchGuide(false);
                  if (searchHoverTimeoutRef.current) clearTimeout(searchHoverTimeoutRef.current);
                  if (searchGuideTimeoutRef.current) clearTimeout(searchGuideTimeoutRef.current);
                }
              }}
              onKeyDown={async (e) => {
                // Command Palette: Ctrl + K
                if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsCommandPaletteOpen(prev => !prev);
                  return;
                }

                // Hotkey para nuevo acceso: Ctrl + N (o Alt + +)
                if (((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N') && !e.altKey && !e.shiftKey) ||
                    (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === '+' || e.code === 'NumpadAdd' || (e.code === 'Equal' && e.shiftKey)))) {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpenedViaDrop(false);
                  setEditForm(emptyEditForm(getUncategorizedStorageName()));
                  setIsResolvingIcon(false);
                  setIsAddingApp(true);
                  return;
                }

                // Hotkey para nueva categoría: Ctrl + Shift + N
                if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.key === 'n' || e.key === 'N')) {
                  e.preventDefault();
                  e.stopPropagation();
                  setNewCategoryForm({ name: '', color: '#38bdf8' });
                  setIsAddingCategory(true);
                  return;
                }

                if (e.altKey) {
                  let num: number | null = null;
                  if (e.code.startsWith('Digit') && e.code.length === 6 && e.code[5] >= '0' && e.code[5] <= '9') {
                    num = parseInt(e.code[5], 10);
                  } else if (e.code.startsWith('Numpad') && e.code.length === 7 && e.code[6] >= '0' && e.code[6] <= '9') {
                    num = parseInt(e.code[6], 10);
                  } else if (e.key >= '0' && e.key <= '9') {
                    num = parseInt(e.key, 10);
                  }

                  if (num !== null) {
                    e.preventDefault();
                    e.stopPropagation();
                    altNumpadBlockedRef.current = true;
                    searchInputRef.current?.blur();
                    if (num === 0) {
                      if (categoriesWithCount.some(c => c.id === UNCATEGORIZED_ID)) {
                        setActiveCategory(UNCATEGORIZED_ID);
                        setKeyboardNav(null);
                      }
                      return;
                    }
                    const index = num - 1;
                    if (index < categoriesWithCount.length) {
                      setActiveCategory(categoriesWithCount[index].id);
                      setKeyboardNav(null);
                    }
                    return;
                  }

                  if (e.code.startsWith('Numpad')) {
                    e.preventDefault();
                    e.stopPropagation();
                    altNumpadBlockedRef.current = true;
                    searchInputRef.current?.blur();
                    return;
                  }
                }

                if (e.key === 'Tab' && !isAnyModalOpen) { // modal open: trap owns Tab (KB-001)
                  e.preventDefault();
                  setSearchScope(prev => prev === 'cyber' ? 'system' : 'cyber');
                  return;
                }

                if (contextMenu) {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setContextMenu(null);
                    return;
                  }
                }

                // Menú contextual del resultado: capturar teclado aquí (el foco sigue en el input)
                if (systemContextMenu) {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setSystemContextMenu(null);
                    return;
                  }
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSystemContextMenuIndex(prev => {
                      const next = (prev + 1) % SYSTEM_MENU_ACTION_COUNT;
                      systemContextMenuIndexRef.current = next;
                      return next;
                    });
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSystemContextMenuIndex(prev => {
                      const next = (prev - 1 + SYSTEM_MENU_ACTION_COUNT) % SYSTEM_MENU_ACTION_COUNT;
                      systemContextMenuIndexRef.current = next;
                      return next;
                    });
                    return;
                  }
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const btn = document.querySelector(`[data-system-menu-index="${systemContextMenuIndexRef.current}"]`) as HTMLButtonElement | null;
                    btn?.click();
                    return;
                  }
                  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    setSystemContextMenu(null);
                    return;
                  }
                  if (e.ctrlKey || e.metaKey) {
                    // permitir Ctrl+←/→ filtro cerrando el menú
                    setSystemContextMenu(null);
                  } else {
                    // Cualquier otra tecla con menú abierto: no navegar resultados por debajo
                    return;
                  }
                }

                const inSystemResults =
                  searchScope === 'system' &&
                  searchQuery.trim() !== '' &&
                  displayedResults.length > 0;

                if (inSystemResults) {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSystemSearchSelectedIndex(prev => Math.min(prev + 1, displayedResults.length - 1));
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSystemSearchSelectedIndex(prev => Math.max(prev - 1, 0));
                    return;
                  }
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    if (e.ctrlKey || e.metaKey) {
                      e.preventDefault();
                      const idx = SEARCH_TYPE_FILTERS.indexOf(searchTypeFilter);
                      const next = e.key === 'ArrowRight'
                        ? SEARCH_TYPE_FILTERS[(idx + 1) % SEARCH_TYPE_FILTERS.length]
                        : SEARCH_TYPE_FILTERS[(idx - 1 + SEARCH_TYPE_FILTERS.length) % SEARCH_TYPE_FILTERS.length];
                      setSearchTypeFilter(next);
                      return;
                    }
                    e.preventDefault();
                    const item = displayedResults[systemSearchSelectedIndex];
                    if (item) {
                      const el = document.querySelector(`[data-search-result-index="${systemSearchSelectedIndex}"]`);
                      const rect = el?.getBoundingClientRect();
                      setSystemContextMenuIndex(0);
                      systemContextMenuIndexRef.current = 0;
                      setSystemContextMenu({
                        x: rect ? Math.min(rect.right - 12, window.innerWidth - 240) : 240,
                        y: rect ? Math.min(rect.top + 8, window.innerHeight - 250) : 200,
                        item
                      });
                    }
                    return;
                  }
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const item = displayedResults[systemSearchSelectedIndex];
                    if (item) {
                      void handleLaunchExternalItem(item);
                    }
                    return;
                  }
                }

                if (handleCyberKeyboardNav(e)) {
                  e.preventDefault();
                  e.stopPropagation();
                  (e as any).nativeEvent?.stopImmediatePropagation?.();
                  return;
                }

              }}
                  className={`w-full min-w-0 bg-transparent text-white py-3 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 block ${
                    searchScope === 'system' ? 'caret-emerald-400/80' : 'caret-cyan-400/80'
                  } placeholder:text-slate-500`}
                />
              </div>

              {/* Unified Inline Right Actions Container */}
              <div 
                className="launcher-search-actions ml-auto pl-2 pr-3 flex items-center gap-2 z-20 select-none shrink-0"
                onMouseEnter={() => {
                  isHoveringRightActionsRef.current = true;
                  setShowSearchGuide(false);
                  if (searchHoverTimeoutRef.current) clearTimeout(searchHoverTimeoutRef.current);
                  if (searchGuideTimeoutRef.current) clearTimeout(searchGuideTimeoutRef.current);
                }}
                onMouseLeave={() => {
                  isHoveringRightActionsRef.current = false;
                }}
              >
                {searchQuery && (
                  <Tooltip label={t('clear_search')} placement="bottom">
                    <button
                      type="button"
                      aria-label={t('clear_search')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="flex items-center justify-center text-slate-400 hover:text-red-400 hover:scale-110 active:scale-95 transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                )}

                <Tooltip label={withShortcut(t('tooltip_search_scope_toggle'), 'Tab')} placement="bottom">
                  <button
                    type="button"
                    aria-pressed={searchScope === 'system'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchScope(prev => prev === 'cyber' ? 'system' : 'cyber');
                      if (isTerminalOpen) closeTerminal();
                    }}
                    className="flex items-center focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
                  >
                    <span className={`launcher-search-scope text-[11px] font-cyber font-bold px-2 py-0.5 rounded border transition-all duration-300 ${
                      searchScope === 'system'
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.2)] animate-pulse'
                        : 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20 hover:border-cyan-500/40 hover:bg-cyan-500/20'
                    }`}>
                      {searchScope === 'system' ? t('scope_system') : t('scope_launcher')}
                    </span>
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>
          
          <div className="launcher-header-tools flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 ml-auto max-w-full shrink-0">
            <SystemMonitor t={t} onClick={toggleSystemHUD} />
            <DiskMonitor t={t} onClick={toggleStorageHUD} />
            {showHeaderClock && (
              <div className="flex items-center border-l border-white/10 pl-2">
                <HeaderClock
                  locale={intlLocale}
                  onClick={() => setIsClockHUDOpen(prev => !prev)}
                  title={withShortcut(t('hud_clock'), 'Ctrl+T')}
                  ariaLabel={t('hud_clock')}
                  activeTasksCount={scheduledTasks.length}
                />
              </div>
            )}
          </div>
        </header>

        <div 
          ref={scrollContainerRef} 
          data-cyberbot-obstacle={isTerminalOpen ? 'bounds' : undefined}
          className={`flex-1 ${isTerminalOpen ? 'px-4 pb-4' : 'launcher-content pb-8'} custom-scrollbar relative z-10 flex flex-col min-h-0 ${
            (searchScope === 'system' && searchQuery.trim() !== '') || isTerminalOpen
              ? 'overflow-hidden' 
              : 'overflow-y-auto'
          }`}
        >
          {isTerminalOpen ? (
            <CyberTerminal shell={consoleShell} cwd={consoleCwd}
              onShellChange={next => { setConsoleShell(next); localStorage.setItem('cyber_console_shell', next); }}
              onCwdChange={setConsoleCwd}
              onClose={closeTerminal}
              t={t} />
          ) : (searchScope === 'system' && searchQuery.trim() !== '') ? (
            <div className="flex-1 flex flex-col pt-4 select-none min-h-0 overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span className="text-xs font-cyber font-bold text-emerald-400 tracking-wider">{t('search_results_title')}</span>
                </div>
                <div className="text-[11px] text-slate-400 font-cyber">
                  {isSearchingSystem
                    ? t('search_results_searching')
                    : t('search_results_matches', { count: displayedResults.length.toString() })}
                </div>
              </div>

              {/* Controles de Ordenamiento y Filtrado */}
              <div className="flex items-center justify-between gap-2 mb-2 bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-2 shrink-0">
                {/* Grupo de Filtro por Tipo */}
                <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/5 flex-wrap">
                  <button
                    type="button"
                    aria-pressed={searchTypeFilter === 'all'}
                    onClick={() => setSearchTypeFilter('all')}
                    className={`px-2.5 py-1 text-[11px] font-cyber font-bold tracking-wider rounded-md transition-all duration-300 cursor-pointer ${
                      searchTypeFilter === 'all'
                        ? 'bg-emerald-500/20 text-emerald-400 animate-[cyber-pulse-border_2s_ease-in-out_infinite] border'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {t('search_filter_mixed')} <span className={searchTypeFilter === 'all' ? 'text-emerald-400/60' : 'text-slate-500'}>({searchTypeCounts.all})</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={searchTypeFilter === 'apps'}
                    onClick={() => setSearchTypeFilter('apps')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-cyber font-bold tracking-wider rounded-md transition-all duration-300 cursor-pointer ${
                      searchTypeFilter === 'apps'
                        ? 'bg-emerald-500/20 text-emerald-400 animate-[cyber-pulse-border_2s_ease-in-out_infinite] border'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5 text-violet-400/85" />
                    {t('search_filter_apps')} <span className={searchTypeFilter === 'apps' ? 'text-emerald-400/60' : 'text-slate-500'}>({searchTypeCounts.apps})</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={searchTypeFilter === 'folders'}
                    onClick={() => setSearchTypeFilter('folders')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-cyber font-bold tracking-wider rounded-md transition-all duration-300 cursor-pointer ${
                      searchTypeFilter === 'folders'
                        ? 'bg-emerald-500/20 text-emerald-400 animate-[cyber-pulse-border_2s_ease-in-out_infinite] border'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Folder className="w-3.5 h-3.5 text-amber-400/80" />
                    {t('search_filter_folders')} <span className={searchTypeFilter === 'folders' ? 'text-emerald-400/60' : 'text-slate-500'}>({searchTypeCounts.folders})</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={searchTypeFilter === 'files'}
                    onClick={() => setSearchTypeFilter('files')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-cyber font-bold tracking-wider rounded-md transition-all duration-300 cursor-pointer ${
                      searchTypeFilter === 'files'
                        ? 'bg-emerald-500/20 text-emerald-400 animate-[cyber-pulse-border_2s_ease-in-out_infinite] border'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <File className="w-3.5 h-3.5 text-cyan-400/85" />
                    {t('search_filter_files')} <span className={searchTypeFilter === 'files' ? 'text-emerald-400/60' : 'text-slate-500'}>({searchTypeCounts.files})</span>
                  </button>
                </div>

                {/* Preloader & Botón de Ordenamiento Unificado (igual al panel principal) */}
                <div className="flex items-center gap-2 shrink-0">
                  {isSearchingSystem && (
                    <div className="flex items-center gap-1.5 text-emerald-400/90 px-1" aria-live="polite">
                      <div className="w-3.5 h-3.5 border-2 border-emerald-500/25 border-t-emerald-400 rounded-full animate-spin shrink-0" />
                      <span className="text-[11px] font-cyber tracking-wider whitespace-nowrap animate-pulse hidden sm:inline">
                        {t('search_results_searching')}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center bg-black/40 p-1 rounded-lg border border-white/5">
                    <Tooltip 
                      label={searchSortOrder === 'asc' ? t('tooltip_sort_order_asc') : t('tooltip_sort_order_desc')} 
                      placement="bottom"
                    >
                      <button 
                        onClick={() => setSearchSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                        aria-label={searchSortOrder === 'asc' ? t('tooltip_sort_order_asc') : t('tooltip_sort_order_desc')}
                        className="p-1.5 rounded-md text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                      >
                        {searchSortOrder === 'asc' ? (
                          <ArrowDownAZ className="w-4 h-4" />
                        ) : (
                          <ArrowUpZA className="w-4 h-4" />
                        )}
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>
              <div className="text-[11px] font-sans text-slate-400 mb-3 px-1 shrink-0 tracking-normal">
                {t('search_nav_hint')}
              </div>

              {isSearchingSystem && displayedResults.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-500 space-y-3">
                  <div className="w-8 h-8 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                  <span className="text-xs font-cyber animate-pulse">{t('search_indexing')}</span>
                </div>
              ) : displayedResults.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-500 space-y-2">
                  <Search className="w-8 h-8 text-slate-600 border border-dashed border-slate-700 p-1.5 rounded-lg" />
                  <span className="text-xs font-cyber">{t('search_results_empty')}</span>
                  <span className="text-[11px] font-sans text-slate-500">{t('search_results_empty_hint')}</span>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2.5">
                  {displayedResults.map((item, index) => {
                    const isSelected = index === systemSearchSelectedIndex;
                    const isContextActive = systemContextMenu?.item?.path === item.path;
                    const isHighlighted = isSelected || isContextActive;
                    const displayName = item.name.replace(/\.lnk$/i, '');
                    const isExecutable = item.type === 'app' || /\.(exe|bat|cmd|ps1|msi|lnk)$/i.test(item.name);
                    return (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.15, delay: Math.min(index * 0.02, 0.2) }}
                      key={`${item.path}-${index}`}
                      data-search-result-index={index}
                      onClick={() => {
                        void handleLaunchExternalItem(item);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setContextMenu(null);
                        setCategoryContextMenu(null);
                        setSystemSearchSelectedIndex(index);
                        setSystemContextMenuIndex(0);
                        systemContextMenuIndexRef.current = 0;
                        setSystemContextMenu({
                          x: e.clientX,
                          y: e.clientY,
                          item
                        });
                      }}
                      onMouseEnter={() => {
                        if (!systemContextMenu) {
                          setSystemSearchSelectedIndex(index);
                        }
                      }}
                      className={`group flex items-center justify-between p-3 rounded-xl border transition-colors duration-150 cursor-pointer shadow-lg relative overflow-hidden ${
                        isHighlighted
                          ? 'bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.15)] ring-1 ring-emerald-400/40'
                          : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-emerald-500/30'
                      }`}
                    >
                      {/* Left: icon + name & path */}
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className={`w-10 h-10 rounded-lg bg-black/30 flex items-center justify-center border transition-all duration-300 relative shrink-0 ${
                          isHighlighted ? 'border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]' : 'border-white/10 group-hover:border-emerald-500/30'
                        }`}>
                          {item.icon ? (
                            <img src={item.icon} alt={displayName} className="w-7 h-7 object-contain" />
                          ) : item.type === 'folder' ? (
                            <Folder className="w-5 h-5 text-amber-400/80 group-hover:text-amber-400 group-hover:scale-105 transition-all duration-300" />
                          ) : item.type === 'app' ? (
                            <Package className="w-5 h-5 text-violet-400/80 group-hover:text-violet-400 group-hover:scale-105 transition-all duration-300" />
                          ) : (
                            <File className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 group-hover:scale-105 transition-all duration-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <div className={`text-sm font-semibold truncate transition-colors duration-150 ${
                            isHighlighted ? 'text-emerald-300' : 'text-slate-200 group-hover:text-emerald-400'
                          }`}>
                            {displayName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate select-all group-hover:text-slate-300 transition-all duration-300">
                            {item.path}
                          </div>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className={`flex items-center gap-2 shrink-0 transition-opacity duration-300 ${
                        isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100'
                      }`}>
                        {isExecutable && (
                          <Tooltip label={t('app_admin_title')} placement="top">
                            <button
                              type="button"
                              aria-label={t('app_admin_title')}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleLaunchExternalItem(item, true);
                              }}
                              className="p-1.5 rounded-lg border border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 hover:border-red-500/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 transition-all duration-300 cursor-pointer"
                            >
                              <Shield className="w-3.5 h-3.5" />
                            </button>
                          </Tooltip>
                        )}
                        <Tooltip label={item.type === 'folder' ? t('search_action_open_folder') : t('search_action_open_location')} placement="top">
                          <button
                            type="button"
                            aria-label={item.type === 'folder' ? t('search_action_open_folder') : t('search_action_open_location')}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isElectron) {
                                if (item.type === 'folder' && window.electronAPI?.openPath) {
                                  window.electronAPI.openPath(item.path);
                                } else {
                                  window.electronAPI!.openFileLocation(item.path);
                                }
                              }
                            }}
                            className="p-1.5 rounded-lg border border-cyan-500/20 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 transition-all duration-300 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </Tooltip>
                        <Tooltip label={t('search_action_add_launcher')} placement="top">
                          <button
                            type="button"
                            aria-label={t('search_action_add_launcher')}
                            onClick={(e) => {
                              e.stopPropagation();
                              const newApp = {
                                id: Date.now(),
                                name: item.name.replace(/\.[^/.]+$/, ""),
                                path: item.path,
                                icon: item.icon || '',
                                category: 'all',
                                shortcut: '',
                                isAdmin: false,
                                isFavorite: false,
                              };
                              setApps(prev => [...prev, newApp]);
                              setSearchQuery('');
                              setSearchScope('cyber');
                            }}
                            className="p-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 transition-all duration-300 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </Tooltip>
                      </div>
                    </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Favorites Section */}
          {!searchQuery && activeCategory === 'all' && favorites.length > 0 && (
            <section className={`${isFavoritesCollapsed ? 'mb-5' : 'mb-10'} pt-4`}>
              <div className={isFavoritesCollapsed ? 'mb-0' : 'mb-4'}>
                <Tooltip label={isFavoritesCollapsed ? t('favorites_expand') : t('favorites_collapse')} placement="right">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFavoritesCollapsed(prev => {
                        const next = !prev;
                        if (next && keyboardNav?.section === 'favorites') {
                          setKeyboardNav(null);
                        }
                        return next;
                      });
                    }}
                    aria-expanded={!isFavoritesCollapsed}
                    className="group/favhdr inline-flex items-center gap-2 text-[11px] font-cyber font-bold text-slate-400 hover:text-slate-200 tracking-widest drop-shadow-sm cursor-pointer transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus-visible:text-cyan-300"
                  >
                    <Star className="w-4 h-4 fill-slate-400 group-hover/favhdr:fill-slate-200 transition-colors" />
                    <span>{t('title_favorites')}</span>
                    {isFavoritesCollapsed && (
                      <span className="text-[11px] font-mono text-slate-400 bg-white/[0.04] border border-white/10 px-1.5 py-0.5 rounded-full leading-none">
                        {favorites.length}
                      </span>
                    )}
                    {isFavoritesCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover/favhdr:text-slate-200 transition-colors" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500 opacity-0 group-hover/favhdr:opacity-90 group-focus-visible/favhdr:opacity-90 transition-opacity" />
                    )}
                  </button>
                </Tooltip>
              </div>
              {!isFavoritesCollapsed && (
              <div
                ref={favContainerRef}
                className="relative flex flex-wrap gap-3 rounded-2xl p-2 -m-2"
                data-cl-drop="favorites"
              >
                {favorites.map((app, favIdx) => {
                  const isFavSelected = keyboardNav?.section === 'favorites' && keyboardNav.index === favIdx;
                  const isFavContextActive = contextMenu?.app?.id === app.id;
                  const isFavActive = isFavSelected || isFavContextActive;
                  const isBeingDragged = draggedFavId === app.id;
                  const isFavLaunching = launchingAppIds.has(app.id);
                  return (
                    <motion.div
                      key={`fav-${app.id}`}
                      layout
                      drag={!isFavLaunching}
                      dragSnapToOrigin
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileDrag={{
                        scale: 1.16,
                        zIndex: 60,
                        cursor: 'grabbing',
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 450,
                        damping: 32,
                      }}
                      onPointerDown={() => {
                        window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));
                      }}
                      onDragStart={() => {
                        suppressDeadSpotHideRef.current = true;
                        handleFavDragStart(app.id);
                      }}
                      onDrag={(_e, info) => {
                        handleFavLiveDrag(app.id, info.point.x, info.point.y);
                      }}
                      onDragEnd={() => {
                        setDraggedFavId(null);
                        slotRectsRef.current = [];
                        setTimeout(() => {
                          isDraggingFavRef.current = false;
                          suppressDeadSpotHideRef.current = false;
                        }, 350);
                      }}
                      data-no-hide
                      data-fav-id={app.id}
                      className="relative touch-none flex-shrink-0"
                    >
                      <Tooltip
                        placement="bottom"
                        delay={0}
                        label={
                          <span className="flex flex-col items-center gap-0.5">
                            <span>{app.name}</span>
                            <span style={{ fontSize: 11, fontWeight: 500, color: 'rgba(148,163,184,0.95)' }}>
                              {getAppCategoryLabel(app.category)}
                            </span>
                          </span>
                        }
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label={app.name}
                          aria-busy={isFavLaunching}
                          aria-disabled={isFavLaunching}
                          onKeyDown={(e) => {
                            if (e.key !== 'Enter' && e.key !== ' ') return;
                            e.preventDefault();
                            if (isDraggingFavRef.current || isFavLaunching) return;
                            setKeyboardNav(null);
                            handleLaunchApp(app);
                          }}
                          data-no-hide
                          data-nav-fav-index={favIdx}
                          onContextMenu={(e: any) => handleContextMenu(e, app, 'favorites')}
                          onClick={() => {
                            if (isDraggingFavRef.current || isFavLaunching) return;
                            setKeyboardNav(null);
                            handleLaunchApp(app);
                          }}
                          className={`group relative flex items-center justify-center w-[52px] h-[52px] bg-black/40 backdrop-blur-md border rounded-2xl shadow-lg ${isFavLaunching ? 'cursor-wait' : 'cursor-pointer active:cursor-grabbing'} select-none ${app.color} ${
                            isFavActive
                              ? 'border-cyan-400 bg-white/[0.14] shadow-[0_0_18px_rgba(34,211,238,0.5)] ring-2 ring-cyan-400/80 z-30'
                              : isBeingDragged
                              ? 'border-cyan-400 bg-cyan-500/25 shadow-[0_0_24px_rgba(34,211,238,0.7),0_12px_24px_rgba(0,0,0,0.5)] ring-2 ring-cyan-400/90'
                              : 'border-white/10 hover:bg-white/[0.07] hover:border-white/25 hover:shadow-[0_4px_14px_rgba(0,0,0,0.35)] active:scale-95'
                          } transition-[border-color,background-color,box-shadow,opacity] duration-150 ease-out`}
                        >
                          <div className={`absolute inset-0 bg-current ${isFavContextActive ? 'opacity-[0.08]' : 'opacity-0 group-hover:opacity-[0.05]'} rounded-2xl transition-opacity duration-100 pointer-events-none`} />
                          <AppIcon app={app} broken={brokenAppIds.has(app.id)} brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')} className={`w-6 h-6 z-10 transition-transform duration-100 ${isFavLaunching ? 'opacity-40' : ''} ${isFavContextActive || isBeingDragged ? 'scale-110 drop-shadow-[0_0_12px_currentColor]' : ''}`} />
                          {isFavLaunching && (
                            <span role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/30 pointer-events-none">
                              <LoaderCircle className="w-4 h-4 animate-spin text-cyan-300" />
                            </span>
                          )}
                        </div>
                      </Tooltip>
                    </motion.div>
                  );
                })}
              </div>
              )}
            </section>
          )}

          {/* All Apps Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest drop-shadow-sm flex items-center gap-2">
                {activeCategory === 'all' ? (
                  <>
                    <LayoutGrid className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{t('title_all_apps')}</span>
                  </>
                ) : (() => {
                    const cat = categories.find(c => c.id === activeCategory);
                    if (!cat) return null;
                    return (
                      <>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: cat.color,
                            boxShadow: `0 0 6px ${cat.color}80`,
                          }}
                        />
                        <span>{getCatDisplayName(cat).toUpperCase()}</span>
                      </>
                    );
                  })()}
              </h3>
              
              <div className="flex items-center bg-black/30 backdrop-blur-md rounded-lg p-1 border border-white/5">
                <Tooltip 
                  label={
                    <span className="flex items-center gap-1.5">
                      <span>{t('tooltip_view_grid')}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+1</kbd>
                    </span>
                  } 
                  placement="bottom"
                >
                  <button 
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    aria-label={`${t('tooltip_view_grid')} (Ctrl+1)`}
                    aria-keyshortcuts="Control+1"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-white/10 text-slate-100' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                </Tooltip>
                <Tooltip 
                  label={
                    <span className="flex items-center gap-1.5">
                      <span>{t('tooltip_view_list')}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+2</kbd>
                    </span>
                  } 
                  placement="bottom"
                >
                  <button 
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    aria-label={`${t('tooltip_view_list')} (Ctrl+2)`}
                    aria-keyshortcuts="Control+2"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-white/10 text-slate-100' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    <ListIcon className="w-4 h-4" />
                  </button>
                </Tooltip>
                <Tooltip 
                  label={appsSortOrder === 'asc' ? t('tooltip_sort_order_asc') : t('tooltip_sort_order_desc')} 
                  placement="bottom"
                >
                  <button 
                    onClick={() => setAppsSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    aria-pressed={appsSortOrder === 'desc'}
                    aria-label={appsSortOrder === 'asc' ? t('tooltip_sort_order_asc') : t('tooltip_sort_order_desc')}
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {appsSortOrder === 'asc' ? (
                      <ArrowDownAZ className="w-4 h-4" />
                    ) : (
                      <ArrowUpZA className="w-4 h-4" />
                    )}
                  </button>
                </Tooltip>
                <div className="w-px h-4 bg-white/10 mx-2" />
                <Tooltip 
                  label={
                    <span className="flex items-center gap-1.5">
                      <span>{t('tooltip_add_app')}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+N</kbd>
                    </span>
                  } 
                  placement="bottom"
                >
                  <button 
                    onClick={() => {
                      setOpenedViaDrop(false);
                      setEditForm(emptyEditForm(getUncategorizedStorageName()));
                      setIsResolvingIcon(false);
                      setIsAddingApp(true);
                    }}
                    aria-label={`${t('tooltip_add_app')} (Ctrl+N)`}
                    aria-keyshortcuts="Control+N"
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors cursor-pointer" 
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </Tooltip>
                <Tooltip label={t('uwp_import_tooltip')} placement="bottom">
                  <button
                    type="button"
                    onClick={openStoreImporter}
                    aria-label={t('uwp_import_tooltip')}
                    className="p-1.5 rounded-md text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                  >
                    <PackagePlus className="w-4 h-4" />
                  </button>
                </Tooltip>
              </div>
            </div>

            <div 
              ref={gridContainerRef}
              className={viewMode === 'grid' ? "grid" : "grid items-start content-start"}
              style={{
                gridTemplateColumns: viewMode === 'grid' 
                  ? `repeat(auto-fill, minmax(min(${100 * (cardScale / 100)}px, 100%), 1fr))`
                  : `repeat(auto-fill, minmax(min(${180 * (Math.max(cardScale, 50) / 100)}px, 100%), 1fr))`,
                gap: viewMode === 'grid' 
                  ? `${12 * (cardScale / 100)}px`
                  : `${8 * (cardScale / 100)}px`
              }}
            >
              {filteredApps.flatMap((app, index) => {
                const isAppSelected = keyboardNav?.section === 'apps' && keyboardNav.index === index;
                const isAppContextActive = contextMenu?.app?.id === app.id;
                const isAppHighlighted = isAppSelected || isAppContextActive || app.id === newlyAddedAppId;
                const isAppLaunching = launchingAppIds.has(app.id);
                const elements = [];
                const CardShell: any = animateAppCards ? motion.div : 'div';
                const motionProps = animateAppCards
                  ? {
                      initial: { opacity: 0 },
                      animate: { opacity: 1 },
                      transition: { duration: 0.15, delay: Math.min(index, 12) * 0.008, ease: 'easeOut' },
                    }
                  : {};
                
                if (viewMode === 'list') {
                  const pLetter = appNameLetter(app.name);
                  const prevApp = index > 0 ? filteredApps[index - 1] : null;
                  const showHeader = !prevApp || appNameLetter(prevApp.name) !== pLetter;

                  if (showHeader) {
                    const HeaderShell: any = animateAppCards ? motion.div : 'div';
                    elements.push(
                      <HeaderShell 
                        {...(animateAppCards ? {
                          initial: { opacity: 0, x: -10 },
                          animate: { opacity: 1, x: 0 },
                          transition: { duration: 0.2, delay: Math.min(index, 12) * 0.015 },
                        } : {})}
                        key={`header-${viewMode}-${activeCategory}-${pLetter}`}
                        className="col-span-full flex items-center gap-4 opacity-70 mt-2 mb-1"
                        style={{ gridColumn: '1 / -1' }}
                      >
                        <span className="text-base font-bold font-cyber text-slate-400 w-8 pl-1">{pLetter}</span>
                        <div className="h-px bg-gradient-to-r from-white/10 to-transparent flex-1" />
                      </HeaderShell>
                    );
                  }
                }

                elements.push(
                  <CardShell
                    {...motionProps}
                    key={`app-${viewMode}-${activeCategory}-${app.id}`}
                    data-app-card="true"
                    data-app-id={app.id}
                    data-no-hide="true"
                    data-nav-app-index={index}
                    role="button"
                    aria-busy={isAppLaunching}
                    aria-disabled={isAppLaunching}
                    tabIndex={0}
                    onContextMenu={(e: React.MouseEvent) => handleContextMenu(e, app)}
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      setKeyboardNav(null);
                      if (!isAppLaunching) handleLaunchApp(app);
                    }}
                    onKeyDown={(e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        setKeyboardNav(null);
                        if (!isAppLaunching) handleLaunchApp(app);
                      }
                    }}
                    style={{
                      padding: viewMode === 'grid' 
                        ? `${12 * (cardScale / 100)}px` 
                        : `${8 * (cardScale / 100)}px ${12 * (cardScale / 100)}px`,
                      borderRadius: viewMode === 'grid'
                        ? `${16 * (cardScale / 100)}px`
                        : `${12 * (cardScale / 100)}px`,
                      contentVisibility: 'auto' as const,
                      containIntrinsicSize: viewMode === 'grid' ? '120px' : '56px',
                    }}
                    className={viewMode === 'grid'
                      ? `relative group bg-black/20 backdrop-blur-xl border ${
                          isAppHighlighted
                            ? "border-cyan-300/75 ring-1 ring-cyan-300/55 shadow-[0_4px_14px_rgba(0,0,0,0.35)] bg-white/[0.11] scale-[1.01] -translate-y-0.5 z-20"
                            : "border-white/5 hover:bg-white/[0.07] hover:border-white/25 hover:shadow-[0_4px_14px_rgba(0,0,0,0.35)] hover:scale-[1.01] hover:-translate-y-0.5 hover:z-10"
                        } active:scale-[0.98] transition-[transform,border-color,background-color,box-shadow] duration-100 ease-out shadow-xl shadow-black/30 cursor-pointer overflow-hidden`
                      : `flex items-center justify-between bg-black/20 backdrop-blur-xl border ${
                          isAppHighlighted
                            ? "border-cyan-300/75 ring-1 ring-cyan-300/55 shadow-[0_4px_14px_rgba(0,0,0,0.35)] bg-white/[0.11] scale-[1.005] z-20"
                            : "border-white/5 hover:bg-white/[0.07] hover:border-white/25 hover:shadow-[0_4px_14px_rgba(0,0,0,0.35)] hover:scale-[1.005] hover:-translate-y-0.5"
                        } active:scale-[0.99] group cursor-pointer transition-[transform,border-color,background-color,box-shadow] duration-100 ease-out shadow-md overflow-hidden`
                    }
                  >
                    {viewMode === 'grid' ? (
                      <>
                        {favoriteIds.includes(app.id) && (
                          <Tooltip label={t('tooltip_in_favorites')} placement="left">
                            <Star 
                              className="absolute top-[8px] right-[8px] text-blue-400 fill-blue-500/30 drop-shadow-md pointer-events-auto" 
                              style={{ width: `${12 * (cardScale / 100)}px`, height: `${12 * (cardScale / 100)}px` }}
                            />
                          </Tooltip>
                        )}
                        <div className={`absolute inset-0 bg-white ${isAppContextActive ? 'opacity-[0.06]' : 'opacity-0 group-hover:opacity-[0.04]'} transition-opacity duration-100 pointer-events-none`} />
                        <div 
                          className="flex flex-col items-center justify-center text-center h-full relative z-10"
                          style={{ gap: `${8 * (cardScale / 100)}px` }}
                        >
                          {isAppLaunching ? (
                            <span role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="flex items-center justify-center shrink-0 text-cyan-300" style={{ width: `${36 * (cardScale / 100)}px`, height: `${36 * (cardScale / 100)}px` }}>
                              <LoaderCircle className="w-4 h-4 animate-spin" />
                            </span>
                          ) : (
                            <AppIcon app={app}
                              broken={brokenAppIds.has(app.id)}
                              brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')}
                              className={app.color}
                              style={{ width: `${36 * (cardScale / 100)}px`, height: `${36 * (cardScale / 100)}px` }}
                              strokeWidth={1.5}
                            />
                          )}
                          <div className="w-full">
                            <h4
                              className="font-semibold text-slate-100 leading-tight mb-0.5 drop-shadow-sm truncate w-full cursor-pointer"
                              style={{ fontSize: `${12 * (cardScale / 100)}px` }}
                            >
                              <OverflowMarquee className="w-full">{app.name}</OverflowMarquee>
                            </h4>
                            <p 
                              className="text-slate-400 truncate w-full cursor-pointer"
                              style={{ fontSize: `${10 * (cardScale / 100)}px` }}
                            >
                              {getAppCategoryLabel(app.category)}
                            </p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center" style={{ gap: `${16 * (cardScale / 100)}px` }}>
                          {isAppLaunching ? (
                            <span role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="flex items-center justify-center flex-shrink-0 text-cyan-300" style={{ width: `${28 * (cardScale / 100)}px`, height: `${28 * (cardScale / 100)}px` }}>
                              <LoaderCircle className="w-4 h-4 animate-spin" />
                            </span>
                          ) : (
                            <AppIcon app={app}
                              broken={brokenAppIds.has(app.id)}
                              brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')}
                              className={`flex-shrink-0 ${app.color}`}
                              style={{ width: `${28 * (cardScale / 100)}px`, height: `${28 * (cardScale / 100)}px` }}
                              strokeWidth={1.5}
                            />
                          )}
                          <div className="flex flex-col justify-center min-w-0 pr-2">
                            <h4 
                              className="font-medium text-slate-100 truncate cursor-pointer"
                              style={{ fontSize: `${14 * (cardScale / 100)}px` }}
                            >
                              <OverflowMarquee className="w-full">{app.name}</OverflowMarquee>
                            </h4>
                            <p 
                              className="text-slate-400 truncate cursor-pointer"
                              style={{ fontSize: `${12 * (cardScale / 100)}px` }}
                            >
                              {getAppCategoryLabel(app.category)}
                            </p>
                          </div>
                        </div>
                        {favoriteIds.includes(app.id) && (
                          <Tooltip label={t('tooltip_in_favorites')} placement="left">
                            <Star 
                              className="text-blue-400 fill-blue-500/30 group-hover:text-blue-300 flex-shrink-0" 
                              style={{ width: `${16 * (cardScale / 100)}px`, height: `${16 * (cardScale / 100)}px` }}
                            />
                          </Tooltip>
                        )}
                      </>
                    )}
                  </CardShell>
                );

                return elements;
              })}
            </div>
            
            {filteredApps.length === 0 && (
              <div className="text-center py-16 text-slate-400 flex flex-col items-center gap-4">
                <Package className="w-12 h-12 opacity-20" aria-hidden="true" />
                <div className="space-y-1">
                  {searchQuery ? (
                    <>
                      <p className="text-sm font-medium text-slate-300">{t('cyberbot_prompt_no_results', { query: searchQuery })}</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">{t('apps_no_results_hint')}</p>
                    </>
                  ) : activeCategory !== ALL_CATEGORY_ID ? (
                    <>
                      <p className="text-sm font-medium text-slate-300">{t('apps_empty_title')}</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">{t('apps_empty_category_hint')}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-slate-300">{t('apps_empty_title')}</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">{t('apps_empty_hint')}</p>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition-colors"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                      {t('clear_search')}
                    </button>
                  ) : activeCategory !== ALL_CATEGORY_ID ? (
                    <button
                      type="button"
                      onClick={() => setActiveCategory(ALL_CATEGORY_ID)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition-colors"
                    >
                      <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                      {t('cat_all')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenedViaDrop(false);
                      setEditForm(emptyEditForm(getUncategorizedStorageName()));
                      setIsResolvingIcon(false);
                      setIsAddingApp(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    {t('tooltip_add_app')}
                  </button>
                  {!searchQuery && activeCategory === ALL_CATEGORY_ID && (
                    <button
                      type="button"
                      onClick={handleRestoreDefaultApps}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                      {t('apps_restore_defaults_btn')}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
            </>
          )}
        </div>
      </main>

      {/* Resize Handle Right */}
      {!isRightSidebarRailCollapsed && (
        <div 
          data-no-hide
          className="launcher-column-divider z-20"
          data-dragging={isDraggingRight}
          style={getGlassStyle(0.6)}
          onMouseDown={startResizingRight}
        />
      )}

      {/* --- RIGHT SIDEBAR (Recent + Most Used) --- */}
      <aside 
        ref={rightAsideRef}
        className={`launcher-right-sidebar flex flex-col min-w-0 border-l border-white/5 shadow-2xl relative z-30 ${isRightSidebarRailCollapsed ? 'shrink-0' : 'shrink'} ${!isDraggingRight && 'transition-[width,background-color] duration-200'}`}
        style={{ ...getGlassStyle(0.85), width: isRightSidebarRailCollapsed ? RIGHT_SIDEBAR_RAIL_WIDTH : rightSidebarWidth }}
      >
        <div className={`launcher-titlebar pt-3 pb-1 flex ${isRightSidebarRailCollapsed ? 'px-1 flex-col items-center' : 'px-1.5 items-center justify-end'}`}>
          <div className={`flex min-w-0 gap-y-1 ${isRightSidebarRailCollapsed ? 'flex-col items-center' : 'flex-wrap justify-end items-center gap-x-0.5'}`}>
            <Tooltip
              label={withShortcut(isRightSidebarRailCollapsed ? t('tooltip_right_sidebar_expand') : t('tooltip_right_sidebar_collapse'), 'Ctrl+B')}
              placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}
            >
              <button
                type="button"
                aria-label={isRightSidebarRailCollapsed ? t('tooltip_right_sidebar_expand') : t('tooltip_right_sidebar_collapse')}
                aria-expanded={!isRightSidebarRailCollapsed}
                aria-keyshortcuts="Control+B"
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  setRightSidebarCollapsed(prev => !prev);
                }}
                className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
              >
                {isRightSidebarRailCollapsed
                  ? <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform" />
                  : <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform" />}
              </button>
            </Tooltip>
            {updateNotice.pending && (
              <Tooltip label={withShortcut(t('update_titlebar_button', { version: updateNotice.pending.release.version }), 'Ctrl+U')} placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}>
                <button
                  type="button"
                  aria-label={t('update_titlebar_button', { version: updateNotice.pending.release.version })}
                  onClick={() => openUpdateNotice()}
                  className="flex items-center justify-center w-7 h-7 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 transition-all group cursor-pointer"
                >
                  <ArrowDown aria-hidden="true" className={`w-3.5 h-3.5 text-cyan-400 transition-transform duration-200 motion-safe:group-hover:scale-110 motion-safe:group-focus-visible:scale-110 ${updateNotice.pending.state === 'downloading' ? 'motion-safe:animate-bounce' : ''}`} />
                </button>
              </Tooltip>
            )}

            <div className={`flex min-w-0 max-w-full items-center gap-y-1 ${isRightSidebarRailCollapsed ? 'flex-col' : 'flex-wrap justify-end gap-x-0.5'}`}>
              <Tooltip label={withShortcut(t('cmd_palette_title'), 'Ctrl+K')} placement={titlebarTooltipPlacement}>
                <button type="button" onClick={() => setIsCommandPaletteOpen(prev => !prev)}
                  className={`${TITLEBAR_TOOL_CLASS} text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10`}
                  aria-label={t('cmd_palette_title')} aria-keyshortcuts="Control+K">
                  <Command aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip label={withShortcut(t('cmd_palette_action_terminal'), 'Ctrl+J')} placement={titlebarTooltipPlacement}>
                <button type="button" onClick={() => isTerminalOpen ? closeTerminal() : openTerminal()}
                  className={`${TITLEBAR_TOOL_CLASS} ${isTerminalOpen ? 'bg-emerald-500/15 text-emerald-300' : 'text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10'}`}
                  aria-label={t('cmd_palette_action_terminal')} aria-pressed={isTerminalOpen} aria-keyshortcuts="Control+J">
                  <TerminalSquare aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip label={withShortcut(t('hud_clock'), 'Ctrl+T')} placement={titlebarTooltipPlacement}>
                <button type="button" onClick={() => setIsClockHUDOpen(prev => !prev)}
                  className={`${TITLEBAR_TOOL_CLASS} ${scheduledTasks.length > 0 ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10'}`}
                  aria-label={t('hud_clock')} aria-keyshortcuts="Control+T">
                  <Timer aria-hidden="true" className="w-3.5 h-3.5" />
                  {scheduledTasks.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-cyan-500 text-slate-950 font-digits font-bold text-[11px] rounded-full flex items-center justify-center shadow-[0_0_6px_rgba(34,211,238,0.8)]">
                      {scheduledTasks.length}
                    </span>
                  )}
                </button>
              </Tooltip>

              {/* CyberBot Companion Quick Toggle */}
              <div className="relative">
                <Tooltip
                  label={cyberBot.enabled ? t('cyberbot_toggle_active') : t('cyberbot_toggle_inactive')}
                  placement={titlebarTooltipPlacement}
                >
                  <button
                    type="button"
                    onClick={event => {
                      if (!cyberBot.enabled && event.currentTarget.matches(':hover')) {
                        setSuppressCyberBotHoverPreview(true);
                      }
                      handleCyberBotToggle();
                    }}
                    onPointerEnter={() => setSuppressCyberBotHoverPreview(false)}
                    aria-label={cyberBot.enabled ? t('cyberbot_toggle_active') : t('cyberbot_toggle_inactive')}
                    aria-pressed={cyberBot.enabled}
                    className={`${TITLEBAR_TOOL_CLASS} group/cyberbot-toggle ${
                      cyberBot.enabled
                        ? 'text-cyan-400 bg-cyan-500/15 hover:bg-cyan-500/25'
                        : 'text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10'
                    }`}
                  >
                    <Bot
                      aria-hidden="true"
                      className={`size-3.5 ${canPreviewCyberBotDisable ? 'group-hover/cyberbot-toggle:hidden' : ''}`}
                    />
                    {canPreviewCyberBotDisable && (
                      <BotOff aria-hidden="true" className="hidden size-3.5 group-hover/cyberbot-toggle:block" />
                    )}
                  </button>
                </Tooltip>
                {cyberBotFarewell.state.confirmation && !isSettingsOpen && (
                  <span role="status" className="absolute top-full right-0 mt-2 whitespace-nowrap rounded-lg border border-cyan-500/30 bg-slate-950 px-3 py-2 text-xs text-slate-300 pointer-events-none">
                    {t('cyberbot_disabled_confirmation')}
                  </span>
                )}
              </div>
            </div>

            <Tooltip label={withShortcut(t('tooltip_settings'), 'Ctrl+,')} placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}>
              <button 
                type="button"
                aria-label={t('tooltip_settings')}
                aria-keyshortcuts="Control+,"
                onClick={() => setIsSettingsOpen(true)}
                className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
              >
                <Settings className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform" />
              </button>
            </Tooltip>

            {/* More options menu dropdown (CyberFeeds style) */}
            <div className="relative" ref={moreMenuRef}>
              <Tooltip label={isMoreMenuOpen ? null : withShortcut(t('tooltip_more'), 'Alt+M')} placement={titlebarTooltipPlacement}>
                <button
                  type="button"
                  ref={moreMenuButtonRef}
                  onClick={event => toggleMoreMenu(event.detail === 0)}
                  onKeyDown={event => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    event.stopPropagation();
                    if (!event.repeat) toggleMoreMenu(true);
                  }}
                  aria-label={t('tooltip_more')}
                  aria-keyshortcuts="Alt+M"
                  aria-haspopup="true"
                  aria-expanded={isMoreMenuOpen}
                  className={`relative flex items-center justify-center w-7 h-7 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                    isMoreMenuOpen ? 'bg-white/15 text-white' : 'hover:bg-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <MoreHorizontal className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                </button>
              </Tooltip>

              <AnimatePresence>
                {isMoreMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className={`${isRightSidebarRailCollapsed ? 'fixed z-[70]' : 'absolute right-0 top-full mt-1.5 z-[70]'} w-[224px] p-1.5 rounded-xl bg-[#0c121e]/95 backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none`}
                    style={isRightSidebarRailCollapsed && moreMenuRef.current
                      ? (() => {
                          const rect = moreMenuRef.current!.getBoundingClientRect();
                          return { top: rect.top, right: window.innerWidth - rect.left + 8 };
                        })()
                      : undefined
                    }
                    role="menu"
                  >
                    {/* Donate */}
                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        openExternalUrl('https://github.com/CyberGems/CyberLauncher#%EF%B8%8F-donate');
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:text-white hover:bg-cyan-500/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Heart className="w-3.5 h-3.5 text-[#00D8F1] fill-[#00D8F1]/20 group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(0,216,241,0.8)] transition-transform shrink-0" />
                      <span className="font-semibold text-[#00D8F1]">{t('more_menu_donate')}</span>
                    </button>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    {/* Quick Tools */}
                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      disabled={isRefreshingIcons || !isElectron}
                      onClick={() => {
                        handleRefreshAllIcons();
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 disabled:opacity-50 transition-colors text-left"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0 ${isRefreshingIcons ? 'animate-spin text-cyan-400' : ''}`} />
                      <span>{isRefreshingIcons ? t('settings_icons_refreshing') : t('more_menu_refresh_icons')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        openStoreImporter();
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <PackagePlus className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('uwp_header_title')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsHelpSubmenuOpen(false);
                        if (isTerminalOpen) closeTerminal();
                        else openTerminal();
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Terminal className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_terminal')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsSystemHUDOpen(true);
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Cpu className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_hud_system')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsStorageHUDOpen(true);
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <HardDrive className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_hud_storage')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsClockHUDOpen(true);
                      }}
                      className="more-menu-item group flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                        <span className="truncate">{t('more_menu_hud_clock')}</span>
                      </div>
                      {scheduledTasks.length > 0 && (
                        <span className="text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 px-1.5 py-0.2 rounded-full tabular-nums">
                          {scheduledTasks.length}
                        </span>
                      )}
                    </button>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    <div
                      className="relative"
                      ref={helpItemRef}
                      onMouseEnter={keepHelpSubmenuOpen}
                      onMouseLeave={scheduleHelpSubmenuClose}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => setIsHelpSubmenuOpen(prev => !prev)}
                        aria-haspopup="true"
                        aria-expanded={isHelpSubmenuOpen}
                        className={`more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 ${
                          isHelpSubmenuOpen ? 'text-white bg-white/10' : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                        <span className="flex-1">{t('more_menu_help')}</span>
                        <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
                      </button>
                    </div>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsHelpSubmenuOpen(false);
                        if (isElectron) window.electronAPI?.quitApp?.();
                      }}
                      className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Power className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="flex-1">{t('more_menu_exit')}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Alt+F4</kbd>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {createPortal(
              <AnimatePresence>
                {isHelpSubmenuOpen && helpSubmenuPos && (
                  <motion.div
                    ref={helpSubmenuRef}
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 6 }}
                    transition={{ duration: 0.12 }}
                    onMouseEnter={keepHelpSubmenuOpen}
                    onMouseLeave={scheduleHelpSubmenuClose}
                    className="fixed z-[80] w-[360px] max-w-[calc(100vw-16px)] p-1.5 rounded-xl bg-[#0c121e]/95 backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none"
                    style={{ top: helpSubmenuPos.top, left: helpSubmenuPos.left, maxHeight: 'calc(100vh - 16px)', overflowY: 'auto' }}
                    role="menu"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      aria-keyshortcuts="Control+/"
                      onClick={() => {
                        const opener = moreMenuButtonRef.current ?? searchInputRef.current;
                        closeMoreHelp();
                        openShortcutsSheet(opener);
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Keyboard className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span className="flex-1">{t('more_menu_shortcuts')}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">{shortcutsSheetChord}</kbd>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        openExternalUrl('https://github.com/CyberGems/CyberLauncher/wiki');
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_docs')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        openExternalUrl('https://github.com/CyberGems/CyberLauncher/wiki/FAQ');
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_faq')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        openExternalUrl('https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md');
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Tag className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_changelog')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        openExternalUrl('https://github.com/CyberGems/CyberLauncher/issues');
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Bug className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_report_issue')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => { void copyDiagnosticInfo(); }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <ClipboardCopy className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('about_copy_diagnostics')}</span>
                    </button>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        void window.electronAPI!.starRepository().catch(console.error);
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Star className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('github_star_idle')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        openExternalUrl('https://cybergems.org');
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Gem className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_website')}</span>
                    </button>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        if (window.electronAPI?.showTrayPinTip) {
                          void window.electronAPI.showTrayPinTip();
                        } else {
                          handleOpenTaskbarSettings();
                        }
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Pin className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_pin_tray')}</span>
                    </button>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        setAboutAutoCheckSeq(prev => prev + 1);
                        setIsAboutOpen(true);
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span>{t('more_menu_updates')}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => {
                        closeMoreHelp();
                        setIsAboutOpen(true);
                      }}
                      className="help-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                    >
                      <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                      <span className="flex-1">{t('more_menu_about')}</span>
                      <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">F1</kbd>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body
            )}

            {/* Titlebar Divider before Window Controls */}
            <div className={isRightSidebarRailCollapsed ? 'w-5 h-px bg-white/10 my-0.5' : 'w-[1px] h-3.5 bg-white/10 mx-0.5'} />

            <Tooltip label={withShortcut(isAlwaysOnTop ? t('tooltip_pin_off') : t('tooltip_pin_on'), 'Alt+P')} placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}>
              <button 
                type="button"
                aria-label={isAlwaysOnTop ? t('tooltip_pin_off') : t('tooltip_pin_on')}
                aria-pressed={isAlwaysOnTop}
                aria-keyshortcuts="Alt+P"
                onClick={() => setIsAlwaysOnTop(!isAlwaysOnTop)}
                className={`flex items-center justify-center w-7 h-7 rounded-md transition-all group focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer ${
                  isPinFlashing 
                    ? 'bg-red-500/30 text-red-400 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.7)] animate-bounce' 
                    : isAlwaysOnTop 
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_8px_rgba(34,211,238,0.4)]' 
                    : 'hover:bg-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 transition-transform duration-300 ${
                  isPinFlashing
                    ? 'scale-125 text-red-400'
                    : isAlwaysOnTop
                    ? 'fill-cyan-400 group-hover:scale-110'
                    : 'rotate-45 group-hover:scale-110'
                }`} />
              </button>
            </Tooltip>

            {/* Win+↓ minimizes to the taskbar; this control hides to the tray, so it carries no shortcut chip. */}
            <Tooltip label={t('tooltip_minimize')} placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}>
              <button 
                type="button"
                aria-label={t('tooltip_minimize')}
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  setIsHelpSubmenuOpen(false);
                  if (isAlwaysOnTop) {
                    triggerPinFlash();
                    return;
                  }
                  if (isElectron) {
                    window.electronAPI!.windowHideToTray();
                  } else {
                    setIsAppActive(false);
                  }
                }}
                className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
              >
                <Shrink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform" />
              </button>
            </Tooltip>
          </div>
        </div>

        {!isRightSidebarRailCollapsed && (
        <div className="flex-1 min-h-0 px-2 pb-2 flex flex-col overflow-y-auto custom-scrollbar">
          {/* Más usadas (Top) */}
          <div 
            className="flex-1 min-h-[280px] flex flex-col group/mostused"
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSystemContextMenu(null);
              setCategoryContextMenu(null);
              setContextMenu({ x: e.clientX, y: e.clientY, app: null, source: 'most-used' });
            }}
          >
            <div className="flex items-center justify-between px-2 py-0.5 shrink-0">
              <h3 className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest drop-shadow-sm">
                {t('title_most_used')}
              </h3>
              {mostUsed.length > 0 && (
                <Tooltip label={t('ctx_reset_most_used')} placement="left">
                  <button
                    type="button"
                    aria-label={t('ctx_reset_most_used')}
                    onClick={() => setConfirmResetType('most-used')}
                    className="opacity-0 group-hover/mostused:opacity-100 group-focus-within/mostused:opacity-100 focus-visible:opacity-100 hover:opacity-100 text-slate-500 hover:text-cyan-400 transition-all p-0.5 rounded cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </Tooltip>
              )}
            </div>
            <div className="flex-1 min-h-0 flex flex-col">
              {mostUsed.length === 0 ? (
                <div className="flex-1 min-h-0 flex items-center justify-center px-2 py-2">
                  <div className="w-full rounded-xl border border-dashed border-cyan-500/20 bg-white/[0.02] px-3 py-4 flex flex-col items-center text-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.12)]">
                      <Activity className="w-4 h-4 text-cyan-400/85" strokeWidth={1.75} />
                    </div>
                    <p className="text-[11px] font-medium text-slate-300 leading-snug">
                      {t('hud_most_used_empty_title')}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-[190px]">
                      {t('hud_most_used_empty_hint')}
                    </p>
                  </div>
                </div>
              ) : (
                Array.from({ length: 10 }, (_, index) => {
                  const app = mostUsed[index];
                  if (!app) {
                    return <div key={`most-used-slot-${index}`} className="flex-1 min-h-[26px]" aria-hidden />;
                  }
                  const isMostUsedContextActive = !!(contextMenu?.app?.id === app.id && contextMenu?.source === 'most-used');
                  const isMostUsedLaunching = launchingAppIds.has(app.id);
                  return (
                    <button
                      key={`most-used-${app.id}`}
                      type="button"
                      data-access-marquee-card="true"
                      disabled={isMostUsedLaunching}
                      aria-busy={isMostUsedLaunching}
                      onContextMenu={(e) => handleContextMenu(e, app, 'most-used')}
                      onClick={() => { if (!isMostUsedLaunching) handleLaunchApp(app); }}
                      className={`w-full flex-1 min-h-[26px] flex items-center justify-between px-1.5 rounded-lg border transition-colors ${isMostUsedLaunching ? 'cursor-wait' : 'cursor-pointer'} ${
                        isMostUsedContextActive
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white shadow-[0_0_10px_rgba(34,211,238,0.25)] ring-1 ring-cyan-400/40'
                          : 'border-transparent hover:bg-white/5 hover:border-white/10 group'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 lg:gap-2 overflow-hidden min-w-0">
                        <span className="text-[11px] md:text-[11px] text-slate-500 font-mono w-4 lg:w-4 text-right group-hover:text-slate-300 shrink-0">
                          {index + 1}.
                        </span>
                        {isMostUsedLaunching ? (
                          <LoaderCircle role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-cyan-300 animate-spin shrink-0" />
                        ) : (
                          <AppIcon app={app} miniBadge broken={brokenAppIds.has(app.id)} brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')} className={`w-3.5 h-3.5 lg:w-4 lg:h-4 drop-shadow-md shrink-0 ${app.color}`} strokeWidth={1.5} />
                        )}
                        <OverflowMarquee className="flex-1 min-w-0 text-[11px] lg:text-xs font-medium text-slate-300 group-hover:text-white transition-colors text-left drop-shadow-sm">
                          {app.name}
                        </OverflowMarquee>
                      </div>
                      <span className="text-[11px] lg:text-[11px] font-digits font-bold tracking-wider text-cyan-400/90 group-hover:text-cyan-300 transition-colors shrink-0 ml-1.5 bg-cyan-500/[0.07] group-hover:bg-cyan-500/10 px-1.5 py-0.5 rounded-md border border-cyan-500/20 group-hover:border-cyan-500/30 tabular-nums">
                        {app.usage > 0 ? app.usage : '-'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 py-1.5 px-2 opacity-30 shrink-0">
            <div className="h-px bg-gradient-to-r from-transparent via-slate-400 to-transparent flex-1" />
            <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <div className="h-px bg-gradient-to-r from-transparent via-slate-400 to-transparent flex-1" />
          </div>

          {/* Recientes (Bottom) */}
          <div 
            className="flex-1 min-h-[280px] flex flex-col group/recents"
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSystemContextMenu(null);
              setCategoryContextMenu(null);
              setContextMenu({ x: e.clientX, y: e.clientY, app: null, source: 'recent' });
            }}
          >
            <div className="flex items-center justify-between px-2 py-0.5 shrink-0">
              <h3 className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest drop-shadow-sm">
                {t('title_recent')}
              </h3>
              {recentLaunches.length > 0 && (
                <Tooltip label={t('ctx_reset_recents')} placement="left">
                  <button
                    type="button"
                    aria-label={t('ctx_reset_recents')}
                    onClick={() => setConfirmResetType('recent')}
                    className="opacity-0 group-hover/recents:opacity-100 group-focus-within/recents:opacity-100 focus-visible:opacity-100 hover:opacity-100 text-slate-500 hover:text-cyan-400 transition-all p-0.5 rounded cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </Tooltip>
              )}
            </div>
            <div className="flex-1 min-h-0 flex flex-col">
              {recentLaunches.length === 0 ? (
                <div className="flex-1 min-h-0 flex items-center justify-center px-2 pt-2 pb-16">
                  <div className="w-full rounded-xl border border-dashed border-white/[0.09] bg-white/[0.02] px-3 py-4 flex flex-col items-center text-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center">
                      <History className="w-4 h-4 text-slate-300/80" strokeWidth={1.75} />
                    </div>
                    <p className="text-[11px] font-medium text-slate-300 leading-snug">
                      {t('hud_history_empty_title')}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-[190px]">
                      {t('hud_history_empty_hint')}
                    </p>
                  </div>
                </div>
              ) : (
                Array.from({ length: 10 }, (_, index) => {
                  const item = recentLaunches[index];
                  if (!item) {
                    return <div key={`recent-slot-${index}`} className="flex-1 min-h-[26px]" aria-hidden />;
                  }
                  const appInfo = apps.find(a => a.path === item.path || a.name === item.name);
                  const isRecentContextActive = !!(
                    (appInfo && contextMenu?.app?.id === appInfo.id && contextMenu?.source === 'recent') ||
                    (contextMenu?.recentItem?.id === item.id)
                  );
                  return (
                    <button
                      key={`recent-${item.id}`}
                      type="button"
                      data-access-marquee-card="true"
                      onClick={() => handleLaunchHistoryItem(item)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setCategoryContextMenu(null);
                        setSystemContextMenu(null);
                        setContextMenu({
                          x: e.clientX,
                          y: e.clientY,
                          app: appInfo || null,
                          source: 'recent',
                          recentItem: item
                        });
                      }}
                      className={`w-full flex-1 min-h-[26px] flex items-center justify-between px-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isRecentContextActive
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white shadow-[0_0_10px_rgba(34,211,238,0.25)] ring-1 ring-cyan-400/40'
                          : 'border-transparent hover:bg-white/5 hover:border-white/10 text-slate-300'
                      } group`}
                    >
                      <div className="flex items-center gap-1.5 lg:gap-2 overflow-hidden min-w-0">
                        <span className="text-[11px] md:text-[11px] text-slate-500 font-mono w-4 lg:w-4 text-right group-hover:text-slate-300 shrink-0">
                          {index + 1}.
                        </span>
                        {appInfo ? (
                          <AppIcon app={appInfo} miniBadge broken={brokenAppIds.has(appInfo.id)} brokenLabel={brokenAppIds.get(appInfo.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')} className={`w-3.5 h-3.5 lg:w-4 lg:h-4 drop-shadow-md shrink-0 ${appInfo.color}`} strokeWidth={1.5} />
                        ) : item.icon ? (
                          <AppIcon app={{ id: -1, name: item.name, iconPath: item.icon }} className="w-3.5 h-3.5 lg:w-4 lg:h-4 drop-shadow-md shrink-0 text-slate-400" strokeWidth={1.5} />
                        ) : item.type === 'folder' ? (
                          <Folder className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-amber-400/80 shrink-0" />
                        ) : (
                          <File className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-slate-400 shrink-0" />
                        )}
                        <OverflowMarquee className="flex-1 min-w-0 text-[11px] lg:text-xs font-medium text-slate-300 group-hover:text-white transition-colors text-left drop-shadow-sm">
                          {item.name}
                        </OverflowMarquee>
                      </div>
                      <span className="text-[11px] lg:text-[11px] font-medium text-slate-400 group-hover:text-slate-300 transition-colors shrink-0 ml-1.5 bg-white/[0.03] group-hover:bg-white/[0.05] px-1.5 py-0.5 rounded-md border border-white/10 group-hover:border-white/15 tabular-nums">
                        {formatRelativeTime(item.timestamp, t)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
        )}
      </aside>
      </div> {/* Cierra el contenedor de sidebars y contenido principal */}

      {/* --- TASKBAR DE ESCRITORIO --- */}
      <div data-cyberbot-floor className="flex-shrink-0 flex items-center justify-between w-full bg-black/60 backdrop-blur-3xl border-t border-white/10 px-6 py-2 z-40 relative">
        {/* Lado izquierdo: Agregar acceso y Favoritos */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <Tooltip label={t('tooltip_add_taskbar_access')} placement="top">
            <button 
              onClick={() => {
                setOpenedViaDrop(false);
                setEditForm({ ...emptyEditForm(getUncategorizedStorageName()), pinToTaskbar: true });
                setIsResolvingIcon(false);
                setIsAddingApp(true);
              }}
              className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 rounded-lg transition-all border border-transparent hover:border-white/5 border-dashed flex-shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </Tooltip>
          <div className="w-px h-6 bg-white/10 mx-2" />
          <Reorder.Group
            as="div"
            axis="x"
            values={taskbarAppIds}
            onReorder={setTaskbarAppIds}
            ref={taskbarContainerRef}
            className={`flex items-center gap-2 relative rounded-xl px-1.5 py-3 -my-3 transition-[box-shadow,background-color] duration-150 overflow-x-auto scrollbar-hide min-w-0 ${taskbarAppIds.length > 8 ? 'taskbar-fade-mask' : ''}`}
            data-cl-drop="taskbar"
            onWheel={(e) => {
              const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
              if (delta !== 0) {
                const container = e.currentTarget;
                container.scrollLeft += delta;
                e.preventDefault();

                // Instantly suppress hover styles until user moves mouse
                container.classList.add('taskbar-scrolling');
                taskbarLastWheelTime.current = Date.now();
                taskbarMousePos.current = { x: e.clientX, y: e.clientY };

                // Instantly dismiss any open tooltips
                window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));
              }
            }}
          >
            {taskbarAppIds.map(id => {
              const app = apps.find(a => a.id === id);
              if (!app) return null;
              const isTaskbarContextActive = contextMenu?.app?.id === app.id;
              const isBeingDragged = draggedTaskbarId === app.id;
              const isTaskbarLaunching = launchingAppIds.has(app.id);
              return (
                <Reorder.Item
                  as="div"
                  key={`taskbar-${app.id}`}
                  value={id}
                  className="relative flex-shrink-0 touch-none"
                  whileHover={{ scale: 1.05, y: -1 }}
                  whileDrag={{
                    scale: 1.12,
                    zIndex: 60,
                    cursor: 'grabbing',
                  }}
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                  onPointerDown={() => {
                    window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));
                  }}
                  onDragStart={() => {
                    suppressDeadSpotHideRef.current = true;
                    isTaskbarDraggingRef.current = true;
                    setDraggedTaskbarId(app.id);
                    taskbarContainerRef.current?.classList.remove('taskbar-scrolling');
                    window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));
                  }}
                  onDragEnd={() => {
                    setDraggedTaskbarId(null);
                    setTimeout(() => {
                      isTaskbarDraggingRef.current = false;
                      suppressDeadSpotHideRef.current = false;
                    }, 350);
                  }}
                >
                  <Tooltip label={app.name} placement="top" delay={0}>
                    <button 
                      type="button"
                      data-taskbar-btn
                      aria-label={app.name}
                      aria-busy={isTaskbarLaunching}
                      aria-disabled={isTaskbarLaunching}
                      data-context-active={isTaskbarContextActive ? "true" : "false"}
                      onContextMenu={(e) => handleContextMenu(e, app, 'taskbar')}
                      onClick={() => {
                        if (isTaskbarDraggingRef.current || isTaskbarLaunching) return;
                        handleLaunchApp(app);
                      }}
                      className={`group relative focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 p-1 ${isTaskbarLaunching ? 'cursor-wait' : 'cursor-pointer active:cursor-grabbing'} select-none rounded-lg transition-[background-color,box-shadow,border-color] duration-150 ${
                        isTaskbarContextActive
                          ? 'bg-cyan-500/25 ring-2 ring-cyan-400/80 shadow-[0_0_12px_rgba(34,211,238,0.6)]'
                          : isBeingDragged
                          ? 'bg-cyan-500/30 ring-2 ring-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.7)]'
                          : ''
                      }`} 
                    >
                      <div
                        data-taskbar-icon
                        className={`w-8 h-8 rounded-lg bg-transparent border border-transparent flex items-center justify-center ${app.color} group-hover:bg-white/10 transition-all`}
                      >
                        {isTaskbarLaunching ? (
                          <LoaderCircle role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="w-4 h-4 animate-spin text-cyan-300" />
                        ) : (
                          <AppIcon app={app} broken={brokenAppIds.has(app.id)} brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')} className={`w-5 h-5 drop-shadow-md transition-transform duration-100 ${isTaskbarContextActive || isBeingDragged ? 'scale-110 drop-shadow-[0_0_8px_currentColor]' : ''}`} />
                        )}
                      </div>
                      <div
                        data-taskbar-indicator
                        className={`absolute -bottom-2 left-1/2 -translate-x-1/2 flex justify-center ${isTaskbarContextActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100'} transition-opacity pointer-events-none`}
                      >
                        <div className="w-4 h-1 rounded-t-sm bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                      </div>
                    </button>
                  </Tooltip>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        </div>

        {/* Lado derecho: Info del sistema */}
        <div className="flex items-center gap-4 text-slate-400 flex-shrink-0 ml-4">
          {/* Uptime */}
          {showFooterUptime && (
            <Tooltip label={t('tooltip_uptime')} placement="top">
              <div 
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setContextMenu(null);
                  setCategoryContextMenu(null);
                  setSystemContextMenu(null);
                  setFooterContextMenu({ x: e.clientX, y: e.clientY, target: 'uptime' });
                }}
                className="flex items-center gap-1.5 cursor-default hover:text-slate-200 transition-colors"
              >
                <Activity className="w-3.5 h-3.5 text-slate-400" />
                <UptimeMonitor />
              </div>
            </Tooltip>
          )}

          {showFooterUptime && (showFooterLaunches || showFooterDateTime) && (
            <div className="w-px h-4 bg-white/10" />
          )}

          {/* Launches in the last 24 hours */}
          {showFooterLaunches && (
            <Tooltip label={t('tooltip_launches_today')} placement="top">
              <div 
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setContextMenu(null);
                  setCategoryContextMenu(null);
                  setSystemContextMenu(null);
                  setFooterContextMenu({ x: e.clientX, y: e.clientY, target: 'launches' });
                }}
                className="flex items-center gap-1.5 cursor-default hover:text-slate-200 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[13px] font-mono text-slate-400">{dailyLaunchCount}</span>
              </div>
            </Tooltip>
          )}

          {showFooterLaunches && showFooterDateTime && (
            <div className="w-px h-4 bg-white/10" />
          )}

          {/* Date & Time */}
          {showFooterDateTime && (
            <div
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setContextMenu(null);
                setCategoryContextMenu(null);
                setSystemContextMenu(null);
                setFooterContextMenu({ x: e.clientX, y: e.clientY, target: 'datetime' });
              }}
            >
              <FooterDateTime locale={intlLocale}
                title={t('tooltip_datetime')} 
                onClick={() => setIsClockHUDOpen(true)}
                activeTasksCount={scheduledTasks.length}
              />
            </div>
          )}

          {/* Divider */}
          {(showFooterUptime || showFooterLaunches || showFooterDateTime) && (
            <div className="w-px h-4 bg-white/10" />
          )}

          {/* System Power Menu */}
          <div className="relative" ref={powerMenuRef}>
            <Tooltip label={isPowerMenuOpen ? undefined : t('tooltip_power_menu')} placement="top">
              <button
                type="button"
                data-no-hide
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPowerMenuOpen(prev => !prev);
                }}
                className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                  isPowerMenuOpen
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                    : 'bg-white/[0.03] hover:bg-rose-500/10 border-white/10 hover:border-rose-500/30 text-slate-400 hover:text-rose-300'
                }`}
                aria-label={t('power_menu_title')}
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            </Tooltip>

            {/* Power Flyout */}
            <AnimatePresence>
              {isPowerMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  onClick={(e) => e.stopPropagation()}
                  data-no-hide
                  data-cyberbot-obstacle="power-menu"
                  className="absolute right-0 bottom-full mb-3 w-72 min-w-[280px] bg-[#0a0f18]/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-2 shadow-2xl z-[120] select-none overflow-hidden"
                >
                  <div className="px-3 py-2 border-b border-white/5 flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Power className="w-3.5 h-3.5 text-rose-400" />
                      <span className="text-[11px] font-cyber font-bold tracking-wider text-slate-200 uppercase">
                        {t('power_menu_title')}
                      </span>
                    </div>
                    <Tooltip label={t('power_confirm_cancel')} placement="left">
                      <button
                        type="button"
                        onClick={() => setIsPowerMenuOpen(false)}
                        aria-label={t('power_confirm_cancel')}
                        className="p-1 rounded-md text-slate-500 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </Tooltip>
                  </div>

                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        setPowerConfirmAction('lock');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-slate-300 hover:text-white hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/20 transition-all group cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold">{t('power_action_lock')}</div>
                        <div className="text-[11px] text-slate-400/80 leading-normal">{t('power_action_lock_desc')}</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        setPowerConfirmAction('sleep');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-slate-300 hover:text-white hover:bg-sky-500/10 border border-transparent hover:border-sky-500/20 transition-all group cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform shrink-0">
                        <Moon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold">{t('power_action_sleep')}</div>
                        <div className="text-[11px] text-slate-400/80 leading-normal">{t('power_action_sleep_desc')}</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        setPowerConfirmAction('signout');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-slate-300 hover:text-white hover:bg-purple-500/10 border border-transparent hover:border-purple-500/20 transition-all group cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform shrink-0">
                        <LogOut className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold">{t('power_action_signout')}</div>
                        <div className="text-[11px] text-slate-400/80 leading-normal">{t('power_action_signout_desc')}</div>
                      </div>
                    </button>

                    <div className="h-px bg-white/5 my-1" />

                    <button
                      type="button"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        setPowerConfirmAction('restart');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-slate-300 hover:text-white hover:bg-amber-500/10 border border-transparent hover:border-amber-500/20 transition-all group cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                        <RotateCcw className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold">{t('power_action_restart')}</div>
                        <div className="text-[11px] text-slate-400/80 leading-normal">{t('power_action_restart_desc')}</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        setPowerConfirmAction('shutdown');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 text-slate-300 hover:text-white hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all group cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 group-hover:scale-105 transition-transform shrink-0">
                        <Power className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-rose-300">{t('power_action_shutdown')}</div>
                        <div className="text-[11px] text-slate-400/80 leading-normal">{t('power_action_shutdown_desc')}</div>
                      </div>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

    </motion.div>

      {/* --- ABOUT MODAL --- */}
      <AnimatePresence>
        {isAboutOpen && (
          <AboutModal
            language={language}
            t={t}
            onUpdateAvailable={openUpdateNotice}
            onClose={() => setIsAboutOpen(false)}
            isElectron={isElectron}
            autoCheckSeq={aboutAutoCheckSeq}
            showSuiteRecommendations={showSuiteRecommendations}
          />
        )}
      </AnimatePresence>

      {/* --- KEYBOARD SHORTCUTS MODAL --- */}
      <AnimatePresence>
        {isShortcutsOpen && (
          <ShortcutsModal
            t={t}
            onClose={() => setIsShortcutsOpen(false)}
            activationShortcut={activationShortcut}
            cyberBotShortcut={cyberBotShortcut}
            floatingCyberBotEnabled={cyberBot.floatingEnabled}
            restoreFocusRef={shortcutsOpenerRef}
          />
        )}
      </AnimatePresence>

      {isWindowVisible && updateNotice.visible && updateNotice.pending && (
        <UpdateNotice
          status={updateNotice.pending}
          installed={installedVersion}
          noticeRef={updateNotice.attach}
          onDismiss={updateNotice.dismiss}
          onSkip={updateNotice.skip}
          onDownload={updateNotice.download}
          language={language}
          t={t}
        />
      )}

      {/* --- ADD/EDIT APP DRAWER --- */}
      <AnimatePresence>
        {(editingApp || isAddingApp) && (
          <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            data-no-hide
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
            onClick={(e) => { e.stopPropagation(); setEditingApp(null); setIsAddingApp(false); setIsResolvingIcon(false); setBrowseDropdownOpen(false); }}
          />
          <motion.div
            ref={appDrawerPanelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-drawer-title"
            tabIndex={-1}
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            data-no-hide
            onClick={(e) => e.stopPropagation()}
            data-cyberbot-obstacle="right"
            className="fixed right-0 top-0 bottom-0 z-[60] flex shadow-2xl outline-none"
          >
            {/* Advanced options column (left of main form) */}
            <motion.div
              initial={false}
              animate={{ width: advancedOptionsOpen ? 300 : 0, opacity: advancedOptionsOpen ? 1 : 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className={`h-full overflow-hidden shrink-0 bg-surface-3/95 backdrop-blur-2xl ${advancedOptionsOpen ? 'border-l border-cyan-500/15' : ''}`}
            >
              <div className="w-[300px] h-full flex flex-col overflow-hidden">
                <div className="px-4 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <SlidersHorizontal className="w-4 h-4 text-cyan-400 shrink-0" />
                    <h3 className="text-xs font-cyber font-bold text-white tracking-widest truncate">{t('app_advanced_title')}</h3>
                  </div>
                  <Tooltip label={t('app_advanced_hide')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setAdvancedOptionsOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </Tooltip>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
                  {/* Pin to Favorites Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20 shrink-0">
                        <Star className="w-4 h-4 text-blue-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1">{t('app_pin_fav_title')}</h4>
                        <p className="text-[11px] text-slate-500 leading-snug">{t('app_pin_fav_desc')}</p>
                      </div>
                      <ToggleSwitch
                        checked={editForm.pinToFavorites}
                        onChange={() => setEditForm(prev => ({ ...prev, pinToFavorites: !prev.pinToFavorites }))}
                        ariaLabel={t('app_pin_fav_title')}
                        className="mt-0.5"
                      />
                    </div>
                  </div>

                  {/* Pin to Taskbar Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20 shrink-0">
                        <Pin className="w-4 h-4 text-cyan-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1">{t('app_pin_taskbar_title')}</h4>
                        <p className="text-[11px] text-slate-500 leading-snug">{t('app_pin_taskbar_desc')}</p>
                      </div>
                      <ToggleSwitch
                        checked={editForm.pinToTaskbar}
                        onChange={() => setEditForm(prev => ({ ...prev, pinToTaskbar: !prev.pinToTaskbar }))}
                        ariaLabel={t('app_pin_taskbar_title')}
                        className="mt-0.5"
                      />
                    </div>
                  </div>

                  {/* Launch as Admin Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 shrink-0">
                        <Lock className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1">{t('app_admin_title')}</h4>
                        <p className="text-[11px] text-slate-500 leading-snug">{t('app_admin_desc')}</p>
                      </div>
                      <ToggleSwitch
                        checked={editForm.isAdmin}
                        onChange={() => setEditForm(prev => ({ ...prev, isAdmin: !prev.isAdmin }))}
                        ariaLabel={t('app_admin_title')}
                        className="mt-0.5"
                      />
                    </div>
                  </div>

                  {/* Custom App Hotkey Recorder Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20 shrink-0">
                          <Keyboard className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1 text-left">{t('app_shortcut_title')}</h4>
                          <p className="text-[11px] text-slate-500 text-left leading-snug">{t('app_shortcut_desc')}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-pressed={isRecordingAppShortcut}
                        onClick={() => setIsRecordingAppShortcut(true)}
                        onKeyDown={(e) => {
                          if (!isRecordingAppShortcut) return;
                          e.preventDefault();
                          e.stopPropagation();
                          const result = shortcutFromKeyEvent(e);
                          if (result.status === 'cancel') {
                            setIsRecordingAppShortcut(false);
                            return;
                          }
                          if (result.status === 'complete') {
                            setEditForm(prev => ({ ...prev, shortcut: result.shortcut }));
                            setIsRecordingAppShortcut(false);
                            return;
                          }
                          if (result.status === 'invalid') {
                            setNotification({ message: t('shortcut_recording_needs_modifier'), type: 'error' });
                          }
                        }}
                        onBlur={() => setIsRecordingAppShortcut(false)}
                        className={`min-w-0 flex-1 text-center px-3 py-2.5 rounded-lg text-xs font-mono outline-none transition-all ${
                          isRecordingAppShortcut
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                            : 'bg-black/30 text-slate-300 hover:bg-white/5 border border-white/10'
                        }`}
                      >
                        {isRecordingAppShortcut ? t('app_shortcut_recording') : (editForm.shortcut || t('shortcut_disabled'))}
                      </button>
                      <ShortcutActionButton
                        icon={BrushCleaning}
                        label={t('shortcut_clear')}
                        disabled={!editForm.shortcut}
                        onClick={() => {
                          setIsRecordingAppShortcut(false);
                          setEditForm(previous => ({ ...previous, shortcut: '' }));
                        }}
                      />
                    </div>
                    {isRecordingAppShortcut && (
                      <p role="status" className="text-[11px] text-amber-300/80 leading-snug">{t('shortcut_recording_hint')}</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Main form panel */}
            <div className="w-[420px] max-w-[100vw] h-full bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Tooltip label={advancedOptionsOpen ? t('app_advanced_hide') : t('app_advanced_show')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setAdvancedOptionsOpen(prev => !prev)}
                      className={`p-1.5 rounded-lg border transition-all shrink-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                        advancedOptionsOpen
                          ? 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10'
                          : 'border-white/10 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/10'
                      }`}
                    >
                      {advancedOptionsOpen
                        ? <SlidersHorizontal className="w-4 h-4" />
                        : <ChevronLeft className="w-4 h-4" />}
                    </button>
                  </Tooltip>
                  <h2 id="app-drawer-title" className="text-sm font-cyber font-bold text-white tracking-widest truncate">
                    {isAddingApp ? t('app_add_title') : t('app_edit_title')}
                  </h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Tooltip label={t('confirm_reset_btn_cancel')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => { setEditingApp(null); setIsAddingApp(false); setIsResolvingIcon(false); setBrowseDropdownOpen(false); }}
                      aria-label={t('confirm_reset_btn_cancel')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </Tooltip>
                </div>
              </div>

              <div ref={modalScrollContainerRef} className="p-5 overflow-y-auto overflow-x-hidden custom-scrollbar flex-1 space-y-5">
                {/* Informative / friendly card describing supported shortcut types */}
                {isAddingApp && !openedViaDrop && (
                  <div className="bg-gradient-to-br from-white/[0.04] to-cyan-950/20 border border-cyan-500/25 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.25)] min-w-0">
                    <button
                      type="button"
                      onClick={() => setIsAddGuideExpanded(prev => !prev)}
                      onKeyDown={event => { if (event.key === 'Enter') event.stopPropagation(); }}
                      aria-expanded={isAddGuideExpanded}
                      aria-controls="app-add-guide-content"
                      className="flex w-full items-center gap-2 rounded-xl p-3.5 text-left text-cyan-300 transition-colors hover:bg-cyan-500/5 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
                    >
                      <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-xs font-cyber font-bold tracking-wide leading-tight">
                        {t('app_add_guide_title')}
                      </span>
                      <ChevronDown aria-hidden="true" className={`size-4 shrink-0 transition-transform duration-200 ${isAddGuideExpanded ? 'rotate-180' : 'text-slate-400'}`} />
                    </button>

                    <motion.div
                      id="app-add-guide-content"
                      initial={false}
                      animate={{ height: isAddGuideExpanded ? 'auto' : 0, opacity: isAddGuideExpanded ? 1 : 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      aria-hidden={!isAddGuideExpanded}
                      className="overflow-hidden"
                    >
                      <div className="px-3.5 pb-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2.5">
                          {/* Apps & Scripts */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <Package className="w-3.5 h-3.5 text-violet-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_apps_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_apps_desc')}
                              </div>
                            </div>
                          </div>

                          {/* System Folders */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <Folder className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_folders_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_folders_desc')}
                              </div>
                            </div>
                          </div>

                          {/* Web Links / URLs */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <Globe className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_urls_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_urls_desc')}
                              </div>
                            </div>
                          </div>

                          {/* Files & Documents */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <FileText className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_docs_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_docs_desc')}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-400/90 italic flex items-center gap-1.5 border-t border-white/5 pt-2">
                          <Sparkles className="w-2.5 h-2.5 text-cyan-400/70 shrink-0" />
                          <span>{t('app_add_guide_tip')}</span>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
                {isAddingApp && !openedViaDrop && <StoreImporterCard t={t} onOpen={openStoreImporter} />}

                <div className="space-y-4 min-w-0">
                  {/* Name field */}
                  <div>
                    <label className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_name')}</label>
                    <input
                      type="text"
                      className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus:border-blue-500/50 transition-colors"
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                      onContextMenu={handleInputContextMenu}
                      placeholder={t('app_name_placeholder')}
                    />
                  </div>

                  {/* Shortcut path field */}
                  <div>
                    <label htmlFor="shortcut-target" className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_path')}</label>
                    <div className="flex gap-2 min-w-0">
                      {hasPackagedAppTarget && !isEditingAppTarget ? (
                        <Tooltip label={<span className="block max-w-[min(24rem,80vw)] whitespace-normal break-all font-mono">{editForm.path.trim()}</span>} placement="top">
                          <button
                            id="shortcut-target"
                            type="button"
                            aria-label={`${t('app_target_store')}. ${t('app_target_edit')}`}
                            onClick={() => setIsEditingAppTarget(true)}
                            onKeyDown={event => { if (event.key === 'Enter') event.stopPropagation(); }}
                            className="group flex flex-1 min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-left text-xs font-medium leading-snug text-slate-100 transition-colors hover:border-cyan-500/35 focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                          >
                            <PackagePlus className="size-4 shrink-0 text-cyan-300" aria-hidden="true" />
                            <span className="min-w-0 flex-1">{t('app_target_store')}</span>
                            <Pencil className="size-3 shrink-0 text-slate-400 group-hover:text-cyan-300" aria-hidden="true" />
                          </button>
                        </Tooltip>
                      ) : (
                        <input
                          id="shortcut-target"
                          type="text"
                          autoFocus={hasPackagedAppTarget}
                          className="flex-1 min-w-0 bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus:border-blue-500/50 transition-colors font-mono"
                          value={editForm.path}
                          onFocus={() => setIsEditingAppTarget(true)}
                          onBlur={() => setIsEditingAppTarget(false)}
                          onChange={(e) => setEditForm(prev => ({ ...prev, path: e.target.value }))}
                          onContextMenu={handleInputContextMenu}
                          placeholder={t('app_path_placeholder')}
                        />
                      )}
                      <div
                        className="relative shrink-0"
                        ref={browseDropdownRef}
                        onMouseEnter={handleBrowseContainerMouseEnter}
                        onMouseLeave={handleBrowseContainerMouseLeave}
                      >
                        <div
                          className={`inline-flex items-stretch rounded-lg border transition-all text-xs font-cyber shrink-0 overflow-hidden ${
                            browseDropdownOpen
                              ? 'border-cyan-500/50 bg-cyan-500/10 shadow-[0_0_15px_rgba(34,211,238,0.25)]'
                              : 'border-white/10 hover:border-cyan-500/30 bg-white/5'
                          }`}
                        >
                          {/* Main Browse Action Button (default/last used mode) */}
                          <Tooltip label={browseDropdownOpen ? null : (lastBrowseMode === 'folder' ? t('browse_folder_desc') : t('browse_file_desc'))} placement="top">
                            <button
                              type="button"
                              onClick={handleMainBrowseClick}
                              disabled={isResolvingIcon}
                              className="flex items-center justify-center gap-1.5 px-3 py-2 text-slate-300 hover:text-cyan-300 hover:bg-cyan-500/15 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-wait active:scale-[0.98]"
                            >
                              {lastBrowseMode === 'folder' ? (
                                <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                              ) : (
                                <FolderSearch className="w-4 h-4 text-cyan-400 shrink-0" />
                              )}
                              <span>{t('btn_browse')}</span>
                            </button>
                          </Tooltip>

                          {/* Internal Divider */}
                          <div className="w-[1px] bg-white/10 my-1.5 self-stretch shrink-0" />

                          {/* Chevron trigger (Hover/Click to open dropdown) */}
                          <Tooltip label={browseDropdownOpen ? null : t('tooltip_browse_options')} placement="top">
                            <button
                              type="button"
                              aria-label={t('tooltip_browse_options')}
                              onClick={() => {
                                if (browseHoverTimeoutRef.current) clearTimeout(browseHoverTimeoutRef.current);
                                if (browseDropdownOpen && isBrowsePinnedRef.current) {
                                  isBrowsePinnedRef.current = false;
                                  setBrowseDropdownOpen(false);
                                } else {
                                  isBrowsePinnedRef.current = true;
                                  setBrowseDropdownOpen(true);
                                }
                              }}
                              onMouseEnter={() => {
                                if (browseHoverTimeoutRef.current) clearTimeout(browseHoverTimeoutRef.current);
                                setBrowseDropdownOpen(true);
                              }}
                              disabled={isResolvingIcon}
                              className={`flex items-center justify-center px-2 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/15 cursor-pointer transition-colors disabled:opacity-50 active:scale-95 ${
                                browseDropdownOpen ? 'bg-cyan-500/20 text-cyan-300' : ''
                              }`}
                              aria-haspopup="true"
                              aria-expanded={browseDropdownOpen}
                            >
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${browseDropdownOpen ? 'rotate-180 text-cyan-300' : ''}`} />
                            </button>
                          </Tooltip>
                        </div>

                        <AnimatePresence>
                          {browseDropdownOpen && (
                            <motion.div
                              ref={browseDropdownMenuRef}
                              initial={{ opacity: 0, scale: 0.95, y: -4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -4 }}
                              transition={{ duration: 0.12 }}
                              onMouseEnter={handleBrowseContainerMouseEnter}
                              className="absolute right-0 top-full mt-1.5 z-[70] w-64 p-1.5 rounded-xl bg-[#0c121e]/95 backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none before:content-[''] before:absolute before:-top-3 before:left-0 before:right-0 before:h-3"
                              role="menu"
                            >
                              <button
                                type="button"
                                onClick={() => selectBrowseMode('file')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors text-left group/item cursor-pointer ${
                                  lastBrowseMode === 'file'
                                    ? 'bg-cyan-500/15 text-cyan-200'
                                    : 'text-slate-200 hover:text-cyan-300 hover:bg-cyan-500/10'
                                }`}
                                role="menuitem"
                              >
                                <div className="p-1 rounded-md bg-white/5 group-hover/item:bg-cyan-500/20 transition-colors shrink-0">
                                  <File className="w-3.5 h-3.5 text-cyan-400 group-hover/item:scale-110 transition-transform shrink-0" />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <span className="font-medium leading-snug">{t('browse_file')}</span>
                                  <span className="text-[11px] text-slate-400 leading-tight mt-0.5">{t('browse_file_desc')}</span>
                                </div>
                                {lastBrowseMode === 'file' && (
                                  <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => selectBrowseMode('folder')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors text-left group/item cursor-pointer ${
                                  lastBrowseMode === 'folder'
                                    ? 'bg-amber-500/15 text-amber-200'
                                    : 'text-slate-200 hover:text-amber-300 hover:bg-amber-500/10'
                                }`}
                                role="menuitem"
                              >
                                <div className="p-1 rounded-md bg-white/5 group-hover/item:bg-amber-500/20 transition-colors shrink-0">
                                  <Folder className="w-3.5 h-3.5 text-amber-400 group-hover/item:scale-110 transition-transform shrink-0" />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <span className="font-medium leading-snug">{t('browse_folder')}</span>
                                  <span className="text-[11px] text-slate-400 leading-tight mt-0.5">{t('browse_folder_desc')}</span>
                                </div>
                                {lastBrowseMode === 'folder' && (
                                  <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {!isElectron && (
                          <>
                            <input
                              ref={webFileInputRef}
                              type="file"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setEditForm(prev => ({
                                    ...prev,
                                    path: `C:\\Local\\${file.name}`,
                                    name: prev.name || file.name,
                                  }));
                                }
                              }}
                            />
                            <input
                              ref={webFolderInputRef}
                              type="file"
                              webkitdirectory=""
                              directory=""
                              className="hidden"
                              onChange={(e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) {
                                  const folderName = files[0].webkitRelativePath?.split('/')[0] || files[0].name || 'Carpeta';
                                  setEditForm(prev => ({
                                    ...prev,
                                    path: `C:\\Local\\${folderName}`,
                                    name: prev.name || folderName,
                                  }));
                                }
                              }}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Icon path field — when resolving or an icon is present */}
                  {(editForm.iconPath || isResolvingIcon) && (
                  <div>
                    <label className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_icon')}</label>
                    <div className="flex gap-3 items-center min-w-0">
                      <div className="w-11 h-11 bg-black/40 border border-white/10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden shadow-inner group">
                         {isResolvingIcon ? (
                           <div className="w-5 h-5 border-2 border-cyan-500/25 border-t-cyan-400 rounded-full animate-spin" />
                         ) : (
                           <img src={editForm.iconPath} alt={t('icon_preview_alt')} className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]" />
                         )}
                      </div>
                      <div className="flex-1 flex gap-2 min-w-0">
                        <input
                          type="text"
                          value={
                            isResolvingIcon
                              ? t('app_icon_resolving')
                              : editForm.iconPath.startsWith('data:image') || editForm.iconPath.startsWith('local-resource://')
                                ? t('app_icon_extracted')
                                : editForm.iconPath
                          }
                          readOnly={isResolvingIcon || editForm.iconPath.startsWith('data:image') || editForm.iconPath.startsWith('local-resource://')}
                          onChange={(e) => setEditForm({ ...editForm, iconPath: e.target.value })}
                          onContextMenu={handleInputContextMenu}
                          placeholder={t('app_icon_placeholder')}
                          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/20 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus:border-blue-500/50 transition-colors truncate"
                        />
                        {isElectron ? (
                          <>
                            {editForm.path && (
                              <Tooltip label={t('app_edit_refresh_icon')} placement="top">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!editForm.path) return;
                                    setIsResolvingIcon(true);
                                    try {
                                      const res = await window.electronAPI!.refreshAppIcon(editForm.path);
                                      if (res && res.success && res.iconPath) {
                                        setEditForm(prev => ({ ...prev, iconPath: res.iconPath! }));
                                        setNotification({
                                          message: t('ctx_icon_refreshed'),
                                          type: 'success'
                                        });
                                      } else {
                                        setNotification({
                                          message: res?.error || (t('notif_icon_get_failed')),
                                          type: 'error'
                                        });
                                      }
                                    } catch (err) {
                                      console.error('[ICONS] Edit modal refresh icon error:', err);
                                    } finally {
                                      setIsResolvingIcon(false);
                                    }
                                  }}
                                  disabled={isResolvingIcon}
                                  className="flex items-center justify-center bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors border border-white/5 shrink-0 disabled:opacity-50 disabled:cursor-wait"
                                >
                                  <RefreshCw className={`w-4 h-4 ${isResolvingIcon ? 'animate-spin text-cyan-400' : 'text-slate-300'}`} />
                                </button>
                              </Tooltip>
                            )}
                            <Tooltip label={t('tooltip_browse_icon')} placement="top">
                              <button
                                onClick={async () => {
                                  const filePath = await window.electronAPI!.selectImage();
                                  if (!filePath) return;
                                  setIsResolvingIcon(true);
                                  try {
                                    const dataUrl = await window.electronAPI!.getImageData(filePath);
                                    if (dataUrl) setEditForm(prev => ({ ...prev, iconPath: dataUrl }));
                                  } finally {
                                    setIsResolvingIcon(false);
                                  }
                                }}
                                disabled={isResolvingIcon}
                                className="flex items-center justify-center gap-1.5 bg-white/5 hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-300 px-3.5 py-2 rounded-lg text-xs font-cyber font-medium tracking-wide cursor-pointer transition-all border border-white/10 hover:border-cyan-500/30 shrink-0 disabled:opacity-50 disabled:cursor-wait active:scale-95"
                              >
                                {isResolvingIcon
                                  ? <div className="w-4 h-4 border-2 border-white/20 border-t-cyan-400 rounded-full animate-spin" />
                                  : <FolderSearch className="w-4 h-4 text-cyan-400 shrink-0" />}
                                <span>{t('btn_browse')}</span>
                              </button>
                            </Tooltip>
                          </>
                        ) : (
                          <Tooltip label={t('tooltip_browse_icon')} placement="top">
                            <label className="flex items-center justify-center gap-1.5 bg-white/5 hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-300 px-3.5 py-2 rounded-lg text-xs font-cyber font-medium tracking-wide cursor-pointer transition-all border border-white/10 hover:border-cyan-500/30 shrink-0 active:scale-95">
                              <FolderSearch className="w-4 h-4 text-cyan-400 shrink-0" />
                              <span>{t('btn_browse')}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const objectUrl = URL.createObjectURL(file);
                                    setEditForm(prev => ({ ...prev, iconPath: objectUrl }));
                                  }
                                }}
                              />
                            </label>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Category Field */}
                  <div>
                    <label className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_category')}</label>
                    <CustomSelect
                      value={resolveCategoryStorageValue(editForm.category, categories, language)}
                      onChange={(val) => setEditForm(prev => ({ ...prev, category: val }))}
                      ariaLabel={t('app_field_category')}
                      triggerClassName="bg-black/30 rounded-lg px-4 py-2 text-sm text-white"
                      options={editableCategoryOptions}
                    />
                  </div>
                </div>

              </div>

              <div className="px-5 py-4 border-t border-cyan-500/20 flex justify-end gap-3 bg-black/20">
                <button
                  type="button"
                  onClick={() => { setEditingApp(null); setIsAddingApp(false); setOpenedViaDrop(false); setIsResolvingIcon(false); setBrowseDropdownOpen(false); }}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/30 transition-all cursor-pointer inline-flex items-center gap-2 active:scale-95"
                >
                  <span>{t('app_cancel')}</span>
                  <EscKeyBadge label={t('key_escape')} />
                </button>
                <button
                  type="button"
                  onClick={submitAppForm}
                  disabled={!canSubmitAppForm}
                  className="px-4 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-xl font-cyber font-bold text-sm shadow-[0_0_15px_rgba(34,211,238,0.2)] transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:shadow-none disabled:hover:bg-cyan-500/20 disabled:active:scale-100"
                >
                  <span>{isAddingApp ? t('app_add_submit') : t('app_edit_submit')}</span>
                  <EnterKeyBadge label={t('key_enter')} variant="primary" />
                </button>
              </div>
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>

      <StoreImporterModal
        locale={intlLocale}
        open={isStoreImporterOpen}
        onClose={closeStoreImporter}
        addedPaths={addedStorePaths}
        category={resolvedUwpImportCategory}
        categoryOptions={editableCategoryOptions}
        onCategoryChange={setUwpImportCategory}
        onImport={confirmUwpImport}
        t={t}
      />

      {/* --- SETTINGS DRAWER --- */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            data-no-hide
            className={`fixed inset-0 z-50 transition-all duration-200 ${
              isPeeking ? 'bg-transparent backdrop-blur-none pointer-events-auto' : 'bg-black/60 backdrop-blur-sm'
            }`}
            style={isPeeking ? { backgroundColor: 'transparent', backdropFilter: 'none', WebkitBackdropFilter: 'none' } : undefined}
            onClick={(e) => { e.stopPropagation(); setIsSettingsOpen(false); }}
          />
            <motion.div 
              ref={settingsPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-title"
              tabIndex={-1}
              initial={{ x: '100%', opacity: 0.9 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              data-no-hide
              onClick={(e) => e.stopPropagation()}
              data-cyberbot-obstacle="right"
              className={`fixed right-0 top-0 bottom-0 w-[840px] max-w-[100vw] z-50 settings-panel bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 overflow-hidden flex flex-col select-none outline-none transition-shadow duration-200 ${
                isPeeking ? 'shadow-[-16px_0_48px_rgba(0,0,0,0.85)]' : 'shadow-2xl'
              }`}
            >
              <div className="px-6 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <Settings className="w-5 h-5 text-cyan-400" />
                  <h2 id="settings-title" className="text-sm font-brand font-bold text-white tracking-widest text-left">{t('settings_title')}</h2>
                </div>
                <Tooltip label={t('tooltip_close')} placement="bottom">
                  <button 
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    aria-label={t('tooltip_close')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </Tooltip>
              </div>

              <div className="flex flex-col md:flex-row flex-1 min-h-0">
                {/* Left Sidebar Navigation: stacked tab bar below md, rail at md and up */}
                <div className="w-full md:w-[210px] min-w-0 border-b md:border-b-0 md:border-r border-white/5 bg-black/20 flex flex-col py-3 shrink-0 select-none">
                  <SettingsSearch query={settingsSearchQuery} onQueryChange={setSettingsSearchQuery}
                    tabs={settingsSearchTabs} activeTab={settingsTab} onSelectTab={setSettingsTab}
                    captureFindShortcut={!isRecordingShortcut && !isRecordingCyberBotShortcut && !isRecordingAppShortcut}
                    onMatches={handleSettingsSearchMatches} contentRef={settingsContentRef} inputRef={settingsSearchInputRef} t={t} />
                  <div role="tablist" aria-labelledby="settings-title" className="flex flex-row md:flex-col flex-1 min-h-0 overflow-x-auto md:overflow-y-auto custom-scrollbar">
                    {visibleSettingsTabIds.map(id => {
                      const { label, icon: IconComponent } = SETTINGS_TABS[id];
                      const active = settingsTab === id;
                      return (
                        <button
                          key={id}
                          id={`settings-tab-${id}`}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-controls={`settings-panel-${id}`}
                          tabIndex={active ? 0 : -1}
                          onClick={() => setSettingsTab(id)}
                          onKeyDown={event => handleSettingsTabKeyDown(event, id)}
                          className={`flex items-center gap-2.5 px-4 py-3.5 text-[13px] font-cyber font-semibold transition-all text-left border-b-2 md:border-b-0 border-l-0 md:border-l-2 whitespace-nowrap shrink-0 group ${
                            active
                              ? 'border-cyan-400 text-cyan-400 bg-cyan-500/5'
                              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.01]'
                          }`}
                        >
                          <IconComponent className="settings-inline-icon w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t(label)}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-auto pt-3 px-3 shrink-0 border-t border-white/5 relative">
                    {settingsSavePulse > 0 && (
                      <span key={`sep-${settingsSavePulse}`} className="settings-save-separator-pulse" aria-hidden="true" />
                    )}
                    <div className={`settings-saved-slot${settingsSavePulse > 0 ? ' open' : ''}`} aria-live="polite">
                      <div className="settings-saved-slot-inner">
                        {settingsSavePulse > 0 && (
                          <div key={settingsSavePulse} className="settings-saved-pill">
                            <span className="settings-saved-pill-dot" aria-hidden="true" />
                            <span>{t('settings_saved')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="w-full py-2.5 rounded-xl text-[13px] font-cyber font-semibold tracking-wide text-slate-400 hover:text-slate-200 bg-black/30 hover:bg-white/[0.04] border border-white/10 hover:border-white/15 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{t('tooltip_close')}</span>
                      <EscKeyBadge label={t('key_escape')} />
                    </button>
                  </div>
                </div>

                {/* Right Scrollable Panel Content */}
                <div ref={settingsContentRef} key={settingsTab} className="p-4 sm:p-6 custom-scrollbar flex-1 min-h-0 min-w-0 text-slate-300 overflow-y-auto space-y-6">
                  <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-white/5 pb-4">
                    <div className="min-w-0 flex-1 basis-64 space-y-2 text-left">
                      <h3 className="settings-section-title settings-page-title">
                        <SettingsTabIcon aria-hidden="true" />
                        {t(settingsTabLabel)}
                      </h3>
                      <p className="settings-page-desc">{t(settingsTabDescription)}</p>
                    </div>
                    {(settingsSearching || settingsTab === 'indexer') && (
                      <section data-settings-search-skip hidden={settingsTab !== 'indexer'} className="shrink-0">
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-cyber font-bold border tracking-wider ${
                            indexerSettings.enabled
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.12)]'
                              : 'bg-slate-800/80 text-slate-400 border-slate-700'
                          }`}
                        >
                          {indexerSettings.enabled ? t('idx_status_online') : t('idx_status_offline')}
                        </span>
                        <ToggleSwitch
                          checked={indexerSettings.enabled}
                          onChange={() => handleToggleIndexer(!indexerSettings.enabled)}
                          ariaLabel={t('idx_title')}
                        />
                      </div>
                      </section>
                    )}
                  </header>

                {(settingsSearching || settingsTab === 'general') && (<section id="settings-panel-general" role="tabpanel" aria-labelledby="settings-tab-general" data-settings-search-tab="general" hidden={settingsTab !== 'general'} className="space-y-6">
                {/* Language Selection Config */}
                <div className="space-y-3">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 className="settings-section-title">
                        <Globe aria-hidden="true" />
                        {t('general_language')}
                      </h3>
                      <p className="settings-section-desc">{t('general_languageSectionDesc')}</p>
                    </div>
                  </div>
                  <div className="settings-choice-group">
                    {LANGUAGES.map(item => {
                      const isActive = language === item.code;
                      return (
                        <button
                          key={item.code}
                          onClick={() => {
                            handleLanguageChange(item.code);
                            setNotification({ message: translations[item.code].notif_language_changed, type: 'success' });
                          }}
                          aria-pressed={isActive}
                          className="settings-option flex-1"
                        >
                          {item.nativeName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-6 settings-card">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="settings-icon" aria-hidden="true">
                      <Trash2 />
                    </div>
                    <div className="min-w-0">
                      <h4 className="settings-row-title">{t('general_confirm_delete_apps')}</h4>
                      <p className="settings-row-desc">{t('general_confirm_delete_apps_desc')}</p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={confirmBeforeDeletingApps}
                    onChange={() => setAppDeleteConfirmationPreference(!confirmBeforeDeletingApps)}
                    ariaLabel={t('general_confirm_delete_apps')}
                  />
                </div>

                {/* Keyboard Shortcut Config */}
                <div className="space-y-3">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 className="settings-section-title">
                        <Keyboard aria-hidden="true" />
                        {t('general_shortcut')}
                      </h3>
                      <p className="settings-section-desc">{t('general_shortcutSectionDesc')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={isRecordingShortcut}
                      onClick={() => setIsRecordingShortcut(true)}
                      onKeyDown={(e) => {
                        if (!isRecordingShortcut) return;
                        e.preventDefault();
                        e.stopPropagation();
                        const result = shortcutFromKeyEvent(e);
                        if (result.status === 'cancel') {
                          setIsRecordingShortcut(false);
                          return;
                        }
                        if (result.status === 'complete') {
                          setActivationShortcut(result.shortcut);
                          setIsRecordingShortcut(false);
                          return;
                        }
                        if (result.status === 'invalid') {
                          setNotification({ message: t('shortcut_recording_needs_modifier'), type: 'error' });
                        }
                      }}
                      onBlur={() => setIsRecordingShortcut(false)}
                      className={`flex-1 text-center px-4 py-3 rounded-xl text-sm font-medium outline-none transition-all ${
                        isRecordingShortcut 
                          ? 'settings-recording-state' 
                          : 'bg-black/40 text-slate-300 hover:bg-white/5 border border-white/10 shadow-inner'
                      }`}
                    >
                      {isRecordingShortcut ? t('general_shortcut_rec') : (activationShortcut || t('shortcut_disabled'))}
                    </button>
                    <ShortcutActionButton
                      icon={BrushCleaning}
                      label={t('shortcut_clear')}
                      disabled={!activationShortcut}
                      onClick={() => {
                        setIsRecordingShortcut(false);
                        setActivationShortcut('');
                      }}
                    />
                    <ShortcutActionButton
                      icon={RotateCcw}
                      label={t('general_shortcut_reset')}
                      onClick={() => {
                        setIsRecordingShortcut(false);
                        setActivationShortcut(DEFAULT_ACTIVATION_SHORTCUT);
                      }}
                    />
                  </div>
                  {isRecordingShortcut && (
                    <p role="status" className="text-xs text-amber-300">{t('shortcut_recording_hint')}</p>
                  )}
                </div>

                {/* Monitor Selection */}
                <div className="space-y-3">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 className="settings-section-title">
                        <Monitor aria-hidden="true" />
                        {t('general_monitor')}
                      </h3>
                      <p className="settings-section-desc">{t('general_monitorSectionDesc')}</p>
                    </div>
                  </div>
                  <div className="settings-choice-group flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMonitor('follow-cursor');
                        localStorage.setItem('selectedMonitor', 'follow-cursor');
                        if (isElectron) {
                          window.electronAPI!.setMonitor('follow-cursor');
                        }
                      }}
                      aria-pressed={selectedMonitor === 'follow-cursor'}
                      className="settings-option flex-1 min-w-[140px]"
                    >
                      {t('general_monitor_follow')}
                    </button>
                    {monitors.map((mon, index) => (
                      <button
                        key={mon.id}
                        type="button"
                        onClick={() => {
                          setSelectedMonitor(mon.id);
                          localStorage.setItem('selectedMonitor', mon.id);
                          if (isElectron) {
                            window.electronAPI!.setMonitor(mon.id);
                          }
                        }}
                        aria-pressed={selectedMonitor === mon.id}
                        className="settings-option flex-1 min-w-[100px]"
                      >
                        {t(mon.isPrimary ? 'monitor_preview_primary' : 'monitor_preview', { number: String(index + 1) })}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Help Tooltips Section */}
                <div className="flex items-center justify-between gap-6 settings-card">
                  <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                    <div className="settings-icon" aria-hidden="true">
                      <HelpCircle />
                    </div>
                    <div className="min-w-0">
                      <h4 className="settings-row-title">{t('general_tooltips')}</h4>
                      <p className="settings-row-desc">{t('general_tooltips_desc')}</p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={enableTooltips}
                    onChange={() => {
                      const next = !enableTooltips;
                      setEnableTooltips(next);
                      if (!next) {
                        window.dispatchEvent(new CustomEvent('cyber-hide-tooltips'));
                      }
                    }}
                    ariaLabel={t('general_tooltips')}
                  />
                </div>

                {/* Hotspots Section */}
                <div className="space-y-4">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 className="settings-section-title">
                        <MousePointer2 aria-hidden="true" />
                        {t('general_hotspots')}
                      </h3>
                      <p className="settings-section-desc">{t('general_hotspotsDesc')}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-4 settings-card">
                    <div className="flex flex-col md:flex-row gap-6 items-center">
                      
                      {/* Interactive Screen Preview */}
                      <div className="relative w-48 h-32 bg-black/40 border-2 border-white/10 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                        <Monitor className="absolute text-slate-700 w-16 h-16 opacity-50" />
                        
                        {/* Corners */}
                        {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const).map((corner) => (
                          <button
                            key={corner}
                            aria-label={t(HOTSPOT_CORNER_LABEL_KEYS[corner])}
                            onClick={() => {
                              if (hotspotCorners.includes(corner)) {
                                setHotspotCorners(hotspotCorners.filter(c => c !== corner));
                              } else {
                                setHotspotCorners([...hotspotCorners, corner]);
                              }
                            }}
                            className={`absolute w-10 h-10 flex items-center justify-center transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                              hotspotCorners.includes(corner) 
                                ? 'bg-cyan-500/30 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] z-10' 
                                : 'bg-white/5 border-white/20 hover:bg-white/10'
                            } ${
                              corner === 'top-left' ? 'top-0 left-0 rounded-br-2xl border-b border-r' :
                              corner === 'top-right' ? 'top-0 right-0 rounded-bl-2xl border-b border-l' :
                              corner === 'bottom-left' ? 'bottom-0 left-0 rounded-tr-2xl border-t border-r' :
                              'bottom-0 right-0 rounded-tl-2xl border-t border-l'
                            }`}
                          >
                            <div className={`w-2.5 h-2.5 rounded-full ${hotspotCorners.includes(corner) ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-slate-500'}`} />
                          </button>
                        ))}
                      </div>

                      <div className="flex-1 space-y-4 w-full">
                        <div>
                          <h4 className="text-sm font-medium text-slate-200 mb-1">{t('general_hotspots_corners')}</h4>
                          <p className="settings-row-desc">{t('general_hotspots_corners_desc')}</p>
                        </div>
                        
                        <div className="space-y-2 pt-2 border-t border-white/5">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-slate-300">{t('general_hotspots_delay')}</span>
                            <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">{hotspotDelay}ms</span>
                          </div>
                          <input 
                            type="range" 
                            min="0" 
                            max="1000" 
                            step="50"
                            value={hotspotDelay}
                            onChange={(e) => setHotspotDelay(parseInt(e.target.value))}
                            className="settings-slider w-full mt-3"
                          />
                          <p className="text-[11px] text-slate-400 text-right mt-1">{t('general_hotspots_delay_desc')}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-6 w-full">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <Monitor />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('general_hotspots_disable_fullscreen')}</h4>
                          <p className="settings-row-desc">{t('general_hotspots_disable_fullscreen_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={hotspotsDisableInFullscreen}
                        onChange={() => setHotspotsDisableInFullscreen(!hotspotsDisableInFullscreen)}
                        ariaLabel={t('general_hotspots_disable_fullscreen')}
                      />
                    </div>
                  </div>
                </div>

                </section>)}

                {(settingsSearching || settingsTab === 'appearance') && (<section id="settings-panel-appearance" role="tabpanel" aria-labelledby="settings-tab-appearance" data-settings-search-tab="appearance" hidden={settingsTab !== 'appearance'} className="space-y-6">
                {/* Theme and accent tint share one card: the theme preview is
                    painted with the tint, so the two choices read together. */}
                <div className="settings-card appearance-card space-y-5">
                {/* Surface Theme Selector */}
                <div className="space-y-3">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 id="settings-surface-theme" className="settings-section-title">
                        <Layers aria-hidden="true" />
                        {t('app_surface_title')}
                      </h3>
                      <p className="settings-section-desc">{t('app_surface_desc')}</p>
                    </div>
                  </div>
                  <div role="group" aria-labelledby="settings-surface-theme" className="surface-theme-grid">
                    {([
                      { id: 'default', label: t('app_surface_default') },
                      { id: 'gray', label: t('app_surface_gray') },
                      { id: 'light', label: t('app_surface_light') },
                    ] as const).map(option => {
                      const active = surfaceTheme === option.id;
                      const previewFace = accentTintForSurface(accentTint, option.id);
                      const previewStyle = {
                        '--preview-accent': previewFace.accent,
                        '--preview-accent-rgb': previewFace.rgb,
                      } as React.CSSProperties;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setSurfaceTheme(option.id)}
                          aria-pressed={active}
                          className="surface-theme-card"
                        >
                          <span aria-hidden="true" style={previewStyle} className={`surface-theme-preview surface-theme-preview--${option.id}`}>
                            <span className="surface-theme-preview-rail">
                              <span className="surface-theme-preview-line surface-theme-preview-line--accent" />
                              <span className="surface-theme-preview-line" />
                              <span className="surface-theme-preview-line" />
                            </span>
                            <span className="surface-theme-preview-main">
                              <span className="surface-theme-preview-search" />
                              <span className="surface-theme-preview-tiles">
                                <span className="surface-theme-preview-tile" />
                                <span className="surface-theme-preview-tile" />
                                <span className="surface-theme-preview-tile" />
                                <span className="surface-theme-preview-tile" />
                              </span>
                            </span>
                            <span className="surface-theme-preview-side">
                              <span className="surface-theme-preview-line" />
                              <span className="surface-theme-preview-line" />
                              <span className="surface-theme-preview-bot" />
                            </span>
                          </span>
                          <span className="surface-theme-card-footer">
                            <span className="surface-theme-card-label">{option.label}</span>
                            {active && <Check className="surface-theme-card-check" aria-hidden="true" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="appearance-divider" />

                {/* Accent Tint Selector (kept active across all surface themes) */}
                <div className="space-y-3">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 id="settings-accent-tint" className="settings-section-title">
                        <Palette aria-hidden="true" />
                        {t('app_tint_title')}
                      </h3>
                      <p className="settings-section-desc">{t('app_tint_desc')}</p>
                    </div>
                  </div>
                  <div
                    role="radiogroup"
                    aria-labelledby="settings-accent-tint"
                    className="accent-tint-row"
                    onKeyDown={e => {
                      let nextIdx: number | null = null;
                      const currentIdx = ACCENT_TINT_IDS.indexOf(accentTint);
                      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (currentIdx + 1) % ACCENT_TINT_IDS.length;
                      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (currentIdx - 1 + ACCENT_TINT_IDS.length) % ACCENT_TINT_IDS.length;
                      else if (e.key === 'Home') nextIdx = 0;
                      else if (e.key === 'End') nextIdx = ACCENT_TINT_IDS.length - 1;
                      if (nextIdx === null) return;
                      e.preventDefault();
                      const nextId = ACCENT_TINT_IDS[nextIdx];
                      setAccentTint(nextId);
                      const buttons = e.currentTarget.querySelectorAll('[role="radio"]');
                      (buttons[nextIdx] as HTMLElement | undefined)?.focus();
                    }}
                  >
                    {ACCENT_TINT_IDS.map(tintId => {
                      const checked = accentTint === tintId;
                      const swatchFace = accentTintForSurface(tintId, surfaceTheme);
                      const swatchStyle = {
                        '--swatch-color': swatchFace.accent,
                        '--swatch-rgb': swatchFace.rgb,
                      } as React.CSSProperties;
                      return (
                        <Tooltip key={tintId} label={t(ACCENT_TINT_LABEL_KEYS[tintId])} placement="top">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            aria-label={t(ACCENT_TINT_LABEL_KEYS[tintId])}
                            tabIndex={checked ? 0 : -1}
                            style={swatchStyle}
                            onClick={() => setAccentTint(tintId)}
                            className="accent-tint-option"
                          >
                            <span aria-hidden="true" className="accent-tint-swatch" />
                          </button>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
                </div>

                <div className="space-y-4 settings-section-divider">
                  {/* Scale Selection */}
                  <div className="space-y-3">
                    <div className="settings-section-header">
                      <div className="settings-section-heading">
                        <h3 className="settings-section-title">
                          <LayoutGrid aria-hidden="true" />
                          {t('general_scale')}
                        </h3>
                        <p className="settings-section-desc">{t('general_scaleSectionDesc')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="50" max="150"
                        value={cardScale}
                        onChange={(e) => setCardScale(Number(e.target.value))}
                        className="settings-slider flex-1"
                      />
                      <span className="text-xs text-cyan-400 font-mono w-10 text-right">{cardScale}%</span>
                    </div>
                  </div>

                  <div className="space-y-3 settings-section-divider">
                    <div className="settings-section-header">
                      <div className="settings-section-heading">
                        <h3 className="settings-section-title">
                          <Eye aria-hidden="true" />
                          {t('appearance_visible_items_title')}
                        </h3>
                        <p className="settings-section-desc">{t('appearance_visibleItemsDesc')}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {/* Header Clock Toggle */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <Clock />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('sys_show_header_clock')}</h4>
                            <p className="settings-row-desc">{t('sys_show_header_clock_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={showHeaderClock}
                          onChange={() => {
                            const newVal = !showHeaderClock;
                            setShowHeaderClock(newVal);
                            localStorage.setItem('showHeaderClock', newVal.toString());
                          }}
                          ariaLabel={t('sys_show_header_clock')}
                        />
                      </div>

                      {/* Footer System Uptime Toggle */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <Power />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('sys_show_footer_uptime')}</h4>
                            <p className="settings-row-desc">{t('sys_show_footer_uptime_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={showFooterUptime}
                          onChange={() => {
                            const newVal = !showFooterUptime;
                            setShowFooterUptime(newVal);
                            localStorage.setItem('showFooterUptime', newVal.toString());
                          }}
                          ariaLabel={t('sys_show_footer_uptime')}
                        />
                      </div>

                      {/* Footer Launch Counter Toggle */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <ChevronRight />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('sys_show_footer_launches')}</h4>
                            <p className="settings-row-desc">{t('sys_show_footer_launches_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={showFooterLaunches}
                          onChange={() => {
                            const newVal = !showFooterLaunches;
                            setShowFooterLaunches(newVal);
                            localStorage.setItem('showFooterLaunches', newVal.toString());
                          }}
                          ariaLabel={t('sys_show_footer_launches')}
                        />
                      </div>

                      {/* Footer Date & Time Toggle */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <Calendar />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('sys_show_footer_datetime')}</h4>
                            <p className="settings-row-desc">{t('sys_show_footer_datetime_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={showFooterDateTime}
                          onChange={() => {
                            const newVal = !showFooterDateTime;
                            setShowFooterDateTime(newVal);
                            localStorage.setItem('showFooterDateTime', newVal.toString());
                          }}
                          ariaLabel={t('sys_show_footer_datetime')}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Background Type Selector */}
                <div className="space-y-3 settings-section-divider">
                  <div className="settings-section-header">
                    <div className="settings-section-heading">
                      <h3 id="settings-background-type" className="settings-section-title">
                        <Wallpaper aria-hidden="true" />
                        {t('app_bg_type')}
                      </h3>
                      <p className="settings-section-desc">{t('app_bg_typeDesc')}</p>
                    </div>
                  </div>
                  <div role="group" aria-labelledby="settings-background-type" className="settings-choice-group flex-wrap">
                    {[
                      { id: 'image', icon: ImageIcon, label: t('app_bg_image') },
                      { id: 'gradient', icon: Palette, label: t('app_bg_gradient') }
                    ].map(type => (
                      <button
                        key={type.id}
                        onClick={() => {
                          setBgType(type.id as any);
                          triggerPeek();
                        }}
                        aria-pressed={bgType === type.id}
                        className="settings-option flex-1"
                      >
                        <type.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Specific Settings based on Type */}
                <div className="space-y-4">
                  {bgType === 'image' && (
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div className="settings-section-header">
                          <div className="settings-section-heading">
                            <h3 className="settings-section-title">
                              <ImageIcon aria-hidden="true" />
                              {t('app_bg_presets')}
                            </h3>
                            <p className="settings-section-desc">{t('app_bg_presets_hint')}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
                          {PRESET_IMAGES.map((img, i) => (
                            <button
                              key={img}
                              type="button"
                              onClick={() => {
                                setBgImage(img);
                                triggerPeek();
                              }}
                              aria-label={`${t('app_bg_image')} ${i + 1}`}
                              className={`aspect-video rounded-xl border-2 transition-all overflow-hidden relative cursor-pointer bg-[#0a0f18] ${
                                bgImage === img ? 'settings-preset-selected' : 'border-transparent hover:border-white/20'
                              }`}
                            >
                              <img
                                src={toPresetThumbnailUrl(surfaceTheme === 'light' ? lightPresetImage(img) : img)}
                                alt={`${t('app_bg_image')} ${i + 1}`}
                                decoding="async"
                                draggable={false}
                                className="w-full h-full object-cover block select-none"
                              />
                              {bgImage === img && <div className="absolute inset-0 settings-preset-overlay pointer-events-none" />}
                            </button>
                          ))}

                          {/* Custom browse slot (4th) */}
                          <div
                            className={`aspect-video rounded-xl border-2 transition-all overflow-hidden relative group/customslot ${
                              customSlotImage && bgImage === customSlotImage
                                ? 'settings-preset-selected'
                                : customSlotImage
                                  ? 'border-transparent hover:border-white/20'
                                  : 'border-dashed border-white/15 bg-black/40 hover:border-white/30 hover:bg-white/5'
                            }`}
                          >
                            {customSlotImage ? (
                              <>
                                {/* Representative Fallback placeholder (visible if image is loading or unavailable) */}
                                <div className="absolute inset-0 bg-[#0c121e] flex flex-col items-center justify-center text-slate-400 pointer-events-none p-2 text-center select-none">
                                  <ImageIcon className="w-6 h-6 text-slate-400/70 mb-1" />
                                  <span className="text-[11px] font-cyber text-slate-400 truncate max-w-full px-1">
                                    {customSlotImage.replace(/^.*[\\/]/, '')}
                                  </span>
                                </div>

                                {/* Custom image thumbnail button */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBgImage(customSlotImage);
                                    triggerPeek();
                                  }}
                                  className="absolute inset-0 w-full h-full cursor-pointer z-0 overflow-hidden"
                                  aria-label={t('app_bg_image')}
                                >
                                  {!customSlotImgError && (
                                    <img
                                      src={customSlotDataUrl || toThumbnailUrl(customSlotImage)}
                                      alt={t('app_bg_image')}
                                      decoding="async"
                                      draggable={false}
                                      onError={() => setCustomSlotImgError(true)}
                                      style={surfaceTheme === 'light' ? { filter: 'brightness(1.55) saturate(0.55)' } : undefined}
                                      className="w-full h-full object-cover block select-none"
                                    />
                                  )}
                                </button>

                                {/* Active selection accent tint overlay */}
                                {bgImage === customSlotImage && (
                                  <div className="absolute inset-0 settings-preset-overlay pointer-events-none z-[1]" />
                                )}

                                {/* Permanent small X button in corner (top-right) */}
                                <Tooltip label={t('app_bg_clear_custom')} placement="top">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const wasActive = bgImage === customSlotImage;
                                      setCustomSlotImage('');
                                      if (wasActive) {
                                        setBgImage(DEFAULT_BG_IMAGE);
                                        triggerPeek();
                                      }
                                    }}
                                    className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-black/75 hover:bg-red-500 text-slate-300 hover:text-white border border-white/20 hover:border-red-400 shadow-md flex items-center justify-center transition-all cursor-pointer group/clear"
                                    aria-label={t('app_bg_clear_custom')}
                                  >
                                    <X className="w-3 h-3 group-hover/clear:scale-110 transition-transform" />
                                  </button>
                                </Tooltip>

                                {/* Hover overlay with centered Examinar button */}
                                <div className="absolute inset-0 opacity-0 group-hover/customslot:opacity-100 group-focus-within/customslot:opacity-100 transition-opacity bg-black/60 backdrop-blur-[2px] flex items-center justify-center px-2 pointer-events-none group-hover/customslot:pointer-events-auto group-focus-within/customslot:pointer-events-auto z-10">
                                  <button
                                    type="button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (!isElectron) return;
                                      const path = await window.electronAPI!.selectImage();
                                      if (path) {
                                        setCustomSlotImage(path);
                                        setBgImage(path);
                                        triggerPeek();
                                      }
                                    }}
                                    className="settings-accent-solid flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer hover:scale-105 active:scale-95"
                                  >
                                    <FolderSearch className="w-3.5 h-3.5" />
                                    <span>{t('app_bg_browse')}</span>
                                  </button>
                                </div>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!isElectron) return;
                                  const path = await window.electronAPI!.selectImage();
                                  if (path) {
                                    setCustomSlotImage(path);
                                    setBgImage(path);
                                    triggerPeek();
                                  }
                                }}
                                className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                              >
                                  <FolderSearch className="settings-inline-icon w-5 h-5" aria-hidden="true" />
                                <span className="text-xs font-medium tracking-wide">{t('app_bg_browse')}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="settings-section-header">
                          <div className="settings-section-heading">
                            <h3 className="settings-section-title">
                              <Link aria-hidden="true" /> {t('app_bg_custom_url')}
                            </h3>
                            <p className="settings-section-desc">{t('app_bg_customUrlDesc')}</p>
                          </div>
                        </div>
                         <div className="flex gap-2">
                           <input 
                             type="text" 
                             placeholder={t('app_bg_url_placeholder')}
                             value={customImageUrl}
                             onChange={(e) => setCustomImageUrl(e.target.value)}
                             className="settings-field min-w-0 flex-1"
                           />
                           <button 
                             onClick={() => {
                               if (customImageUrl) {
                                 setCustomSlotImage(customImageUrl);
                                 setBgImage(customImageUrl);
                                 setCustomImageUrl('');
                                 triggerPeek();
                               }
                             }}
                             className="flex items-center justify-center gap-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider transition-all shadow-[0_0_15px_rgba(34,211,238,0.15)] cursor-pointer"
                           >
                             {t('app_bg_apply')}
                           </button>
                         </div>
                      </div>
                      
                      <div className="space-y-3 pt-4 border-t border-white/5">
                        <div className="settings-section-header">
                          <div className="settings-section-heading">
                            <h3 className="settings-section-title">
                              {t('appearance_glass_level')}
                            </h3>
                            <p className="settings-section-desc">{t('appearance_glassLevelDesc')}</p>
                          </div>
                          <span className="text-xs text-cyan-400 font-mono">{glassIntensity}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="0" max="100" 
                          value={glassIntensity}
                          onInput={triggerPeek}
                          onChange={(e) => {
                            setGlassIntensity(Number(e.target.value));
                            triggerPeek();
                          }}
                          className="settings-slider w-full"
                        />
                        <p className="settings-section-desc">
                          {t('appearance_glass_hint')}
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-white/5">
                        <div className="settings-section-header">
                          <div className="settings-section-heading">
                            <h3 className="settings-section-title">{t('app_opacity')}</h3>
                            <p className="settings-section-desc">{t('app_opacityDesc')}</p>
                          </div>
                          <span className="text-xs text-cyan-400 font-mono">{bgOpacity}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="0" max="100" 
                          value={bgOpacity}
                          onInput={triggerPeek}
                          onChange={(e) => {
                            setBgOpacity(Number(e.target.value));
                            triggerPeek();
                          }}
                          className="settings-slider w-full"
                        />
                        <p className="settings-section-desc">
                          {t('appearance_opacity_hint')}
                        </p>
                      </div>
                    </div>
                  )}

                  {bgType === 'gradient' && (
                    <div className="space-y-3">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <Palette aria-hidden="true" />
                            {t('appearance_gradients')}
                          </h3>
                          <p className="settings-section-desc">{t('appearance_gradientsDesc')}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
                        {PRESET_GRADIENTS.map((grad, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              setBgGradient(grad);
                              triggerPeek();
                            }}
                            className={`h-20 rounded-xl border-2 transition-all cursor-pointer ${
                              bgGradient === grad ? 'settings-preset-selected' : 'border-transparent hover:border-white/20'
                            }`}
                            style={{ backgroundImage: surfaceTheme === 'light' ? PRESET_GRADIENTS_LIGHT[i] : grad }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                </section>)}

                {(settingsSearching || settingsTab === 'system') && (<section id="settings-panel-system" role="tabpanel" aria-labelledby="settings-tab-system" data-settings-search-tab="system" hidden={settingsTab !== 'system'} className="space-y-6">
                {/* Sistema Section */}
                <div className="space-y-3 pb-2">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <Power />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('sys_startup')}</h4>
                          <p className="settings-row-desc">{t('sys_startup_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={startWithWindows}
                        onChange={() => {
                          const newVal = !startWithWindows;
                          setStartWithWindows(newVal);
                          if (isElectron) {
                            window.electronAPI!.setAutoLaunch(newVal, newVal && startMinimized);
                          }
                        }}
                        ariaLabel={t('sys_startup')}
                      />
                    </div>

                    {startWithWindows && (
                      <div className="flex items-center justify-between gap-6 settings-card ml-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <Shrink />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('sys_startup_minimized')}</h4>
                            <p className="settings-row-desc">{t('sys_startup_minimized_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={startMinimized}
                          onChange={() => {
                            const newVal = !startMinimized;
                            setStartMinimized(newVal);
                            if (isElectron) {
                              window.electronAPI!.setAutoLaunch(true, newVal);
                            }
                          }}
                          ariaLabel={t('sys_startup_minimized')}
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <MousePointer2 />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('general_hide_on_click')}</h4>
                          <p className="settings-row-desc">{t('general_hide_on_click_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={hideOnClickDeadSpot}
                        onChange={() => setHideOnClickDeadSpot(!hideOnClickDeadSpot)}
                        ariaLabel={t('general_hide_on_click')}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <Eye />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('general_hide_on_blur')}</h4>
                          <p className="settings-row-desc">{t('general_hide_on_blur_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={hideOnBlur}
                        onChange={() => setHideOnBlur(!hideOnBlur)}
                        ariaLabel={t('general_hide_on_blur')}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <Monitor />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('general_show_taskbar')}</h4>
                          <p className="settings-row-desc">{t('general_show_taskbar_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={showTaskbarIcon}
                        onChange={() => setShowTaskbarIcon(!showTaskbarIcon)}
                        ariaLabel={t('general_show_taskbar')}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <RefreshCw />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('about_auto_updates')}</h4>
                          <p className="settings-row-desc">{t('about_auto_updates_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={autoUpdate}
                        onChange={() => handleAutoUpdateChange(!autoUpdate)}
                        ariaLabel={t('about_auto_updates')}
                      />
                    </div>

                    {/* Accesos Recientes en Menú del Tray */}
                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <History />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('sys_tray_recents_title')}</h4>
                          <p className="settings-row-desc">{t('sys_tray_recents_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={showTrayRecents}
                        onChange={() => {
                          const newVal = !showTrayRecents;
                          setShowTrayRecents(newVal);
                          if (isElectron && window.electronAPI?.updateTraySettings) {
                            void window.electronAPI.updateTraySettings({ showTrayRecents: newVal });
                          }
                        }}
                        ariaLabel={t('sys_tray_recents_title')}
                      />
                    </div>

                    {/* Recomendaciones de la Suite CyberGems */}
                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <Sparkles />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('sys_suite_recommendations_title')}</h4>
                          <p className="settings-row-desc">{t('sys_suite_recommendations_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={showSuiteRecommendations}
                        onChange={() => {
                          const newVal = !showSuiteRecommendations;
                          setShowSuiteRecommendations(newVal);
                          if (isElectron && window.electronAPI?.updateTraySettings) {
                            void window.electronAPI.updateTraySettings({ showSuiteRecommendations: newVal });
                          }
                        }}
                        ariaLabel={t('sys_suite_recommendations_title')}
                      />
                    </div>

                    {/* Tray Pin Recommendation Card */}
                    <div className="flex flex-col gap-3 settings-card">
                      <div className="flex items-start gap-3">
                        <div className="settings-icon mt-0.5" aria-hidden="true">
                          <Pin />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="settings-row-title">{t('sys_tray_pin_title')}</h4>
                          <p className="settings-row-desc">
                            <TrayOverflowText text={t('sys_tray_pin_desc')} />
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/5">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.electronAPI?.showTrayPinTip) {
                              void window.electronAPI.showTrayPinTip();
                            }
                          }}
                          className="settings-action"
                        >
                          {t('sys_tray_pin_tip_btn')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.electronAPI?.openTaskbarSettings) {
                              void window.electronAPI.openTaskbarSettings();
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-cyber font-bold text-cyan-400 hover:bg-cyan-500/25 hover:border-cyan-500/50 transition-all cursor-pointer flex items-center gap-1.5 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{t('sys_tray_pin_btn')}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <History />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('general_reset_on_launch')}</h4>
                          <p className="settings-row-desc">{t('general_reset_on_launch_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={resetOnLaunch}
                        onChange={() => setResetOnLaunch(!resetOnLaunch)}
                        ariaLabel={t('general_reset_on_launch')}
                      />
                    </div>

                    {/* System Health Alerts Section */}
                    <div className="space-y-3 settings-section-divider">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <Activity aria-hidden="true" />
                            {t('sys_alerts_title')}
                          </h3>
                          <p className="settings-section-desc">{t('sys_alertsSectionDesc')}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {/* Master Switch */}
                        <div className="flex items-center justify-between gap-6 settings-card">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                            <div className="settings-icon" aria-hidden="true">
                              <Activity />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('sys_alerts_enabled')}</h4>
                              <p className="settings-row-desc">{t('sys_alerts_enabled_desc')}</p>
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={systemAlertsEnabled}
                            onChange={() => {
                              const newVal = !systemAlertsEnabled;
                              setSystemAlertsEnabled(newVal);
                              localStorage.setItem('systemAlertsEnabled', newVal.toString());
                            }}
                            ariaLabel={t('sys_alerts_enabled')}
                          />
                        </div>

                        {systemAlertsEnabled && (
                          <div className="space-y-2 ml-3 pl-3 border-l-2 border-slate-600/60">
                            {/* Disk Health Alert */}
                            <div className="flex flex-col gap-3 settings-card">
                              <div className="flex items-center justify-between gap-6">
                                <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                                  <div className="settings-icon" aria-hidden="true">
                                    <HardDrive />
                                  </div>
                                  <div className="min-w-0">
                                    <h4 className="settings-row-title">{t('sys_alerts_disk_enabled')}</h4>
                                    <p className="settings-row-desc">{t('sys_alerts_disk_desc')}</p>
                                  </div>
                                </div>
                                <ToggleSwitch
                                  checked={diskAlertsEnabled}
                                  onChange={() => {
                                    const newVal = !diskAlertsEnabled;
                                    setDiskAlertsEnabled(newVal);
                                    localStorage.setItem('diskAlertsEnabled', newVal.toString());
                                  }}
                                  ariaLabel={t('sys_alerts_disk_enabled')}
                                />
                              </div>

                              {diskAlertsEnabled && (
                                <div className="flex items-center gap-2 pt-2 border-t border-white/5 flex-wrap">
                                  <span className="text-[11px] font-cyber text-slate-400 tracking-wider">
                                    {t('sys_alerts_disk_tiers_badge')}:
                                  </span>
                                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                                    <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-semibold">20 GB</span>
                                    <span className="text-slate-400">→</span>
                                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-semibold">10 GB</span>
                                    <span className="text-slate-400">→</span>
                                    <span className="px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/30 font-semibold">5 GB</span>
                                    <span className="text-slate-400">→</span>
                                    <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/30 font-semibold">1 GB</span>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* RAM Health Alert */}
                            <div className="flex flex-col gap-3 settings-card">
                              <div className="flex items-center justify-between gap-6">
                                <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                                  <div className="settings-icon" aria-hidden="true">
                                    <Cpu />
                                  </div>
                                  <div className="min-w-0">
                                    <h4 className="settings-row-title">{t('sys_alerts_ram_enabled')}</h4>
                                    <p className="settings-row-desc">{t('sys_alerts_ram_desc')}</p>
                                  </div>
                                </div>
                                <ToggleSwitch
                                  checked={ramAlertsEnabled}
                                  onChange={() => {
                                    const newVal = !ramAlertsEnabled;
                                    setRamAlertsEnabled(newVal);
                                    localStorage.setItem('ramAlertsEnabled', newVal.toString());
                                  }}
                                  ariaLabel={t('sys_alerts_ram_enabled')}
                                />
                              </div>

                              {ramAlertsEnabled && (
                                <div className="space-y-3 pt-2 border-t border-white/5">
                                  <div className="flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                      <span className="text-xs font-medium text-slate-300 block">{t('sys_alerts_ram_threshold')}</span>
                                      <span className="text-[11px] text-slate-400">{t('sys_alerts_ram_threshold_desc')}</span>
                                    </div>
                                    <div className="flex gap-1.5 shrink-0">
                                      {[75, 80, 85, 90].map((pct) => (
                                        <button
                                          key={pct}
                                          type="button"
                                          onClick={() => {
                                            setRamThresholdPercent(pct);
                                            localStorage.setItem('ramThresholdPercent', pct.toString());
                                          }}
                                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border ${
                                            ramThresholdPercent === pct
                                              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.25)]'
                                              : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
                                          }`}
                                        >
                                          {pct}%
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-4 pt-1">
                                    <div className="min-w-0">
                                      <span className="text-xs font-medium text-slate-300 block">{t('sys_alerts_ram_low_absolute')}</span>
                                      <span className="text-[11px] text-slate-400">{t('sys_alerts_ram_low_absolute_desc')}</span>
                                    </div>
                                    <ToggleSwitch
                                      checked={ramLowAbsoluteAlertEnabled}
                                      onChange={() => {
                                        const newVal = !ramLowAbsoluteAlertEnabled;
                                        setRamLowAbsoluteAlertEnabled(newVal);
                                        localStorage.setItem('ramLowAbsoluteAlertEnabled', newVal.toString());
                                      }}
                                      ariaLabel={t('sys_alerts_ram_low_absolute')}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    </div>
                  </div>

                </section>)}

                {(settingsSearching || settingsTab === 'cyberbot') && (<section id="settings-panel-cyberbot" role="tabpanel" aria-labelledby="settings-tab-cyberbot" data-settings-search-tab="cyberbot" hidden={settingsTab !== 'cyberbot'} className="space-y-6">
                <div className="space-y-6 pb-2">
                  <section className="space-y-3" aria-labelledby="settings-integrated-cyberbot">
                    <div className="settings-section-header">
                      <div className="settings-section-heading">
                        <h3 id="settings-integrated-cyberbot" className="settings-section-title">
                          <Bot aria-hidden="true" />
                          {t('cyberbot_settings_title')}
                        </h3>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-6 settings-card">
                      <p role={cyberBotFarewell.state.confirmation ? 'status' : undefined} className="settings-row-desc">{t(cyberBotFarewell.state.confirmation ? 'cyberbot_disabled_confirmation' : 'cyberbot_settings_desc')}</p>
                      <ToggleSwitch
                        checked={cyberBot.enabled}
                        onChange={handleCyberBotToggle}
                        ariaLabel={t('cyberbot_settings_enable')}
                      />
                    </div>

                    <div className="flex flex-col gap-3 settings-card">
                      <div className="flex items-center gap-3">
                        <div className="settings-icon" aria-hidden="true">
                          <User />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="cyberbot-preferred-name" className="settings-row-title block">{t('cyberbot_name_title')}</label>
                          <p className="settings-row-desc">{t('cyberbot_name_desc')}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:pl-12">
                        <input
                          id="cyberbot-preferred-name"
                          type="text"
                          autoComplete="off"
                          maxLength={CYBERBOT_NAME_MAX_LENGTH}
                          value={cyberBotNameDraft}
                          onChange={(event) => setCyberBotNameDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); saveCyberBotName(); }
                            if (event.key === 'Escape') { event.stopPropagation(); setCyberBotNameDraft(cyberBot.preferredName); }
                          }}
                          placeholder={t('cyberbot_name_placeholder')}
                          className="settings-field min-w-0 flex-1 basis-48"
                        />
                        <button
                          type="button"
                          onClick={saveCyberBotName}
                          disabled={normalizeCyberBotName(cyberBotNameDraft) === cyberBot.preferredName}
                          className="px-3 py-2 rounded-lg border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {t('cyberbot_name_save')}
                        </button>
                        {cyberBot.preferredName && <button
                          type="button"
                          onClick={() => { setCyberBotNameDraft(''); cyberBot.updatePreferredName(''); setNameEntryRequested(true); }}
                          className="px-2 py-2 text-slate-400 hover:text-rose-300 text-xs cursor-pointer"
                        >
                          {t('cyberbot_name_remove')}
                        </button>}
                        {!cyberBot.preferredName && !normalizeCyberBotName(cyberBotNameDraft) && <button
                          type="button"
                          onClick={() => {
                            setCyberBotNameDraft('');
                            cyberBot.updatePreferredName('');
                            if (cyberBot.activeMessage?.id === 'cyberbot_name_invitation') cyberBot.dismissMessage();
                            setNameEntryRequested(true);
                            setIsSettingsOpen(false);
                          }}
                          className="settings-action"
                        >
                          {t('cyberbot_name_ask_again')}
                        </button>}
                      </div>
                      <p className="text-[11px] text-slate-400 sm:pl-12">{t('cyberbot_name_limit')}</p>
                    </div>

                    {cyberBot.enabled && (<>
                      {/* Card 2: Evasión del cursor (Dodge) */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <MousePointer2 />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('cyberbot_dodge_title')}</h4>
                            <p className="settings-row-desc">{t('cyberbot_dodge_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={cyberBot.dodgeEnabled}
                          onChange={() => cyberBot.updateDodgeEnabled(!cyberBot.dodgeEnabled)}
                          ariaLabel={t('cyberbot_dodge_title')}
                        />
                      </div>

                      {/* Separately configurable; immediate evasion takes precedence. */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <Timer />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('cyberbot_hover_assist_title')}</h4>
                            <p className="settings-row-desc">{t('cyberbot_hover_assist_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={cyberBot.hoverAssistEnabled}
                          onChange={() => cyberBot.updateHoverAssistEnabled(!cyberBot.hoverAssistEnabled)}
                          ariaLabel={t('cyberbot_hover_assist_title')}
                        />
                      </div>

                      {/* Card 3: Nivel de interactividad */}
                      <div className="flex flex-col gap-3 settings-card">
                        <div className="flex items-center gap-3">
                          <div className="settings-icon" aria-hidden="true">
                            <Sparkles />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-medium text-slate-200 leading-tight mb-0.5">{t('cyberbot_settings_chatter')}</h4>
                            <p className="settings-row-desc">{t('cyberbot_settings_chatter_desc')}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => cyberBot.updateChatterLevel('full')}
                            aria-pressed={cyberBot.chatterLevel === 'full'}
                            className={`p-3 rounded-xl border text-xs font-cyber transition-all text-left flex items-start gap-2.5 cursor-pointer ${
                              cyberBot.chatterLevel === 'full'
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                                : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
                            }`}
                          >
                            <div className={`w-3.5 h-3.5 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${cyberBot.chatterLevel === 'full' ? 'border-cyan-400 bg-cyan-400' : 'border-slate-500'}`}>
                              {cyberBot.chatterLevel === 'full' && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                            </div>
                            <span className="leading-snug">{t('cyberbot_settings_chatter_full')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => cyberBot.updateChatterLevel('minimal')}
                            aria-pressed={cyberBot.chatterLevel === 'minimal'}
                            className={`p-3 rounded-xl border text-xs font-cyber transition-all text-left flex items-start gap-2.5 cursor-pointer ${
                              cyberBot.chatterLevel === 'minimal'
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                                : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
                            }`}
                          >
                            <div className={`w-3.5 h-3.5 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${cyberBot.chatterLevel === 'minimal' ? 'border-cyan-400 bg-cyan-400' : 'border-slate-500'}`}>
                              {cyberBot.chatterLevel === 'minimal' && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                            </div>
                            <span className="leading-snug">{t('cyberbot_settings_chatter_minimal')}</span>
                          </button>
                        </div>
                      </div>

                      {/* Card 4: Horario silencioso (Captura 3 style) */}
                      <div className="flex flex-col gap-3 settings-card">
                        <div className="flex items-center justify-between gap-6">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                            <div className="settings-icon" aria-hidden="true">
                              <Moon />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('cyberbot_quiet_hours_title')}</h4>
                              <p className="settings-row-desc">{t('cyberbot_quiet_hours_desc')}</p>
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={cyberBot.quietHours.enabled}
                            onChange={() => cyberBot.updateQuietHours({ enabled: !cyberBot.quietHours.enabled })}
                            ariaLabel={t('cyberbot_quiet_hours_title')}
                          />
                        </div>

                        {cyberBot.quietHours.enabled && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/5">
                            <div className="flex items-center gap-2.5 text-slate-400 text-xs">
                              <Clock className="settings-inline-icon w-4 h-4 shrink-0" aria-hidden="true" />
                              <div>
                                <span className="font-semibold text-slate-300 block">{t('cyberbot_quiet_schedule_title')}</span>
                                <span className="text-[11px] text-slate-400">{t('cyberbot_quiet_schedule_desc')}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-slate-400">{t('cyberbot_quiet_from')}</span>
                                <CustomSelect
                                  size="sm"
                                  value={cyberBot.quietHours.from}
                                  onChange={(val) => cyberBot.updateQuietHours({ from: val })}
                                  ariaLabel={t('cyberbot_quiet_from')}
                                  className="!w-[92px]"
                                  triggerClassName="bg-[#0f172a] font-mono"
                                  options={QUIET_HOUR_OPTIONS}
                                />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-slate-400">{t('cyberbot_quiet_to')}</span>
                                <CustomSelect
                                  size="sm"
                                  value={cyberBot.quietHours.to}
                                  onChange={(val) => cyberBot.updateQuietHours({ to: val })}
                                  ariaLabel={t('cyberbot_quiet_to')}
                                  className="!w-[92px]"
                                  triggerClassName="bg-[#0f172a] font-mono"
                                  options={QUIET_HOUR_OPTIONS}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Card 5: Posición inicial y arrastre */}
                      <div className="flex flex-col gap-3 settings-card">
                        <div className="flex items-center gap-3">
                            <div className="settings-icon" aria-hidden="true">
                              <SlidersHorizontal />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="settings-row-title">{t('cyberbot_pos_title')}</h4>
                            <p className="settings-row-desc">{t('cyberbot_pos_desc')}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => cyberBot.updatePosition('bottom-left')}
                            aria-pressed={cyberBot.position === 'bottom-left'}
                            className={`p-3 rounded-xl border text-xs font-cyber transition-all text-left flex items-start gap-2.5 cursor-pointer ${
                              cyberBot.position === 'bottom-left'
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                                : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
                            }`}
                          >
                            <div className={`w-3.5 h-3.5 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${cyberBot.position === 'bottom-left' ? 'border-cyan-400 bg-cyan-400' : 'border-slate-500'}`}>
                              {cyberBot.position === 'bottom-left' && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                            </div>
                            <span className="leading-snug">{t('cyberbot_pos_bottom_left')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => cyberBot.updatePosition('bottom-right')}
                            aria-pressed={cyberBot.position === 'bottom-right'}
                            className={`p-3 rounded-xl border text-xs font-cyber transition-all text-left flex items-start gap-2.5 cursor-pointer ${
                              cyberBot.position === 'bottom-right'
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                                : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
                            }`}
                          >
                            <div className={`w-3.5 h-3.5 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${cyberBot.position === 'bottom-right' ? 'border-cyan-400 bg-cyan-400' : 'border-slate-500'}`}>
                              {cyberBot.position === 'bottom-right' && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                            </div>
                            <span className="leading-snug">{t('cyberbot_pos_bottom_right')}</span>
                          </button>
                        </div>
                      </div>
                    </>)}

                    {/* Banners alternativos (plan de contingencia cuando CyberBot está apagado o no cabe) */}
                    <div className="flex items-center justify-between gap-6 settings-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                        <div className="settings-icon" aria-hidden="true">
                          <Info />
                        </div>
                        <div className="min-w-0">
                          <h4 className="settings-row-title">{t('cyberbot_banners_title')}</h4>
                          <p className="settings-row-desc">{t('cyberbot_banners_desc')}</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={cyberBot.bannersEnabled}
                        onChange={() => cyberBot.updateBannersEnabled(!cyberBot.bannersEnabled)}
                        ariaLabel={t('cyberbot_banners_title')}
                      />
                    </div>
                  </section>
                  {isElectron && (
                    <section className="space-y-3 settings-section-divider" aria-labelledby="settings-floating-cyberbot">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 id="settings-floating-cyberbot" className="settings-section-title">
                            <Monitor aria-hidden="true" />
                            {t('cyberbot_floating_title')}
                          </h3>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <p className="settings-row-desc">{t('cyberbot_floating_desc')}</p>
                        <ToggleSwitch
                          checked={cyberBot.floatingEnabled}
                          onChange={() => cyberBot.updateFloatingEnabled(!cyberBot.floatingEnabled)}
                          ariaLabel={t('cyberbot_floating_enable')}
                        />
                      </div>
                      {/* Floating shortcut */}
                      <div className={`flex flex-col gap-3 settings-card ${!cyberBot.floatingEnabled ? 'opacity-60' : ''}`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="settings-icon" aria-hidden="true">
                              <Keyboard />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('general_cyberbot_shortcut')}</h4>
                              <p className="settings-row-desc">
                                {!cyberBot.floatingEnabled ? t('general_cyberbot_shortcut_disabled_desc') : t('general_cyberbot_shortcut_desc')}
                              </p>
                            </div>
                          </div>
                          {!cyberBot.floatingEnabled && (
                            <span className="text-[11px] font-cyber text-amber-400/90 border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 rounded-full shrink-0">
                              {t('cyberbot_disabled_tag')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 sm:pl-12">
                          <button
                            type="button"
                            disabled={!cyberBot.floatingEnabled}
                            aria-pressed={isRecordingCyberBotShortcut}
                            onClick={() => {
                              if (cyberBot.floatingEnabled) setIsRecordingCyberBotShortcut(true);
                            }}
                            onKeyDown={(e) => {
                              if (!isRecordingCyberBotShortcut || !cyberBot.floatingEnabled) return;
                              e.preventDefault();
                              e.stopPropagation();
                              const result = shortcutFromKeyEvent(e);
                              if (result.status === 'cancel') {
                                setIsRecordingCyberBotShortcut(false);
                                return;
                              }
                              if (result.status === 'complete') {
                                setCyberBotShortcut(result.shortcut);
                                setIsRecordingCyberBotShortcut(false);
                                return;
                              }
                              if (result.status === 'invalid') {
                                setNotification({ message: t('shortcut_recording_needs_modifier'), type: 'error' });
                              }
                            }}
                            onBlur={() => setIsRecordingCyberBotShortcut(false)}
                            className={`flex-1 text-center px-4 py-2.5 rounded-xl text-sm font-medium outline-none transition-all ${
                              !cyberBot.floatingEnabled
                                ? 'bg-black/20 text-slate-400 border border-white/5 cursor-not-allowed'
                                : isRecordingCyberBotShortcut
                                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
                                  : 'bg-[#0f172a] text-slate-200 hover:bg-white/5 border border-white/10 shadow-inner'
                            }`}
                          >
                            {isRecordingCyberBotShortcut ? t('general_shortcut_rec') : (cyberBotShortcut || t('shortcut_disabled'))}
                          </button>
                          <ShortcutActionButton
                            icon={BrushCleaning}
                            label={t('shortcut_clear')}
                            disabled={!cyberBotShortcut}
                            onClick={() => {
                              setIsRecordingCyberBotShortcut(false);
                              setCyberBotShortcut('');
                            }}
                          />
                          <ShortcutActionButton
                            icon={RotateCcw}
                            label={t('general_cyberbot_shortcut_reset')}
                            disabled={!cyberBot.floatingEnabled}
                            onClick={() => {
                              setIsRecordingCyberBotShortcut(false);
                              setCyberBotShortcut(DEFAULT_CYBERBOT_SHORTCUT);
                            }}
                          />
                        </div>
                        {isRecordingCyberBotShortcut && (
                          <p role="status" className="text-xs text-amber-300 sm:pl-12">{t('shortcut_recording_hint')}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="settings-icon" aria-hidden="true"><Zap /></div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('cyberbot_desktop_preload')}</h4>
                            <p className="settings-row-desc">{t('cyberbot_desktop_preload_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch checked={cyberBot.preloadFloating} disabled={!cyberBot.floatingEnabled} onChange={() => cyberBot.updatePreloadFloating(!cyberBot.preloadFloating)}
                          ariaLabel={t('cyberbot_desktop_preload')} />
                      </div>

                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="settings-icon" aria-hidden="true"><Pin /></div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('cyberbot_desktop_remember_position')}</h4>
                            <p className="settings-row-desc">{t('cyberbot_desktop_remember_position_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch checked={cyberBot.rememberFloatingPosition} disabled={!cyberBot.floatingEnabled} onChange={cyberBot.updateRememberFloatingPosition}
                          ariaLabel={t('cyberbot_desktop_remember_position')} />
                      </div>
                    </section>
                  )}
                </div>
                </section>)}

                {(settingsSearching || settingsTab === 'backup') && (<section id="settings-panel-backup" role="tabpanel" aria-labelledby="settings-tab-backup" data-settings-search-tab="backup" hidden={settingsTab !== 'backup'} className="space-y-6">
                  <div className="space-y-6">
                    {/* Sección 1: Copias de Seguridad */}
                    <div className="space-y-3">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <FileJson aria-hidden="true" />
                            {t('backup_section_backup')}
                          </h3>
                          <p className="settings-section-desc">{t('backup_section_backupDesc')}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {/* Exportar */}
                        <div className="flex items-center justify-between gap-4 settings-card">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
                            <div className="settings-icon" aria-hidden="true">
                              <FileJson />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('sys_export_title')}</h4>
                              <p className="settings-row-desc">{t('sys_export_desc')}</p>
                            </div>
                          </div>
                          <button 
                            onClick={handleExport}
                            className="settings-action shrink-0"
                          >
                            <Download className="w-4 h-4" /> {t('sys_export_btn')}
                          </button>
                        </div>

                        {/* Importar */}
                        <div className="flex items-center justify-between gap-4 settings-card">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
                            <div className="settings-icon" aria-hidden="true">
                              <Upload />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('sys_import_title')}</h4>
                              <p className="settings-row-desc">{t('sys_import_desc')}</p>
                            </div>
                          </div>
                          {isElectron ? (
                            <button 
                              onClick={handleImportNative}
                              className="settings-action shrink-0"
                            >
                              <Upload className="w-4 h-4" /> {t('sys_import_btn')}
                            </button>
                          ) : (
                            <label className="settings-action shrink-0">
                              <Upload className="w-4 h-4" /> {t('sys_import_btn')}
                              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Sección Respaldo Automático Programado */}
                    <div className="space-y-3 settings-section-divider">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <Archive aria-hidden="true" />
                            {t('backup_auto_title')}
                          </h3>
                          <p className="settings-section-desc">{t('backup_autoDesc')}</p>
                        </div>
                        {isElectron && (
                          <button
                            type="button"
                            onClick={handleOpenBackupsFolder}
                            className="settings-action"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>{t('backup_auto_btn_open_folder')}</span>
                          </button>
                        )}
                      </div>

                      <div className="settings-card space-y-4">
                        {/* Switch Activar/Desactivar Respaldo Programado */}
                        <div className="flex items-center justify-between gap-4 pt-1">
                          <div className="space-y-0.5 flex-1 min-w-0 pr-4">
                            <div className="text-sm font-medium text-slate-200">{t('backup_auto_enabled_label')}</div>
                            <div className="text-xs text-slate-400 leading-normal">{t('backup_auto_enabled_desc')}</div>
                          </div>
                          <ToggleSwitch
                            checked={autoBackupEnabled}
                            onChange={() => handleToggleAutoBackup(!autoBackupEnabled)}
                            ariaLabel={t('backup_auto_enabled_label')}
                          />
                        </div>

                        {/* Selector de Frecuencia */}
                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/5">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                            <div className="settings-icon" aria-hidden="true">
                              <Clock />
                            </div>
                            <div className="min-w-0">
                              <div className="settings-row-title">{t('backup_auto_frequency_label')}</div>
                              <div className="settings-row-desc">{t('backup_auto_frequency_desc')}</div>
                            </div>
                          </div>
                          <CustomSelect
                            size="sm"
                            align="right"
                            value={String(autoBackupHours)}
                            onChange={(val) => setAutoBackupHours(Number(val))}
                            disabled={!autoBackupEnabled}
                            ariaLabel={t('backup_auto_frequency_label')}
                            className="!w-auto min-w-[184px] shrink-0"
                            triggerClassName="bg-[#0f172a]"
                            options={[
                              { value: '6', label: t('backup_auto_frequency_6h') },
                              { value: '12', label: t('backup_auto_frequency_12h') },
                              { value: '24', label: t('backup_auto_frequency_24h') },
                              { value: '168', label: t('backup_auto_frequency_168h') },
                            ]}
                          />
                        </div>

                        {/* Selector de Copias Conservadas */}
                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/5">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                            <div className="settings-icon" aria-hidden="true">
                              <Database />
                            </div>
                            <div className="min-w-0">
                              <div className="settings-row-title">{t('backup_auto_keep_label')}</div>
                              <div className="settings-row-desc">{t('backup_auto_keep_desc')}</div>
                            </div>
                          </div>
                          <CustomSelect
                            size="sm"
                            align="right"
                            value={String(autoBackupKeep)}
                            onChange={(val) => setAutoBackupKeep(Number(val))}
                            disabled={!autoBackupEnabled}
                            ariaLabel={t('backup_auto_keep_label')}
                            className="!w-[76px] shrink-0"
                            triggerClassName="bg-[#0f172a] font-mono"
                            options={[
                              { value: '1', label: '1' },
                              { value: '3', label: '3' },
                              { value: '5', label: '5' },
                              { value: '7', label: '7' },
                            ]}
                          />
                        </div>

                        {/* Selector de Carpeta de Destino */}
                        {isElectron && (
                          <div className="pt-3 border-t border-white/5 space-y-2">
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                                <div className="settings-icon" aria-hidden="true">
                                  <Folder />
                                </div>
                                <div className="min-w-0">
                                  <div className="settings-row-title flex items-center gap-2">
                                    <span>{t('backup_auto_folder_label')}</span>
                                    {autoBackupFolder ? (
                                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                        {t('backup_auto_folder_custom_badge')}
                                      </span>
                                    ) : (
                                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10">
                                        {t('backup_auto_folder_default_badge')}
                                      </span>
                                    )}
                                  </div>
                                  <div className="settings-row-desc">
                                    {t('backup_auto_folder_desc')}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {autoBackupFolder && (
                                  <button
                                    type="button"
                                    onClick={handleResetBackupFolder}
                                    disabled={!isConfigLoaded}
                                    className="settings-action"
                                    title={t('backup_auto_folder_btn_reset')}
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">{t('backup_auto_folder_btn_reset')}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={handleSelectBackupFolder}
                                  disabled={!isConfigLoaded}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 bg-cyan-500/15 hover:bg-cyan-500/25 rounded-lg border border-cyan-500/30 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 shadow-[0_0_10px_rgba(34,211,238,0.1)]"
                                >
                                  <FolderOpen className="w-3.5 h-3.5" />
                                  <span>{t('backup_auto_folder_btn_change')}</span>
                                </button>
                              </div>
                            </div>

                            {/* Ruta visible */}
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-black/40 border border-white/5 font-mono text-[11px] text-slate-300 break-all select-text">
                              <Folder className="settings-inline-icon w-4 h-4 shrink-0" aria-hidden="true" />
                              <span className="truncate flex-1" title={resolvedBackupsDir || autoBackupFolder || defaultBackupsDir}>
                                {resolvedBackupsDir || autoBackupFolder || defaultBackupsDir || '...'}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Fila Último Respaldo + Botón Respaldar Ahora */}
                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/5">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-300">{t('backup_auto_last_label')}</div>
                            <div className="text-xs font-mono text-cyan-400 mt-0.5">
                              {formatBackupDate(autoBackupLast)}
                            </div>
                          </div>
                          {isElectron && (
                            <button
                              type="button"
                              onClick={handleBackupNow}
                              disabled={isBackingUp}
                              className="flex items-center gap-2 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg transition-colors text-sm font-medium border border-cyan-500/40 disabled:opacity-50 disabled:cursor-wait shrink-0 cursor-pointer shadow-[0_0_12px_rgba(34,211,238,0.15)]"
                            >
                              <Archive className={`w-4 h-4 ${isBackingUp ? 'animate-spin' : ''}`} />
                              <span>{isBackingUp ? t('backup_auto_btn_backing_up') : t('backup_auto_btn_now')}</span>
                            </button>
                          )}
                        </div>

                        {/* Lista de Respaldos Existentes */}
                        {isElectron && (
                          <div className="pt-3 border-t border-white/5 space-y-2">
                            <div className="text-xs font-cyber font-bold text-slate-400 tracking-wider">
                              {t('backup_auto_list_title')}
                            </div>
                            {backupsList.length === 0 ? (
                              <div className="text-xs text-slate-400 py-2 italic">
                                {t('backup_auto_list_empty')}
                              </div>
                            ) : (
                              <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                                {backupsList.map((bk) => (
                                  <div
                                    key={bk.file}
                                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-black/40 border border-white/5 hover:border-white/10 transition-colors text-xs"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="font-mono text-slate-300 truncate" title={bk.file}>
                                        {bk.file}
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                        <span>{formatBackupDate(bk.mtime)}</span>
                                        <span>•</span>
                                        <span>{formatBytes(bk.size)}</span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setBackupToRestore(bk)}
                                        className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 hover:border-cyan-500/40 transition-colors text-[11px] font-medium cursor-pointer"
                                        title={t('backup_auto_btn_restore')}
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>{t('backup_auto_btn_restore')}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setBackupToDelete(bk)}
                                        className="flex items-center gap-1 px-2 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 transition-colors text-[11px] font-medium cursor-pointer"
                                        title={t('backup_auto_btn_delete')}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Sección 2: Mantenimiento de Caché de Iconos */}
                    <div className="space-y-3 settings-section-divider">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <RefreshCw aria-hidden="true" />
                            {t('backup_section_maintenance')}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 settings-card">
                        <p className="settings-row-desc">
                          {t('settings_icons_desc')}
                        </p>

                        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-1">
                          <button
                            type="button"
                            disabled={isRefreshingIcons || !isElectron}
                            onClick={handleRefreshAllIcons}
                            className="flex items-center justify-center gap-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 px-4 py-2.5 rounded-xl text-xs font-cyber font-bold tracking-wider transition-all disabled:opacity-50 disabled:cursor-wait shadow-[0_0_15px_rgba(34,211,238,0.15)] cursor-pointer"
                          >
                            <RefreshCw className={`w-4 h-4 ${isRefreshingIcons ? 'animate-spin text-cyan-400' : ''}`} />
                            <span>{isRefreshingIcons ? t('settings_icons_refreshing') : t('settings_icons_refresh_all')}</span>
                          </button>

                          {iconRefreshFeedback && (
                            <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-3 py-1.5 rounded-lg border border-cyan-500/20">
                              {iconRefreshFeedback}
                            </span>
                          )}
                        </div>

                        {/* Auto check toggle */}
                        <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-4">
                          <div className="space-y-0.5 flex-1 min-w-0 pr-4">
                            <div className="text-xs font-medium text-slate-200">{t('settings_icons_auto_check')}</div>
                            <div className="text-[11px] text-slate-400 leading-normal">{t('settings_icons_auto_check_desc')}</div>
                          </div>
                          <ToggleSwitch
                            checked={autoCheckIconsOnStartup}
                            onChange={() => {
                              const next = !autoCheckIconsOnStartup;
                              setAutoCheckIconsOnStartup(next);
                              localStorage.setItem('cyber_auto_check_icons', String(next));
                            }}
                            ariaLabel={t('settings_icons_auto_check')}
                          />
                        </div>

                        {/* Verify Microsoft Store shortcuts at startup */}
                        <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-4">
                          <div className="space-y-0.5 flex-1 min-w-0 pr-4">
                            <div className="text-xs font-medium text-slate-200">{t('settings_verify_broken')}</div>
                            <div className="text-[11px] text-slate-400 leading-normal">{t('settings_verify_broken_desc')}</div>
                          </div>
                          <ToggleSwitch
                            checked={verifyBrokenAppsOnStartup}
                            onChange={() => {
                              const next = !verifyBrokenAppsOnStartup;
                              setVerifyBrokenAppsOnStartup(next);
                              localStorage.setItem('cyber_verify_broken_apps', String(next));
                            }}
                            ariaLabel={t('settings_verify_broken')}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Sección 3: Almacenamiento y Diagnóstico */}
                    <div className="space-y-3 settings-section-divider">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <FolderOpen aria-hidden="true" />
                            {t('backup_section_storage')}
                          </h3>
                          <p className="settings-section-desc">{t('backup_section_storageDesc')}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {/* Carpeta de Datos */}
                        <div className="flex items-center justify-between gap-4 settings-card">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
                            <div className="settings-icon" aria-hidden="true">
                              <FolderOpen />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('sys_data_dir_title')}</h4>
                              <p className="settings-row-desc">{t('sys_data_dir_desc')}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => window.electronAPI!.openDataFolder()}
                            className="settings-action shrink-0"
                          >
                            <FolderOpen className="w-4 h-4" /> {t('sys_data_dir_btn')}
                          </button>
                        </div>

                        {/* Diagnóstico del Sistema */}
                        <div className="flex items-center justify-between gap-4 settings-card">
                          <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
                            <div className="settings-icon" aria-hidden="true">
                              <Terminal />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('sys_diag_title')}</h4>
                              <p className="settings-row-desc">{t('sys_diag_desc')}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => window.electronAPI!.openDevTools()}
                            className="settings-action shrink-0"
                          >
                            <Terminal className="w-4 h-4" /> {t('sys_diag_btn')}
                          </button>
                        </div>

                        {/* Restablecer accesos predeterminados */}
                        <div className="flex items-start sm:items-center justify-between gap-4 settings-card">
                          <div className="flex items-start gap-3 flex-1 min-w-0 pr-2">
                            <div className="settings-icon mt-0.5" aria-hidden="true">
                              <SlidersHorizontal />
                            </div>
                            <div className="min-w-0">
                              <h4 className="settings-row-title">{t('settings_default_shortcuts_title')}</h4>
                              <p className="settings-row-desc">{t('settings_default_shortcuts_desc')}</p>
                            </div>
                          </div>
                          <button 
                            onClick={handleRestoreDefaultApps}
                            className="flex items-center justify-center gap-2 px-3.5 py-2 bg-indigo-900/60 hover:bg-indigo-800/80 text-indigo-200 rounded-lg transition-colors text-xs font-cyber font-bold tracking-wider border border-indigo-700/60 shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-4 h-4" /> {t('settings_default_shortcuts_btn')}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Sección 4: Restablecimiento de fábrica */}
                    <div className="space-y-3 settings-section-divider">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <AlertTriangle aria-hidden="true" />
                            {t('backup_section_reset')}
                          </h3>
                          <p className="settings-section-desc">{t('backup_section_resetDesc')}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 bg-amber-500/[0.04] p-4 rounded-xl border border-amber-500/20 hover:border-amber-500/35 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1 min-w-0 pr-2">
                            <div className="settings-icon mt-0.5" aria-hidden="true">
                              <RotateCcw />
                            </div>
                            <div className="min-w-0 space-y-1.5">
                              <h4 className="text-sm font-medium text-slate-200 leading-tight">{t('settings_factory_reset_title')}</h4>
                              <p className="settings-row-desc">{t('settings_factory_reset_desc')}</p>
                              <p className="text-[11px] text-amber-300/80 leading-relaxed">{t('settings_factory_reset_note')}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFactoryResetIncludeApps(false);
                              setIsFactoryResetModalOpen(true);
                            }}
                            className="flex items-center justify-center gap-2 px-3.5 py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 rounded-lg transition-colors text-xs font-cyber font-bold tracking-wider border border-amber-500/40 shrink-0 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-4 h-4" /> {t('settings_factory_reset_btn')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>)}

                {(settingsSearching || settingsTab === 'indexer') && (
                  <section id="settings-panel-indexer" role="tabpanel" aria-labelledby="settings-tab-indexer" data-settings-search-tab="indexer" hidden={settingsTab !== 'indexer'} className="space-y-6">
                    {/* Stats Card */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="settings-card flex flex-col items-start gap-1">
                        <span className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest">{t('idx_status_label')}</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`w-2 h-2 rounded-full ${
                            indexerStats.status === 'ONLINE'
                              ? 'bg-emerald-400 animate-pulse'
                              : indexerStats.status === 'INDEXING'
                              ? 'bg-amber-400 animate-ping'
                              : 'bg-red-400'
                          }`} />
                          <span className="text-xs font-semibold text-slate-200 tracking-wider">
                            {indexerStats.status === 'INDEXING'
                              ? t('idx_engine_indexing')
                              : indexerStats.status === 'ONLINE'
                                ? t('idx_status_online')
                                : indexerStats.status}
                          </span>
                        </div>
                      </div>
                      
                      <div className="settings-card flex flex-col items-start gap-1">
                        <span className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest">{t('idx_status_registered')}</span>
                        <span className="text-lg font-mono font-semibold text-cyan-400/90 mt-0.5 tabular-nums tracking-normal">
                          {indexerStats.totalFiles.toLocaleString(intlLocale)}
                        </span>
                      </div>
                    </div>

                    {/* Slider for Depth */}
                    <div className="settings-card space-y-3 text-left">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <SlidersHorizontal aria-hidden="true" />
                            {t('idx_scan_depth')}
                          </h3>
                          <p className="settings-section-desc">{t('idx_scanDepthDesc')}</p>
                        </div>
                        <span className="text-xs font-cyber font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
                          {t('idx_level')} {indexerSettings.maxDepth}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="4"
                        value={indexerSettings.maxDepth}
                        onChange={(e) => handleDepthChange(parseInt(e.target.value, 10))}
                        disabled={!indexerSettings.enabled}
                        className="settings-slider w-full"
                      />
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                        <span>{t('stat_level1')}</span>
                        <span>{t('stat_level2')}</span>
                        <span>{t('stat_level3')}</span>
                        <span>{t('stat_level4')}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 italic mt-1 font-sans leading-normal">
                        {t('idx_scan_depth_desc')}
                      </p>
                    </div>

                    {/* Hidden Folders Toggles */}
                    <div className="space-y-3 text-left">
                      <div className={`flex items-center justify-between gap-6 settings-card ${indexerSettings.enabled ? '' : 'opacity-50'}`}>
                        <div className="flex items-center gap-3">
                          <div className="settings-icon" aria-hidden="true">
                            <Eye />
                          </div>
                          <div>
                            <h4 className="settings-row-title">{t('idx_hidden_folders')}</h4>
                            <p className="text-xs text-slate-400">{t('idx_hidden_folders_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={indexerSettings.includeHiddenFolders}
                          disabled={!indexerSettings.enabled}
                          onChange={() => handleToggleHiddenFolders(!indexerSettings.includeHiddenFolders)}
                          ariaLabel={t('idx_hidden_folders')}
                        />
                      </div>

                      <div className={`flex items-center justify-between gap-6 settings-card ${indexerSettings.enabled && indexerSettings.includeHiddenFolders ? '' : 'opacity-50'}`}>
                        <div className="flex items-center gap-3">
                          <div className="settings-icon" aria-hidden="true">
                            <FolderOpen />
                          </div>
                          <div>
                            <h4 className="settings-row-title">{t('idx_hidden_content')}</h4>
                            <p className="text-xs text-slate-400">{t('idx_hidden_content_desc')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={indexerSettings.indexHiddenContent}
                          disabled={!indexerSettings.enabled || !indexerSettings.includeHiddenFolders}
                          onChange={() => handleToggleHiddenContent(!indexerSettings.indexHiddenContent)}
                          ariaLabel={t('idx_hidden_content')}
                        />
                      </div>
                    </div>

                    {/* Discovered System Drives */}
                    <div className="space-y-3.5 text-left">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <HardDrive aria-hidden="true" />
                            {t('idx_drives_detected')}
                          </h3>
                          <p className="settings-section-desc">{t('idx_drivesDesc')}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {systemDrives.map((drive) => {
                          const coverage = driveIndexCoverage(drive, indexerSettings.paths);
                          return (
                            <IndexerDriveButton
                              key={drive}
                              drive={drive}
                              coverage={coverage}
                              driveLabel={t('idx_drive')}
                              scopeLabel={coverage === 'partial' ? t('idx_drive_scope_partial') : coverage === 'full' ? t('idx_drive_scope_full') : undefined}
                              onClick={async () => {
                                if (!indexerSettings.enabled) return;
                                try {
                                  const updatedPaths = toggleIndexedDrive(drive, indexerSettings.paths);
                                  if (coverage === 'full') {
                                    setNotification({ message: t('notif_drive_unlinked', { drive }), type: 'info' });
                                  } else {
                                    setNotification({ message: t('notif_drive_linked', { drive }), type: 'success' });
                                  }
                                  const updated = { ...indexerSettings, paths: updatedPaths };
                                  setIndexerSettings(updated);
                                  if (isElectron) {
                                    await window.electronAPI!.saveIndexerSettings(updated);
                                    notifySettingsSaved();
                                  }
                                } catch (e) {
                                  console.error('Error toggling drive:', e);
                                }
                              }}
                              disabled={!indexerSettings.enabled}
                            />
                          );
                        })}
                        {systemDrives.length === 0 && (
                          <span className="text-[11px] text-slate-400 italic">{t('idx_drives_none')}</span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-400">{t('idx_drives_scope_help')}</p>
                    </div>

                    {/* Authorized Folders Chip List */}
                    <div className="space-y-3 text-left">
                      <div className="settings-section-header">
                        <div className="settings-section-heading">
                          <h3 className="settings-section-title">
                            <FolderOpen aria-hidden="true" />
                            {t('idx_folders_authorized')}
                          </h3>
                          <p className="settings-section-desc">{t('idx_foldersDesc')}</p>
                        </div>
                        <button
                          onClick={handleAddFolder}
                          disabled={!indexerSettings.enabled}
                          className="settings-action"
                        >
                          <Plus className="w-3 h-3" /> {t('idx_add_folder')}
                        </button>
                      </div>

                      {indexerSettings.paths.length === 0 ? (
                        <div className="p-8 border border-dashed border-white/10 rounded-xl flex flex-col items-center justify-center text-slate-400 space-y-2 bg-black/10">
                          <FolderOpen className="w-7 h-7 text-slate-400" />
                          <span className="text-xs font-cyber">{t('idx_no_folders')}</span>
                          <span className="text-[11px] text-slate-400">{t('idx_no_folders_hint')}</span>
                        </div>
                      ) : (
                        <div className="border border-white/5 bg-black/20 rounded-xl divide-y divide-white/5 max-h-[180px] overflow-y-auto custom-scrollbar">
                          {indexerSettings.paths.map((folderPath, i) => (
                            <div key={i} className="flex items-center justify-between p-3 group hover:bg-white/[0.01] transition-colors">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <Folder className="settings-inline-icon w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="text-xs text-slate-300 truncate font-mono select-all">
                                  {folderPath}
                                </span>
                              </div>
                              <Tooltip label={t('idx_remove_folder')} placement="left">
                                <button
                                  type="button"
                                  aria-label={t('idx_remove_folder')}
                                  onClick={() => handleRemoveFolder(folderPath)}
                                  disabled={!indexerSettings.enabled}
                                  className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 disabled:opacity-0 p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </Tooltip>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {/* (CyberTray Section removed) */}
                </div>
              </div>
              <Tooltip label={t('tooltip_about')} placement="top">
                <button
                  type="button"
                  className="config-brand-footer"
                  onClick={() => { setIsSettingsOpen(false); setIsAboutOpen(true); }}
                  aria-label={t('tooltip_about')}
                >
                  <span className="config-brand-line">
                    <BrandIcon className="config-brand-icon shrink-0" />
                    <span className="inline-flex items-baseline gap-1">
                      <BrandWordmark className="text-[11px] leading-none" />
                      <span className="config-brand-version">v{settingsAppVersion || '…'}</span>
                    </span>
                  </span>
                  <span className="config-brand-copyright">© 2026 CyberGems</span>
                </button>
              </Tooltip>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- ADD CATEGORY MODAL --- */}
      <AnimatePresence>
        {isAddingCategory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { e.stopPropagation(); setIsAddingCategory(false); }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              ref={addCategoryPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-category-title"
              tabIndex={-1}
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              data-cyberbot-obstacle="center"
              className={`w-full max-w-sm bg-surface-1/95 backdrop-blur-2xl border border-cyan-500/20 rounded-2xl outline-none ${MODAL_SHADOW_CYAN} overflow-hidden`}
            >
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-black/20">
                <h2 id="add-category-title" className="text-lg font-cyber font-bold text-white flex items-center gap-2">
                  <FolderPlus className="w-5 h-5 text-cyan-400" />
                  {t('modal_add_category_title')}
                </h2>
                <Tooltip label={t('confirm_reset_btn_cancel')} placement="bottom">
                  <button 
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    aria-label={t('confirm_reset_btn_cancel')}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </Tooltip>
              </div>

              <form onSubmit={handleCreateCategory} className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-cyber font-bold text-slate-400 tracking-widest">{t('app_field_name')}</label>
                  <input 
                    type="text" 
                    autoFocus
                    placeholder={t('modal_add_category_name_placeholder')}
                    value={newCategoryForm.name}
                    onChange={(e) => setNewCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-cyber font-bold text-slate-400 tracking-widest">{t('edit_cat_color')}</label>
                  <div className="flex items-center gap-3">
                    <label className="relative w-10 h-10 rounded-full overflow-hidden cursor-pointer shadow-sm ring-1 ring-white/10">
                      <input 
                        type="color" 
                        value={newCategoryForm.color}
                        onChange={(e) => setNewCategoryForm(prev => ({ ...prev, color: e.target.value }))}
                        className="absolute inset-[-10px] w-14 h-14 cursor-pointer"
                      />
                    </label>
                    <span className="text-xs font-mono text-slate-500">{newCategoryForm.color}</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    className="flex-1 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl font-medium text-sm border border-white/10 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{t('confirm_delete_category_btn_cancel')}</span>
                    <EscKeyBadge label={t('key_escape')} />
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-xl font-cyber font-bold text-sm border border-cyan-500/40 shadow-[0_0_15px_rgba(34,211,238,0.15)] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{t('modal_add_category_btn_create')}</span>
                    <EnterKeyBadge label={t('key_enter')} variant="primary" />
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- EDIT CATEGORY MODAL --- */}
      <AnimatePresence>
        {editingCategory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { e.stopPropagation(); setEditingCategory(null); }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              ref={editCategoryPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-category-title"
              tabIndex={-1}
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              data-cyberbot-obstacle="center"
              className="w-full max-w-sm bg-surface-1/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden outline-none"
            >
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-black/20">
                <h2 id="edit-category-title" className="text-lg font-semibold text-white flex items-center gap-2">
                  <PenBox className="w-5 h-5 text-blue-400" />
                  {t('edit_cat_title')}
                </h2>
                <Tooltip label={t('confirm_reset_btn_cancel')} placement="bottom">
                  <button 
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    aria-label={t('confirm_reset_btn_cancel')}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </Tooltip>
              </div>

              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-cyber font-bold text-slate-400 tracking-widest">{t('app_field_name')}</label>
                  <input 
                    type="text" 
                    value={editCategoryForm.name}
                    onChange={(e) => setEditCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-cyber font-bold text-slate-400 tracking-widest">{t('edit_cat_color')}</label>
                  <div className="flex items-center gap-3">
                    <label className="relative w-10 h-10 rounded-full overflow-hidden cursor-pointer shadow-sm ring-1 ring-white/10">
                      <input 
                        type="color" 
                        value={editCategoryForm.color}
                        onChange={(e) => setEditCategoryForm(prev => ({ ...prev, color: e.target.value }))}
                        className="absolute inset-[-10px] w-14 h-14 cursor-pointer"
                      />
                    </label>
                    <span className="text-xs font-mono text-slate-500">{editCategoryForm.color}</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Tooltip label={t('ctx_delete_category')} placement="top">
                    <button 
                      type="button"
                      onClick={handleDeleteCategory}
                      className="px-3.5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </Tooltip>
                  <button 
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    className="flex-1 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl font-medium text-sm border border-white/10 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{t('confirm_delete_category_btn_cancel')}</span>
                    <EscKeyBadge label={t('key_escape')} />
                  </button>
                  <button 
                    type="button"
                    onClick={handleSaveCategory}
                    className="flex-1 px-4 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-xl font-cyber font-bold text-sm border border-cyan-500/40 shadow-[0_0_15px_rgba(34,211,238,0.15)] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{t('edit_cat_btn_save')}</span>
                    <EnterKeyBadge label={t('key_enter')} variant="primary" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONTEXT MENU --- */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[210px] text-sm select-none"
            style={{ 
              left: Math.min(contextMenu.x, window.innerWidth - 230), 
              top: Math.min(contextMenu.y, window.innerHeight - (contextMenu.app ? 360 : 130)) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {contextMenu.app ? (
              <>
                {taskbarAppIds.includes(contextMenu.app.id) ? (
                  <button 
                    onClick={() => {
                      setTaskbarAppIds(prev => prev.filter(id => id !== contextMenu.app!.id));
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_unpin_taskbar')} <Minus className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setTaskbarAppIds([...taskbarAppIds, contextMenu.app!.id]);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_pin_taskbar')} <Plus className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                )}

                {favoriteIds.includes(contextMenu.app.id) ? (
                  <button 
                    onClick={() => {
                      setFavoriteIds(prev => prev.filter(id => id !== contextMenu.app!.id));
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_remove_fav')} <Star className="w-4 h-4 ml-2 fill-slate-500 text-slate-500" />
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setFavoriteIds([...favoriteIds, contextMenu.app!.id]);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_add_fav')} <Star className="w-4 h-4 ml-2 fill-slate-500 text-slate-500" />
                  </button>
                )}

                <div className="h-px bg-white/10 my-1 mx-2" />

                {(contextMenu.app as any).path && (
                  <button
                    onClick={() => {
                      window.electronAPI!.openFileLocation((contextMenu.app as any).path);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_open_location')} <FolderOpen className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                )}

                {(contextMenu.app as any).path && isElectron && (
                  <button
                    onClick={() => {
                      const targetApp = contextMenu.app!;
                      setContextMenu(null);
                      handleRefreshSingleAppIcon(targetApp);
                    }}
                    disabled={refreshingAppId === contextMenu.app.id}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 disabled:opacity-50"
                  >
                    {refreshingAppId === contextMenu.app.id ? t('ctx_refreshing_icon') : t('ctx_refresh_icon')}
                    <RotateCcw className={`w-4 h-4 ml-2 text-slate-400 ${refreshingAppId === contextMenu.app.id ? 'animate-spin' : ''}`} />
                  </button>
                )}

                <button
                  onClick={() => {
                    const appId = String(contextMenu.app!.id);
                    setSchedulerPreselectedAppId(appId);
                    setContextMenu(null);
                    setIsClockHUDOpen(true);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                >
                  {t('ctx_schedule_launch')} <Timer className="w-4 h-4 ml-2 text-slate-400" />
                </button>

                <div className="h-px bg-white/10 my-1 mx-2" />
                
                <button
                   onClick={() => {
                     setEditingApp(contextMenu.app!);
                     setEditForm({
                       name: contextMenu.app!.name,
                       path: (contextMenu.app as any).path || '',
                       iconPath: (contextMenu.app as any).iconPath || '',
                       category: resolveCategoryStorageValue(contextMenu.app!.category, categories, language),
                       isAdmin: !!(contextMenu.app as any).isAdmin,
                       shortcut: (contextMenu.app as any).shortcut || '',
                       pinToFavorites: favoriteIds.includes(contextMenu.app!.id),
                       pinToTaskbar: taskbarAppIds.includes(contextMenu.app!.id)
                     });
                     setContextMenu(null);
                   }}
                   className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                >
                  {t('ctx_edit_app')} <PenBox className="w-4 h-4 ml-2 text-slate-400" />
                </button>
                
                <button
                   onClick={() => {
                     const app = contextMenu.app!;
                     setContextMenu(null);
                     if (confirmBeforeDeletingApps) {
                       setDontAskAgainOnAppDelete(false);
                       setAppToDelete(app);
                     } else {
                       deleteApp(app);
                     }
                   }}
                   className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                >
                  {t('ctx_delete_app')} <Trash2 className="w-4 h-4 ml-2 text-red-400" />
                </button>

                {contextMenu.source === 'most-used' && (
                  <>
                    <div className="h-px bg-white/10 my-1 mx-2" />
                    <button 
                      onClick={() => {
                        setConfirmResetType('most-used');
                        setContextMenu(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                    >
                      {t('ctx_reset_most_used')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                    </button>
                  </>
                )}

                {contextMenu.source === 'recent' && (
                  <>
                    <div className="h-px bg-white/10 my-1 mx-2" />
                    <button 
                      onClick={() => {
                        if (contextMenu.recentItem) handleRemoveSingleRecent(contextMenu.recentItem);
                        else if (contextMenu.app) handleRemoveSingleRecent(contextMenu.app);
                        setContextMenu(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
                    >
                      {t('ctx_remove_recent')} <X className="w-4 h-4 ml-2 text-slate-400" />
                    </button>
                    <button 
                      onClick={() => {
                        setConfirmResetType('recent');
                        setContextMenu(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                    >
                      {t('ctx_reset_recents')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                {contextMenu.recentItem && (
                  <button 
                    onClick={() => {
                      handleRemoveSingleRecent(contextMenu.recentItem!);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
                  >
                    {t('ctx_remove_recent')} <X className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                )}
                {contextMenu.source === 'most-used' && (
                  <button 
                    onClick={() => {
                      setConfirmResetType('most-used');
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                  >
                    {t('ctx_reset_most_used')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                  </button>
                )}
                {contextMenu.source === 'recent' && (
                  <button 
                    onClick={() => {
                      setConfirmResetType('recent');
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                  >
                    {t('ctx_reset_recents')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                  </button>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- SYSTEM SEARCH RESULTS CONTEXT MENU --- */}
      <AnimatePresence>
        {systemContextMenu && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-[#0d131f]/95 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[220px] text-sm select-none"
            style={{ 
              left: Math.min(systemContextMenu.x, window.innerWidth - 240), 
              top: Math.min(systemContextMenu.y, window.innerHeight - 250) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Abrir */}
            <button
              data-system-menu-index={0}
              onMouseEnter={() => setSystemContextMenuIndex(0)}
              onClick={() => {
                void handleLaunchExternalItem(systemContextMenu.item);
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 0 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_open')} <Play className="w-4 h-4 ml-2 text-emerald-400" />
            </button>

            {/* Copiar */}
            <button
              data-system-menu-index={1}
              onMouseEnter={() => setSystemContextMenuIndex(1)}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(systemContextMenu.item.path);
                  setNotification({
                    message: t('notif_copied_item', { name: systemContextMenu.item.name }),
                    type: 'success'
                  });
                } catch (err) {
                  console.error('Clipboard copy failed:', err);
                }
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 1 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_copy')} <Upload className="w-4 h-4 ml-2 text-slate-400" />
            </button>

            {/* Cortar */}
            <button
              data-system-menu-index={2}
              onMouseEnter={() => setSystemContextMenuIndex(2)}
              onClick={() => {
                setNotification({
                  message: t('notif_cut_item', { name: systemContextMenu.item.name }),
                  type: 'info'
                });
                navigator.clipboard.writeText(systemContextMenu.item.path).catch(console.error);
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 2 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_cut')} <Minus className="w-4 h-4 ml-2 text-slate-400" />
            </button>

            {/* Copiar Ruta completa al Portapapeles */}
            <button
              data-system-menu-index={3}
              onMouseEnter={() => setSystemContextMenuIndex(3)}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(systemContextMenu.item.path);
                  setNotification({
                    message: t('notif_path_copied'),
                    type: 'success'
                  });
                } catch (err) {
                  console.error('Clipboard copy failed:', err);
                }
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 3 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_copy_absolute_path')} <ExternalLink className="w-4 h-4 ml-2 text-cyan-400" />
            </button>

            <div className="h-px bg-white/10 my-1 mx-2" />

            {/* Anclar a Favoritos de CyberLauncher */}
            <button
              data-system-menu-index={4}
              onMouseEnter={() => setSystemContextMenuIndex(4)}
              onClick={() => {
                const appId = Date.now();
                const newApp = {
                  id: appId,
                  name: systemContextMenu.item.name.replace(/\.[^/.]+$/, ""),
                  path: systemContextMenu.item.path,
                  icon: systemContextMenu.item.icon || '',
                  category: 'all',
                  shortcut: '',
                  isAdmin: false,
                  isFavorite: true,
                };
                // @ts-ignore
                setApps(prev => {
                  if (prev.some(a => a.path === newApp.path)) {
                    const existing = prev.find(a => a.path === newApp.path);
                    if (existing && !favoriteIds.includes(existing.id)) {
                      setFavoriteIds(f => [...f, existing.id]);
                    }
                    return prev;
                  }
                  setFavoriteIds(f => [...f, appId]);
                  return [...prev, newApp];
                });
                setNotification({
                  message: t('notif_pinned_favorites'),
                  type: 'success'
                });
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 4 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_pin_fav_short')} <Star className="w-4 h-4 ml-2 fill-yellow-500 text-yellow-400" />
            </button>

            {/* Anclar a Barra de Tareas de CyberLauncher */}
            <button
              data-system-menu-index={5}
              onMouseEnter={() => setSystemContextMenuIndex(5)}
              onClick={() => {
                const appId = Date.now();
                const newApp = {
                  id: appId,
                  name: systemContextMenu.item.name.replace(/\.[^/.]+$/, ""),
                  path: systemContextMenu.item.path,
                  icon: systemContextMenu.item.icon || '',
                  category: 'all',
                  shortcut: '',
                  isAdmin: false,
                  isFavorite: false,
                };
                // @ts-ignore
                setApps(prev => {
                  if (prev.some(a => a.path === newApp.path)) {
                    const existing = prev.find(a => a.path === newApp.path);
                    if (existing && !taskbarAppIds.includes(existing.id)) {
                      setTaskbarAppIds(t => [...t, existing.id]);
                    }
                    return prev;
                  }
                  setTaskbarAppIds(t => [...t, appId]);
                  return [...prev, newApp];
                });
                setNotification({
                  message: t('notif_pinned_taskbar'),
                  type: 'success'
                });
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 5 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_pin_bar_short')} <Plus className="w-4 h-4 ml-2 text-cyan-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CATEGORY CONTEXT MENU --- */}
      <AnimatePresence>
        {categoryContextMenu && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[200px] text-sm select-none"
            style={{ 
              left: Math.min(categoryContextMenu.x, window.innerWidth - 220), 
              top: Math.min(categoryContextMenu.y, window.innerHeight - 150) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-1.5 mb-1 border-b border-white/10 flex items-center gap-2.5">
              <div 
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ 
                  backgroundColor: categoryContextMenu.category.color,
                  boxShadow: `0 0 6px ${categoryContextMenu.category.color}`
                }}
              />
              <span className="text-xs font-semibold text-slate-300 truncate">
                {getCatDisplayName(categoryContextMenu.category)}
              </span>
            </div>

            <button
              onClick={() => {
                const cat = categoryContextMenu.category;
                setCategoryContextMenu(null);
                setEditCategoryForm({ name: getCatDisplayName(cat), color: cat.color });
                setEditingCategory(cat);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
            >
              {t('ctx_edit_category')} <Pencil className="w-4 h-4 ml-2 text-cyan-400" />
            </button>

            <button
              onClick={() => {
                const cat = categoryContextMenu.category;
                setCategoryContextMenu(null);
                setCategoryToDelete(cat);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-red-500/20 truncate transition-colors flex items-center justify-between text-red-400 cursor-pointer"
            >
              {t('ctx_delete_category')} <Trash2 className="w-4 h-4 ml-2 text-red-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- FOOTER ITEMS CONTEXT MENU --- */}
      <AnimatePresence>
        {footerContextMenu && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[240px] text-sm select-none"
            style={{ 
              left: Math.max(10, Math.min(footerContextMenu.x - 120, window.innerWidth - 260)), 
              top: Math.max(10, footerContextMenu.y - 95) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                if (footerContextMenu.target === 'uptime') {
                  setShowFooterUptime(false);
                } else if (footerContextMenu.target === 'launches') {
                  setShowFooterLaunches(false);
                } else {
                  setShowFooterDateTime(false);
                }
                setFooterContextMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-white/10 transition-colors flex items-center justify-between text-slate-200 cursor-pointer group"
            >
              <span className="text-xs font-medium">
                {footerContextMenu.target === 'uptime' && t('ctx_hide_uptime')}
                {footerContextMenu.target === 'launches' && t('ctx_hide_launches')}
                {footerContextMenu.target === 'datetime' && t('ctx_hide_datetime')}
              </span>
              <EyeOff className="w-4 h-4 ml-2 text-slate-400 group-hover:text-red-400 transition-colors" />
            </button>

            <div className="my-1 border-t border-white/10" />

            <button
              onClick={() => {
                setFooterContextMenu(null);
                setSettingsTab('appearance');
                setIsSettingsOpen(true);
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 transition-colors flex items-center justify-between text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <span className="text-[11px] font-cyber">{t('ctx_configure_footer')}</span>
              <Settings className="w-3.5 h-3.5 ml-2 text-cyan-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONFIRMATION & POWER MODALS --- */}
      <AppConfirmModals
        t={t}
        getCategoryDisplayName={getCatDisplayName}
        appToDelete={appToDelete}
        dontAskAgainOnAppDelete={dontAskAgainOnAppDelete}
        onChangeDontAskAgainOnAppDelete={setDontAskAgainOnAppDelete}
        onCancelDeleteApp={() => setAppToDelete(null)}
        onConfirmDeleteApp={() => {
          if (!appToDelete) return;
          if (dontAskAgainOnAppDelete) setAppDeleteConfirmationPreference(false);
          deleteApp(appToDelete);
          setAppToDelete(null);
        }}
        categoryToDelete={categoryToDelete}
        onCancelDeleteCategory={() => setCategoryToDelete(null)}
        onConfirmDeleteCategory={handleConfirmDeleteCategory}
        confirmResetType={confirmResetType}
        onCancelReset={() => setConfirmResetType(null)}
        onConfirmReset={(type) => {
          if (type === 'most-used') {
            handleResetMostUsed();
          } else {
            handleResetRecents();
          }
          setConfirmResetType(null);
        }}
        backupToRestore={backupToRestore}
        onCancelRestoreBackup={() => setBackupToRestore(null)}
        onConfirmRestoreBackup={(target) => {
          setBackupToRestore(null);
          void handleConfirmRestoreBackup(target);
        }}
        backupToDelete={backupToDelete}
        onCancelDeleteBackup={() => setBackupToDelete(null)}
        onConfirmDeleteBackup={(target) => {
          setBackupToDelete(null);
          void handleConfirmDeleteBackup(target);
        }}
        isFactoryResetOpen={isFactoryResetModalOpen}
        factoryResetIncludeApps={factoryResetIncludeApps}
        onChangeFactoryResetIncludeApps={setFactoryResetIncludeApps}
        onCancelFactoryReset={() => {
          setIsFactoryResetModalOpen(false);
          setFactoryResetIncludeApps(false);
        }}
        onConfirmFactoryReset={handleFactoryReset}
        powerConfirmAction={powerConfirmAction}
        powerScheduleChoice={powerScheduleChoice}
        powerScheduleCustomMinutes={powerScheduleCustomMinutes}
        onChangePowerScheduleChoice={setPowerScheduleChoice}
        onChangePowerScheduleCustomMinutes={setPowerScheduleCustomMinutes}
        powerForceClose={powerForceClose}
        onChangePowerForceClose={setPowerForceClose}
        onCancelPowerAction={() => setPowerConfirmAction(null)}
        onExecutePowerAction={handleConfirmPowerAction}
      />

      {/* --- IMMINENT TASK CYBERNETIC PRE-LAUNCH WARNING --- */}
      <AnimatePresence>
        {!isElectron && imminentTask && chooseNotificationChannel({ botEnabled: cyberBot.enabled, bannersEnabled: cyberBot.bannersEnabled, chatterLevel: cyberBot.chatterLevel, quietHours: cyberBot.quietHours }, { critical: false, essential: true, botAvailable: isCyberBotSpeechVisible }) === 'banner' && (
          <motion.div
            key={imminentTask.id}
            data-no-hide
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 25, scale: 0.95 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[250] flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-[#090e18]/95 border border-amber-500/35 backdrop-blur-2xl ${MODAL_SHADOW_AMBER} select-none max-w-lg min-w-[360px]`}
          >
            {/* Ticking countdown badge with generous breathing room */}
            <div className="flex flex-col items-center justify-center shrink-0 min-w-[58px] h-12 px-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 shadow-[inset_0_0_10px_rgba(245,158,11,0.15)]">
              <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-amber-400/70 mb-0.5">{t('countdown_remaining')}</span>
              <div className="flex items-baseline gap-0.5">
                <span className="text-xl font-digits font-bold text-amber-300 tabular-nums animate-pulse leading-none">
                  {imminentTask.remainingSeconds.toString().padStart(2, '0')}
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-400/80">s</span>
              </div>
            </div>

            {/* Task Info */}
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                <span className="text-[11px] font-cyber font-bold uppercase tracking-widest text-amber-400 truncate">
                  {t('notif_scheduled_imminent', { seconds: imminentTask.remainingSeconds.toString() })}
                </span>
              </div>
              <Tooltip label={imminentTask.name} placement="top">
                <p className="text-xs font-medium text-white truncate max-w-[210px] cursor-default">
                  {imminentTask.name}
                </p>
              </Tooltip>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <Tooltip label={t('notif_action_launch_now')} placement="top">
                <button
                  type="button"
                  onClick={() => handleLaunchImminentNow(imminentTask)}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 hover:border-cyan-400/60 font-cyber font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{t('notif_action_launch_now')}</span>
                </button>
              </Tooltip>
              <Tooltip label={t('notif_action_cancel_launch')} placement="top">
                <button
                  type="button"
                  onClick={() => handleCancelImminentTask(imminentTask.id, imminentTask.name)}
                  className="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 hover:border-red-400/70 font-cyber font-bold text-[11px] transition-all shadow-[0_0_10px_rgba(239,68,68,0.2)] flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t('notif_action_cancel_launch')}</span>
                </button>
              </Tooltip>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- SCHEDULED POWER ACTION COUNTDOWN --- */}
      <AnimatePresence>
        {powerSchedule && (
          <motion.div
            key="power-schedule"
            data-no-hide
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 25, scale: 0.95 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[255] flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-[#090e18]/95 border border-rose-500/35 backdrop-blur-2xl select-none w-max max-w-[92vw]"
            style={{ boxShadow: '0 0 24px rgba(244,63,94,0.15), 0 12px 32px rgba(0,0,0,0.8)' }}
          >
            <div className="flex flex-col items-center justify-center shrink-0 w-[92px] h-12 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 shadow-[inset_0_0_10px_rgba(244,63,94,0.15)]">
              <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-rose-400/70 mb-0.5">{t('countdown_remaining')}</span>
              <div className="flex items-baseline gap-0.5">
                <span className="text-xl font-digits font-bold text-rose-300 tabular-nums animate-pulse leading-none">
                  {`${Math.floor(powerSchedule.secondsLeft / 60).toString().padStart(2, '0')}:${(powerSchedule.secondsLeft % 60).toString().padStart(2, '0')}`}
                </span>
                <span className="text-[11px] font-mono font-bold text-rose-400/80">s</span>
              </div>
            </div>

            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping shrink-0" />
                <span className="text-[11px] font-cyber font-bold uppercase tracking-widest text-rose-400 truncate">
                  {t(`power_action_${powerSchedule.action}` as TranslationKey)}
                </span>
              </div>
              <p className="text-xs font-medium text-white cursor-default truncate whitespace-nowrap">
                {t('power_schedule_active_desc')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Tooltip label={t('power_schedule_apply_now')} placement="top">
                <button
                  type="button"
                  onClick={() => {
                    const { action, force } = powerSchedule;
                    setPowerSchedule(null);
                    handleExecutePowerAction(action, force);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 hover:border-cyan-400/60 font-cyber font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span className="whitespace-nowrap">{t('power_schedule_apply_now')}</span>
                </button>
              </Tooltip>
              <Tooltip label={t('power_schedule_cancel')} placement="top">
                <button
                  type="button"
                  onClick={() => {
                    setPowerSchedule(null);
                    setNotification({ message: t('power_schedule_cancelled'), type: 'info' });
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 hover:border-red-400/70 font-cyber font-bold text-[11px] transition-all shadow-[0_0_10px_rgba(239,68,68,0.2)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">{t('power_confirm_cancel')}</span>
                </button>
              </Tooltip>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- MISSING SHORTCUT RECOVERY --- */}
      <MissingShortcutModal
        isOpen={!!missingShortcut}
        appName={missingShortcut?.app.name ?? ''}
        savedPath={missingShortcut?.path ?? ''}
        isRelinking={isRelinkingShortcut}
        variant={missingShortcut?.uwp ? 'uwp' : 'normal'}
        t={t}
        onClose={() => setMissingShortcut(null)}
        onDelete={() => {
          if (missingShortcut) {
            deleteApp(missingShortcut.app);
            setMissingShortcut(null);
          }
        }}
        onLocate={() => {
          if (!missingShortcut) return;
          if (missingShortcut.uwp) {
            void (async () => {
              setNotification({ message: t('missing_uwp_opening'), type: 'info' });
              try {
                const result = await window.electronAPI?.openExternal?.(`ms-windows-store://search/?query=${encodeURIComponent(missingShortcut.app.name)}`);
                if (result && result.success === false) {
                  setNotification({ message: t('missing_uwp_open_failed'), detail: result.error, type: 'error', essential: true });
                  return;
                }
                setMissingShortcut(null);
              } catch (err: any) {
                setNotification({ message: t('missing_uwp_open_failed'), detail: err?.message || String(err), type: 'error', essential: true });
              }
            })();
            return;
          }
          void handleRelinkShortcut();
        }}
      />

      {/* --- TOAST NOTIFICATIONS --- */}
      <AnimatePresence>
        {!isElectron && notification && !notification.suppressToast && chooseNotificationChannel({ botEnabled: cyberBot.enabled, bannersEnabled: cyberBot.bannersEnabled, chatterLevel: cyberBot.chatterLevel, quietHours: cyberBot.quietHours }, { critical: notification.level === 'critical', essential: notification.essential, botAvailable: isCyberBotSpeechVisible }) === 'banner' && (
          <motion.div
            key={notification.message + (notification.detail || '')}
            data-no-hide
            data-cyberbot-obstacle={notification.persistent ? 'bounds' : undefined}
            role={notification.action ? 'button' : undefined}
            tabIndex={notification.action ? 0 : undefined}
            onClick={(e) => {
              e.stopPropagation();
              if (notification.action === 'open-hud-storage') {
                setIsStorageHUDOpen(true);
                setNotification(null);
              } else if (notification.action === 'open-hud-system') {
                setIsSystemHUDOpen(true);
                setNotification(null);
              } else if (notification.action === 'open-hud-clock') {
                setIsClockHUDOpen(true);
                setNotification(null);
              }
            }}
            onKeyDown={(e) => {
              if (!notification.action) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                if (notification.action === 'open-hud-storage') {
                  setIsStorageHUDOpen(true);
                  setNotification(null);
                } else if (notification.action === 'open-hud-system') {
                  setIsSystemHUDOpen(true);
                  setNotification(null);
                } else if (notification.action === 'open-hud-clock') {
                  setIsClockHUDOpen(true);
                  setNotification(null);
                }
              }
            }}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed bottom-6 right-6 z-[200] flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-2xl shadow-2xl ${
              notification.detail ? 'max-w-sm' : 'items-center'
            } ${
              notification.action ? 'cursor-pointer hover:brightness-110' : ''
            } ${
              notification.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                : notification.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.15)]'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
            }`}
          >
            <div className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${
              notification.detail ? 'mt-1.5' : ''
            } ${
              notification.type === 'success'
                ? 'bg-emerald-400'
                : notification.type === 'error'
                ? 'bg-red-400'
                : 'bg-cyan-400'
            }`} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-cyber font-bold tracking-wide uppercase">{notification.message}</span>
              {notification.detail && (
                <p className="text-[11px] font-medium leading-snug text-cyan-100/70 whitespace-pre-wrap line-clamp-3 normal-case tracking-normal">
                  {notification.detail}
                </p>
              )}
              {(notification.action === 'open-hud-storage' || notification.action === 'open-hud-system' || notification.action === 'open-hud-clock') && (
                <div className="flex items-center gap-2 pt-0.5">
                  {notification.action === 'open-hud-storage' && (
                    <button
                      type="button"
                      data-no-hide
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsStorageHUDOpen(true);
                        setNotification(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/20 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/30 hover:text-white transition-colors cursor-pointer"
                    >
                      <HardDrive className="w-3 h-3" />
                      {t('toast_action_view_storage')}
                    </button>
                  )}
                  {notification.action === 'open-hud-system' && (
                    <button
                      type="button"
                      data-no-hide
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsSystemHUDOpen(true);
                        setNotification(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-purple-400/40 bg-purple-500/20 px-2 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/30 hover:text-white transition-colors cursor-pointer"
                    >
                      <Cpu className="w-3 h-3" />
                      {t('toast_action_view_system')}
                    </button>
                  )}
                  {notification.action === 'open-hud-clock' && (
                    <button
                      type="button"
                      data-no-hide
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsClockHUDOpen(true);
                        setNotification(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/40 bg-cyan-500/20 px-2 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/30 hover:text-white transition-colors cursor-pointer"
                    >
                      <Timer className="w-3 h-3" />
                      {t('toast_action_view_clock')}
                    </button>
                  )}
                </div>
              )}
            </div>
            <Tooltip label={t('tooltip_close')} placement="top">
              <button
                type="button"
                data-no-hide
                onClick={(e) => {
                  e.stopPropagation();
                  setNotification(null);
                }}
                aria-label={t('tooltip_close')}
                className="ml-1 shrink-0 hover:opacity-80 transition-opacity cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CYBERBOT COMPANION --- */}
      <CyberBot
        enabled={cyberBot.enabled && !isCyberBotAvatarHidden}
        farewell={cyberBotFarewell.state}
        onDismissFarewell={cyberBotFarewell.depart}
        onFarewellUnavailable={cyberBotFarewell.confirm}
        activeMessage={cyberBot.activeMessage}
        onReaction={topic => {
          if (!isWindowVisible || !isCyberBotSpeechVisible || notification) return;
          if (topic === 'teleport') settingsTeleportRef.current = true;
          else botReactTo(topic);
        }}
        returnGesture={cyberBotReturnGesture}
        onDismissMessage={cyberBot.dismissMessage}
        onAvatarContextMenu={event => {
          if (!window.electronAPI?.showCyberBotAvatarContextMenu) return;
          event.preventDefault();
          event.stopPropagation();
          void window.electronAPI.showCyberBotAvatarContextMenu().then(hide => {
            if (!hide) return;
            setIsCyberBotAvatarHidden(true);
            setIsCyberBotPromptOpen(false);
            cyberBot.dismissMessage();
          });
        }}
        onClickBot={() => {
          if (isCyberBotPromptOpen) {
            setIsCyberBotPromptOpen(false);
          } else {
            openCyberBotPrompt();
          }
        }}
        isPromptOpen={isCyberBotPromptOpen}
        renderPrompt={(align) => (
          <CyberBotPrompt
            isOpen={isCyberBotPromptOpen}
            onClose={() => setIsCyberBotPromptOpen(false)}
            position={align === 'left' ? 'bottom-left' : 'bottom-right'}
            t={t}
            apps={apps}
            recentHistory={launchHistory}
            favoriteIds={favoriteIds}
            onLaunchApp={(app) => {
              void handleLaunchApp(app);
            }}
            renderAppIcon={(app, className) => <AppIcon app={app} className={className} />}
            onOpenSystemHUD={() => setIsSystemHUDOpen(true)}
            onOpenStorageHUD={() => setIsStorageHUDOpen(true)}
            onOpenClockHUD={() => setIsClockHUDOpen(true)}
            onOpenTerminal={openTerminal}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onBackupNow={() => {
              void handleBackupNow();
            }}
            onAddNewApp={(prefillName) => {
              setOpenedViaDrop(false);
              const form = emptyEditForm(getUncategorizedStorageName());
              if (prefillName) {
                form.name = prefillName;
              }
              setEditForm(form);
              setIsResolvingIcon(false);
              setIsAddingApp(true);
            }}
            onAddNewCategory={() => {
              setNewCategoryForm({ name: '', color: '#38bdf8' });
              setIsAddingCategory(true);
            }}
            onOpenPowerMenu={() => setIsPowerMenuOpen(true)}
            onOpenStoreImporter={openStoreImporter}
            onOpenSettings={(tab) => {
              setSettingsTab(tab || 'general');
              setIsSettingsOpen(true);
            }}
            onOpenAbout={() => setIsAboutOpen(true)}
            onRefreshIcons={() => {
              void handleRefreshAllIcons();
            }}
            onTogglePin={() => setIsAlwaysOnTop(!isAlwaysOnTop)}
            isPinned={isAlwaysOnTop}
            quietHours={cyberBot.quietHours}
            onToggleQuietHours={() => {
              cyberBot.updateQuietHours({ enabled: !cyberBot.quietHours.enabled });
            }}
            playBeep={playCyberBeep}
            onActionExecuted={(label) => {
              cyberBot.say({
                text: t('cyberbot_prompt_executed'),
                detail: label,
                emotion: 'success',
                durationMs: 2500,
              });
            }}
          />
        )}
        position={cyberBot.position}
        dodgeEnabled={cyberBot.dodgeEnabled}
        hoverAssistEnabled={cyberBot.hoverAssistEnabled}
        chatterLevel={cyberBot.chatterLevel}
        quietHours={cyberBot.quietHours}
        priorityEmotion={isTerminalOpen ? 'terminal' : undefined}
        dragBoundsRef={rootRef}
        interactLabel={t('cyberbot_interact')}
        closeLabel={t('cyberbot_close_message')}
        hoverAssistText={count => t('cyberbot_hover_assist_message', { count: String(count) })}
        marqueeStatusMessages={getCyberBotMarqueeStatusMessages({
          apps, favoriteIds, dailyLaunchCount, scheduledTasks, activationShortcut,
          cyberBotShortcut: cyberBot.floatingEnabled ? cyberBotShortcut : undefined,
        }, t)}
        systemAttention={!!notification}
        contextOpen={isAnyModalOpen || isTerminalOpen || isCyberBotPromptOpen}
        onContextParkedChange={handleCyberBotContextParked}
        onSpeechVisibilityChange={setIsCyberBotSpeechVisible}
      />

      {/* --- TRAY PIN TIP PROMPT REMOVED (NOW FLOATING OVER SYSTEM TRAY) --- */}

      <SystemHUD 
        isOpen={isSystemHUDOpen}
        onClose={() => setIsSystemHUDOpen(false)}
        activationShortcut={activationShortcut}
        dailyLaunchCount={dailyLaunchCount}
        showSuiteRecommendations={showSuiteRecommendations}
        openExternalUrl={openExternalUrl}
        t={t}
      />

      <StorageHUD 
        isOpen={isStorageHUDOpen}
        onClose={() => setIsStorageHUDOpen(false)}
        t={t}
      />

      <ClockHUD locale={intlLocale}
        isOpen={isClockHUDOpen}
        onClose={() => setIsClockHUDOpen(false)}
        apps={apps}
        scheduledTasks={scheduledTasks}
        setScheduledTasks={setScheduledTasks}
        preselectedAppId={schedulerPreselectedAppId}
        onClearPreselectedAppId={() => setSchedulerPreselectedAppId('')}
        getCategoryDisplayName={getAppCategoryLabel}
        t={t}
      />

      <CommandPalette
        t={t}
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        commands={paletteCommands}
        label={t('cmd_palette_title')}
        placeholder={t('cmd_palette_placeholder')}
        noResults={t('cmd_palette_no_results')}
        navigateHint={t('cmd_palette_hint_navigate')}
        executeHint={t('cmd_palette_hint_execute')}
        closeHint={t('cmd_palette_hint_close')}
      />

      <OnboardingModal
        isOpen={isOnboardingOpen}
        language={language}
        initialName={cyberBot.preferredName}
        initialCyberBotEnabled={cyberBot.enabled}
        logo={<CyberLogo className="w-12 h-12 [filter:drop-shadow(0_0_8px_color-mix(in_srgb,var(--brand-bright)_32%,transparent))]" />}
        t={t}
        onSelectLanguage={handleOnboardingLanguageSelect}
        onComplete={handleOnboardingComplete}
      />

      <TextFieldContextMenu t={t} />

      <style>{`
        /* ── Cyber Scrollbar ── */
        @keyframes cyberScrollGlow {
          0%, 100% { box-shadow: 0 0 6px rgba(34, 211, 238, 0.6), 0 0 18px rgba(129, 140, 248, 0.25); }
          50%      { box-shadow: 0 0 10px rgba(34, 211, 238, 0.9), 0 0 28px rgba(129, 140, 248, 0.4), 0 0 4px rgba(232, 121, 249, 0.3); }
        }

        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: transparent transparent;
          transition: scrollbar-color 0.3s ease;
        }
        .custom-scrollbar.scrollbar-active,
        .custom-scrollbar.scrolling {
          scrollbar-color: rgba(34, 211, 238, 0.45) rgba(15, 23, 42, 0.15);
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 0px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
          border-radius: 8px;
          margin: 6px 0;
          transition: background 0.3s ease;
        }
        .custom-scrollbar.scrollbar-active::-webkit-scrollbar-track,
        .custom-scrollbar.scrolling::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.25);
          box-shadow: inset 0 0 4px rgba(34, 211, 238, 0.05);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, rgba(34, 211, 238, 0) 0%, rgba(34, 211, 238, 0) 100%);
          border-radius: 8px;
          border: 1px solid transparent;
          transition: all 0.3s ease;
        }
        .custom-scrollbar.scrollbar-active::-webkit-scrollbar-thumb,
        .custom-scrollbar.scrolling::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #22d3ee 0%, #818cf8 50%, #e879f9 100%);
          border: 1px solid rgba(34, 211, 238, 0.3);
          animation: cyberScrollGlow 2s ease-in-out infinite;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, #67e8f9 0%, #a5b4fc 50%, #f0abfc 100%);
          border: 1px solid rgba(34, 211, 238, 0.5);
          box-shadow: 0 0 14px rgba(34, 211, 238, 1), 0 0 30px rgba(129, 140, 248, 0.5), 0 0 8px rgba(232, 121, 249, 0.4);
          animation: none;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:active {
          background: linear-gradient(180deg, #a5f3fc 0%, #c7d2fe 50%, #f5d0fe 100%);
          box-shadow: 0 0 18px rgba(34, 211, 238, 1), 0 0 40px rgba(129, 140, 248, 0.6);
        }

        /* Sidebar narrower scrollbar */
        [data-categories-scroll]::-webkit-scrollbar,
        .custom-scrollbar[class*="px-4"][class*="space-y-0"]::-webkit-scrollbar {
          width: 3px;
        }
      `}</style>
    </div>
  );
}

