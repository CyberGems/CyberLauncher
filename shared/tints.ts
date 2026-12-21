import type { SurfaceTheme } from './surface';

/**
 * Curated interface accent tints across Default, Gray, and Light surfaces.
 *
 * `cyan` stays first as the suite default, `silver` preserves a pure
 * monochrome Gray option, and every selected tint stays active across all
 * three surface themes with contrast calibrated per face. The ten ids are the
 * suite standard (SUITE-TINTS.md); the values stay local to this app.
 */
export const ACCENT_TINT_IDS = [
  'cyan',
  'blue',
  'violet',
  'pink',
  'rose',
  'red',
  'coral',
  'amber',
  'green',
  'silver',
] as const;

export type AccentTintId = (typeof ACCENT_TINT_IDS)[number];

export const DEFAULT_ACCENT_TINT: AccentTintId = 'cyan';

export interface AccentTintFace {
  /** Primary accent value (4.5:1+ against the surface's panels and behind onAccent). */
  accent: string;
  /** Deeper or lifted companion step for hover/strong accent states. */
  accentStrong: string;
  /** Space-separated RGB channels (`R G B`) for Tailwind alpha rules. */
  rgb: string;
  /** Comma-separated RGB channels (`R, G, B`) for tray CSS rgba() calls. */
  rgbComma: string;
  /** Contrasting ink color placed on solid `accent` fills (switches, primary CTAs). */
  onAccent: string;
}

export type TintScaleSteps = Record<
  '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | '950',
  string
>;

export interface AccentTint {
  id: AccentTintId;
  /** Scale mapped onto Tailwind `--color-cyan-50..950` tokens on dark surfaces. */
  scale: TintScaleSteps;
  default: AccentTintFace;
  gray: AccentTintFace;
  light: AccentTintFace;
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

function face(accent: string, accentStrong: string, onAccent: string): AccentTintFace {
  const rgb = hexToRgbTuple(accent);
  return {
    accent,
    accentStrong,
    rgb,
    rgbComma: rgb.split(' ').join(', '),
    onAccent,
  };
}

export const ACCENT_TINTS: readonly AccentTint[] = [
  {
    id: 'cyan',
    scale: {
      50: '#ecfeff', 100: '#cffafe', 200: '#a5f3fc', 300: '#67e8f9',
      400: '#22d3ee', 500: '#06b6d4', 600: '#0891b2', 700: '#0e7490',
      800: '#155e75', 900: '#164e63', 950: '#083344',
    },
    default: face('#22d3ee', '#06b6d4', '#020617'),
    gray: face('#22d3ee', '#06b6d4', '#09090b'),
    light: face('#0e7490', '#155e75', '#ffffff'),
  },
  {
    id: 'blue',
    scale: {
      50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd',
      400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8',
      800: '#1e40af', 900: '#1e3a8a', 950: '#172554',
    },
    default: face('#60a5fa', '#4f96fb', '#0b1220'),
    gray: face('#60a5fa', '#4f96fb', '#09090b'),
    light: face('#1d4ed8', '#1e40af', '#ffffff'),
  },
  {
    id: 'violet',
    scale: {
      50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd',
      400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9',
      800: '#5b21b6', 900: '#4c1d95', 950: '#2e1065',
    },
    default: face('#a78bfa', '#9f7ef9', '#0f0a1f'),
    gray: face('#a78bfa', '#9f7ef9', '#09090b'),
    light: face('#6d28d9', '#5b21b6', '#ffffff'),
  },
  {
    id: 'pink',
    scale: {
      50: '#fdf2f8', 100: '#fce7f3', 200: '#fbcfe8', 300: '#f9a8d4',
      400: '#f472b6', 500: '#ec4899', 600: '#db2777', 700: '#be185d',
      800: '#9d174d', 900: '#831843', 950: '#500724',
    },
    default: face('#f472b6', '#f78bc4', '#09090b'),
    gray: face('#f472b6', '#f78bc4', '#09090b'),
    light: face('#9d174d', '#831843', '#ffffff'),
  },
  {
    id: 'rose',
    scale: {
      50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af',
      400: '#fb7185', 500: '#f43f5e', 600: '#e11d48', 700: '#be123c',
      800: '#9f1239', 900: '#881337', 950: '#4c0519',
    },
    default: face('#fb7185', '#f95d75', '#4c0519'),
    gray: face('#fb7185', '#f95d75', '#09090b'),
    light: face('#be123c', '#9f1239', '#ffffff'),
  },
  {
    id: 'red',
    scale: {
      50: '#fef2f2', 100: '#fee2e2', 200: '#fecaca', 300: '#fca5a5',
      400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c',
      800: '#991b1b', 900: '#7f1d1d', 950: '#450a0a',
    },
    default: face('#ff4d4d', '#f76a6a', '#09090b'),
    gray: face('#ff4d4d', '#f76a6a', '#09090b'),
    light: face('#7f1d1d', '#991b1b', '#ffffff'),
  },
  {
    id: 'coral',
    scale: {
      50: '#fff5f2', 100: '#ffe5dc', 200: '#ffcab8', 300: '#ffa488',
      400: '#fb7b54', 500: '#ea5c32', 600: '#d4481f', 700: '#c2411b',
      800: '#9e3415', 900: '#7f2c14', 950: '#451407',
    },
    default: face('#fb7b54', '#f26b42', '#020617'),
    gray: face('#fb7b54', '#f26b42', '#09090b'),
    light: face('#c2411b', '#9e3415', '#ffffff'),
  },
  {
    id: 'amber',
    scale: {
      50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d',
      400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 700: '#b45309',
      800: '#92400e', 900: '#78350f', 950: '#451a03',
    },
    default: face('#fbbf24', '#f59e0b', '#451a03'),
    gray: face('#fbbf24', '#f59e0b', '#451a03'),
    light: face('#92400e', '#78350f', '#ffffff'),
  },
  {
    id: 'green',
    scale: {
      50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7',
      400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
      800: '#065f46', 900: '#064e3b', 950: '#022c22',
    },
    default: face('#34d399', '#10b981', '#022c22'),
    gray: face('#34d399', '#10b981', '#022c22'),
    light: face('#047857', '#065f46', '#ffffff'),
  },
  {
    id: 'silver',
    scale: {
      50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8',
      400: '#d4d4d8', 500: '#a1a1aa', 600: '#71717a', 700: '#52525b',
      800: '#3f3f46', 900: '#27272a', 950: '#18181b',
    },
    default: face('#d4d4d8', '#a1a1aa', '#09090b'),
    gray: face('#d4d4d8', '#a1a1aa', '#09090b'),
    light: face('#475569', '#334155', '#ffffff'),
  },
];

export function isAccentTint(value: unknown): value is AccentTintId {
  return typeof value === 'string' && (ACCENT_TINT_IDS as readonly string[]).includes(value);
}

export function normalizeAccentTint(value: unknown): AccentTintId {
  return isAccentTint(value) ? value : DEFAULT_ACCENT_TINT;
}

export function getAccentTint(value: unknown): AccentTint {
  const id = normalizeAccentTint(value);
  return ACCENT_TINTS.find((entry) => entry.id === id) ?? ACCENT_TINTS[0];
}

export function accentTintForSurface(tintId: unknown, surface: SurfaceTheme): AccentTintFace {
  return getAccentTint(tintId)[surface];
}

export function accentTintVars(tintId: unknown, surface: SurfaceTheme): Record<string, string> {
  const tint = getAccentTint(tintId);
  const f = tint[surface];
  const vars: Record<string, string> = {
    '--color-accent': f.accent,
    '--color-accent-strong': f.accentStrong,
    '--color-accent-rgb': f.rgb,
    '--color-accent-on': f.onAccent,
  };
  for (const [step, value] of Object.entries(tint.scale)) {
    vars[`--color-cyan-${step}`] = value;
  }
  return vars;
}

export interface TintRootElement {
  dataset?: Record<string, string | undefined>;
  style: {
    setProperty(name: string, value: string): void;
  };
}

export function applyAccentTint(target: TintRootElement | null | undefined, tintId: unknown, surface: SurfaceTheme): AccentTintId {
  const normalized = normalizeAccentTint(tintId);
  if (!target) return normalized;
  if (target.dataset) target.dataset.tint = normalized;
  const vars = accentTintVars(normalized, surface);
  for (const [key, value] of Object.entries(vars)) {
    target.style.setProperty(key, value);
  }
  return normalized;
}
