import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronLeft, ChevronRight, Play, Plus, RotateCcw, Search, Timer, Trash2, X } from 'lucide-react';
import Tooltip from '../../Tooltip';
import { EnterKeyBadge, EscKeyBadge } from '../../KeyBadge';
import { CyberAnalogClock } from '../CyberAnalogClock';
import { useDialogFocusTrap } from '../useDialogFocusTrap';
import type { TranslationKey } from '../../locales';
import { QUICK_PRESETS, type ScheduledTask, type TaskHistoryItem } from './hudTypes';

export const ClockHUD = ({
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
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(panelRef, isOpen, onClose);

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
      } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
      return updated;
    });
  };

  const handleClearHistory = () => {
    setTaskHistory([]);
    try {
      localStorage.removeItem('cl_task_history');
    } catch (error) { console.warn('[CyberLauncher] Non-fatal operation failed:', error); }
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
            className="fixed inset-0 z-40 bg-scrim/60 backdrop-blur-sm"
          />
          <motion.div 
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="clock-hud-title"
            tabIndex={-1}
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            data-cyberbot-obstacle="right"
            className="fixed right-0 top-0 bottom-0 z-50 flex max-w-[100vw] shadow-2xl select-none outline-none"
          >
            {/* Left status panel: clock + active tasks */}
            <motion.div
              initial={false}
              animate={{ width: statusPanelOpen ? 300 : 0, opacity: statusPanelOpen ? 1 : 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className={`h-full overflow-hidden shrink-0 bg-surface-3/95 backdrop-blur-2xl max-sm:hidden ${statusPanelOpen ? 'border-l border-cyan-500/15' : ''}`}
            >
              <div className="w-[300px] h-full flex flex-col overflow-hidden">
                <div className="px-4 py-4 border-b border-cyan-500/20 flex items-start justify-between shrink-0 gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <Timer className="mt-0.5 w-4 h-4 text-cyan-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-cyber font-bold text-white tracking-widest leading-snug truncate">{t('hud_clock_status_title')}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{t('hud_clock_status_subtitle')}</p>
                    </div>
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
            <div data-clock-form-panel="true" className="w-full sm:w-[480px] max-w-[100vw] h-full bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Tooltip label={statusPanelOpen ? t('hud_clock_status_hide') : t('hud_clock_status_show')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setStatusPanelOpen(prev => !prev)}
                      className={`p-1.5 rounded-lg border transition-all shrink-0 max-sm:hidden focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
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
                  <div className="min-w-0 flex-1">
                    <h2 id="clock-hud-title" className="text-sm font-cyber font-bold text-white tracking-widest leading-snug truncate">
                      {t('hud_clock_title')}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{t('hud_clock_subtitle')}</p>
                  </div>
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
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-inset border border-cyan-500/30 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-2xl max-h-60 overflow-y-auto custom-scrollbar p-1.5">
                          <div className="sticky -top-1.5 z-10 bg-inset pt-0.5 pb-1.5 mb-1 border-b border-white/[0.06]">
                            <div className="cl-search-field flex items-center gap-1.5 rounded-lg pl-2.5 pr-1.5 py-1">
                              <Search className="cl-search-icon w-3.5 h-3.5 shrink-0" />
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
                                className="w-full min-w-0 py-1 text-xs"
                              />
                              {appSearchQuery && (
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setAppSearchQuery('');
                                    appSearchInputRef.current?.focus();
                                  }}
                                  aria-label={t('app_cancel')}
                                  className="shrink-0 p-0.5 rounded text-slate-500 hover:text-slate-200 hover:bg-white/10 transition-colors"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                              <span className="cl-search-underline" aria-hidden="true" />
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
