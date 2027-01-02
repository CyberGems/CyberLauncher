import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, X, Globe, Trash2, Keyboard, BrushCleaning, RotateCcw, Monitor, HelpCircle, MousePointer2, Layers, Check, Palette, LayoutGrid, Grid2X2, Eye, Clock, Power, ChevronRight, Calendar, Wallpaper, Image as ImageIcon, FolderSearch, Link, Shrink, RefreshCw, History, Sparkles, Pin, ExternalLink, Activity, HardDrive, Cpu, Bot, User, Timer, Moon, SlidersHorizontal, Info, Zap, FileJson, Download, Upload, Archive, FolderOpen, Database, Folder, Terminal, AlertTriangle, Plus, ChevronUp } from 'lucide-react';
import Tooltip from '../Tooltip';
import { SettingsSearch } from './SettingsSearch';
import { SETTINGS_TABS, SETTINGS_TAB_IDS } from '../settingsTabs';
import { EscKeyBadge } from '../KeyBadge';
import { ToggleSwitch } from './ToggleSwitch';
import { LANGUAGES } from '../../shared/i18n/languages';
import { translations } from '../locales';
import { shortcutFromKeyEvent } from '../../shared/shortcuts';
import { type AccentTintId, accentTintForSurface, ACCENT_TINT_IDS } from '../../shared/tints';
import { PRESET_IMAGES, toPresetThumbnailUrl, lightPresetImage, toThumbnailUrl, DEFAULT_BG_IMAGE } from '../../shared/backgrounds';
import { CYBERBOT_NAME_MAX_LENGTH, normalizeCyberBotName } from './companion/cyberBotName';
import { type CustomSelectOption, CustomSelect } from './CustomSelect';
import { driveIndexCoverage, toggleIndexedDrive } from '../../shared/indexerSettings';
import { IndexerDriveButton } from './IndexerDriveButton';
import { BrandIcon, BrandWordmark } from './BrandIcon';
import { ShortcutActionButton } from './ShortcutActionButton';
import { sliderPeekHandlers as getSliderPeekHandlers } from '../lib/appearancePeek';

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

const QUIET_HOUR_OPTIONS: CustomSelectOption[] = Array.from({ length: 24 }, (_, hour) => {
  const formatted = String(hour).padStart(2, '0') + ':00';
  return { value: formatted, label: formatted };
});

const HOTSPOT_CORNER_LABEL_KEYS = {
  'top-left': 'hotspot_corner_top_left',
  'top-right': 'hotspot_corner_top_right',
  'bottom-left': 'hotspot_corner_bottom_left',
  'bottom-right': 'hotspot_corner_bottom_right',
} as const;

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

export interface AppSettingsPanelProps {
  scope: Record<string, any>;
}

function AppSettingsPanelComponent({ scope }: AppSettingsPanelProps) {
  const {
    DEFAULT_ACTIVATION_SHORTCUT,
    DEFAULT_CYBERBOT_SHORTCUT,
    PRESET_GRADIENTS,
    PRESET_GRADIENTS_LIGHT,
    accentTint,
    activationShortcut,
    autoBackupEnabled,
    autoBackupFolder,
    autoBackupHours,
    autoBackupKeep,
    autoBackupLast,
    autoCheckIconsOnStartup,
    autoUpdate,
    backupsList,
    bgGradient,
    bgImage,
    bgOpacity,
    bgType,
    cardScale,
    confirmBeforeDeletingApps,
    customImageUrl,
    customSlotDataUrl,
    customSlotImage,
    customSlotImgError,
    cyberBot,
    cyberBotFarewellConfirm,
    cyberBotNameDraft,
    cyberBotShortcut,
    defaultBackupsDir,
    diskAlertsEnabled,
    enableTooltips,
    glassIntensity,
    handleAddFolder,
    handleAutoUpdateChange,
    handleBackupNow,
    handleCyberBotToggle,
    handleDepthChange,
    handleExport,
    handleImport,
    handleImportNative,
    handleLanguageChange,
    handleOpenBackupsFolder,
    handleRefreshAllIcons,
    handleRemoveFolder,
    handleResetBackupFolder,
    handleRestoreDefaultApps,
    handleSelectBackupFolder,
    handleSettingsSearchMatches,
    handleSettingsTabKeyDown,
    handleToggleAutoBackup,
    handleToggleHiddenContent,
    handleToggleHiddenFolders,
    handleToggleIndexer,
    hideOnBlur,
    hideOnClickDeadSpot,
    hotspotCorners,
    hotspotDelay,
    hotspotsDisableInFullscreen,
    iconOnly,
    iconRefreshFeedback,
    indexerSettings,
    indexerStats,
    intlLocale,
    isBackingUp,
    isConfigLoaded,
    isElectron,
    isPeeking,
    isRecordingAppShortcut,
    isRecordingCyberBotShortcut,
    isRecordingShortcut,
    isRefreshingIcons,
    isSettingsOpen,
    language,
    monitors,
    notifySettingsSaved,
    ramAlertsEnabled,
    ramLowAbsoluteAlertEnabled,
    ramThresholdPercent,
    resetOnLaunch,
    resolvedBackupsDir,
    saveCyberBotName,
    selectedMonitor,
    setAccentTint,
    setActivationShortcut,
    setAppDeleteConfirmationPreference,
    setAutoBackupHours,
    setAutoBackupKeep,
    setAutoCheckIconsOnStartup,
    setBackupToDelete,
    setBackupToRestore,
    setBgGradient,
    setBgImage,
    setBgOpacity,
    setBgType,
    setCardScale,
    setCustomImageUrl,
    setCustomSlotImage,
    setCustomSlotImgError,
    setCyberBotNameDraft,
    setCyberBotShortcut,
    setDiskAlertsEnabled,
    setEnableTooltips,
    setFactoryResetIncludeApps,
    setGlassIntensity,
    setHideOnBlur,
    setHideOnClickDeadSpot,
    setHotspotCorners,
    setHotspotDelay,
    setHotspotsDisableInFullscreen,
    setIconOnly,
    setIndexerSettings,
    setIsAboutOpen,
    setIsFactoryResetModalOpen,
    setIsRecordingCyberBotShortcut,
    setIsRecordingShortcut,
    setIsSettingsOpen,
    setNameEntryRequested,
    setNotification,
    setRamAlertsEnabled,
    setRamLowAbsoluteAlertEnabled,
    setRamThresholdPercent,
    setResetOnLaunch,
    setSelectedMonitor,
    setSettingsSearchQuery,
    setSettingsTab,
    setShowFooterDateTime,
    setShowFooterLaunches,
    setShowFooterUptime,
    setShowHeaderClock,
    setShowSuiteRecommendations,
    setShowTaskbarIcon,
    setShowTrayRecents,
    setStartMinimized,
    setStartWithWindows,
    setSurfaceTheme,
    setSystemAlertsEnabled,
    setVerifyBrokenAppsOnStartup,
    settingsAppVersion,
    settingsContentRef,
    settingsPanelRef,
    settingsSavePulse,
    settingsSearchInputRef,
    settingsSearchQuery,
    settingsSearching,
    settingsTab,
    showFooterDateTime,
    showFooterLaunches,
    showFooterUptime,
    showHeaderClock,
    showSuiteRecommendations,
    showTaskbarIcon,
    showTrayRecents,
    startMinimized,
    startWithWindows,
    surfaceTheme,
    systemAlertsEnabled,
    systemDrives,
    t,
    triggerPeek,
    stopPeek,
    verifyBrokenAppsOnStartup,
    visibleSettingsTabIds,
  } = scope;

  const sliderPeekHandlers = useMemo(
    () => getSliderPeekHandlers(triggerPeek, stopPeek),
    [triggerPeek, stopPeek],
  );
  // Mount the heavy tab content one frame after opening, and keep the panel
  // hidden until then so the fade always reveals the complete panel instead of
  // an empty shell (which made the first open look like it was forming).
  const [settingsContentReady, setSettingsContentReady] = useState(false);
  useEffect(() => {
    if (!isSettingsOpen) {
      setSettingsContentReady(false);
      return;
    }
    const frame = window.requestAnimationFrame(() => setSettingsContentReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, [isSettingsOpen]);

  const settingsSearchTabs = useMemo(() => SETTINGS_TAB_IDS.map(id => ({ id, label: t(SETTINGS_TABS[id].labelKey) })), [t]);
  const { labelKey: settingsTabLabelKey, descriptionKey: settingsTabDescriptionKey, icon: SettingsTabIcon } = SETTINGS_TABS[settingsTab];

  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes <= 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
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

  return (
    <>
{/* --- SETTINGS DRAWER --- */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            data-no-hide
            className="fixed inset-0 z-50 bg-scrim/60 transition-[background-color] duration-200 ease-out"
            style={isPeeking ? { backgroundColor: 'transparent' } : undefined}
            onClick={(e) => { e.stopPropagation(); setIsSettingsOpen(false); }}
          />
            <motion.div 
              ref={settingsPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-title"
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={{ opacity: settingsContentReady ? 1 : 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              data-no-hide
              onClick={(e) => e.stopPropagation()}
              data-cyberbot-obstacle="right"
              className="fixed right-0 top-0 bottom-0 w-full sm:w-[840px] max-w-[100vw] z-50 settings-panel bg-surface-3 will-change-[opacity] border-l border-cyan-500/20 overflow-hidden flex flex-col select-none outline-none shadow-2xl">
              <div className="px-6 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Settings className="mt-0.5 w-5 h-5 shrink-0 text-cyan-400" />
                  <div className="min-w-0 flex-1">
                    <h2 id="settings-title" className="text-sm font-brand font-bold text-white tracking-widest text-left">{t('settings_title')}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400 text-left">{t('settings_subtitle')}</p>
                  </div>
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

              <div className="flex flex-col md:flex-row flex-1 min-h-0" data-settings-content={settingsContentReady ? 'ready' : 'pending'}>
                {settingsContentReady && (
                <>
                {/* Left Sidebar Navigation: stacked tab bar below md, rail at md and up */}
                <div className="w-full md:w-[210px] min-w-0 border-b md:border-b-0 md:border-r border-white/5 bg-black/20 flex flex-col py-3 shrink-0 select-none">
                  <SettingsSearch query={settingsSearchQuery} onQueryChange={setSettingsSearchQuery}
                    tabs={settingsSearchTabs} activeTab={settingsTab} onSelectTab={setSettingsTab}
                    captureFindShortcut={!isRecordingShortcut && !isRecordingCyberBotShortcut && !isRecordingAppShortcut}
                    onMatches={handleSettingsSearchMatches} contentRef={settingsContentRef} inputRef={settingsSearchInputRef} t={t} />
                  <div role="tablist" aria-orientation="vertical" aria-labelledby="settings-title" className="flex flex-row md:flex-col flex-1 min-h-0 overflow-x-auto md:overflow-y-auto custom-scrollbar">
                    {visibleSettingsTabIds.map(id => {
                      const { labelKey, icon: IconComponent } = SETTINGS_TABS[id];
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
                          <span>{t(labelKey)}</span>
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
                        {t(settingsTabLabelKey)}
                      </h3>
                      <p className="settings-page-desc">{t(settingsTabDescriptionKey)}</p>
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
                        {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const).map((corner) => {
                          const isActive = hotspotCorners.includes(corner);
                          return (
                            <button
                              key={corner}
                              aria-label={t(HOTSPOT_CORNER_LABEL_KEYS[corner])}
                              aria-pressed={isActive}
                              onClick={() => {
                                if (isActive) {
                                  setHotspotCorners(hotspotCorners.filter(c => c !== corner));
                                } else {
                                  setHotspotCorners([...hotspotCorners, corner]);
                                }
                              }}
                              className={`cl-hotspot-corner absolute w-10 h-10 flex items-center justify-center transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                                isActive
                                  ? 'bg-cyan-500/30 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] z-10'
                                  : 'bg-white/5 border-white/20 hover:bg-white/10'
                              } ${
                                corner === 'top-left' ? 'top-0 left-0 rounded-br-2xl border-b border-r' :
                                corner === 'top-right' ? 'top-0 right-0 rounded-bl-2xl border-b border-l' :
                                corner === 'bottom-left' ? 'bottom-0 left-0 rounded-tr-2xl border-t border-r' :
                                'bottom-0 right-0 rounded-tl-2xl border-t border-l'
                              }`}
                            >
                              <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-slate-500'}`} />
                            </button>
                          );
                        })}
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
                          onClick={() => {
                            setSurfaceTheme(option.id);
                            triggerPeek();
                          }}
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
                            onClick={() => {
                              setAccentTint(tintId);
                              triggerPeek();
                            }}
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
                        {...sliderPeekHandlers}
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
                      {/* Icon-only view toggle */}
                      <div className="flex items-center justify-between gap-6 settings-card">
                        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
                          <div className="settings-icon" aria-hidden="true">
                            <Grid2X2 />
                          </div>
                          <div className="min-w-0">
                            <h4 className="settings-row-title">{t('view_mode_icons')}</h4>
                            <p className="settings-row-desc">{t('view_mode_icons_tooltip')}</p>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={iconOnly}
                          onChange={() => setIconOnly(!iconOnly)}
                          ariaLabel={t('view_mode_icons')}
                        />
                      </div>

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
                              className={`aspect-video rounded-xl border-2 transition-all overflow-hidden relative cursor-pointer bg-surface-0 ${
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
                                <div className="absolute inset-0 bg-menu-solid flex flex-col items-center justify-center text-slate-400 pointer-events-none p-2 text-center select-none">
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
                                    className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-scrim/75 hover:bg-red-500 text-slate-300 hover:text-red-50 border border-white/20 hover:border-red-400 shadow-md flex items-center justify-center transition-all cursor-pointer group/clear"
                                    aria-label={t('app_bg_clear_custom')}
                                  >
                                    <X className="w-3 h-3 group-hover/clear:scale-110 transition-transform" />
                                  </button>
                                </Tooltip>

                                {/* Hover overlay with centered Examinar button */}
                                <div className="absolute inset-0 opacity-0 group-hover/customslot:opacity-100 group-focus-within/customslot:opacity-100 transition-opacity bg-scrim/60 backdrop-blur-[2px] flex items-center justify-center px-2 pointer-events-none group-hover/customslot:pointer-events-auto group-focus-within/customslot:pointer-events-auto z-10">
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
                          {...sliderPeekHandlers}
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
                          {...sliderPeekHandlers}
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
                      <p role={cyberBotFarewellConfirm ? 'status' : undefined} className="settings-row-desc">{t(cyberBotFarewellConfirm ? 'cyberbot_disabled_confirmation' : 'cyberbot_settings_desc')}</p>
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
                                  triggerClassName="bg-panel font-mono"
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
                                  triggerClassName="bg-panel font-mono"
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
                                  : 'bg-panel text-slate-200 hover:bg-white/5 border border-white/10 shadow-inner'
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
                            triggerClassName="bg-panel"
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
                            triggerClassName="bg-panel font-mono"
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
                </>
                )}
              </div>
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
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export const AppSettingsPanel = React.memo(AppSettingsPanelComponent);
export default AppSettingsPanel;
