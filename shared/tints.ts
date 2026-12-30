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

export interface BrandIconPalette {
  base: string;
  mid: string;
  bright: string;
  tab: string;
  line: string;
}

/**
 * Calibrated icon color tokens mirrored from `C:/CyberGems/_Branding/palette.json`.
 * Decoupled from UI `--color-accent` so dark-bodied icons keep strong contrast on
 * every face (especially Light + Silver, where UI accents darken for text).
 */
export const BRAND_ICON_PALETTES: Record<SurfaceTheme, Record<AccentTintId, BrandIconPalette>> = {
  default: {
    cyan: { base: '#11161f', mid: '#249bb3', bright: '#5fd4e8', tab: '#7bc6d4', line: '#e6e8ec' },
    blue: { base: '#11161f', mid: '#4b83d6', bright: '#7caef5', tab: '#9fc2f5', line: '#e6e8ec' },
    violet: { base: '#11161f', mid: '#8c6dc7', bright: '#b89ced', tab: '#cab5f2', line: '#e6e8ec' },
    pink: { base: '#11161f', mid: '#c45b8f', bright: '#e88cb8', tab: '#f0b0ce', line: '#e6e8ec' },
    rose: { base: '#11161f', mid: '#c2526b', bright: '#e88298', tab: '#f0a8b8', line: '#e6e8ec' },
    red: { base: '#11161f', mid: '#c45454', bright: '#eb8383', tab: '#f2a8a8', line: '#e6e8ec' },
    coral: { base: '#11161f', mid: '#c76d50', bright: '#eb977a', tab: '#f2b8a2', line: '#e6e8ec' },
    amber: { base: '#11161f', mid: '#bf8b38', bright: '#e5b865', tab: '#edd093', line: '#e6e8ec' },
    green: { base: '#11161f', mid: '#439c68', bright: '#76cc98', tab: '#9fd9b6', line: '#e6e8ec' },
    silver: { base: '#11161f', mid: '#87919e', bright: '#bcc5d1', tab: '#d2d8e0', line: '#e6e8ec' },
  },
  gray: {
    cyan: { base: '#1c1c20', mid: '#249bb3', bright: '#5fd4e8', tab: '#7bc6d4', line: '#e2e2e6' },
    blue: { base: '#1c1c20', mid: '#4b83d6', bright: '#7caef5', tab: '#9fc2f5', line: '#e2e2e6' },
    violet: { base: '#1c1c20', mid: '#8c6dc7', bright: '#b89ced', tab: '#cab5f2', line: '#e2e2e6' },
    pink: { base: '#1c1c20', mid: '#c45b8f', bright: '#e88cb8', tab: '#f0b0ce', line: '#e2e2e6' },
    rose: { base: '#1c1c20', mid: '#c2526b', bright: '#e88298', tab: '#f0a8b8', line: '#e2e2e6' },
    red: { base: '#1c1c20', mid: '#c45454', bright: '#eb8383', tab: '#f2a8a8', line: '#e2e2e6' },
    coral: { base: '#1c1c20', mid: '#c76d50', bright: '#eb977a', tab: '#f2b8a2', line: '#e2e2e6' },
    amber: { base: '#1c1c20', mid: '#bf8b38', bright: '#e5b865', tab: '#edd093', line: '#e2e2e6' },
    green: { base: '#1c1c20', mid: '#439c68', bright: '#76cc98', tab: '#9fd9b6', line: '#e2e2e6' },
    silver: { base: '#1c1c1c', mid: '#8e8e8e', bright: '#c2c2c2', tab: '#d6d6d6', line: '#e2e2e2' },
  },
  light: {
    cyan: { base: '#1a2430', mid: '#1f8499', bright: '#1993ad', tab: '#5cb3c4', line: '#f0f3f7' },
    blue: { base: '#19202e', mid: '#3b6fc2', bright: '#3f78d1', tab: '#7fa6e0', line: '#f0f4fa' },
    violet: { base: '#1e1a2b', mid: '#7658b5', bright: '#7e5ec2', tab: '#a892d6', line: '#f4f1fa' },
    pink: { base: '#241821', mid: '#b0487c', bright: '#bd4d85', tab: '#d689b0', line: '#f8f0f5' },
    rose: { base: '#24181e', mid: '#b0405a', bright: '#bd4560', tab: '#d68396', line: '#f8f0f3' },
    red: { base: '#241818', mid: '#b04545', bright: '#bd4a4a', tab: '#d68989', line: '#f8f1f1' },
    coral: { base: '#211c1e', mid: '#b55b3e', bright: '#c46243', tab: '#d99882', line: '#f5f2f0' },
    amber: { base: '#241e16', mid: '#a67326', bright: '#b87e28', tab: '#cfa96b', line: '#f8f5ee' },
    green: { base: '#18241e', mid: '#338556', bright: '#37945e', tab: '#76b891', line: '#f0f7f2' },
    silver: { base: '#1f242c', mid: '#7a8391', bright: '#626c7a', tab: '#a5adb8', line: '#f1f3f6' },
  },
};

export function brandPaletteForSurface(tintId: unknown, surface: SurfaceTheme): BrandIconPalette {
  return BRAND_ICON_PALETTES[surface][normalizeAccentTint(tintId)];
}

function mixHex(from: string, to: string, weight: number): string {
  const read = (hex: string) => {
    const n = Number.parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const a = read(from);
  const b = read(to);
  return `#${a.map((channel, index) => Math.round(channel * weight + b[index] * (1 - weight)).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Light surfaces calibrate the `--color-cyan-*` scale from the tint's light
 * face instead of the default dark-surface scale, so `text-cyan-*`,
 * `bg-cyan-*` and their alpha/border utilities stay AA on pale panels
 * without per-class overrides.
 */
export function tintScaleForSurface(tint: AccentTint, surface: SurfaceTheme): TintScaleSteps {
  if (surface !== 'light') return tint.scale;
  const f = tint.light;
  return {
    50: f.accentStrong,
    100: f.accentStrong,
    200: f.accentStrong,
    300: f.accent,
    400: f.accent,
    500: f.accent,
    600: f.accentStrong,
    700: f.accentStrong,
    800: f.accentStrong,
    900: f.accentStrong,
    950: mixHex(f.accent, '#f7f9fc', 0.14),
  };
}

export function accentTintVars(tintId: unknown, surface: SurfaceTheme): Record<string, string> {
  const tint = getAccentTint(tintId);
  const f = tint[surface];
  const brand = brandPaletteForSurface(tint.id, surface);
  const vars: Record<string, string> = {
    '--color-accent': f.accent,
    '--color-accent-strong': f.accentStrong,
    '--color-accent-rgb': f.rgb,
    '--color-accent-on': f.onAccent,
    '--brand-base': brand.base,
    '--brand-mid': brand.mid,
    '--brand-bright': brand.bright,
    '--brand-tab': brand.tab,
    '--brand-line': brand.line,
    '--brand-wordmark-suffix': `color-mix(in srgb, ${brand.bright} 55%, var(--brand-wordmark-base, #ffffff))`,
  };
  for (const [step, value] of Object.entries(tintScaleForSurface(tint, surface))) {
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
