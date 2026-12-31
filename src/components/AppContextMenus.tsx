import { AnimatePresence, motion } from 'motion/react';
import {
  Copy, ExternalLink, EyeOff, FolderOpen, Minus, Pencil, PenBox, Play, Plus, RotateCcw,
  Scissors, Settings, Shield, Star, Timer, Trash2, X,
} from 'lucide-react';
import { resolveCategoryStorageValue } from '../../shared/categories';
import { buildShortcutFromSearchResult, findSearchResultShortcut } from '../searchResultApp';
import { BADGE_ICON_CLASSES } from './AppBadges';

export function AppContextMenus({ scope }: { scope: Record<string, any> }) {
  const {
    appContextMenuRef,
    apps,
    canAdminTarget,
    categoryContextMenu,
    categoryContextMenuRef,
    confirmBeforeDeletingApps,
    contextMenu,
    deleteApp,
    favoriteIds,
    footerContextMenu,
    footerContextMenuRef,
    getCatDisplayName,
    getUncategorizedStorageName,
    handleLaunchApp,
    handleLaunchExternalItem,
    handleRefreshSingleAppIcon,
    handleRemoveSingleRecent,
    isElectron,
    refreshingAppId,
    setAppToDelete,
    setApps,
    setCategoryToDelete,
    setCategoryContextMenu,
    setConfirmResetType,
    setContextMenu,
    setDontAskAgainOnAppDelete,
    setEditCategoryForm,
    setEditingApp,
    setEditingCategory,
    setFavoriteIds,
    setEditForm,
    setFooterContextMenu,
    setIsClockHUDOpen,
    setIsSettingsOpen,
    setNotification,
    setSchedulerPreselectedAppId,
    setSettingsTab,
    setShowFooterDateTime,
    setShowFooterLaunches,
    setShowFooterUptime,
    setSystemContextMenu,
    setSystemContextMenuIndex,
    setTaskbarAppIds,
    systemContextMenu,
    systemContextMenuIndex,
    t,
    taskbarAppIds,
    categories,
    language,
  } = scope;

  const pinSystemResult = (item: any, target: 'favorites' | 'taskbar') => {
    const existing = findSearchResultShortcut(apps, item);
    const appId = existing?.id ?? Date.now();
    if (!existing) {
      const newApp = {
        ...buildShortcutFromSearchResult(item, getUncategorizedStorageName(), appId),
        icon: 'Package',
      };
      setApps((prev: any[]) => findSearchResultShortcut(prev, item) ? prev : [...prev, newApp]);
    }
    if (target === 'favorites') {
      setFavoriteIds((prev: number[]) => prev.includes(appId) ? prev : [...prev, appId]);
      setNotification({ message: t('notif_pinned_favorites'), type: 'success' });
    } else {
      setTaskbarAppIds((prev: number[]) => prev.includes(appId) ? prev : [...prev, appId]);
      setNotification({ message: t('notif_pinned_taskbar'), type: 'success' });
    }
    setSystemContextMenu(null);
  };

  return (
    <>
      {/* --- CONTEXT MENU --- */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div 
            ref={appContextMenuRef}
            role="menu"
            aria-label={t('ctx_menu_label')}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-menu-strong backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[210px] max-h-[calc(100vh-16px)] overflow-y-auto text-sm select-none"
            style={{ 
              left: Math.min(contextMenu.x, window.innerWidth - 230), 
              top: Math.min(contextMenu.y, Math.max(8, window.innerHeight - (contextMenu.app ? 480 : 170))) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {contextMenu.app ? (
              <>
                {taskbarAppIds.includes(contextMenu.app.id) ? (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      setTaskbarAppIds(prev => prev.filter(id => id !== contextMenu.app!.id));
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_unpin_taskbar')} <Minus className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                ) : (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      setTaskbarAppIds([...taskbarAppIds, contextMenu.app!.id]);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_pin_taskbar')} <Plus className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                )}

                {favoriteIds.includes(contextMenu.app.id) ? (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      setFavoriteIds(prev => prev.filter(id => id !== contextMenu.app!.id));
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_remove_fav')} <Star className={`w-4 h-4 ml-2 ${BADGE_ICON_CLASSES.favorite}`} strokeWidth={2} />
                  </button>
                ) : (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      setFavoriteIds([...favoriteIds, contextMenu.app!.id]);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_add_fav')} <Star className={`w-4 h-4 ml-2 ${BADGE_ICON_CLASSES.favorite}`} strokeWidth={2} />
                  </button>
                )}

                <div className="h-px bg-white/10 my-1 mx-2" />

                {canAdminTarget((contextMenu.app as any).path) && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      const targetApp = contextMenu.app!;
                      setContextMenu(null);
                      void handleLaunchApp(targetApp, undefined, true);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_run_as_admin')} <Shield className={`w-4 h-4 ml-2 ${BADGE_ICON_CLASSES.admin}`} strokeWidth={2} />
                  </button>
                )}

                {(contextMenu.app as any).path && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      window.electronAPI!.openFileLocation((contextMenu.app as any).path);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                  >
                    {t('ctx_open_location')} <FolderOpen className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                )}

                {(contextMenu.app as any).path && isElectron && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      const targetApp = contextMenu.app!;
                      setContextMenu(null);
                      handleRefreshSingleAppIcon(targetApp);
                    }}
                    disabled={refreshingAppId === contextMenu.app.id}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 disabled:opacity-50"
                  >
                    {refreshingAppId === contextMenu.app.id ? t('ctx_refreshing_icon') : t('ctx_refresh_icon')}
                    <RotateCcw className={`w-4 h-4 ml-2 text-slate-400 ${refreshingAppId === contextMenu.app.id ? 'animate-spin' : ''}`} />
                  </button>
                )}

                <button role="menuitem" tabIndex={-1}
                  onClick={() => {
                    const appId = String(contextMenu.app!.id);
                    setSchedulerPreselectedAppId(appId);
                    setContextMenu(null);
                    setIsClockHUDOpen(true);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                >
                  {t('ctx_schedule_launch')} <Timer className="w-4 h-4 ml-2 text-slate-400" />
                </button>

                <div className="h-px bg-white/10 my-1 mx-2" />
                
                <button role="menuitem" tabIndex={-1}
                   onClick={() => {
                     setEditingApp(contextMenu.app!);
                     setEditForm({
                       name: contextMenu.app!.name,
                       path: (contextMenu.app as any).path || '',
                       iconPath: (contextMenu.app as any).iconPath || '',
                       category: resolveCategoryStorageValue(contextMenu.app!.category, categories, language),
                       isAdmin: !!(contextMenu.app as any).isAdmin,
                       shortcut: (contextMenu.app as any).shortcut || '',
                       pinToFavorites: favoriteIds.includes(contextMenu.app!.id),
                       pinToTaskbar: taskbarAppIds.includes(contextMenu.app!.id)
                     });
                     setContextMenu(null);
                   }}
                   className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                >
                  {t('ctx_edit_app')} <PenBox className="w-4 h-4 ml-2 text-slate-400" />
                </button>
                
                <button role="menuitem" tabIndex={-1}
                   onClick={() => {
                     const app = contextMenu.app!;
                     setContextMenu(null);
                     if (confirmBeforeDeletingApps) {
                       setDontAskAgainOnAppDelete(false);
                       setAppToDelete(app);
                     } else {
                       deleteApp(app);
                     }
                   }}
                   className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200"
                >
                  {t('ctx_delete_app')} <Trash2 className="w-4 h-4 ml-2 text-red-400" />
                </button>

                {contextMenu.source === 'most-used' && (
                  <>
                    <div className="h-px bg-white/10 my-1 mx-2" />
                    <button role="menuitem" tabIndex={-1}
                      onClick={() => {
                        setConfirmResetType('most-used');
                        setContextMenu(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                    >
                      {t('ctx_reset_most_used')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                    </button>
                  </>
                )}

                {contextMenu.source === 'recent' && (
                  <>
                    <div className="h-px bg-white/10 my-1 mx-2" />
                    <button role="menuitem" tabIndex={-1}
                      onClick={() => {
                        if (contextMenu.recentItem) handleRemoveSingleRecent(contextMenu.recentItem);
                        else if (contextMenu.app) handleRemoveSingleRecent(contextMenu.app);
                        setContextMenu(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
                    >
                      {t('ctx_remove_recent')} <X className="w-4 h-4 ml-2 text-slate-400" />
                    </button>
                    <button role="menuitem" tabIndex={-1}
                      onClick={() => {
                        setConfirmResetType('recent');
                        setContextMenu(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                    >
                      {t('ctx_reset_recents')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                {contextMenu.recentItem && canAdminTarget(contextMenu.recentItem.path) && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      const recentItem = contextMenu.recentItem;
                      setContextMenu(null);
                      void handleLaunchExternalItem(recentItem, true);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
                  >
                    {t('ctx_run_as_admin')} <Shield className={`w-4 h-4 ml-2 ${BADGE_ICON_CLASSES.admin}`} strokeWidth={2} />
                  </button>
                )}
                {contextMenu.recentItem && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      handleRemoveSingleRecent(contextMenu.recentItem!);
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
                  >
                    {t('ctx_remove_recent')} <X className="w-4 h-4 ml-2 text-slate-400" />
                  </button>
                )}
                {contextMenu.source === 'most-used' && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      setConfirmResetType('most-used');
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                  >
                    {t('ctx_reset_most_used')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                  </button>
                )}
                {contextMenu.source === 'recent' && (
                  <button role="menuitem" tabIndex={-1}
                    onClick={() => {
                      setConfirmResetType('recent');
                      setContextMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-cyan-500/20 truncate transition-colors flex items-center justify-between text-cyan-300 cursor-pointer"
                  >
                    {t('ctx_reset_recents')} <RotateCcw className="w-4 h-4 ml-2 text-cyan-400" />
                  </button>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- SYSTEM SEARCH RESULTS CONTEXT MENU --- */}
      <AnimatePresence>
        {systemContextMenu && (
          <motion.div 
            role="menu"
            aria-label={t('ctx_menu_label')}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-menu-soft backdrop-blur-2xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[220px] text-sm select-none"
            style={{ 
              left: Math.min(systemContextMenu.x, window.innerWidth - 240), 
              top: Math.min(systemContextMenu.y, window.innerHeight - 290) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Abrir */}
            <button role="menuitem"
              data-system-menu-index={0}
              onMouseEnter={() => setSystemContextMenuIndex(0)}
              onClick={() => {
                void handleLaunchExternalItem(systemContextMenu.item);
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 0 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_open')} <Play className="w-4 h-4 ml-2 text-emerald-400" />
            </button>

            {/* Copiar */}
            <button role="menuitem"
              data-system-menu-index={1}
              onMouseEnter={() => setSystemContextMenuIndex(1)}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(systemContextMenu.item.path);
                  setNotification({
                    message: t('notif_copied_item', { name: systemContextMenu.item.name }),
                    type: 'success'
                  });
                } catch (err) {
                  console.error('Clipboard copy failed:', err);
                }
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 1 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_copy')} <Copy className="w-4 h-4 ml-2 text-slate-400" />
            </button>

            {/* Cortar */}
            <button role="menuitem"
              data-system-menu-index={2}
              onMouseEnter={() => setSystemContextMenuIndex(2)}
              onClick={() => {
                setNotification({
                  message: t('notif_cut_item', { name: systemContextMenu.item.name }),
                  type: 'info'
                });
                navigator.clipboard.writeText(systemContextMenu.item.path).catch(console.error);
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 2 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_cut')} <Scissors className="w-4 h-4 ml-2 text-slate-400" />
            </button>

            {/* Copiar Ruta completa al Portapapeles */}
            <button role="menuitem"
              data-system-menu-index={3}
              onMouseEnter={() => setSystemContextMenuIndex(3)}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(systemContextMenu.item.path);
                  setNotification({
                    message: t('notif_path_copied'),
                    type: 'success'
                  });
                } catch (err) {
                  console.error('Clipboard copy failed:', err);
                }
                setSystemContextMenu(null);
              }}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 3 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_copy_absolute_path')} <ExternalLink className="w-4 h-4 ml-2 text-cyan-400" />
            </button>

            <div className="h-px bg-white/10 my-1 mx-2" />

            {/* Anclar a Favoritos de CyberLauncher */}
            <button role="menuitem"
              data-system-menu-index={4}
              onMouseEnter={() => setSystemContextMenuIndex(4)}
              onClick={() => pinSystemResult(systemContextMenu.item, 'favorites')}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 4 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_pin_fav_short')} <Star className={`w-4 h-4 ml-2 ${BADGE_ICON_CLASSES.favorite}`} strokeWidth={2} />
            </button>

            {/* Anclar a Barra de Tareas de CyberLauncher */}
            <button role="menuitem"
              data-system-menu-index={5}
              onMouseEnter={() => setSystemContextMenuIndex(5)}
              onClick={() => pinSystemResult(systemContextMenu.item, 'taskbar')}
              className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                systemContextMenuIndex === 5 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
              }`}
            >
              {t('ctx_pin_bar_short')} <Plus className="w-4 h-4 ml-2 text-cyan-400" />
            </button>

            {canAdminTarget(systemContextMenu.item.path) && (
              <>
                <div className="h-px bg-white/10 my-1 mx-2" />
                <button role="menuitem"
                  data-system-menu-index={6}
                  onMouseEnter={() => setSystemContextMenuIndex(6)}
                  onClick={() => {
                    const item = systemContextMenu.item;
                    setSystemContextMenu(null);
                    void handleLaunchExternalItem(item, true);
                  }}
                  className={`w-full text-left px-4 py-2 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer ${
                    systemContextMenuIndex === 6 ? 'bg-emerald-500/20 text-emerald-200' : 'hover:bg-white/10'
                  }`}
                >
                  {t('ctx_run_as_admin')} <Shield className={`w-4 h-4 ml-2 ${BADGE_ICON_CLASSES.admin}`} strokeWidth={2} />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CATEGORY CONTEXT MENU --- */}
      <AnimatePresence>
        {categoryContextMenu && (
          <motion.div 
            ref={categoryContextMenuRef}
            role="menu"
            aria-label={t('ctx_menu_label')}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-menu-strong backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[200px] text-sm select-none"
            style={{ 
              left: Math.min(categoryContextMenu.x, window.innerWidth - 220), 
              top: Math.min(categoryContextMenu.y, window.innerHeight - 150) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-1.5 mb-1 border-b border-white/10 flex items-center gap-2.5">
              <div 
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ 
                  backgroundColor: categoryContextMenu.category.color,
                  boxShadow: `0 0 6px ${categoryContextMenu.category.color}`
                }}
              />
              <span className="text-xs font-semibold text-slate-300 truncate">
                {getCatDisplayName(categoryContextMenu.category)}
              </span>
            </div>

            <button role="menuitem" tabIndex={-1}
              onClick={() => {
                const cat = categoryContextMenu.category;
                setCategoryContextMenu(null);
                setEditCategoryForm({ name: getCatDisplayName(cat), color: cat.color });
                setEditingCategory(cat);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-white/10 truncate transition-colors flex items-center justify-between text-slate-200 cursor-pointer"
            >
              {t('ctx_edit_category')} <Pencil className="w-4 h-4 ml-2 text-cyan-400" />
            </button>

            <button role="menuitem" tabIndex={-1}
              onClick={() => {
                const cat = categoryContextMenu.category;
                setCategoryContextMenu(null);
                setCategoryToDelete(cat);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-red-500/20 truncate transition-colors flex items-center justify-between text-red-400 cursor-pointer"
            >
              {t('ctx_delete_category')} <Trash2 className="w-4 h-4 ml-2 text-red-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- FOOTER ITEMS CONTEXT MENU --- */}
      <AnimatePresence>
        {footerContextMenu && (
          <motion.div 
            ref={footerContextMenuRef}
            role="menu"
            aria-label={t('ctx_menu_label')}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-[100] bg-menu-strong backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl py-1.5 min-w-[240px] text-sm select-none"
            style={{ 
              left: Math.max(10, Math.min(footerContextMenu.x - 120, window.innerWidth - 260)), 
              top: Math.max(10, footerContextMenu.y - 95) 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button role="menuitem" tabIndex={-1}
              onClick={() => {
                if (footerContextMenu.target === 'uptime') {
                  setShowFooterUptime(false);
                } else if (footerContextMenu.target === 'launches') {
                  setShowFooterLaunches(false);
                } else {
                  setShowFooterDateTime(false);
                }
                setFooterContextMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-white/10 transition-colors flex items-center justify-between text-slate-200 cursor-pointer group"
            >
              <span className="text-xs font-medium">
                {footerContextMenu.target === 'uptime' && t('ctx_hide_uptime')}
                {footerContextMenu.target === 'launches' && t('ctx_hide_launches')}
                {footerContextMenu.target === 'datetime' && t('ctx_hide_datetime')}
              </span>
              <EyeOff className="w-4 h-4 ml-2 text-slate-400 group-hover:text-red-400 transition-colors" />
            </button>

            <div className="my-1 border-t border-white/10" />

            <button role="menuitem" tabIndex={-1}
              onClick={() => {
                setFooterContextMenu(null);
                setSettingsTab('appearance');
                setIsSettingsOpen(true);
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 transition-colors flex items-center justify-between text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <span className="text-[11px] font-cyber">{t('ctx_configure_footer')}</span>
              <Settings className="w-3.5 h-3.5 ml-2 text-cyan-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );
}
