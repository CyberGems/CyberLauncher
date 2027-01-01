import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Monitor, TerminalSquare, X } from 'lucide-react';
import Tooltip from '../../Tooltip';
import { EscKeyBadge } from '../../KeyBadge';
import { CyberManagerRecommendation } from '../CyberManagerRecommendation';
import { useDialogFocusTrap } from '../useDialogFocusTrap';
import { useSystemMetrics } from './SystemMetrics';

export const SystemHUD = ({ isOpen, onClose, activationShortcut, dailyLaunchCount, showSuiteRecommendations, openExternalUrl, t }: { isOpen: boolean; onClose: () => void; activationShortcut: string; dailyLaunchCount: number; showSuiteRecommendations: boolean; openExternalUrl: (url: string) => void; t: (key: any, variables?: any) => string }) => {
  const { systemInfo } = useSystemMetrics();
  const memPercent = systemInfo?.memory.percent ?? 0;
  const memUsed = systemInfo?.memory.used ?? 0;
  const cpuInfo = systemInfo?.cpu ?? null;
  const uptime = systemInfo?.uptime ?? 0;
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(panelRef, isOpen);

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
            className="fixed inset-0 z-40 bg-scrim/60 backdrop-blur-sm"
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
            className="fixed right-0 top-0 bottom-0 w-full max-w-[460px] z-50 bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 shadow-2xl flex flex-col overflow-hidden select-none outline-none"
          >
            <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <Cpu className="mt-0.5 w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 id="system-hud-title" className="text-sm font-cyber font-bold text-white tracking-widest leading-snug truncate">
                    {t('hud_system_title')}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{t('hud_system_subtitle')}</p>
                </div>
              </div>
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
              <div className="shrink-0 px-5 py-3 border-t border-cyan-500/10 bg-inset">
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
