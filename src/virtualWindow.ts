export interface VirtualRowSpec {
  key: string;
  estimatedHeight: number;
}

export interface VirtualWindow {
  start: number;
  end: number;
  topPad: number;
  bottomPad: number;
  totalHeight: number;
  offsets: number[];
  heights: number[];
}

export function computeVirtualWindow(
  rows: VirtualRowSpec[],
  measuredHeights: ReadonlyMap<string, number>,
  gap: number,
  scrollOffset: number,
  viewportHeight: number,
  overscanPx: number,
  forcedRows: number[] = [],
): VirtualWindow {
  const count = rows.length;
  if (count === 0) {
    return { start: 0, end: 0, topPad: 0, bottomPad: 0, totalHeight: 0, offsets: [], heights: [] };
  }

  const offsets = new Array<number>(count);
  const heights = new Array<number>(count);
  let cursor = 0;
  for (let index = 0; index < count; index++) {
    const measured = measuredHeights.get(rows[index].key);
    const height = Math.max(0, measured ?? rows[index].estimatedHeight);
    heights[index] = height;
    offsets[index] = cursor;
    cursor += height + gap;
  }
  const totalHeight = Math.max(0, cursor - gap);

  const maxScrollOffset = Math.max(0, totalHeight - Math.max(0, viewportHeight));
  const clampedOffset = Math.min(Math.max(0, scrollOffset), Math.max(maxScrollOffset, 0));
  const viewStart = Math.max(0, clampedOffset - overscanPx);
  const viewEnd = clampedOffset + Math.max(0, viewportHeight) + overscanPx;

  let start = 0;
  while (start < count && offsets[start] + heights[start] <= viewStart) start++;
  let end = start;
  while (end < count && offsets[end] < viewEnd) end++;
  if (end === start && start < count && viewportHeight <= 0) end = start + 1;

  // Keep nearby active rows mounted so keyboard navigation can scroll to them
  // on the same commit. Far jumps reposition the scroll viewport instead of
  // rendering every row in between.
  const maxExpansion = 8;
  for (const forced of forcedRows) {
    if (!Number.isInteger(forced) || forced < 0 || forced >= count) continue;
    if (forced < start && start - forced <= maxExpansion) start = forced;
    else if (forced >= end && forced - end < maxExpansion) end = forced + 1;
  }

  if (start >= end) {
    const topPad = start < count ? offsets[start] : totalHeight;
    return { start, end: start, topPad, bottomPad: totalHeight - topPad, totalHeight, offsets, heights };
  }

  const topPad = offsets[start];
  const renderedEnd = offsets[end - 1] + heights[end - 1];
  const bottomPad = Math.max(0, totalHeight - renderedEnd);
  return { start, end, topPad, bottomPad, totalHeight, offsets, heights };
}
