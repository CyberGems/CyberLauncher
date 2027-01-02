import { memo, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { createPortal } from 'react-dom';
import {
  Activity, ArrowDown, BookOpen, Bot, BotOff, Bug, ChevronLeft, ChevronRight,
  ClipboardCopy, Clock, Command, Cpu, Download, File, Folder, Gem, HardDrive,
  Heart, HelpCircle, History, Info, Keyboard, LoaderCircle, MoreHorizontal,
  PackagePlus, Pin, Plus, Power, RefreshCw, RotateCcw, Settings, Shrink, Star, Tag,
  Terminal, TerminalSquare, Timer, Wrench,
} from 'lucide-react';
import { formatRelativeTime } from '../historyRelativeTime';
import { RIGHT_SIDEBAR_COMPACT_BREAKPOINT, RIGHT_SIDEBAR_MIN_WIDTH, RIGHT_SIDEBAR_RAIL_WIDTH } from '../sidebarLayout';
import Tooltip from '../Tooltip';
import { AppIcon } from './AppIcon';
import { AppTooltipLabel, appBadgeTooltipRows, buildAppBadges } from './AppBadges';
import { OverflowMarquee } from './OverflowMarquee';
import { useMenuKeyboard } from './useMenuKeyboard';

const TITLEBAR_TOOL_CLASS = 'relative flex items-center justify-center shrink-0 rounded-md cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400';

function RightSidebarComponent({ scope }: { scope: Record<string, any> }) {
  const {
    apps,
    brokenAppIds,
    canPreviewCyberBotDisable,
    closeMoreHelp,
    closeTerminal,
    contextMenu,
    copyDiagnosticInfo,
    cyberBotEnabled,
    cyberBotFarewellConfirm,
    favoriteIds,
    getAppCategoryLabel,
    getAppCategoryColor,
    getGlassStyle,
    handleContextMenu,
    handleCyberBotToggle,
    handleLaunchApp,
    handleLaunchHistoryItem,
    handleOpenTaskbarSettings,
    handleRefreshAllIcons,
    helpItemRef,
    helpSubmenuPos,
    helpSubmenuRef,
    isAlwaysOnTop,
    isClockHUDOpen,
    isDraggingRight,
    isElectron,
    isHelpSubmenuOpen,
    isMoreMenuOpen,
    isPinFlashing,
    isRefreshingIcons,
    isRightSidebarRailCollapsed,
    isSettingsOpen,
    isTerminalOpen,
    isToolsMenuOpen,
    keepHelpSubmenuOpen,
    launchingAppIds,
    moreMenuButtonRef,
    moreMenuRef,
    mostUsed,
    openAddAppDrawer,
    openExternalUrl,
    openShortcutsSheet,
    openStoreImporter,
    openTerminal,
    openUpdateNotice,
    recentLaunches,
    rightAsideRef,
    rightSidebarWidth,
    scheduleHelpSubmenuClose,
    scheduledTasks,
    searchInputRef,
    setAboutAutoCheckSeq,
    setCategoryContextMenu,
    setConfirmResetType,
    setContextMenu,
    setIsAboutOpen,
    setIsAlwaysOnTop,
    setIsAppActive,
    setIsClockHUDOpen,
    setIsCommandPaletteOpen,
    setIsHelpSubmenuOpen,
    setIsMoreMenuOpen,
    setIsSettingsOpen,
    setIsStorageHUDOpen,
    setIsSystemHUDOpen,
    setIsToolsMenuOpen,
    setRightSidebarCollapsed,
    setSuppressCyberBotHoverPreview,
    setSystemContextMenu,
    shortcutsSheetChord,
    t,
    titlebarTooltipPlacement,
    toggleMoreMenu,
    toolsMenuButtonRef,
    toolsMenuRef,
    triggerPinFlash,
    updateNoticePending,
    withShortcut,
  } = scope;
  const rightTitlebarButtonClass = isRightSidebarRailCollapsed ? 'w-7 h-7' : 'w-6 h-6';

  // Track the rendered panel width so compact mode follows live resize drags
  // without lifting each mousemove into App state.
  const [measuredWidth, setMeasuredWidth] = useState(rightSidebarWidth);
  useEffect(() => {
    const el = rightAsideRef.current;
    if (!el) return;
    const update = () => {
      const width = el.getBoundingClientRect().width;
      setMeasuredWidth(prev => Math.abs(prev - width) < 0.5 ? prev : width);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rightAsideRef]);
  useEffect(() => {
    if (!isRightSidebarRailCollapsed) setMeasuredWidth(rightSidebarWidth);
  }, [isRightSidebarRailCollapsed, rightSidebarWidth]);

  const isCompactTitlebar = !isRightSidebarRailCollapsed && measuredWidth < RIGHT_SIDEBAR_COMPACT_BREAKPOINT;
  const hasSecondaryAttention = Boolean(updateNoticePending) || isTerminalOpen || scheduledTasks.length > 0;
  const buildAccessBadges = (app: any) => buildAppBadges({
    isFavorite: favoriteIds.includes(app.id),
    isAdmin: !!app.isAdmin,
    missing: brokenAppIds.get(app.id) ?? null,
  }, {
    favorite: t('tooltip_in_favorites'),
    admin: t('app_admin_badge'),
    missing: t('missing_shortcut_title'),
    missingUwp: t('missing_uwp_title'),
  });

  useMenuKeyboard(toolsMenuRef, isToolsMenuOpen, () => setIsToolsMenuOpen(false), toolsMenuButtonRef);
  useEffect(() => {
    if (!isCompactTitlebar && isToolsMenuOpen) setIsToolsMenuOpen(false);
  }, [isCompactTitlebar, isToolsMenuOpen, setIsToolsMenuOpen]);
  useEffect(() => {
    if (!isToolsMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (toolsMenuRef.current?.contains(target) || toolsMenuButtonRef.current?.contains(target)) return;
      setIsToolsMenuOpen(false);
    };
    const close = () => setIsToolsMenuOpen(false);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('blur', close);
    document.addEventListener('visibilitychange', close);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('blur', close);
      document.removeEventListener('visibilitychange', close);
    };
  }, [isToolsMenuOpen, toolsMenuButtonRef, toolsMenuRef, setIsToolsMenuOpen]);
  useEffect(() => {
    if (isTerminalOpen || isSettingsOpen || isMoreMenuOpen || isHelpSubmenuOpen || isRightSidebarRailCollapsed) {
      setIsToolsMenuOpen(false);
    }
  }, [isTerminalOpen, isSettingsOpen, isMoreMenuOpen, isHelpSubmenuOpen, isRightSidebarRailCollapsed, setIsToolsMenuOpen]);

  const [isNewSubmenuOpen, setIsNewSubmenuOpen] = useState(false);
  const newSubmenuItemRef = useRef<HTMLDivElement>(null);
  const newSubmenuRef = useRef<HTMLDivElement>(null);
  const newSubmenuLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const keepNewSubmenuOpen = () => {
    if (newSubmenuLeaveTimerRef.current) clearTimeout(newSubmenuLeaveTimerRef.current);
    newSubmenuLeaveTimerRef.current = null;
    setIsHelpSubmenuOpen(false);
    setIsNewSubmenuOpen(true);
  };
  const scheduleNewSubmenuClose = () => {
    if (newSubmenuLeaveTimerRef.current) clearTimeout(newSubmenuLeaveTimerRef.current);
    newSubmenuLeaveTimerRef.current = setTimeout(() => {
      newSubmenuLeaveTimerRef.current = null;
      setIsNewSubmenuOpen(false);
    }, 180);
  };
  const closeNewSubmenu = (restoreFocus = false) => {
    if (newSubmenuLeaveTimerRef.current) clearTimeout(newSubmenuLeaveTimerRef.current);
    newSubmenuLeaveTimerRef.current = null;
    setIsNewSubmenuOpen(false);
    if (restoreFocus) newSubmenuItemRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  };
  const focusNewSubmenuItem = (index: number) => {
    const items = [...(newSubmenuRef.current?.querySelectorAll<HTMLButtonElement>('.new-submenu-item:not([disabled])') ?? [])];
    if (!items.length) return;
    items[(index + items.length) % items.length]?.focus();
  };
  const handleNewSubmenuKeyDown = (event: ReactKeyboardEvent) => {
    if (!isNewSubmenuOpen) return;
    if (event.key === 'Escape' || event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      closeNewSubmenu(true);
      return;
    }
    const items = [...(newSubmenuRef.current?.querySelectorAll<HTMLButtonElement>('.new-submenu-item:not([disabled])') ?? [])];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      focusNewSubmenuItem(current < 0 ? (delta > 0 ? 0 : items.length - 1) : current + delta);
    }
  };

  useEffect(() => {
    if (!isMoreMenuOpen) setIsNewSubmenuOpen(false);
  }, [isMoreMenuOpen]);
  useEffect(() => {
    if (!isNewSubmenuOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (newSubmenuLeaveTimerRef.current) clearTimeout(newSubmenuLeaveTimerRef.current);
      newSubmenuLeaveTimerRef.current = null;
      setIsNewSubmenuOpen(false);
      newSubmenuItemRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    };
    document.addEventListener('keydown', handleEscape, true);
    return () => document.removeEventListener('keydown', handleEscape, true);
  }, [isNewSubmenuOpen]);
  useEffect(() => () => {
    if (newSubmenuLeaveTimerRef.current) clearTimeout(newSubmenuLeaveTimerRef.current);
  }, []);

  return (
    <>
<aside 
        ref={rightAsideRef}
        className={`launcher-right-sidebar flex flex-col min-w-0 border-l border-white/5 relative z-30 ${isRightSidebarRailCollapsed ? 'shrink-0' : 'shrink'} ${!isDraggingRight && 'transition-[width,background-color] duration-200'}`}
        style={{ ...getGlassStyle(0.85), width: isRightSidebarRailCollapsed ? RIGHT_SIDEBAR_RAIL_WIDTH : rightSidebarWidth, minWidth: isRightSidebarRailCollapsed ? undefined : RIGHT_SIDEBAR_MIN_WIDTH }}
      >
        <div className={`launcher-titlebar pt-3 pb-1 flex ${isRightSidebarRailCollapsed ? 'px-1 flex-col items-center' : 'px-1 items-center justify-end'}`}>
          <div className={`flex min-w-0 gap-y-1 ${isRightSidebarRailCollapsed ? 'flex-col items-center' : 'flex-nowrap justify-end items-center gap-x-0.5'}`}>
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
                className={`flex items-center justify-center ${rightTitlebarButtonClass} hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2`}
              >
                {isRightSidebarRailCollapsed
                  ? <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform" />
                  : <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform" />}
              </button>
            </Tooltip>
            {!isCompactTitlebar && updateNoticePending && (
              <Tooltip label={withShortcut(t('update_titlebar_button', { version: updateNoticePending.release.version }), 'Ctrl+U')} placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}>
                <button
                  type="button"
                  aria-label={t('update_titlebar_button', { version: updateNoticePending.release.version })}
                  onClick={() => openUpdateNotice()}
                  className={`flex items-center justify-center ${rightTitlebarButtonClass} rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 transition-all group cursor-pointer`}
                >
                  <ArrowDown aria-hidden="true" className={`w-3.5 h-3.5 text-cyan-400 transition-transform duration-200 motion-safe:group-hover:scale-110 motion-safe:group-focus-visible:scale-110 ${updateNoticePending.state === 'downloading' ? 'motion-safe:animate-bounce' : ''}`} />
                </button>
              </Tooltip>
            )}

            <div className={`flex min-w-0 max-w-full items-center gap-y-1 ${isRightSidebarRailCollapsed ? 'flex-col' : 'flex-nowrap justify-end gap-x-0.5'}`}>
              <Tooltip label={withShortcut(t('cmd_palette_title'), 'Ctrl+K')} placement={titlebarTooltipPlacement}>
                <button type="button" onClick={() => setIsCommandPaletteOpen(prev => !prev)}
                  className={`${TITLEBAR_TOOL_CLASS} ${rightTitlebarButtonClass} text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10`}
                  aria-label={t('cmd_palette_title')} aria-keyshortcuts="Control+K">
                  <Command aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              {isCompactTitlebar ? (
                <div className="relative" ref={toolsMenuRef}>
                  <Tooltip label={isToolsMenuOpen ? null : t('tooltip_more_tools')} placement={titlebarTooltipPlacement}>
                    <button
                      type="button"
                      ref={toolsMenuButtonRef}
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsHelpSubmenuOpen(false);
                        setIsToolsMenuOpen(prev => !prev);
                      }}
                      aria-label={t('tooltip_more_tools')}
                      aria-haspopup="menu"
                      aria-expanded={isToolsMenuOpen}
                      className={`relative flex items-center justify-center ${rightTitlebarButtonClass} rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                        isToolsMenuOpen ? 'bg-white/15 text-white' : 'hover:bg-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Wrench aria-hidden="true" className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                      {hasSecondaryAttention && (
                        <span aria-hidden="true" className="cl-status-dot absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_5px_rgba(34,211,238,0.8)]" />
                      )}
                    </button>
                  </Tooltip>
                  <AnimatePresence>
                    {isToolsMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -4 }}
                        transition={{ duration: 0.12 }}
                        className="cl-sidebar-menu absolute right-0 top-full mt-1.5 z-[70] w-64 max-w-[calc(100vw-16px)] p-1.5 rounded-xl bg-menu backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none"
                        role="menu"
                        aria-label={t('tooltip_more_tools')}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          tabIndex={-1}
                          aria-keyshortcuts="Control+J"
                          aria-label={`${t('more_menu_terminal')} (${isTerminalOpen ? t('more_tools_state_active') : t('more_tools_state_inactive')})`}
                          onClick={() => {
                            setIsToolsMenuOpen(false);
                            if (isTerminalOpen) closeTerminal();
                            else openTerminal();
                          }}
                          className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                        >
                          <TerminalSquare aria-hidden="true" className={`w-3.5 h-3.5 shrink-0 transition-colors ${isTerminalOpen ? 'text-emerald-300' : 'text-slate-400 group-hover:text-emerald-300'}`} />
                          <span className="flex-1 truncate">{t('more_menu_terminal')}</span>
                          <span aria-hidden="true" className={`cl-status-dot w-1.5 h-1.5 rounded-full shrink-0 ${isTerminalOpen ? 'bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.8)]' : 'bg-slate-600'}`} />
                          <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+J</kbd>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          tabIndex={-1}
                          aria-keyshortcuts="Control+T"
                          aria-label={scheduledTasks.length > 0 ? `${t('hud_clock')} (${scheduledTasks.length})` : t('hud_clock')}
                          onClick={() => {
                            setIsToolsMenuOpen(false);
                            setIsClockHUDOpen(prev => !prev);
                          }}
                          className={`more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 ${
                            isClockHUDOpen || scheduledTasks.length > 0 ? 'text-cyan-200 hover:bg-cyan-500/10 hover:text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <Timer aria-hidden="true" className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                          <span className="flex-1 truncate">{t('more_menu_hud_clock')}</span>
                          {scheduledTasks.length > 0 && (
                            <span className="text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5 rounded-full tabular-nums">
                              {scheduledTasks.length}
                            </span>
                          )}
                          <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+T</kbd>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          tabIndex={-1}
                          onClick={() => {
                            setIsToolsMenuOpen(false);
                            handleCyberBotToggle();
                          }}
                          className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                        >
                          {cyberBotEnabled ? (
                            <Bot aria-hidden="true" className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          ) : (
                            <BotOff aria-hidden="true" className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                          )}
                          <span className="flex-1 truncate">{t('more_tools_cyberbot')}</span>
                          <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded-full border ${
                            cyberBotEnabled
                              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                              : 'bg-white/5 text-slate-400 border-white/10'
                          }`}>
                            {cyberBotEnabled ? t('more_tools_state_active') : t('more_tools_state_inactive')}
                          </span>
                        </button>
                        {updateNoticePending && (
                          <>
                            <div className="h-px bg-white/10 my-1 mx-1.5" />
                            <button
                              type="button"
                              role="menuitem"
                              tabIndex={-1}
                              aria-keyshortcuts="Control+U"
                              onClick={() => {
                                setIsToolsMenuOpen(false);
                                openUpdateNotice();
                              }}
                              className="more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-cyan-500/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                            >
                              <ArrowDown aria-hidden="true" className={`w-3.5 h-3.5 text-cyan-400 shrink-0 motion-safe:group-hover:scale-110 transition-transform ${updateNoticePending.state === 'downloading' ? 'motion-safe:animate-bounce' : ''}`} />
                              <span className="flex-1 truncate">{t('update_available')}</span>
                              <span className="text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5 rounded-full tabular-nums">
                                v{updateNoticePending.release.version}
                              </span>
                              <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-white/10 text-cyan-300 rounded border border-white/15 shadow-sm">Ctrl+U</kbd>
                            </button>
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <>
                  <Tooltip label={withShortcut(t('cmd_palette_action_terminal'), 'Ctrl+J')} placement={titlebarTooltipPlacement}>
                    <button type="button" onClick={() => isTerminalOpen ? closeTerminal() : openTerminal()}
                      className={`${TITLEBAR_TOOL_CLASS} ${rightTitlebarButtonClass} ${isTerminalOpen ? 'bg-emerald-500/15 text-emerald-300' : 'text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10'}`}
                      aria-label={t('cmd_palette_action_terminal')} aria-pressed={isTerminalOpen} aria-keyshortcuts="Control+J">
                      <TerminalSquare aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                  <Tooltip label={withShortcut(t('hud_clock'), 'Ctrl+T')} placement={titlebarTooltipPlacement}>
                    <button type="button" onClick={() => setIsClockHUDOpen(prev => !prev)}
                      className={`${TITLEBAR_TOOL_CLASS} ${rightTitlebarButtonClass} ${scheduledTasks.length > 0 ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10'}`}
                      aria-label={t('hud_clock')} aria-keyshortcuts="Control+T">
                      <Timer aria-hidden="true" className="w-3.5 h-3.5" />
                      {scheduledTasks.length > 0 && (
                        <span className="cl-status-badge absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-cyan-500 text-slate-950 font-digits font-bold text-[11px] rounded-full flex items-center justify-center shadow-[0_0_6px_rgba(34,211,238,0.8)]">
                          {scheduledTasks.length}
                        </span>
                      )}
                    </button>
                  </Tooltip>

                  {/* CyberBot Companion Quick Toggle */}
                  <div className="relative">
                    <Tooltip
                      label={cyberBotEnabled ? t('cyberbot_toggle_active') : t('cyberbot_toggle_inactive')}
                      placement={titlebarTooltipPlacement}
                    >
                      <button
                        type="button"
                        onClick={event => {
                          if (!cyberBotEnabled && event.currentTarget.matches(':hover')) {
                            setSuppressCyberBotHoverPreview(true);
                          }
                          handleCyberBotToggle();
                        }}
                        onPointerEnter={() => setSuppressCyberBotHoverPreview(false)}
                        aria-label={cyberBotEnabled ? t('cyberbot_toggle_active') : t('cyberbot_toggle_inactive')}
                        aria-pressed={cyberBotEnabled}
                        className={`${TITLEBAR_TOOL_CLASS} ${rightTitlebarButtonClass} group/cyberbot-toggle ${
                          cyberBotEnabled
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
                    {cyberBotFarewellConfirm && !isSettingsOpen && (
                      <span role="status" className="absolute top-full right-0 mt-2 whitespace-nowrap rounded-lg border border-cyan-500/30 bg-slate-950 px-3 py-2 text-xs text-slate-300 pointer-events-none">
                        {t('cyberbot_disabled_confirmation')}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            <Tooltip label={withShortcut(t('tooltip_settings'), 'Ctrl+,')} placement={isRightSidebarRailCollapsed ? 'left' : 'bottom'}>
              <button 
                type="button"
                aria-label={t('tooltip_settings')}
                aria-keyshortcuts="Control+,"
                onClick={() => setIsSettingsOpen(true)}
                className={`flex items-center justify-center ${rightTitlebarButtonClass} hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2`}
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
                  aria-haspopup="menu"
                  aria-expanded={isMoreMenuOpen}
                  className={`relative flex items-center justify-center ${rightTitlebarButtonClass} rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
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
                    className={`cl-sidebar-menu ${isRightSidebarRailCollapsed ? 'fixed z-[70]' : 'absolute right-0 top-full mt-1.5 z-[70]'} w-[224px] p-1.5 rounded-xl bg-menu backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none`}
                    style={isRightSidebarRailCollapsed && moreMenuRef.current
                      ? (() => {
                          const rect = moreMenuRef.current!.getBoundingClientRect();
                          return { top: rect.top, right: window.innerWidth - rect.left + 8 };
                        })()
                      : undefined
                    }
                    role="menu"
                    aria-label={t('tooltip_more')}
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
                      <Heart className="cl-icon-shadow w-3.5 h-3.5 text-cyan-400 fill-cyan-400/20 group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(0,216,241,0.8)] transition-transform shrink-0" />
                      <span className="font-semibold text-cyan-400">{t('more_menu_donate')}</span>
                    </button>

                    <div className="h-px bg-white/10 my-1 mx-1.5" />

                    {/* New submenu */}
                    <div
                      className="relative"
                      ref={newSubmenuItemRef}
                      onMouseEnter={keepNewSubmenuOpen}
                      onMouseLeave={scheduleNewSubmenuClose}
                      onKeyDown={handleNewSubmenuKeyDown}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={(event) => {
                          const opening = !isNewSubmenuOpen;
                          setIsHelpSubmenuOpen(false);
                          setIsNewSubmenuOpen(opening);
                          if (opening && event.detail === 0) {
                            requestAnimationFrame(() => focusNewSubmenuItem(0));
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== 'ArrowRight') return;
                          event.preventDefault();
                          event.stopPropagation();
                          keepNewSubmenuOpen();
                          requestAnimationFrame(() => focusNewSubmenuItem(0));
                        }}
                        aria-haspopup="menu"
                        aria-expanded={isNewSubmenuOpen}
                        className={`more-menu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 ${
                          isNewSubmenuOpen ? 'text-white bg-white/10' : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                        <span className="flex-1">{t('more_menu_new')}</span>
                        <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
                      </button>

                      {isNewSubmenuOpen && (
                        <div
                          ref={newSubmenuRef}
                          className="cl-sidebar-menu new-submenu absolute right-[calc(100%+14px)] top-0 z-[80] w-[260px] max-w-[calc(100vw-16px)] p-1.5 rounded-xl bg-menu backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none"
                          role="menu"
                          aria-label={t('more_menu_new')}
                        >
                          <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            onClick={() => {
                              closeNewSubmenu();
                              setIsMoreMenuOpen(false);
                              openAddAppDrawer();
                            }}
                            className="new-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                          >
                            <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                            <span>{t('more_menu_new_shortcut')}</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            onClick={() => {
                              closeNewSubmenu();
                              setIsMoreMenuOpen(false);
                              openStoreImporter();
                            }}
                            className="new-submenu-item group flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-cyan-500/20 focus:text-white focus:ring-1 focus:ring-cyan-500/40 transition-colors text-left"
                          >
                            <PackagePlus className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors shrink-0" />
                            <span>{t('more_menu_import_store')}</span>
                          </button>
                        </div>
                      )}
                    </div>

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
                        onClick={() => {
                          setIsNewSubmenuOpen(false);
                          setIsHelpSubmenuOpen(prev => !prev);
                        }}
                        aria-haspopup="menu"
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
                    className="cl-sidebar-menu fixed z-[80] w-[360px] max-w-[calc(100vw-16px)] p-1.5 rounded-xl bg-menu backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none"
                    style={{ top: helpSubmenuPos.top, left: helpSubmenuPos.left, maxHeight: 'calc(100vh - 16px)', overflowY: 'auto' }}
                    role="menu"
                    aria-label={t('more_menu_help')}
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
                data-pin-button="true"
                aria-label={isAlwaysOnTop ? t('tooltip_pin_off') : t('tooltip_pin_on')}
                aria-pressed={isAlwaysOnTop}
                aria-keyshortcuts="Alt+P"
                onClick={() => setIsAlwaysOnTop(!isAlwaysOnTop)}
                className={`flex items-center justify-center ${rightTitlebarButtonClass} rounded-md transition-all group focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer ${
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
                className={`flex items-center justify-center ${rightTitlebarButtonClass} hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2`}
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
              <h3 className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest drop-shadow-sm" data-sidebar-heading="true">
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
                    <div className="cl-empty-state-icon w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.12)]">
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
                  const mostUsedBadgeRows = appBadgeTooltipRows(buildAccessBadges(app));
                  return (
                    <Tooltip
                      key={`most-used-${app.id}`}
                      placement="left"
                      label={
                        <AppTooltipLabel
                          name={app.name}
                          category={getAppCategoryLabel(app.category)}
                          categoryColor={getAppCategoryColor(app.category)}
                        />
                      }
                      rows={mostUsedBadgeRows}
                    >
                      <button
                        type="button"
                        data-access-marquee-card="true"
                        data-access-row-active={isMostUsedContextActive ? 'true' : 'false'}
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
                            <AppIcon app={app} showAdminBadge={false} showBrokenBadge={false} broken={brokenAppIds.has(app.id)} className={`w-3.5 h-3.5 lg:w-4 lg:h-4 drop-shadow-md shrink-0 ${app.color}`} strokeWidth={1.5} />
                          )}
                          <OverflowMarquee className="flex-1 min-w-0 text-[11px] lg:text-xs font-medium text-slate-300 group-hover:text-white transition-colors text-left drop-shadow-sm">
                            {app.name}
                          </OverflowMarquee>
                        </div>
                        <span className="text-[11px] lg:text-[11px] font-digits font-bold tracking-wider text-cyan-400/90 group-hover:text-cyan-300 transition-colors shrink-0 ml-1.5 bg-cyan-500/[0.07] group-hover:bg-cyan-500/10 px-1.5 py-0.5 rounded-md border border-cyan-500/20 group-hover:border-cyan-500/30 tabular-nums">
                          {app.usage > 0 ? app.usage : '-'}
                        </span>
                      </button>
                    </Tooltip>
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
              <h3 className="text-[11px] font-cyber font-bold text-slate-400 tracking-widest drop-shadow-sm" data-sidebar-heading="true">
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
                  const recentBadgeRows = appInfo ? appBadgeTooltipRows(buildAccessBadges(appInfo)) : [];
                  return (
                    <Tooltip
                      key={`recent-${item.id}`}
                      placement="left"
                      label={appInfo ? (
                        <AppTooltipLabel
                          name={item.name}
                          category={getAppCategoryLabel(appInfo.category)}
                          categoryColor={getAppCategoryColor(appInfo.category)}
                        />
                      ) : item.name}
                      rows={recentBadgeRows}
                    >
                      <button
                        type="button"
                        data-access-marquee-card="true"
                        data-access-row-active={isRecentContextActive ? 'true' : 'false'}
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
                            <AppIcon app={appInfo} showAdminBadge={false} showBrokenBadge={false} broken={brokenAppIds.has(appInfo.id)} className={`w-3.5 h-3.5 lg:w-4 lg:h-4 drop-shadow-md shrink-0 ${appInfo.color}`} strokeWidth={1.5} />
                          ) : item.icon ? (
                            <AppIcon app={{ id: -1, name: item.name, iconPath: item.icon }} showAdminBadge={false} showBrokenBadge={false} className="w-3.5 h-3.5 lg:w-4 lg:h-4 drop-shadow-md shrink-0 text-slate-400" strokeWidth={1.5} />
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
                    </Tooltip>
                  );
                })
              )}
            </div>
          </div>
        </div>
        )}
      </aside>
    </>
  );
}

export const RightSidebar = memo(RightSidebarComponent);
