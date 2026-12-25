import type { LanguageCode } from './i18n/languages';
import type { LauncherApp } from './defaultApps';
import type { SurfaceTheme } from './surface';

export const DESKTOP_CYBERBOT_LAYOUT = {
  bubbleWidth: 440,
  bubbleHeight: 410,
  sidePadding: 36,
  bottomPadding: 20,
  avatarSize: 84,
  avatarHeight: Math.ceil(84 * 1.15),
  avatarPadding: 14,
  gap: 18,
} as const;

export interface DesktopCyberBotBubblePlacement {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  tailLeft: number;
  side: 'above' | 'below';
}

export interface DesktopCyberBotPosition {
  displayId: number;
  x: number;
  y: number;
}

export type DesktopCyberBotDragPhase = 'start' | 'move' | 'end' | 'cancel';

export type DesktopCyberBotShortcut = Pick<LauncherApp, 'id' | 'name' | 'category' | 'usage' | 'iconPath' | 'isAdmin'> & {
  path: string;
};

export interface DesktopCyberBotCatalog {
  language: LanguageCode;
  surfaceTheme: SurfaceTheme;
  apps: DesktopCyberBotShortcut[];
  favoriteIds: number[];
  enableTooltips: boolean;
  rememberPosition: boolean;
}

export interface DesktopCyberBotContext extends DesktopCyberBotCatalog {
  recentHistory: Array<Pick<DesktopCyberBotShortcut, 'name' | 'path'>>;
}

export type DesktopCyberBotSurface =
  | { kind: 'avatar'; language: DesktopCyberBotCatalog['language']; surfaceTheme: DesktopCyberBotCatalog['surfaceTheme']; expanded: boolean }
  | { kind: 'bubble'; catalog: DesktopCyberBotContext; placement: DesktopCyberBotBubblePlacement };

/**
 * Persisted visibility of the floating CyberBot across restarts. Only the
 * requested (avatar shown) state is remembered; the bubble always restarts
 * folded so a relaunch never steals keyboard focus. Anything unreadable or
 * malformed counts as closed.
 */
export function parseDesktopCyberBotRequestedState(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    return (JSON.parse(raw) as { open?: unknown } | null)?.open === true;
  } catch {
    return false;
  }
}

export function serializeDesktopCyberBotRequestedState(open: boolean): string {
  return JSON.stringify({ open });
}
