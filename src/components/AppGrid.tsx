import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { LoaderCircle } from 'lucide-react';
import type { LauncherApp } from '../../shared/defaultApps';
import type { TranslationKey } from '../locales';
import { computeVirtualWindow } from '../virtualWindow';
import { AppIcon } from './AppIcon';
import { AppBadgeStack, AppTooltipLabel, buildAppBadges, appBadgeTooltipRows } from './AppBadges';
import Tooltip from '../Tooltip';
import { OverflowMarquee } from './OverflowMarquee';

export const APP_GRID_ANIMATION_LIMIT = 48;
const VIRTUAL_OVERSCAN_PX = 400;

type Translator = (key: TranslationKey, variables?: Record<string, string>) => string;

export type AppGridRow =
  | { key: string; kind: 'header'; letter: string }
  | { key: string; kind: 'apps'; items: Array<{ app: LauncherApp; index: number }> };

export function appNameLetter(name: string): string {
  const ch = (name || '').normalize('NFD').replace(/\p{M}/gu, '').charAt(0).toUpperCase();
  return /[A-Z0-9]/i.test(ch) ? ch : '#';
}

export function buildAppGridRows(apps: LauncherApp[], columns: number, viewMode: 'grid' | 'list'): {
  rows: AppGridRow[];
  appIndexToRow: number[];
} {
  const rows: AppGridRow[] = [];
  const appIndexToRow = new Array<number>(apps.length).fill(-1);
  const safeColumns = Math.max(1, columns);
  let pending: Array<{ app: LauncherApp; index: number }> = [];
  let currentLetter = '';

  const flush = () => {
    if (pending.length === 0) return;
    const rowIndex = rows.length;
    const first = pending[0].index;
    const last = pending[pending.length - 1].index;
    rows.push({
      key: `apps-${viewMode}-${first}-${last}-${pending[0].app.id}`,
      kind: 'apps',
      items: pending,
    });
    for (const item of pending) appIndexToRow[item.index] = rowIndex;
    pending = [];
  };

  apps.forEach((app, index) => {
    if (viewMode === 'list') {
      const letter = appNameLetter(app.name);
      if (letter !== currentLetter) {
        flush();
        currentLetter = letter;
        rows.push({ key: `header-${letter}-${index}`, kind: 'header', letter });
      }
    }
    pending.push({ app, index });
    if (pending.length === safeColumns) flush();
  });
  flush();

  return { rows, appIndexToRow };
}

function estimateRowHeight(row: AppGridRow, viewMode: 'grid' | 'list', cardScale: number, iconOnly = false): number {
  if (row.kind === 'header') return 36;
  const scale = cardScale / 100;
  if (iconOnly) return viewMode === 'grid' ? 60 * scale : 44 * scale;
  return viewMode === 'grid' ? 98 * scale + 4 : 57 * scale;
}

export interface AppGridProps {
  apps: LauncherApp[];
  viewMode: 'grid' | 'list';
  iconOnly: boolean;
  cardScale: number;
  scopeKey: string;
  t: Translator;
  getAppCategoryLabel: (category: string) => string;
  getAppCategoryColor: (category: string) => string;
  favoriteIds: number[];
  brokenAppIds: Map<number, 'uwp' | 'normal'>;
  launchingAppIds: Set<number>;
  newlyAddedAppId: number | null;
  keyboardNav: { section: 'favorites' | 'apps'; index: number } | null;
  contextMenuAppId: number | null;
  gridRef: React.RefObject<HTMLDivElement | null>;
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  onLaunchApp: (app: LauncherApp) => void;
  onContextMenu: (event: React.MouseEvent, app: LauncherApp) => void;
  onClearKeyboardNav: () => void;
}

function AppGridComponent({
  apps,
  viewMode,
  iconOnly,
  cardScale,
  scopeKey,
  t,
  getAppCategoryLabel,
  getAppCategoryColor,
  favoriteIds,
  brokenAppIds,
  launchingAppIds,
  newlyAddedAppId,
  keyboardNav,
  contextMenuAppId,
  gridRef,
  scrollRootRef,
  onLaunchApp,
  onContextMenu,
  onClearKeyboardNav,
}: AppGridProps) {
  const animateAppCards = apps.length <= APP_GRID_ANIMATION_LIMIT;
  const virtualize = !animateAppCards;

  const [viewport, setViewport] = useState({ scrollTop: 0, height: 0, width: 0, gridTop: 0 });
  const [, setMeasureVersion] = useState(0);
  const measuredHeightsRef = useRef(new Map<string, number>());

  const readViewport = useCallback(() => {
    const scrollEl = scrollRootRef.current;
    const gridEl = gridRef.current;
    if (!scrollEl || !gridEl) return;
    const scrollRect = scrollEl.getBoundingClientRect();
    const gridRect = gridEl.getBoundingClientRect();
    const next = {
      scrollTop: scrollEl.scrollTop,
      height: scrollEl.clientHeight,
      width: gridEl.clientWidth,
      gridTop: gridRect.top - scrollRect.top + scrollEl.scrollTop,
    };
    setViewport(prev => (
      Math.abs(prev.scrollTop - next.scrollTop) < 0.5
      && Math.abs(prev.height - next.height) < 0.5
      && Math.abs(prev.width - next.width) < 0.5
      && Math.abs(prev.gridTop - next.gridTop) < 0.5
        ? prev
        : next
    ));
  }, [gridRef, scrollRootRef]);

  // Refresh after every commit so collapsing favorites or resizing the rails
  // updates the grid offset and viewport without a scroll event.
  useLayoutEffect(() => {
    readViewport();
  });

  useEffect(() => {
    const scrollEl = scrollRootRef.current;
    const gridEl = gridRef.current;
    if (!scrollEl || !gridEl) return;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        readViewport();
      });
    };
    scrollEl.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    observer?.observe(scrollEl);
    observer?.observe(gridEl);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      scrollEl.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
    };
  }, [gridRef, scrollRootRef, readViewport]);

  const scale = cardScale / 100;
  const iconOnlyGridSize = 60 * scale;
  const iconOnlyListWidth = 52 * scale;
  const minColumnWidth = iconOnly
    ? (viewMode === 'grid' ? iconOnlyGridSize : iconOnlyListWidth)
    : viewMode === 'grid'
      ? 100 * scale
      : 180 * (Math.max(cardScale, 50) / 100);
  const gap = iconOnly
    ? Math.max(4, (viewMode === 'grid' ? 8 : 6) * scale)
    : viewMode === 'grid'
      ? 12 * scale
      : 8 * scale;
  const columns = Math.max(1, Math.floor((viewport.width + gap) / (minColumnWidth + gap)));

  const { rows, appIndexToRow } = useMemo(
    () => buildAppGridRows(apps, columns, viewMode),
    [apps, columns, viewMode]
  );

  const layoutKey = `${viewMode}:${columns}:${cardScale}:${iconOnly ? 'icons' : 'full'}`;
  const rowSpecs = useMemo(
    () => rows.map(row => ({
      key: `${layoutKey}|${row.key}`,
      estimatedHeight: estimateRowHeight(row, viewMode, cardScale, iconOnly),
    })),
    [rows, layoutKey, viewMode, cardScale, iconOnly]
  );

  const targetAppIndex = useMemo(() => {
    if (keyboardNav?.section === 'apps'
      && keyboardNav.index >= 0
      && keyboardNav.index < apps.length) return keyboardNav.index;
    if (newlyAddedAppId !== null) {
      const addedIndex = apps.findIndex(app => app.id === newlyAddedAppId);
      if (addedIndex >= 0) return addedIndex;
    }
    if (contextMenuAppId !== null) {
      const contextIndex = apps.findIndex(app => app.id === contextMenuAppId);
      if (contextIndex >= 0) return contextIndex;
    }
    return -1;
  }, [keyboardNav, apps, newlyAddedAppId, contextMenuAppId]);
  const targetRowIndex = targetAppIndex >= 0 ? appIndexToRow[targetAppIndex] ?? -1 : -1;

  const forcedRows = targetRowIndex >= 0 ? [targetRowIndex] : [];
  const virtualWindow = computeVirtualWindow(
    rowSpecs,
    measuredHeightsRef.current,
    virtualize ? gap : 0,
    viewport.scrollTop - viewport.gridTop,
    viewport.height,
    VIRTUAL_OVERSCAN_PX,
    forcedRows
  );

  const renderStart = virtualize ? virtualWindow.start : 0;
  const renderEnd = virtualize ? virtualWindow.end : rows.length;
  const topPad = virtualize ? virtualWindow.topPad : 0;
  const bottomPad = virtualize ? virtualWindow.bottomPad : 0;

  // Measure the rows that are actually mounted; the estimates above only seed
  // the first frame and every settled height feeds the next window pass.
  useLayoutEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;
    const measureNodes = () => {
      let changed = false;
      for (const node of gridEl.querySelectorAll<HTMLElement>('[data-grid-row-measure]')) {
        const key = node.dataset.gridRowMeasure;
        if (!key) continue;
        const height = node.getBoundingClientRect().height;
        const previous = measuredHeightsRef.current.get(key);
        if (height > 0 && (previous === undefined || Math.abs(previous - height) > 0.5)) {
          measuredHeightsRef.current.set(key, height);
          changed = true;
        }
      }
      if (changed) setMeasureVersion(version => version + 1);
    };

    if (typeof ResizeObserver === 'undefined') {
      measureNodes();
      return;
    }
    const observer = new ResizeObserver(measureNodes);
    for (const node of gridEl.querySelectorAll<HTMLElement>('[data-grid-row-measure]')) observer.observe(node);
    measureNodes();
    return () => observer.disconnect();
  }, [gridRef, layoutKey, renderStart, renderEnd, virtualize]);

  // Keep the keyboard selection and a newly added app mounted and visible.
  const metricsRef = useRef({ rows, appIndexToRow, virtualWindow });
  metricsRef.current = { rows, appIndexToRow, virtualWindow };

  useEffect(() => {
    if (targetAppIndex < 0) return;
    const app = apps[targetAppIndex];
    if (!app) return;
    const element = gridRef.current?.querySelector<HTMLElement>(`[data-app-id="${app.id}"]`);
    if (element) {
      if (keyboardNav?.section === 'apps') {
        element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      return;
    }
    const scrollEl = scrollRootRef.current;
    const gridEl = gridRef.current;
    if (!scrollEl || !gridEl) return;
    const metrics = metricsRef.current;
    const rowIndex = metrics.appIndexToRow[targetAppIndex] ?? -1;
    if (rowIndex < 0) return;
    const rowTop = metrics.virtualWindow.offsets[rowIndex];
    const rowHeight = metrics.virtualWindow.heights[rowIndex];
    if (rowTop === undefined || rowHeight === undefined) return;
    const scrollRect = scrollEl.getBoundingClientRect();
    const gridRect = gridEl.getBoundingClientRect();
    const gridTop = gridRect.top - scrollRect.top + scrollEl.scrollTop;
    const targetTop = gridTop + rowTop;
    const targetBottom = targetTop + rowHeight;
    const viewTop = scrollEl.scrollTop;
    const viewBottom = viewTop + scrollEl.clientHeight;
    if (targetTop < viewTop) scrollEl.scrollTop = Math.max(0, targetTop - 16);
    else if (targetBottom > viewBottom) scrollEl.scrollTop = Math.max(0, targetBottom - scrollEl.clientHeight + 16);
    else scrollEl.scrollTop = Math.max(0, targetTop + rowHeight / 2 - scrollEl.clientHeight / 2);
    readViewport();
  }, [
    targetAppIndex,
    targetRowIndex,
    virtualWindow.start,
    virtualWindow.end,
    keyboardNav?.section,
    keyboardNav?.index,
    newlyAddedAppId,
    contextMenuAppId,
    apps,
    gridRef,
    scrollRootRef,
    readViewport,
  ]);

  const gridTemplateColumns = viewMode === 'grid'
    ? iconOnly
      ? `repeat(auto-fill, minmax(min(${iconOnlyGridSize}px, 100%), 1fr))`
      : `repeat(auto-fill, minmax(min(${100 * (cardScale / 100)}px, 100%), 1fr))`
    : iconOnly
      ? `repeat(auto-fill, minmax(min(${iconOnlyListWidth}px, 100%), 1fr))`
      : `repeat(auto-fill, minmax(min(${180 * (Math.max(cardScale, 50) / 100)}px, 100%), 1fr))`;
  const visibleRows = rows.slice(renderStart, renderEnd);

  return (
    <div
      ref={gridRef}
      data-grid-columns={columns}
      className="flex flex-col"
      style={{
        gap: `${gap}px`,
        paddingTop: `${topPad}px`,
        paddingBottom: `${bottomPad}px`,
      }}
    >
      {visibleRows.map((row, rowOffset) => {
        if (row.kind === 'header') {
          const HeaderShell: any = animateAppCards ? motion.div : 'div';
          const measureKey = `${layoutKey}|${row.key}`;
          return (
            <HeaderShell
              {...(animateAppCards ? {
                initial: { opacity: 0, x: -10 },
                animate: { opacity: 1, x: 0 },
                transition: { duration: 0.2, delay: Math.min(renderStart + rowOffset, 12) * 0.015 },
              } : {})}
              key={`header-${viewMode}-${scopeKey}-${row.letter}`}
              data-grid-row-measure={measureKey}
              className="col-span-full flex items-center gap-4 opacity-70 mt-2 mb-1"
              style={{ gridColumn: '1 / -1' }}
            >
              <span className="text-base font-bold font-cyber text-slate-400 w-8 pl-1">{row.letter}</span>
              <div className="h-px bg-gradient-to-r from-white/10 to-transparent flex-1" />
            </HeaderShell>
          );
        }

        const measureKey = `${layoutKey}|${row.key}`;
        return (
          <div
            key={`row-${viewMode}-${scopeKey}-${row.key}`}
            data-grid-row-measure={measureKey}
            className="grid"
            style={{ gridTemplateColumns, gap: `${gap}px` }}
          >
            {row.items.map(({ app, index }) => {
              const isAppSelected = keyboardNav?.section === 'apps' && keyboardNav.index === index;
              const isAppContextActive = contextMenuAppId === app.id;
              const isAppHighlighted = isAppSelected || isAppContextActive || app.id === newlyAddedAppId;
              const isAppLaunching = launchingAppIds.has(app.id);
              const cardBadges = buildAppBadges({
                isFavorite: favoriteIds.includes(app.id),
                isAdmin: !!app.isAdmin,
                missing: brokenAppIds.get(app.id) ?? null,
              }, {
                favorite: t('tooltip_in_favorites'),
                admin: t('app_admin_badge'),
                missing: t('missing_shortcut_title'),
                missingUwp: t('missing_uwp_title'),
              });
              const badgeRows = appBadgeTooltipRows(cardBadges);
              const CardShell: any = animateAppCards ? motion.div : 'div';
              const motionProps = animateAppCards
                ? {
                    initial: { opacity: 0 },
                    animate: { opacity: 1 },
                    transition: { duration: 0.15, delay: Math.min(index, 12) * 0.008, ease: 'easeOut' },
                  }
                : {};

              const cardNode = (
                <CardShell
                  key={`app-${viewMode}-${scopeKey}-${app.id}`}
                  {...motionProps}
                  data-app-card="true"
                  data-app-highlighted={isAppHighlighted ? 'true' : 'false'}
                  data-app-id={app.id}
                  data-no-hide="true"
                  data-nav-app-index={index}
                  role="button"
                  aria-label={app.name}
                  aria-busy={isAppLaunching}
                  aria-disabled={isAppLaunching}
                  tabIndex={0}
                  onContextMenu={(e: React.MouseEvent) => onContextMenu(e, app)}
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    onClearKeyboardNav();
                    if (!isAppLaunching) onLaunchApp(app);
                  }}
                  onKeyDown={(e: React.KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      onClearKeyboardNav();
                      if (!isAppLaunching) onLaunchApp(app);
                    }
                  }}
                  style={{
                    ...(iconOnly
                      ? viewMode === 'grid'
                        ? { width: `${iconOnlyGridSize}px`, height: `${iconOnlyGridSize}px`, justifySelf: 'center' as const }
                        : { width: `${iconOnlyListWidth}px`, height: `${44 * scale}px`, justifySelf: 'center' as const }
                      : {}),
                    padding: viewMode === 'grid'
                      ? `${12 * (cardScale / 100)}px`
                      : `${8 * (cardScale / 100)}px ${12 * (cardScale / 100)}px`,
                    borderRadius: viewMode === 'grid'
                      ? `${16 * (cardScale / 100)}px`
                      : `${12 * (cardScale / 100)}px`,
                    contentVisibility: 'auto' as const,
                    containIntrinsicSize: iconOnly
                      ? viewMode === 'grid'
                        ? `${iconOnlyGridSize}px`
                        : `${44 * scale}px`
                      : viewMode === 'grid' ? '120px' : '56px',
                    // Keep each hovered card on its own compositor layer so the
                    // scale/translate sweep does not repaint the shadow and icon.
                    willChange: 'transform',
                  }}
                  className={viewMode === 'grid'
                    ? `relative group bg-black/30 border ${
                        isAppHighlighted
                          ? "border-cyan-300/75 ring-1 ring-cyan-300/55 shadow-[0_4px_14px_rgba(0,0,0,0.35)] bg-white/[0.11] scale-[1.01] -translate-y-0.5 z-20"
                          : "border-white/5 hover:bg-white/[0.07] hover:border-white/25 hover:scale-[1.01] hover:-translate-y-0.5 hover:z-10"
                      } active:scale-[0.98] transition-[transform,border-color,background-color] duration-100 ease-out shadow-xl shadow-black/30 cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400`
                    : `flex items-center ${iconOnly ? 'justify-center' : 'justify-between'} bg-black/30 border ${
                        isAppHighlighted
                          ? "border-cyan-300/75 ring-1 ring-cyan-300/55 shadow-[0_4px_14px_rgba(0,0,0,0.35)] bg-white/[0.11] scale-[1.005] z-20"
                          : "border-white/5 hover:bg-white/[0.07] hover:border-white/25 hover:scale-[1.005] hover:-translate-y-0.5"
                      } active:scale-[0.99] group cursor-pointer transition-[transform,border-color,background-color] duration-100 ease-out shadow-md overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400`
                  }
                >
                  {viewMode === 'grid' ? (
                    <>
                      {!iconOnly && (
                        <AppBadgeStack
                          badges={cardBadges}
                          size={13 * (cardScale / 100)}
                          className="absolute top-[8px] right-[8px]"
                        />
                      )}
                      <div
                        className="flex flex-col items-center justify-center text-center h-full relative z-10"
                        style={{ gap: `${8 * (cardScale / 100)}px` }}
                      >
                        {isAppLaunching ? (
                          <span role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="flex items-center justify-center shrink-0 text-cyan-300" style={{ width: `${36 * (cardScale / 100)}px`, height: `${36 * (cardScale / 100)}px` }}>
                            <LoaderCircle className="w-4 h-4 animate-spin" />
                          </span>
                        ) : (
                          <AppIcon app={app}
                            showAdminBadge={false}
                            showBrokenBadge={false}
                            broken={brokenAppIds.has(app.id)}
                            brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')}
                            className={app.color}
                            style={{ width: `${36 * (cardScale / 100)}px`, height: `${36 * (cardScale / 100)}px` }}
                            strokeWidth={1.5}
                          />
                        )}
                        {!iconOnly && (
                          <div className="w-full">
                            <h4
                              className="font-semibold text-slate-100 leading-tight mb-0.5 drop-shadow-sm truncate w-full cursor-pointer"
                              style={{ fontSize: `${12 * (cardScale / 100)}px` }}
                            >
                              <OverflowMarquee className="w-full">{app.name}</OverflowMarquee>
                            </h4>
                            <p
                              className="text-slate-400 truncate w-full cursor-pointer"
                              style={{ fontSize: `${10 * (cardScale / 100)}px` }}
                            >
                              {getAppCategoryLabel(app.category)}
                            </p>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center" style={{ gap: `${16 * (cardScale / 100)}px` }}>
                        {isAppLaunching ? (
                          <span role="status" aria-label={`${t('launch_starting')} ${app.name}`} className="flex items-center justify-center flex-shrink-0 text-cyan-300" style={{ width: `${28 * (cardScale / 100)}px`, height: `${28 * (cardScale / 100)}px` }}>
                            <LoaderCircle className="w-4 h-4 animate-spin" />
                          </span>
                        ) : (
                          <AppIcon app={app}
                            showAdminBadge={false}
                            showBrokenBadge={false}
                            broken={brokenAppIds.has(app.id)}
                            brokenLabel={brokenAppIds.get(app.id) === 'uwp' ? t('missing_uwp_title') : t('missing_shortcut_title')}
                            className={`flex-shrink-0 ${app.color}`}
                            style={{ width: `${28 * (cardScale / 100)}px`, height: `${28 * (cardScale / 100)}px` }}
                            strokeWidth={1.5}
                          />
                        )}
                        {!iconOnly && (
                          <div className="flex flex-col justify-center min-w-0 pr-2">
                            <h4
                              className="font-medium text-slate-100 truncate cursor-pointer"
                              style={{ fontSize: `${14 * (cardScale / 100)}px` }}
                            >
                              <OverflowMarquee className="w-full">{app.name}</OverflowMarquee>
                            </h4>
                            <p
                              className="text-slate-400 truncate cursor-pointer"
                              style={{ fontSize: `${12 * (cardScale / 100)}px` }}
                            >
                              {getAppCategoryLabel(app.category)}
                            </p>
                          </div>
                        )}
                      </div>
                      {!iconOnly && (
                        <AppBadgeStack
                          badges={cardBadges}
                          size={14 * (cardScale / 100)}
                          className="ml-2 shrink-0 self-start"
                        />
                      )}
                    </>
                  )}
                </CardShell>
              );
              if (!iconOnly && badgeRows.length === 0) return cardNode;
              return (
                <Tooltip
                  key={`app-tooltip-${viewMode}-${scopeKey}-${app.id}`}
                  rows={badgeRows}
                  label={iconOnly ? (
                    <AppTooltipLabel
                      name={app.name}
                      category={getAppCategoryLabel(app.category)}
                      categoryColor={getAppCategoryColor(app.category)}
                    />
                  ) : undefined}
                  placement="bottom"
                  delay={iconOnly ? 0 : 350}
                >
                  {cardNode}
                </Tooltip>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** Memoized grid: settings open/tab changes must not re-render every app card. */
export const AppGrid = React.memo(AppGridComponent);
