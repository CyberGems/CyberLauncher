/** Keyboard shortcut recording and validation shared by renderer and main. */

export interface ShortcutKeyInput {
  key: string;
  code?: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}

export type ShortcutKeyResult =
  | { status: 'cancel' }
  | { status: 'incomplete' }
  | { status: 'invalid' }
  | { status: 'complete'; shortcut: string };

const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'OS', 'Super', 'Command']);
const MODIFIER_TOKENS = new Set(['Ctrl', 'Control', 'Alt', 'Shift', 'Meta', 'Super', 'Command', 'CommandOrControl', 'Cmd']);
const NAMED_KEYS: Record<string, string> = {
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Insert: 'Insert',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
};

/** A usable global shortcut needs at least one modifier and one non-modifier key. */
export function isValidShortcut(shortcut: string): boolean {
  const tokens = shortcut.split('+').map(token => token.trim()).filter(Boolean);
  return tokens.length >= 2
    && tokens.some(token => MODIFIER_TOKENS.has(token))
    && tokens.some(token => !MODIFIER_TOKENS.has(token));
}

function normalizeShortcutKey(key: string, code?: string): string | null {
  if (!key || key === 'Unidentified' || key === 'Dead' || MODIFIER_KEYS.has(key) || key === 'Escape') return null;
  if (key === ' ' || key === 'Spacebar' || code === 'Space') return 'Space';
  if (key === '+') return 'Plus';
  if (NAMED_KEYS[key]) return NAMED_KEYS[key];
  if (/^F\d{1,2}$/i.test(key)) return key.toUpperCase();
  return key.toUpperCase();
}

/**
 * Capture a global hotkey from a key event. The three recording sites are the
 * system-wide activation shortcut, the floating CyberBot hotkey and per-app
 * global launchers, so two-modifier combinations remain valid here. Local
 * shortcuts are handled in src/App.tsx and src/CyberTerminal.tsx instead.
 */
export function shortcutFromKeyEvent(event: ShortcutKeyInput): ShortcutKeyResult {
  if (event.key === 'Escape') return { status: 'cancel' };
  if (MODIFIER_KEYS.has(event.key)) return { status: 'incomplete' };
  const modifiers: string[] = [];
  if (event.ctrlKey) modifiers.push('Ctrl');
  if (event.altKey) modifiers.push('Alt');
  if (event.shiftKey) modifiers.push('Shift');
  if (event.metaKey) modifiers.push('Meta');
  if (!modifiers.length) return { status: 'invalid' };
  const key = normalizeShortcutKey(event.key, event.code);
  if (!key) return { status: 'incomplete' };
  const shortcut = [...modifiers, key].join('+');
  return isValidShortcut(shortcut) ? { status: 'complete', shortcut } : { status: 'invalid' };
}
