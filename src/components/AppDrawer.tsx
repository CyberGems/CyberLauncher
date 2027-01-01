import { memo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BrushCleaning, Check, ChevronDown, ChevronLeft, ChevronRight, File, FileText, Folder, FolderSearch,
  Globe, Keyboard, Lock, Package, PackagePlus, Pencil, Pin, RefreshCw, SlidersHorizontal,
  Sparkles, Star, X,
} from 'lucide-react';
import { resolveCategoryStorageValue } from '../../shared/categories';
import { shortcutFromKeyEvent } from '../../shared/shortcuts';
import Tooltip from '../Tooltip';
import { ToggleSwitch } from './ToggleSwitch';
import { BADGE_ICON_CLASSES } from './AppBadges';
import { CustomSelect } from './CustomSelect';
import { StoreImporterCard } from './StoreImporterCard';
import { ShortcutActionButton } from './ShortcutActionButton';
import { EnterKeyBadge, EscKeyBadge } from '../KeyBadge';

function AppDrawerComponent({ scope }: { scope: Record<string, any> }) {
  const {
    adminTargetChecking,
    adminTargetSupported,
    advancedOptionsOpen,
    appDrawerPanelRef,
    browseDropdownMenuRef,
    browseDropdownOpen,
    browseDropdownRef,
    browseHoverTimeoutRef,
    browseMenuTriggerRef,
    canSubmitAppForm,
    categories,
    editForm,
    editableCategoryOptions,
    editingApp,
    focusBrowseMenuItem,
    handleBrowseContainerMouseEnter,
    handleBrowseContainerMouseLeave,
    handleBrowseTriggerKeyDown,
    handleInputContextMenu,
    handleMainBrowseClick,
    hasPackagedAppTarget,
    isAddGuideExpanded,
    isAddingApp,
    isBrowsePinnedRef,
    isEditingAppTarget,
    isElectron,
    isRecordingAppShortcut,
    isResolvingIcon,
    language,
    lastBrowseMode,
    modalScrollContainerRef,
    openStoreImporter,
    openedViaDrop,
    selectBrowseMode,
    setAdvancedOptionsOpen,
    setBrowseDropdownOpen,
    setEditForm,
    setEditingApp,
    setIsAddGuideExpanded,
    setIsAddingApp,
    setIsEditingAppTarget,
    setIsRecordingAppShortcut,
    setIsResolvingIcon,
    setNotification,
    setOpenedViaDrop,
    submitAppForm,
    t,
    webFileInputRef,
    webFolderInputRef,
  } = scope;

  return (
    <>
<AnimatePresence>
        {(editingApp || isAddingApp) && (
          <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            data-no-hide
            className="fixed inset-0 z-[60] bg-scrim/60 backdrop-blur-sm"
            onClick={(e) => { e.stopPropagation(); setEditingApp(null); setIsAddingApp(false); setIsResolvingIcon(false); setBrowseDropdownOpen(false); }}
          />
          <motion.div
            ref={appDrawerPanelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-drawer-title"
            tabIndex={-1}
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            data-no-hide
            onClick={(e) => e.stopPropagation()}
            data-cyberbot-obstacle="right"
            className="fixed right-0 top-0 bottom-0 z-[60] flex max-w-[100vw] shadow-2xl outline-none"
          >
            {/* Advanced options column (left of main form) */}
            <motion.div
              initial={false}
              animate={{ width: advancedOptionsOpen ? 300 : 0, opacity: advancedOptionsOpen ? 1 : 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className={`h-full overflow-hidden shrink-0 bg-surface-3/95 backdrop-blur-2xl max-sm:hidden ${advancedOptionsOpen ? 'border-l border-cyan-500/15' : ''}`}
            >
              <div className="w-[300px] h-full flex flex-col overflow-hidden">
                <div className="px-4 py-4 border-b border-cyan-500/20 flex items-start justify-between shrink-0 gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <SlidersHorizontal className="mt-0.5 w-4 h-4 text-cyan-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-cyber font-bold text-white tracking-widest leading-snug truncate">{t('app_advanced_title')}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{t('app_advanced_subtitle')}</p>
                    </div>
                  </div>
                  <Tooltip label={t('app_advanced_hide')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setAdvancedOptionsOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </Tooltip>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
                  {/* Pin to Favorites Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20 shrink-0">
                        <Star className={`w-4 h-4 ${BADGE_ICON_CLASSES.favorite}`} strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1">{t('app_pin_fav_title')}</h4>
                        <p className="text-[11px] text-slate-500 leading-snug">{t('app_pin_fav_desc')}</p>
                      </div>
                      <ToggleSwitch
                        checked={editForm.pinToFavorites}
                        onChange={() => setEditForm(prev => ({ ...prev, pinToFavorites: !prev.pinToFavorites }))}
                        ariaLabel={t('app_pin_fav_title')}
                        className="mt-0.5"
                      />
                    </div>
                  </div>

                  {/* Pin to Taskbar Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20 shrink-0">
                        <Pin className="w-4 h-4 text-cyan-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1">{t('app_pin_taskbar_title')}</h4>
                        <p className="text-[11px] text-slate-500 leading-snug">{t('app_pin_taskbar_desc')}</p>
                      </div>
                      <ToggleSwitch
                        checked={editForm.pinToTaskbar}
                        onChange={() => setEditForm(prev => ({ ...prev, pinToTaskbar: !prev.pinToTaskbar }))}
                        ariaLabel={t('app_pin_taskbar_title')}
                        className="mt-0.5"
                      />
                    </div>
                  </div>

                  {/* Launch as Admin Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 shrink-0">
                        <Lock className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1">{t('app_admin_title')}</h4>
                        <p className={`text-[11px] leading-snug ${!adminTargetSupported && !adminTargetChecking ? 'text-amber-300/80' : 'text-slate-500'}`}>
                          {!adminTargetSupported && !adminTargetChecking ? t('app_admin_unsupported_desc') : t('app_admin_desc')}
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={adminTargetSupported && editForm.isAdmin}
                        onChange={() => {
                          if (!adminTargetSupported) return;
                          setEditForm(prev => ({ ...prev, isAdmin: !prev.isAdmin }));
                        }}
                        disabled={!adminTargetSupported}
                        ariaLabel={t('app_admin_title')}
                        className="mt-0.5"
                      />
                    </div>
                  </div>

                  {/* Custom App Hotkey Recorder Field */}
                  <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20 shrink-0">
                          <Keyboard className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-slate-200 leading-tight mb-1 text-left">{t('app_shortcut_title')}</h4>
                          <p className="text-[11px] text-slate-500 text-left leading-snug">{t('app_shortcut_desc')}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-pressed={isRecordingAppShortcut}
                        onClick={() => setIsRecordingAppShortcut(true)}
                        onKeyDown={(e) => {
                          if (!isRecordingAppShortcut) return;
                          e.preventDefault();
                          e.stopPropagation();
                          const result = shortcutFromKeyEvent(e);
                          if (result.status === 'cancel') {
                            setIsRecordingAppShortcut(false);
                            return;
                          }
                          if (result.status === 'complete') {
                            setEditForm(prev => ({ ...prev, shortcut: result.shortcut }));
                            setIsRecordingAppShortcut(false);
                            return;
                          }
                          if (result.status === 'invalid') {
                            setNotification({ message: t('shortcut_recording_needs_modifier'), type: 'error' });
                          }
                        }}
                        onBlur={() => setIsRecordingAppShortcut(false)}
                        className={`min-w-0 flex-1 text-center px-3 py-2.5 rounded-lg text-xs font-mono outline-none transition-all ${
                          isRecordingAppShortcut
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                            : 'bg-black/30 text-slate-300 hover:bg-white/5 border border-white/10'
                        }`}
                      >
                        {isRecordingAppShortcut ? t('app_shortcut_recording') : (editForm.shortcut || t('shortcut_disabled'))}
                      </button>
                      <ShortcutActionButton
                        icon={BrushCleaning}
                        label={t('shortcut_clear')}
                        disabled={!editForm.shortcut}
                        onClick={() => {
                          setIsRecordingAppShortcut(false);
                          setEditForm(previous => ({ ...previous, shortcut: '' }));
                        }}
                      />
                    </div>
                    {isRecordingAppShortcut && (
                      <p role="status" className="text-[11px] text-amber-300/80 leading-snug">{t('shortcut_recording_hint')}</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Main form panel */}
            <div data-app-form-panel="true" className="w-full sm:w-[480px] max-w-[100vw] h-full bg-surface-3/95 backdrop-blur-2xl border-l border-cyan-500/20 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Tooltip label={advancedOptionsOpen ? t('app_advanced_hide') : t('app_advanced_show')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => setAdvancedOptionsOpen(prev => !prev)}
                      className={`p-1.5 rounded-lg border transition-all shrink-0 max-sm:hidden focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 ${
                        advancedOptionsOpen
                          ? 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10'
                          : 'border-white/10 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/10'
                      }`}
                    >
                      {advancedOptionsOpen
                        ? <SlidersHorizontal className="w-4 h-4" />
                        : <ChevronLeft className="w-4 h-4" />}
                    </button>
                  </Tooltip>
                  <div className="min-w-0 flex-1">
                    <h2 id="app-drawer-title" className="text-sm font-cyber font-bold text-white tracking-widest leading-snug truncate">
                      {isAddingApp ? t('app_add_title') : t('app_edit_title')}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {isAddingApp ? t('app_add_subtitle') : t('app_edit_subtitle')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Tooltip label={t('confirm_reset_btn_cancel')} placement="bottom">
                    <button
                      type="button"
                      onClick={() => { setEditingApp(null); setIsAddingApp(false); setIsResolvingIcon(false); setBrowseDropdownOpen(false); }}
                      aria-label={t('confirm_reset_btn_cancel')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 shrink-0 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </Tooltip>
                </div>
              </div>

              <div ref={modalScrollContainerRef} className="p-5 overflow-y-auto overflow-x-hidden custom-scrollbar flex-1 space-y-5">
                {/* Informative / friendly card describing supported shortcut types */}
                {isAddingApp && !openedViaDrop && (
                  <div className="bg-gradient-to-br from-white/[0.04] to-cyan-950/20 border border-cyan-500/25 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.25)] min-w-0">
                    <button
                      type="button"
                      onClick={() => setIsAddGuideExpanded(prev => !prev)}
                      onKeyDown={event => { if (event.key === 'Enter') event.stopPropagation(); }}
                      aria-expanded={isAddGuideExpanded}
                      aria-controls="app-add-guide-content"
                      className="flex w-full items-center gap-2 rounded-xl p-3.5 text-left text-cyan-300 transition-colors hover:bg-cyan-500/5 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
                    >
                      <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-xs font-cyber font-bold tracking-wide leading-tight">
                        {t('app_add_guide_title')}
                      </span>
                      <ChevronDown aria-hidden="true" className={`size-4 shrink-0 transition-transform duration-200 ${isAddGuideExpanded ? 'rotate-180' : 'text-slate-400'}`} />
                    </button>

                    <motion.div
                      id="app-add-guide-content"
                      initial={false}
                      animate={{ height: isAddGuideExpanded ? 'auto' : 0, opacity: isAddGuideExpanded ? 1 : 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      aria-hidden={!isAddGuideExpanded}
                      className="overflow-hidden"
                    >
                      <div className="px-3.5 pb-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2.5">
                          {/* Apps & Scripts */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <Package className="w-3.5 h-3.5 text-violet-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_apps_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_apps_desc')}
                              </div>
                            </div>
                          </div>

                          {/* System Folders */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <Folder className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_folders_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_folders_desc')}
                              </div>
                            </div>
                          </div>

                          {/* Web Links / URLs */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <Globe className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_urls_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_urls_desc')}
                              </div>
                            </div>
                          </div>

                          {/* Files & Documents */}
                          <div className="flex items-start gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                            <FileText className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-slate-200 leading-tight">
                                {t('app_add_guide_type_docs_title')}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                                {t('app_add_guide_type_docs_desc')}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-400/90 italic flex items-center gap-1.5 border-t border-white/5 pt-2">
                          <Sparkles className="w-2.5 h-2.5 text-cyan-400/70 shrink-0" />
                          <span>{t('app_add_guide_tip')}</span>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
                {isAddingApp && !openedViaDrop && <StoreImporterCard t={t} onOpen={openStoreImporter} />}

                <div className="space-y-4 min-w-0">
                  {/* Name field */}
                  <div>
                    <label className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_name')}</label>
                    <input
                      type="text"
                      className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus:border-blue-500/50 transition-colors"
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                      onContextMenu={handleInputContextMenu}
                      placeholder={t('app_name_placeholder')}
                    />
                  </div>

                  {/* Shortcut path field */}
                  <div>
                    <label htmlFor="shortcut-target" className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_path')}</label>
                    <div className="flex gap-2 min-w-0">
                      {hasPackagedAppTarget && !isEditingAppTarget ? (
                        <Tooltip label={<span className="block max-w-[min(24rem,80vw)] whitespace-normal break-all font-mono">{editForm.path.trim()}</span>} placement="top">
                          <button
                            id="shortcut-target"
                            type="button"
                            aria-label={`${t('app_target_store')}. ${t('app_target_edit')}`}
                            onClick={() => setIsEditingAppTarget(true)}
                            onKeyDown={event => { if (event.key === 'Enter') event.stopPropagation(); }}
                            className="group flex flex-1 min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-left text-xs font-medium leading-snug text-slate-100 transition-colors hover:border-cyan-500/35 focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                          >
                            <PackagePlus className="size-4 shrink-0 text-cyan-300" aria-hidden="true" />
                            <span className="min-w-0 flex-1">{t('app_target_store')}</span>
                            <Pencil className="size-3 shrink-0 text-slate-400 group-hover:text-cyan-300" aria-hidden="true" />
                          </button>
                        </Tooltip>
                      ) : (
                        <input
                          id="shortcut-target"
                          type="text"
                          autoFocus={hasPackagedAppTarget}
                          className="flex-1 min-w-0 bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus:border-blue-500/50 transition-colors font-mono"
                          value={editForm.path}
                          onFocus={() => setIsEditingAppTarget(true)}
                          onBlur={() => setIsEditingAppTarget(false)}
                          onChange={(e) => setEditForm(prev => ({ ...prev, path: e.target.value }))}
                          onContextMenu={handleInputContextMenu}
                          placeholder={t('app_path_placeholder')}
                        />
                      )}
                      <div
                        className="relative shrink-0"
                        ref={browseDropdownRef}
                        onMouseEnter={handleBrowseContainerMouseEnter}
                        onMouseLeave={handleBrowseContainerMouseLeave}
                      >
                        <div
                          className={`inline-flex items-stretch rounded-lg border transition-all text-xs font-cyber shrink-0 overflow-hidden ${
                            browseDropdownOpen
                              ? 'border-cyan-500/50 bg-cyan-500/10 shadow-[0_0_15px_rgba(34,211,238,0.25)]'
                              : 'border-white/10 hover:border-cyan-500/30 bg-white/5'
                          }`}
                        >
                          {/* Main Browse Action Button (default/last used mode) */}
                          <Tooltip label={browseDropdownOpen ? null : (lastBrowseMode === 'folder' ? t('browse_folder_desc') : t('browse_file_desc'))} placement="top">
                            <button
                              type="button"
                              onClick={handleMainBrowseClick}
                              disabled={isResolvingIcon}
                              className="flex items-center justify-center gap-1.5 px-3 py-2 text-slate-300 hover:text-cyan-300 hover:bg-cyan-500/15 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-wait active:scale-[0.98]"
                            >
                              {lastBrowseMode === 'folder' ? (
                                <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                              ) : (
                                <FolderSearch className="w-4 h-4 text-cyan-400 shrink-0" />
                              )}
                              <span>{t('btn_browse')}</span>
                            </button>
                          </Tooltip>

                          {/* Internal Divider */}
                          <div className="w-[1px] bg-white/10 my-1.5 self-stretch shrink-0" />

                          {/* Chevron trigger (Hover/Click to open dropdown) */}
                          <Tooltip label={browseDropdownOpen ? null : t('tooltip_browse_options')} placement="top">
                            <button
                              ref={browseMenuTriggerRef}
                              type="button"
                              aria-label={t('tooltip_browse_options')}
                              aria-haspopup="menu"
                              aria-expanded={browseDropdownOpen}
                              aria-controls="browse-mode-menu"
                              onKeyDown={handleBrowseTriggerKeyDown}
                              onClick={(event) => {
                                if (browseHoverTimeoutRef.current) clearTimeout(browseHoverTimeoutRef.current);
                                if (browseDropdownOpen && isBrowsePinnedRef.current) {
                                  isBrowsePinnedRef.current = false;
                                  setBrowseDropdownOpen(false);
                                } else {
                                  isBrowsePinnedRef.current = true;
                                  setBrowseDropdownOpen(true);
                                  if (event.detail === 0) window.requestAnimationFrame(() => focusBrowseMenuItem('first'));
                                }
                              }}
                              onMouseEnter={() => {
                                if (browseHoverTimeoutRef.current) clearTimeout(browseHoverTimeoutRef.current);
                                setBrowseDropdownOpen(true);
                              }}
                              disabled={isResolvingIcon}
                              className={`flex items-center justify-center px-2 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/15 cursor-pointer transition-colors disabled:opacity-50 active:scale-95 ${
                                browseDropdownOpen ? 'bg-cyan-500/20 text-cyan-300' : ''
                              }`}
                            >
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${browseDropdownOpen ? 'rotate-180 text-cyan-300' : ''}`} />
                            </button>
                          </Tooltip>
                        </div>

                        <AnimatePresence>
                          {browseDropdownOpen && (
                            <motion.div
                              ref={browseDropdownMenuRef}
                              initial={{ opacity: 0, scale: 0.95, y: -4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -4 }}
                              transition={{ duration: 0.12 }}
                              onMouseEnter={handleBrowseContainerMouseEnter}
                              id="browse-mode-menu"
                              role="menu"
                              aria-label={t('tooltip_browse_options')}
                              className="absolute right-0 top-full mt-1.5 z-[70] w-64 p-1.5 rounded-xl bg-menu backdrop-blur-xl border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)] flex flex-col gap-0.5 select-none before:content-[''] before:absolute before:-top-3 before:left-0 before:right-0 before:h-3"
                            >
                              <button
                                type="button"
                                onClick={() => selectBrowseMode('file')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors text-left group/item cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400/60 ${
                                  lastBrowseMode === 'file'
                                    ? 'bg-cyan-500/15 text-cyan-200'
                                    : 'text-slate-200 hover:text-cyan-300 hover:bg-cyan-500/10'
                                }`}
                                role="menuitem"
                              >
                                <div className="p-1 rounded-md bg-white/5 group-hover/item:bg-cyan-500/20 transition-colors shrink-0">
                                  <File className="w-3.5 h-3.5 text-cyan-400 group-hover/item:scale-110 transition-transform shrink-0" />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <span className="font-medium leading-snug">{t('browse_file')}</span>
                                  <span className="text-[11px] text-slate-400 leading-tight mt-0.5">{t('browse_file_desc')}</span>
                                </div>
                                {lastBrowseMode === 'file' && (
                                  <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => selectBrowseMode('folder')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors text-left group/item cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400/60 ${
                                  lastBrowseMode === 'folder'
                                    ? 'bg-amber-500/15 text-amber-200'
                                    : 'text-slate-200 hover:text-amber-300 hover:bg-amber-500/10'
                                }`}
                                role="menuitem"
                              >
                                <div className="p-1 rounded-md bg-white/5 group-hover/item:bg-amber-500/20 transition-colors shrink-0">
                                  <Folder className="w-3.5 h-3.5 text-amber-400 group-hover/item:scale-110 transition-transform shrink-0" />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <span className="font-medium leading-snug">{t('browse_folder')}</span>
                                  <span className="text-[11px] text-slate-400 leading-tight mt-0.5">{t('browse_folder_desc')}</span>
                                </div>
                                {lastBrowseMode === 'folder' && (
                                  <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {!isElectron && (
                          <>
                            <input
                              ref={webFileInputRef}
                              type="file"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setEditForm(prev => ({
                                    ...prev,
                                    path: `C:\\Local\\${file.name}`,
                                    name: prev.name || file.name,
                                  }));
                                }
                              }}
                            />
                            <input
                              ref={webFolderInputRef}
                              type="file"
                              webkitdirectory=""
                              directory=""
                              className="hidden"
                              onChange={(e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) {
                                  const folderName = files[0].webkitRelativePath?.split('/')[0] || files[0].name || 'Carpeta';
                                  setEditForm(prev => ({
                                    ...prev,
                                    path: `C:\\Local\\${folderName}`,
                                    name: prev.name || folderName,
                                  }));
                                }
                              }}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Icon path field — when resolving or an icon is present */}
                  {(editForm.iconPath || isResolvingIcon) && (
                  <div>
                    <label className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_icon')}</label>
                    <div className="flex gap-3 items-center min-w-0">
                      <div className="w-11 h-11 bg-black/40 border border-white/10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden shadow-inner group">
                         {isResolvingIcon ? (
                           <div className="w-5 h-5 border-2 border-cyan-500/25 border-t-cyan-400 rounded-full animate-spin" />
                         ) : (
                           <img src={editForm.iconPath} alt={t('icon_preview_alt')} className="cl-icon-shadow w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]" />
                         )}
                      </div>
                      <div className="flex-1 flex gap-2 min-w-0">
                        <input
                          type="text"
                          value={
                            isResolvingIcon
                              ? t('app_icon_resolving')
                              : editForm.iconPath.startsWith('data:image') || editForm.iconPath.startsWith('local-resource://')
                                ? t('app_icon_extracted')
                                : editForm.iconPath
                          }
                          readOnly={isResolvingIcon || editForm.iconPath.startsWith('data:image') || editForm.iconPath.startsWith('local-resource://')}
                          onChange={(e) => setEditForm({ ...editForm, iconPath: e.target.value })}
                          onContextMenu={handleInputContextMenu}
                          placeholder={t('app_icon_placeholder')}
                          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/20 focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 focus:border-blue-500/50 transition-colors truncate"
                        />
                        {isElectron ? (
                          <>
                            {editForm.path && (
                              <Tooltip label={t('app_edit_refresh_icon')} placement="top">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!editForm.path) return;
                                    setIsResolvingIcon(true);
                                    try {
                                      const res = await window.electronAPI!.refreshAppIcon(editForm.path);
                                      if (res && res.success && res.iconPath) {
                                        setEditForm(prev => ({ ...prev, iconPath: res.iconPath! }));
                                        setNotification({
                                          message: t('ctx_icon_refreshed'),
                                          type: 'success'
                                        });
                                      } else {
                                        setNotification({
                                          message: res?.error || (t('notif_icon_get_failed')),
                                          type: 'error'
                                        });
                                      }
                                    } catch (err) {
                                      console.error('[ICONS] Edit modal refresh icon error:', err);
                                    } finally {
                                      setIsResolvingIcon(false);
                                    }
                                  }}
                                  disabled={isResolvingIcon}
                                  className="flex items-center justify-center bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors border border-white/5 shrink-0 disabled:opacity-50 disabled:cursor-wait"
                                >
                                  <RefreshCw className={`w-4 h-4 ${isResolvingIcon ? 'animate-spin text-cyan-400' : 'text-slate-300'}`} />
                                </button>
                              </Tooltip>
                            )}
                            <Tooltip label={t('tooltip_browse_icon')} placement="top">
                              <button
                                onClick={async () => {
                                  const filePath = await window.electronAPI!.selectImage();
                                  if (!filePath) return;
                                  setIsResolvingIcon(true);
                                  try {
                                    const dataUrl = await window.electronAPI!.getImageData(filePath);
                                    if (dataUrl) setEditForm(prev => ({ ...prev, iconPath: dataUrl }));
                                  } finally {
                                    setIsResolvingIcon(false);
                                  }
                                }}
                                disabled={isResolvingIcon}
                                className="flex items-center justify-center gap-1.5 bg-white/5 hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-300 px-3.5 py-2 rounded-lg text-xs font-cyber font-medium tracking-wide cursor-pointer transition-all border border-white/10 hover:border-cyan-500/30 shrink-0 disabled:opacity-50 disabled:cursor-wait active:scale-95"
                              >
                                {isResolvingIcon
                                  ? <div className="w-4 h-4 border-2 border-white/20 border-t-cyan-400 rounded-full animate-spin" />
                                  : <FolderSearch className="w-4 h-4 text-cyan-400 shrink-0" />}
                                <span>{t('btn_browse')}</span>
                              </button>
                            </Tooltip>
                          </>
                        ) : (
                          <Tooltip label={t('tooltip_browse_icon')} placement="top">
                            <label className="flex items-center justify-center gap-1.5 bg-white/5 hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-300 px-3.5 py-2 rounded-lg text-xs font-cyber font-medium tracking-wide cursor-pointer transition-all border border-white/10 hover:border-cyan-500/30 shrink-0 active:scale-95">
                              <FolderSearch className="w-4 h-4 text-cyan-400 shrink-0" />
                              <span>{t('btn_browse')}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const objectUrl = URL.createObjectURL(file);
                                    setEditForm(prev => ({ ...prev, iconPath: objectUrl }));
                                  }
                                }}
                              />
                            </label>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Category Field */}
                  <div>
                    <label className="text-xs font-bold text-slate-400 tracking-wider mb-2 block min-w-[max-content]">{t('app_field_category')}</label>
                    <CustomSelect
                      value={resolveCategoryStorageValue(editForm.category, categories, language)}
                      onChange={(val) => setEditForm(prev => ({ ...prev, category: val }))}
                      ariaLabel={t('app_field_category')}
                      triggerClassName="bg-black/30 rounded-lg px-4 py-2 text-sm text-white"
                      options={editableCategoryOptions}
                    />
                  </div>
                </div>

              </div>

              <div className="px-5 py-4 border-t border-cyan-500/20 flex justify-end gap-3 bg-black/20">
                <button
                  type="button"
                  onClick={() => { setEditingApp(null); setIsAddingApp(false); setOpenedViaDrop(false); setIsResolvingIcon(false); setBrowseDropdownOpen(false); }}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/30 transition-all cursor-pointer inline-flex items-center gap-2 active:scale-95"
                >
                  <span>{t('app_cancel')}</span>
                  <EscKeyBadge label={t('key_escape')} />
                </button>
                <button
                  type="button"
                  onClick={submitAppForm}
                  disabled={!canSubmitAppForm}
                  className="px-4 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-xl font-cyber font-bold text-sm shadow-[0_0_15px_rgba(34,211,238,0.2)] transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:shadow-none disabled:hover:bg-cyan-500/20 disabled:active:scale-100"
                >
                  <span>{isAddingApp ? t('app_add_submit') : t('app_edit_submit')}</span>
                  <EnterKeyBadge label={t('key_enter')} variant="primary" />
                </button>
              </div>
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export const AppDrawer = memo(AppDrawerComponent);
