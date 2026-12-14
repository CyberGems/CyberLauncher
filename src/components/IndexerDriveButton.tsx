import React from 'react';
import { HardDrive } from 'lucide-react';
import type { DriveIndexCoverage } from '../../shared/indexerSettings';

interface IndexerDriveButtonProps {
  drive: string;
  coverage: DriveIndexCoverage;
  disabled: boolean;
  driveLabel: string;
  scopeLabel?: string;
  onClick: () => void;
}

export const IndexerDriveButton: React.FC<IndexerDriveButtonProps> = ({ drive, coverage, disabled, driveLabel, scopeLabel, onClick }) => {
  return <button type="button" disabled={disabled} onClick={onClick}
    aria-pressed={coverage === 'partial' ? 'mixed' : coverage === 'full'}
    className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-xs font-cyber font-bold select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed ${
      coverage === 'full' ? 'bg-cyan-500/10 text-cyan-400 border-cyan-400/40'
        : coverage === 'partial' ? 'bg-cyan-500/10 text-cyan-300 border-cyan-400/40 border-dashed'
          : 'bg-white/[0.01] text-slate-400 border-white/5 hover:border-white/10 hover:text-slate-200'
    }`}>
    <HardDrive aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
    <span>{driveLabel} ({drive})</span>
    {scopeLabel && <span className="text-[11px] font-normal">{scopeLabel}</span>}
  </button>;
};
