import type { TranslationKey } from './locales';

/**
 * Single source for the in-app keyboard shortcuts sheet. Every entry points to
 * a label under `shortcuts_sheet_item_*` in the six shipped catalogs, and the
 * chords match the handlers in src/App.tsx, src/CyberTerminal.tsx and
 * src/components/TextFieldContextMenu.tsx (pinned by tests/keyboard-inventory.test.ts).
 */
export interface ShortcutSheetEntry {
  id: string;
  labelKey: TranslationKey;
  /** One or more equivalent chords for the action, rendered as key chips. */
  chords: string[];
}

export interface ShortcutSheetGroup {
  id: string;
  labelKey: TranslationKey;
  entries: ShortcutSheetEntry[];
}

export const SHORTCUT_SHEET_GROUPS: ShortcutSheetGroup[] = [
  {
    id: 'basics',
    labelKey: 'shortcuts_sheet_group_basics',
    entries: [
      { id: 'open', labelKey: 'shortcuts_sheet_item_open', chords: ['Ctrl+/'] },
      { id: 'command-palette', labelKey: 'shortcuts_sheet_item_command_palette', chords: ['Ctrl+K'] },
      { id: 'focus-search', labelKey: 'shortcuts_sheet_item_focus_search', chords: ['Ctrl+F'] },
      { id: 'settings', labelKey: 'shortcuts_sheet_item_settings', chords: ['Ctrl+,'] },
      { id: 'more-menu', labelKey: 'shortcuts_sheet_item_more_menu', chords: ['Alt+M'] },
      { id: 'about', labelKey: 'shortcuts_sheet_item_about', chords: ['F1'] },
      { id: 'close-layer', labelKey: 'shortcuts_sheet_item_close_layer', chords: ['Esc'] },
      { id: 'confirm', labelKey: 'shortcuts_sheet_item_confirm', chords: ['Enter'] },
    ],
  },
  {
    id: 'search',
    labelKey: 'shortcuts_sheet_group_search',
    entries: [
      { id: 'navigate-results', labelKey: 'shortcuts_sheet_item_navigate_results', chords: ['↑', '↓'] },
      { id: 'move-columns', labelKey: 'shortcuts_sheet_item_move_columns', chords: ['←', '→'] },
      { id: 'first-last', labelKey: 'shortcuts_sheet_item_first_last', chords: ['Home', 'End'] },
      { id: 'page-results', labelKey: 'shortcuts_sheet_item_page_results', chords: ['PageUp', 'PageDown'] },
      { id: 'launch-result', labelKey: 'shortcuts_sheet_item_launch_result', chords: ['Enter'] },
      { id: 'result-menu', labelKey: 'shortcuts_sheet_item_result_menu', chords: ['Shift+F10', 'Menu'] },
      { id: 'switch-scope', labelKey: 'shortcuts_sheet_item_switch_scope', chords: ['Tab'] },
      { id: 'cycle-filter', labelKey: 'shortcuts_sheet_item_cycle_filter', chords: ['Ctrl+←', 'Ctrl+→'] },
      { id: 'clear-search', labelKey: 'shortcuts_sheet_item_clear_search', chords: ['Esc'] },
    ],
  },
  {
    id: 'view',
    labelKey: 'shortcuts_sheet_group_view',
    entries: [
      { id: 'new-shortcut', labelKey: 'shortcuts_sheet_item_new_shortcut', chords: ['Ctrl+N', 'Alt++'] },
      { id: 'new-category', labelKey: 'shortcuts_sheet_item_new_category', chords: ['Ctrl+Shift+N'] },
      { id: 'grid-view', labelKey: 'shortcuts_sheet_item_grid_view', chords: ['Ctrl+G', 'Ctrl+1'] },
      { id: 'list-view', labelKey: 'shortcuts_sheet_item_list_view', chords: ['Ctrl+L', 'Ctrl+2'] },
      { id: 'icon-only-view', labelKey: 'shortcuts_sheet_toggle_icons', chords: ['Ctrl+I'] },
      { id: 'left-sidebar', labelKey: 'shortcuts_sheet_item_left_sidebar', chords: ['Alt+B'] },
      { id: 'right-sidebar', labelKey: 'shortcuts_sheet_item_right_sidebar', chords: ['Ctrl+B'] },
      { id: 'always-on-top', labelKey: 'shortcuts_sheet_item_always_on_top', chords: ['Alt+P'] },
      { id: 'category-jump', labelKey: 'shortcuts_sheet_item_category_jump', chords: ['Alt+1…9', 'Alt+0'] },
    ],
  },
  {
    id: 'tools',
    labelKey: 'shortcuts_sheet_group_tools',
    entries: [
      { id: 'terminal', labelKey: 'shortcuts_sheet_item_terminal', chords: ['Ctrl+J'] },
      { id: 'system-hud', labelKey: 'shortcuts_sheet_item_system_hud', chords: ['Ctrl+H'] },
      { id: 'storage-hud', labelKey: 'shortcuts_sheet_item_storage_hud', chords: ['Ctrl+D'] },
      { id: 'clock-hud', labelKey: 'shortcuts_sheet_item_clock_hud', chords: ['Ctrl+T'] },
      { id: 'update-panel', labelKey: 'shortcuts_sheet_item_update_panel', chords: ['Ctrl+U'] },
    ],
  },
  {
    id: 'terminal',
    labelKey: 'shortcuts_sheet_group_terminal',
    entries: [
      { id: 'terminal-close', labelKey: 'shortcuts_sheet_item_terminal_close', chords: ['Alt+Q'] },
      { id: 'terminal-shell', labelKey: 'shortcuts_sheet_item_terminal_shell', chords: ['Alt+1', 'Alt+2'] },
      { id: 'terminal-interrupt', labelKey: 'shortcuts_sheet_item_terminal_interrupt', chords: ['Alt+I'] },
      { id: 'terminal-copy', labelKey: 'shortcuts_sheet_item_terminal_copy', chords: ['Alt+C', 'Ctrl+Shift+C'] },
      { id: 'terminal-paste', labelKey: 'shortcuts_sheet_item_terminal_paste', chords: ['Alt+V', 'Ctrl+Shift+V'] },
      { id: 'terminal-open-folder', labelKey: 'shortcuts_sheet_item_terminal_open_folder', chords: ['Alt+O'] },
      { id: 'terminal-external', labelKey: 'shortcuts_sheet_item_terminal_external', chords: ['Alt+E'] },
      { id: 'terminal-clear', labelKey: 'shortcuts_sheet_item_terminal_clear', chords: ['Alt+L'] },
      { id: 'terminal-restart', labelKey: 'shortcuts_sheet_item_terminal_restart', chords: ['Alt+R'] },
      { id: 'terminal-send', labelKey: 'shortcuts_sheet_item_terminal_send', chords: ['Enter'] },
      { id: 'terminal-escape', labelKey: 'shortcuts_sheet_item_terminal_escape', chords: ['Esc'] },
    ],
  },
];
