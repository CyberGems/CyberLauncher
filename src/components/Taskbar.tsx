import { memo } from 'react';
import { AnimatePresence, motion, Reorder } from 'motion/react';
import {
  Activity, ChevronRight, LoaderCircle, Lock, LogOut, Moon, Plus, Power, RotateCcw, X,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import { AppIcon } from './AppIcon';
import { AppTooltipLabel, appBadgeTooltipRows, buildAppBadges } from './AppBadges';

function TaskbarComponent({ scope }: { scope: Record<string, any> }) {
  const {
    FooterDateTime,
    UptimeMonitor,
    apps,
    brokenAppIds,
    contextMenu,
    dailyLaunchCount,
    draggedTaskbarId,
    emptyEditForm,
    favoriteIds,
    getAppCategoryLabel,
    getAppCategoryColor,
    getUncategorizedStorageName,
    handleContextMenu,
    handleLaunchApp,
    intlLocale,
    isPowerMenuOpen,
    isTaskbarDraggingRef,
    launchingAppIds,
    powerMenuButtonRef,
    powerMenuListRef,
    powerMenuRef,
    scheduledTasks,
    setCategoryContextMenu,
    setContextMenu,
    setDraggedTaskbarId,
    setEditForm,
    setFooterContextMenu,
    setIsAddingApp,
    setIsClockHUDOpen,
    setIsPowerMenuOpen,
    setIsResolvingIcon,
    setOpenedViaDrop,
    setPowerConfirmAction,
    setSystemContextMenu,
    setTaskbarAppIds,
    showFooterDateTime,
    showFooterLaunches,
    showFooterUptime,
    suppressDeadSpotHideRef,
    t,
    taskbarAppIds,
    taskbarContainerRef,
    taskbarLastWheelTime,
    taskbarMousePos,
  } = scope;
  return (
    <>
<div data-cyberbot-floor className="flex-shrink-0 flex items-center justify-between w-full bg-scrim/60 backdrop-blur-3xl border-t border-white/10 px-6 py-2 z-40 relative">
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
              const taskbarBadges = buildAppBadges({
                isFavorite: favoriteIds.includes(app.id),
                isAdmin: !!app.isAdmin,
                missing: brokenAppIds.get(app.id) ?? null,
              }, {
                favorite: t('tooltip_in_favorites'),
                admin: t('app_admin_badge'),
                missing: t('missing_shortcut_title'),
                missingUwp: t('missing_uwp_title'),
              });
              const taskbarBadgeRows = appBadgeTooltipRows(taskbarBadges);
              return (
                <Reorder.Item
                  as="div"
                  key={`taskbar-${app.id}`}
                  value={id}
                  className={`relative flex-shrink-0 touch-none [will-change:transform] transition-[scale,translate] duration-150 ease-out ${
                    isBeingDragged ? '' : 'hover:scale-105 hover:-translate-y-px'
                  }`}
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
                  <Tooltip
                    placement="top"
                    delay={0}
                    label={
                      <AppTooltipLabel
                        name={app.name}
                        category={getAppCategoryLabel(app.category)}
                        categoryColor={getAppCategoryColor(app.category)}
                      />
                    }
                    rows={taskbarBadgeRows}
                  >
                    <button 
                      type="button"
                      data-taskbar-btn
                      aria-label={app.name}
                      aria-busy={isTaskbarLaunching}
                      aria-disabled={isTaskbarLaunching}
                      data-context-active={isTaskbarContextActive ? "true" : "false"}
                      data-taskbar-dragging={isBeingDragged ? "true" : "false"}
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
                        className={`w-8 h-8 rounded-lg bg-transparent border border-transparent flex items-center justify-center ${app.color} group-hover:bg-white/10 transition-colors`}
                      >
                        {isTaskbarLaunching ? (
                          <LoaderCircle role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="w-4 h-4 animate-spin text-cyan-300" />
                        ) : (
                          <AppIcon app={app} showAdminBadge={false} showBrokenBadge={false} broken={brokenAppIds.has(app.id)} className={`w-5 h-5 drop-shadow-md transition-transform duration-100 ${isTaskbarContextActive || isBeingDragged ? 'scale-110 drop-shadow-[0_0_8px_currentColor]' : ''}`} />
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
                ref={powerMenuButtonRef}
                type="button"
                data-no-hide
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPowerMenuOpen(prev => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={isPowerMenuOpen}
                aria-controls="power-menu"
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
                  ref={powerMenuListRef}
                  id="power-menu"
                  role="menu"
                  aria-label={t('power_menu_title')}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  onClick={(e) => e.stopPropagation()}
                  data-no-hide
                  data-cyberbot-obstacle="power-menu"
                  className="absolute right-0 bottom-full mb-3 w-72 min-w-[280px] bg-menu-deep backdrop-blur-2xl border border-white/10 rounded-2xl p-2 shadow-2xl z-[120] select-none overflow-hidden"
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
                      role="menuitem"
                      tabIndex={-1}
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
                      role="menuitem"
                      tabIndex={-1}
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
                      role="menuitem"
                      tabIndex={-1}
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
                      role="menuitem"
                      tabIndex={-1}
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
                      role="menuitem"
                      tabIndex={-1}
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
    </>
  );
}

export const Taskbar = memo(TaskbarComponent);
