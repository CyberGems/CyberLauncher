export const LEFT_SIDEBAR_MIN_WIDTH = 200;
export const LEFT_SIDEBAR_MAX_WIDTH = 500;
export const LEFT_SIDEBAR_DEFAULT_WIDTH = 280;

// Keep the right titlebar (collapse, update, tools, settings, more, pin and
// window controls) on one row. At 336px the 10-button row with a pending
// update fits inside the 12px horizontal padding without wrapping.
export const RIGHT_SIDEBAR_MIN_WIDTH = 336;
export const RIGHT_SIDEBAR_MAX_WIDTH = 600;
export const RIGHT_SIDEBAR_DEFAULT_WIDTH = 336;

export function clampSidebarWidth(width: number, min: number, max: number): number {
  const numeric = Number.isFinite(width) ? Math.round(width) : min;
  return Math.min(max, Math.max(min, numeric));
}

export function clampLeftSidebarWidth(width: number): number {
  return clampSidebarWidth(
    Number.isFinite(width) ? width : LEFT_SIDEBAR_DEFAULT_WIDTH,
    LEFT_SIDEBAR_MIN_WIDTH,
    LEFT_SIDEBAR_MAX_WIDTH,
  );
}

export function clampRightSidebarWidth(width: number): number {
  return clampSidebarWidth(
    Number.isFinite(width) ? width : RIGHT_SIDEBAR_DEFAULT_WIDTH,
    RIGHT_SIDEBAR_MIN_WIDTH,
    RIGHT_SIDEBAR_MAX_WIDTH,
  );
}
