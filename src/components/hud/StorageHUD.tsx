import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HardDrive, X } from 'lucide-react';
import Tooltip from '../../Tooltip';
import { EscKeyBadge } from '../../KeyBadge';
import { useDialogFocusTrap } from '../useDialogFocusTrap';
import { RESOURCE_ALERT_THRESHOLD, useSystemMetrics } from './SystemMetrics';

export const StorageHUD = ({ isOpen, onClose, t }: { isOpen: boolean; onClose: () => void; t: (key: any, variables?: any) => string }) => {
  const { disks: disksList } = useSystemMetrics();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(panelRef, isOpen);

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
            aria-labelledby="storage-hud-title"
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
                <HardDrive className="mt-0.5 w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 id="storage-hud-title" className="text-sm font-cyber font-bold text-white tracking-widest leading-snug truncate">
                    {t('hud_storage_title')}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{t('hud_storage_subtitle')}</p>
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
