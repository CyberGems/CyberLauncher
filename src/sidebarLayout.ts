export const LEFT_SIDEBAR_MIN_WIDTH = 200;
export const LEFT_SIDEBAR_MAX_WIDTH = 500;
export const LEFT_SIDEBAR_DEFAULT_WIDTH = 280;
export const LEFT_SIDEBAR_RAIL_WIDTH = 52;

// Keep the right titlebar (collapse, update, tools, settings, more, pin and
// window controls) on one row. Expanded buttons use 24px targets, so all ten
// controls plus a pending update fit in 280px with room to spare; the
// collapsed rail keeps its larger 28px buttons.
export const RIGHT_SIDEBAR_MIN_WIDTH = 280;
export const RIGHT_SIDEBAR_MAX_WIDTH = 600;
export const RIGHT_SIDEBAR_DEFAULT_WIDTH = 280;
export const RIGHT_SIDEBAR_RAIL_WIDTH = 52;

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

/** Floor introduced by the previous compact build; profiles pinned there relax once to the new default. */
export const LEGACY_RIGHT_SIDEBAR_FLOOR = 336;

export function restoreRightSidebarWidth(width: number): number {
  const clamped = clampRightSidebarWidth(width);
  return clamped === LEGACY_RIGHT_SIDEBAR_FLOOR ? RIGHT_SIDEBAR_DEFAULT_WIDTH : clamped;
}
