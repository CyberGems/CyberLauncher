import type { LucideIcon } from 'lucide-react';
import Tooltip from '../Tooltip';

export function ShortcutActionButton({ icon: Icon, label, disabled = false, onClick }: {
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
