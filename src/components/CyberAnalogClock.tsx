import { DEFAULT_LANGUAGE, languageInfo } from '../../shared/i18n/languages';
import React, { useMemo } from 'react';
import { useDocumentVisible } from '../useDocumentVisible';
import { useNow } from '../useNow';

export interface CyberAnalogClockProps {
  locale?: string;
  /** Pauses the 1s tick interval when the window is hidden. */
  visible?: boolean;
  /** Optional fixed date for deterministic testing. */
  timeOverride?: Date;
}

interface ClockTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isQuarter: boolean;
  isHour: boolean;
}

/**
 * Sober CyberLauncher-themed analog clock featuring the app icon etched subtly
 * into the dark dial behind clean, non-neon geometric hands and digital readout.
 */
export const CyberAnalogClock: React.FC<CyberAnalogClockProps> = ({
  locale = languageInfo(DEFAULT_LANGUAGE).intlLocale,
  visible = true,
  timeOverride,
}) => {
  const documentVisible = useDocumentVisible();
  const now = useNow(visible && documentVisible && !timeOverride);

  const activeTime = timeOverride ?? now;
  const hrs = activeTime.getHours();
  const mins = activeTime.getMinutes();
  const secs = activeTime.getSeconds();

  const hrDeg = ((hrs % 12) * 30) + (mins * 0.5);
  const minDeg = (mins * 6) + (secs * 0.1);
  const secDeg = secs * 6;

  const timeStr = activeTime.toLocaleTimeString(locale, { hour12: false });

  const ticks = useMemo<ClockTick[]>(() => {
    const list: ClockTick[] = [];
    for (let i = 0; i < 60; i++) {
      const angle = (i * 6 * Math.PI) / 180;
      const isQuarter = i % 15 === 0;
      const isHour = i % 5 === 0;
      const rOuter = 81;
      const rInner = isQuarter ? 71 : isHour ? 74 : 77;

      const cos = Math.cos(angle - Math.PI / 2);
      const sin = Math.sin(angle - Math.PI / 2);

      list.push({
        x1: 90 + rInner * cos,
        y1: 90 + rInner * sin,
        x2: 90 + rOuter * cos,
        y2: 90 + rOuter * sin,
        isQuarter,
        isHour,
      });
    }
    return list;
  }, []);

  return (
    <div className="flex flex-col items-center justify-center my-3 relative select-none">
      <div className="relative w-44 h-44 rounded-full p-1 bg-surface-3 border border-white/10 shadow-[0_12px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.05)] flex items-center justify-center">
        <div className="absolute inset-1 rounded-full border border-cyan-500/15 pointer-events-none" />

        <svg viewBox="0 0 180 180" className="w-full h-full">
          <defs>
            <radialGradient id="cyber-clock-dial-bg" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="var(--color-surface-4)" />
              <stop offset="65%" stopColor="var(--color-surface-2)" />
              <stop offset="100%" stopColor="var(--color-surface-0)" />
            </radialGradient>

            <clipPath id="cyber-clock-logo-clip">
              <circle cx="90" cy="90" r="42" />
            </clipPath>

            <radialGradient id="cyber-clock-logo-fade" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--color-surface-2)" stopOpacity="0.14" />
              <stop offset="58%" stopColor="var(--color-surface-3)" stopOpacity="0.42" />
              <stop offset="90%" stopColor="var(--color-surface-3)" stopOpacity="0.94" />
              <stop offset="100%" stopColor="var(--color-surface-3)" stopOpacity="1" />
            </radialGradient>

            <linearGradient id="cyber-clock-hour-hand" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--color-slate-100)" />
              <stop offset="100%" stopColor="var(--color-slate-400)" />
            </linearGradient>

            <linearGradient id="cyber-clock-min-hand" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--color-slate-50)" />
              <stop offset="100%" stopColor="var(--color-accent)" />
            </linearGradient>
          </defs>

          {/* Main Dial Plate */}
          <circle
            cx="90"
            cy="90"
            r="83"
            fill="url(#cyber-clock-dial-bg)"
            stroke="var(--color-accent)"
            strokeWidth="0.75"
            strokeOpacity="0.16"
          />

          {/* Subtle CyberLauncher Icon Watermark */}
          <image
            href="./icon-256.png"
            x="36"
            y="36"
            width="108"
            height="108"
            opacity="0.22"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#cyber-clock-logo-clip)"
          />
          <circle cx="90" cy="90" r="43" fill="url(#cyber-clock-logo-fade)" />

          {/* Fine Etched Chapter Ring */}
          <circle cx="90" cy="90" r="65" fill="none" stroke="var(--color-slate-500)" strokeWidth="0.5" strokeOpacity="0.12" />
          <circle cx="90" cy="90" r="44" fill="none" stroke="var(--color-accent)" strokeWidth="0.5" strokeOpacity="0.14" />

          {/* 60 Crisp Graduation Ticks */}
          {ticks.map((tick, idx) => (
            <line
              key={idx}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={tick.isQuarter ? 'var(--color-accent)' : tick.isHour ? 'var(--color-slate-500)' : 'var(--color-slate-800)'}
              strokeOpacity={tick.isQuarter ? 0.78 : tick.isHour ? 0.85 : 0.9}
              strokeWidth={tick.isQuarter ? 1.8 : tick.isHour ? 1.15 : 0.75}
              strokeLinecap="round"
            />
          ))}

          {/* Cardinal Numbers */}
          <text x="90" y="29" textAnchor="middle" fill="var(--color-slate-200)" fontSize="7.5" fontWeight="600" fontFamily="monospace" letterSpacing="0.5">12</text>
          <text x="153" y="92.5" textAnchor="middle" fill="var(--color-slate-400)" fontSize="7.5" fontWeight="600" fontFamily="monospace" letterSpacing="0.5">03</text>
          <text x="90" y="156" textAnchor="middle" fill="var(--color-slate-400)" fontSize="7.5" fontWeight="600" fontFamily="monospace" letterSpacing="0.5">06</text>
          <text x="27" y="92.5" textAnchor="middle" fill="var(--color-slate-400)" fontSize="7.5" fontWeight="600" fontFamily="monospace" letterSpacing="0.5">09</text>

          {/* Recessed Digital Time Readout */}
          <g transform="translate(49, 108)">
            <rect
              x="0"
              y="0"
              width="82"
              height="22"
              rx="5"
              fill="var(--color-surface-0)"
              fillOpacity="0.88"
              stroke="var(--color-slate-400)"
              strokeWidth="0.7"
              strokeOpacity="0.25"
            />
            <text x="41" y="14.7" textAnchor="middle" fill="var(--color-slate-100)" fontSize="11" fontWeight="700" fontFamily="monospace" letterSpacing="1.1">
              {timeStr}
            </text>
          </g>

          {/* Hour Hand */}
          <g transform={`rotate(${hrDeg} 90 90)`}>
            <path
              d="M88.1 90 L88.7 54 L90 48 L91.3 54 L91.9 90 L91 96 L89 96 Z"
              fill="url(#cyber-clock-hour-hand)"
              stroke="var(--color-slate-600)"
              strokeWidth="0.45"
            />
            <path d="M89.5 82 L89.5 56 L90.5 56 L90.5 82 Z" fill="var(--color-surface-0)" fillOpacity="0.45" />
          </g>

          {/* Minute Hand */}
          <g transform={`rotate(${minDeg} 90 90)`}>
            <path
              d="M88.5 90 L89.1 33 L90 25.5 L90.9 33 L91.5 90 L90.8 100 L89.2 100 Z"
              fill="url(#cyber-clock-min-hand)"
              stroke="var(--color-accent-strong)"
              strokeOpacity="0.45"
              strokeWidth="0.5"
            />
            <path d="M89.6 82 L89.6 35 L90.4 35 L90.4 82 Z" fill="var(--color-accent-strong)" fillOpacity="0.35" />
          </g>

          {/* Second Hand */}
          <g transform={`rotate(${secDeg} 90 90)`}>
            <line
              x1="90"
              y1="106"
              x2="90"
              y2="20"
              stroke="var(--color-accent)"
              strokeOpacity="0.85"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
            <circle cx="90" cy="100" r="2.8" fill="var(--color-surface-3)" stroke="var(--color-accent)" strokeOpacity="0.8" strokeWidth="1" />
          </g>

          {/* Center Pivot Cap */}
          <circle cx="90" cy="90" r="4.6" fill="var(--color-surface-4)" stroke="var(--color-accent)" strokeOpacity="0.7" strokeWidth="1.2" />
          <circle cx="90" cy="90" r="1.4" fill="var(--color-slate-100)" />
        </svg>
      </div>
    </div>
  );
};
