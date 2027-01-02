import { memo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, Pencil, Plus } from 'lucide-react';
import { ALL_CATEGORY_ID, UNCATEGORIZED_ID } from '../../shared/categories';
import { LEFT_SIDEBAR_RAIL_WIDTH } from '../sidebarLayout';
import Tooltip from '../Tooltip';
import { BrandWordmark } from './BrandIcon';
import { CyberLogo } from './CyberLogo';

function LeftSidebarComponent({ scope }: { scope: Record<string, any> }) {
  const {
    activeCategory,
    apps,
    categoriesScrollRef,
    categoriesWithCount,
    categoryContextMenu,
    categoryMaskClass,
    getCatDisplayName,
    getGlassStyle,
    isDraggingLeft,
    isLeftSidebarRailCollapsed,
    leftAsideRef,
    leftSidebarWidth,
    setActiveCategory,
    setCategoryContextMenu,
    setContextMenu,
    setEditCategoryForm,
    setEditingCategory,
    setIsAboutOpen,
    setIsAddingCategory,
    setLeftSidebarCollapsed,
    setNewCategoryForm,
    setSidebarStatsCollapsed,
    setSystemContextMenu,
    sidebarStatsCollapsed,
    startResizingLeft,
    t,
    updateCategoryScrollState,
    updateNoticePending,
  } = scope;

  return (
    <>
        {/* --- LEFT SIDEBAR (Categories) --- */}
        <aside 
          ref={leftAsideRef}
          className={`flex flex-col min-w-0 border-r border-white/5 z-10 ${isLeftSidebarRailCollapsed ? 'shrink-0' : 'shrink'} ${!isDraggingLeft && 'transition-[width,background-color] duration-200'}`}
          style={{ ...getGlassStyle(0.8), width: isLeftSidebarRailCollapsed ? LEFT_SIDEBAR_RAIL_WIDTH : leftSidebarWidth }}
        >
    {!isLeftSidebarRailCollapsed ? (
      <div className="pt-3 pb-2 px-3 flex items-center justify-between min-w-0" data-sidebar-header="true">
        <button
          type="button"
          aria-label={t('tooltip_about')}
          aria-keyshortcuts="F1"
          onClick={() => setIsAboutOpen(true)}
          className="brand-trigger group relative flex items-center gap-2.5 min-w-0 cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
        >
          <span className="relative flex-shrink-0">
            <CyberLogo className="brand-logo cl-icon-shadow w-[26.6px] h-[26.6px]" />
            {updateNoticePending && (
              <span aria-hidden="true" className="cl-status-dot absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)] animate-pulse" />
            )}
          </span>
          <BrandWordmark className="truncate leading-none" />
        </button>
        <button
          type="button"
          aria-label={t('tooltip_left_sidebar_collapse')}
          aria-keyshortcuts="Alt+B"
          onClick={() => setLeftSidebarCollapsed(true)}
          className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0"
        >
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
        </button>
      </div>
    ) : (
      <div className="pt-3 pb-1 flex flex-col items-center gap-1 shrink-0 px-1" data-sidebar-header="true">
        <button
          type="button"
          aria-label={t('tooltip_about')}
          aria-keyshortcuts="F1"
          onClick={() => setIsAboutOpen(true)}
          className="brand-trigger group relative flex items-center justify-center w-7 h-7 cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
        >
          <CyberLogo className="brand-logo cl-icon-shadow w-[22.8px] h-[22.8px]" />
          {updateNoticePending && (
            <span aria-hidden="true" className="cl-status-dot absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)] animate-pulse" />
          )}
        </button>
        <button
          type="button"
          aria-label={t('tooltip_left_sidebar_expand')}
          aria-keyshortcuts="Alt+B"
          onClick={() => setLeftSidebarCollapsed(false)}
          className="flex items-center justify-center w-7 h-7 hover:bg-white/10 rounded-md transition-colors group cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
        >
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
        </button>
        <div className="w-5 h-px bg-white/10 my-0.5" />
      </div>
    )}

    {!isLeftSidebarRailCollapsed ? (
      <div className="px-3 pb-2 flex items-center justify-between" data-sidebar-header="true">
        <span className="text-[11px] font-cyber font-semibold text-slate-400/80 tracking-wider">
          {t('title_categories')}
        </span>
        <button
          type="button"
          onClick={() => {
            setNewCategoryForm({ name: '', color: '#38bdf8' });
            setIsAddingCategory(true);
          }}
          aria-label={`${t('tooltip_add_category')} (Ctrl+Shift+N)`}
          aria-keyshortcuts="Control+Shift+N"
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    ) : (
      <div className="pb-1.5 flex justify-center" data-sidebar-header="true">
        <button
          type="button"
          onClick={() => {
            setNewCategoryForm({ name: '', color: '#38bdf8' });
            setIsAddingCategory(true);
          }}
          aria-label={`${t('tooltip_add_category')} (Ctrl+Shift+N)`}
          aria-keyshortcuts="Control+Shift+N"
          className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    <div 
      ref={categoriesScrollRef}
      onScroll={updateCategoryScrollState}
      data-categories-scroll="true"
      className={`flex-1 overflow-y-auto ${
        isLeftSidebarRailCollapsed ? 'px-1 pt-1 pb-4 flex flex-col items-center gap-1.5' : 'px-4 pt-2 pb-5 space-y-0.5'
      } custom-scrollbar ${categoryMaskClass}`}
    >
      {categoriesWithCount.map((cat, index) => {
        const isAllCategory = cat.id === ALL_CATEGORY_ID;
        const isUncategorized = cat.id === UNCATEGORIZED_ID;
        const isCanEditOrDelete = !isAllCategory && !isUncategorized;
        const isCatContextActive = categoryContextMenu?.category?.id === cat.id;
        const isCatActive = activeCategory === cat.id;
        const hotkey = isUncategorized ? 'Alt+0' : (index < 9 ? `Alt+${index + 1}` : null);
        const displayName = getCatDisplayName(cat);

        if (isLeftSidebarRailCollapsed) {
          return (
            <Tooltip
              key={cat.id}
              placement="right"
              label={
                <div className="flex items-center gap-2 font-medium text-xs">
                  <div className="cl-sidebar-dot w-2 h-2 rounded-full" style={{ backgroundColor: cat.color, boxShadow: `0 0 6px ${cat.color}` }} />
                  <span>{displayName}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-accent tabular-nums font-mono font-semibold">
                    {cat.count}
                  </span>
                  {hotkey && (
                    <kbd className="px-1 py-0.5 text-[11px] font-mono bg-accent/20 border border-accent/40 rounded text-accent font-bold">
                      {hotkey}
                    </kbd>
                  )}
                </div>
              }
            >
              <button
                type="button"
                aria-label={`${displayName} (${cat.count})`}
                aria-current={isCatActive || undefined}
                aria-keyshortcuts={hotkey || undefined}
                onClick={() => setActiveCategory(cat.id)}
                onContextMenu={(e) => {
                  if (isCanEditOrDelete) {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu(null);
                    setSystemContextMenu(null);
                    setCategoryContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      category: cat
                    });
                  }
                }}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer group relative ${
                  isCatContextActive
                    ? 'bg-accent/35 border border-accent/80 shadow-[0_0_12px_var(--cl-accent-glow)] ring-1 ring-accent/70'
                    : isCatActive
                    ? 'bg-accent/25 border border-accent/40 shadow-[0_0_8px_var(--cl-accent-glow)]'
                    : 'border border-transparent hover:bg-white/10 hover:border-white/10'
                }`}
              >
                {cat.id === 'all' ? (
                  <LayoutGrid className={`w-3.5 h-3.5 transition-colors ${isCatActive ? 'text-accent' : 'text-slate-400 group-hover:text-white'}`} />
                ) : (
                  <div 
                    className="cl-sidebar-dot w-2.5 h-2.5 rounded-full flex-shrink-0 transition-transform duration-150 group-hover:scale-125"
                    style={{
                      backgroundColor: cat.color,
                      boxShadow: isCatActive || isCatContextActive ? `0 0 10px ${cat.color}` : `0 0 5px ${cat.color}60`
                    }}
                  />
                )}
                {isCatActive && (
                  <div className="cl-sidebar-indicator absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-3 rounded-r-full bg-accent shadow-[0_0_6px_var(--color-accent)]" />
                )}
              </button>
            </Tooltip>
          );
        }

        const buttonEl = (
          <button
            key={cat.id}
            type="button"
            aria-current={isCatActive || undefined}
            onClick={() => setActiveCategory(cat.id)}
            onContextMenu={(e) => {
              if (isCanEditOrDelete) {
                e.preventDefault();
                e.stopPropagation();
                setContextMenu(null);
                setSystemContextMenu(null);
                setCategoryContextMenu({
                  x: e.clientX,
                  y: e.clientY,
                  category: cat
                });
              }
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg transition-all duration-200 group border cursor-pointer ${
              isCatContextActive
                ? 'bg-accent/30 text-white border-accent/70 shadow-[inset_2px_0_0_0_var(--color-accent),0_0_12px_var(--cl-accent-glow)] ring-1 ring-accent/60'
                : isCatActive 
                  ? 'bg-accent/20 text-white border-accent/20 shadow-[inset_2px_0_0_0_var(--color-accent)]' 
                  : 'border-transparent hover:bg-white/5 hover:text-white hover:border-white/5 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-3.5 flex items-center justify-center flex-shrink-0">
                {isAllCategory ? (
                  <LayoutGrid className={`w-3.5 h-3.5 transition-colors ${isCatActive ? 'text-accent' : 'text-slate-400 group-hover:text-white'}`} />
                ) : (
                  <div 
                    className="cl-sidebar-dot w-2 h-2 rounded-full transition-shadow" 
                    style={{ 
                      backgroundColor: cat.color,
                      boxShadow: isCatContextActive ? `0 0 12px ${cat.color}` : `0 0 8px ${cat.color}`
                    }} 
                  />
                )}
              </div>
              <span className={`${isAllCategory ? 'text-[15px]' : 'text-sm'} truncate transition-colors ${
                isCatContextActive
                  ? 'font-semibold text-white drop-shadow-md'
                  : isAllCategory
                    ? 'font-semibold tracking-wide drop-shadow-sm'
                  : isUncategorized
                    ? 'italic text-slate-400 font-normal tracking-wide'
                    : 'font-medium drop-shadow-sm'
              }`}>
                {displayName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {isCanEditOrDelete && (
                <Tooltip label={t('tooltip_edit_category')} placement="top">
                  <Pencil className={`w-3 h-3 ${isCatContextActive ? 'opacity-100 text-accent' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 text-slate-500 hover:text-accent'} transition-all cursor-pointer`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditCategoryForm({ name: cat.name, color: cat.color });
                      setEditingCategory(cat);
                    }}
                  />
                </Tooltip>
              )}
              <span className={`text-xs px-2 py-0.5 rounded-md border tabular-nums font-medium transition-colors ${
                isCatContextActive
                  ? 'bg-accent/20 border-accent/40 text-accent'
                  : isCatActive
                    ? 'bg-accent/10 border-accent/25 text-accent'
                    : 'bg-white/[0.03] border-white/10 text-slate-500 group-hover:border-white/15 group-hover:text-slate-400'
              }`}>
                {cat.count}
              </span>
            </div>
          </button>
        );

        if (hotkey) {
          return (
            <Tooltip
              key={cat.id}
              placement="right"
              label={
                <div className="flex items-center gap-2 font-medium text-xs">
                  <span>{displayName}</span>
                  <kbd className="px-1.5 py-0.5 text-[11px] font-mono bg-accent/20 border border-accent/40 rounded text-accent font-bold tracking-wide">
                    {hotkey}
                  </kbd>
                </div>
              }
            >
              {buttonEl}
            </Tooltip>
          );
        }

        return buttonEl;
      })}
    </div>

    {!isLeftSidebarRailCollapsed && (
      <div className="px-6 pt-4 pb-6">
        <Tooltip label={sidebarStatsCollapsed ? t('tooltip_sidebar_stats_expand') : t('tooltip_sidebar_stats_collapse')} placement="right">
          <button
            type="button"
            aria-label={sidebarStatsCollapsed ? t('tooltip_sidebar_stats_expand') : t('tooltip_sidebar_stats_collapse')}
            aria-expanded={!sidebarStatsCollapsed}
            onClick={() => {
              const next = !sidebarStatsCollapsed;
              setSidebarStatsCollapsed(next);
              localStorage.setItem('sidebarStatsCollapsed', next.toString());
            }}
            className="flex items-center justify-center gap-2 w-full opacity-30 hover:opacity-60 transition-opacity cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 group"
          >
            <div className="h-px bg-gradient-to-r from-transparent via-slate-400 to-transparent flex-1" />
            <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-300 ${sidebarStatsCollapsed ? 'rotate-180' : 'rotate-0'}`} />
            <div className="h-px bg-gradient-to-r from-transparent via-slate-400 to-transparent flex-1" />
          </button>
        </Tooltip>

        <AnimatePresence initial={false}>
          {!sidebarStatsCollapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="cl-sidebar-dot w-1.5 h-1.5 rounded-full bg-slate-400/80 shrink-0 shadow-[0_0_4px_rgba(148,163,184,0.3)]" />
                    {t('title_apps')}
                  </div>
                  <Tooltip label={t('tooltip_sidebar_apps')} placement="right">
                    <span className="text-cyan-400/90 font-digits font-bold tracking-wider tabular-nums bg-cyan-500/[0.07] px-2 py-0.5 rounded-md border border-cyan-500/20 cursor-default">
                      {apps.length}
                    </span>
                  </Tooltip>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="cl-sidebar-dot w-1.5 h-1.5 rounded-full bg-slate-400/80 shrink-0 shadow-[0_0_4px_rgba(148,163,184,0.3)]" />
                    {t('title_categories')}
                  </div>
                  <Tooltip label={t('tooltip_sidebar_categories')} placement="right">
                    <span className="text-cyan-400/90 font-digits font-bold tracking-wider tabular-nums bg-cyan-500/[0.07] px-2 py-0.5 rounded-md border border-cyan-500/20 cursor-default">
                      {Math.max(0, categoriesWithCount.filter(c => c.id !== ALL_CATEGORY_ID).length)}
                    </span>
                  </Tooltip>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="cl-sidebar-dot w-1.5 h-1.5 rounded-full bg-slate-400/80 shrink-0 shadow-[0_0_4px_rgba(148,163,184,0.3)]" />
                    {t('title_launches')}
                  </div>
                  <Tooltip label={t('tooltip_sidebar_launches')} placement="right">
                    <span className="text-cyan-400/90 font-digits font-bold tracking-wider tabular-nums bg-cyan-500/[0.07] px-2 py-0.5 rounded-md border border-cyan-500/20 cursor-default">
                      {apps.reduce((acc, app) => acc + (app.usage || 0), 0)}
                    </span>
                  </Tooltip>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )}
  </aside>

  {/* Resize Handle Left */}
  {!isLeftSidebarRailCollapsed && (
    <div 
      data-no-hide
      className="launcher-column-divider z-30"
      data-dragging={isDraggingLeft}
      style={getGlassStyle(0.6)}
      onMouseDown={startResizingLeft}
    />
  )}

    </>
  );
}

export const LeftSidebar = memo(LeftSidebarComponent);
