/**
 * Suite-standard surface theme (Default / Gray / Light).
 * Orthogonal to the fixed cyan accent: it only changes the literal
 * slate/white/black utility palette the components already use.
 * Lives in shared/ so the renderer, the tray windows and the capture
 * script all normalize through the same code.
 */
export const SURFACE_THEMES = ['default', 'gray', 'light'] as const;

export type SurfaceTheme = (typeof SURFACE_THEMES)[number];

export const DEFAULT_SURFACE_THEME: SurfaceTheme = 'default';

export function isSurfaceTheme(value: unknown): value is SurfaceTheme {
  return value === 'default' || value === 'gray' || value === 'light';
}

export function normalizeSurfaceTheme(value: unknown): SurfaceTheme {
  return isSurfaceTheme(value) ? value : DEFAULT_SURFACE_THEME;
}
