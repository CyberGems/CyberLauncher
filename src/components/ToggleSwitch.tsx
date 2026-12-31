import React from 'react';

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  id?: string;
  className?: string;
}

/**
 * Suite-standard binary switch matching CyberClock and CyberNotes geometry:
 * 44x24 track and 18x18 thumb. Colors come from surface tokens so Default,
 * Gray and Light stay consistent.
 */
export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  ariaLabelledBy,
  id,
  className = '',
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      disabled={disabled}
      onClick={onChange}
      className={`cl-toggle-switch relative inline-flex items-center w-11 h-6 rounded-full shrink-0 cursor-pointer transition-[background-color,box-shadow,opacity] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1 disabled:opacity-35 disabled:cursor-not-allowed ${
        checked
          ? 'bg-accent-strong shadow-[0_0_12px_var(--cl-accent-glow)]'
          : 'bg-[var(--cl-switch-off)] hover:bg-[var(--cl-switch-off-hover)]'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`cl-toggle-switch-thumb pointer-events-none absolute top-[3px] left-[3px] w-[18px] h-[18px] rounded-full flex items-center justify-center shadow-[0_1px_3px_rgba(0,0,0,0.35)] transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          checked ? 'translate-x-[20px] bg-[var(--cl-switch-thumb-on)]' : 'translate-x-0 bg-[var(--cl-switch-thumb)]'
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          className={`w-3 h-3 transition-opacity duration-150 ${checked ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        >
          <path
            d="M3.2 8.35 6.45 11.45 12.8 4.7"
            fill="none"
            stroke="var(--cl-switch-check)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
};

