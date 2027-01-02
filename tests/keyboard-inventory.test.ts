import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SHORTCUT_SHEET_GROUPS } from '../src/keyboardShortcuts';

// Static layer of the Keyboard Everywhere pilot (see ../../SUITE-KEYBOARD.md).
//
// This file is an inventory and drift guard, not behavioral evidence: it
// proves that the documented local shortcuts still exist in the dispatch
// sites and that no new two-modifier local chord sneaks in. Behavior (focus
// trap, restore, Escape stack, scope guards) is exercised against the real
// Electron app in tests/e2e/keyboard.e2e.mjs. Anything neither layer covers
// must be reported as NOT TESTED, never as passing.
//
// Suite scope rule (root AGENTS.md): local shortcuts use one modifier;
// two modifiers are reserved for system-wide hotkeys. The only local
// exemption is a chord Windows or a platform convention fixes for that exact
// action. Each exemption below names the convention that fixes it.

const appSource = readFileSync('src/App.tsx', 'utf8');
const settingsSource = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
const drawerSource = readFileSync('src/components/AppDrawer.tsx', 'utf8');
const rightSidebarSource = readFileSync('src/components/RightSidebar.tsx', 'utf8');
const mainSource = readFileSync('electron/main.ts', 'utf8');

interface LocalShortcut {
  chord: string;
  scope: string;
  anchors: string[];
  note?: string;
}

// Anchors are exact code fragments from the dispatch sites as of the pilot.
// If a handler is refactored, update the anchor here in the same change;
// a missing anchor means the documented shortcut moved or disappeared.
const LOCAL_SHORTCUTS: LocalShortcut[] = [
  { chord: 'Ctrl+/', scope: 'keyboard shortcuts sheet toggle', anchors: ["e.key === '/'"] },
  { chord: 'Ctrl+J', scope: 'terminal toggle', anchors: ["e.code === 'KeyJ'"] },
  { chord: 'Alt+Q', scope: 'close terminal (context: terminal open, no modal)', anchors: ["e.code === 'KeyQ'"] },
  { chord: 'Ctrl+K', scope: 'command palette (global handler + search input copy)', anchors: ["(e.key === 'k' || e.key === 'K')"] },
  { chord: 'Ctrl+F', scope: 'focus main search and select', anchors: ["e.code === 'KeyF'"] },
  { chord: 'Ctrl+,', scope: 'settings toggle', anchors: ["e.key === ',' || key === ','"] },
  { chord: 'Ctrl+B', scope: 'right sidebar toggle', anchors: ['setRightSidebarCollapsed(prev => !prev)'] },
  { chord: 'Ctrl+H', scope: 'system HUD toggle', anchors: ['setIsSystemHUDOpen(prev => !prev)'] },
  { chord: 'Ctrl+D', scope: 'storage HUD toggle', anchors: ['setIsStorageHUDOpen(prev => !prev)'] },
  { chord: 'Ctrl+T', scope: 'clock HUD toggle', anchors: ['setIsClockHUDOpen(prev => !prev)'] },
  { chord: 'Ctrl+U', scope: 'open pending update (only while an update is pending)', anchors: ["key === 'u' && updateNotice.pending"] },
  { chord: 'Ctrl+N', scope: 'new app (guarded by no-modal-open in the global handler)', anchors: ["(e.key === 'n' || e.key === 'N')"] },
  {
    chord: 'Alt++',
    scope: 'new app alias (NumpadAdd, or Equal with Shift for the + glyph)',
    anchors: ["e.code === 'NumpadAdd'"],
    note: 'The Shift in the Equal branch exists to match the + glyph, not a second modifier chord.',
  },
  {
    chord: 'Ctrl+Shift+N',
    scope: 'new category (global handler + search input copy)',
    anchors: ["(e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && !isAnyModalOpen", "setNewCategoryForm({ name: '', color: '#38bdf8' })"],
    note: 'Exempt: the platform convention fixes Ctrl+Shift+N for new folder/category.',
  },
  { chord: 'Ctrl+G / Ctrl+1', scope: 'grid view', anchors: ["e.code === 'KeyG'", "e.code === 'Digit1'"] },
  { chord: 'Ctrl+L / Ctrl+2', scope: 'list view', anchors: ["e.code === 'KeyL'", "e.code === 'Digit2'"] },
  { chord: 'Ctrl+I', scope: 'icon-only view toggle', anchors: ["e.code === 'KeyI'", 'setIconOnly(prev => !prev)'] },
  { chord: 'Alt+M', scope: 'title-bar more menu', anchors: ["altKey === 'm'"] },
  { chord: 'Alt+P', scope: 'always on top toggle', anchors: ["altKey === 'p'"] },
  { chord: 'Alt+B', scope: 'left rail toggle', anchors: ["altKey === 'b'"] },
  { chord: 'Alt+0..9', scope: 'category speed dial (0 = uncategorized)', anchors: ["e.code.startsWith('Digit')", 'setActiveCategory(UNCATEGORIZED_ID)'] },
  { chord: 'F1', scope: 'about/help toggle', anchors: ["e.key === 'F1'"] },
  { chord: 'Escape', scope: 'layered close stack (topmost layer first, search focus last)', anchors: ["e.code === 'Escape'", 'setIsSettingsOpen(false)'] },
  { chord: 'Enter', scope: 'confirm active modal', anchors: ['handleConfirmPowerAction'] },
];

test('every documented local shortcut still exists at its dispatch site', () => {
  const missing: string[] = [];
  for (const shortcut of LOCAL_SHORTCUTS) {
    for (const anchor of shortcut.anchors) {
      if (!appSource.includes(anchor)) {
        missing.push(`${shortcut.chord} (${shortcut.scope}): missing anchor ${JSON.stringify(anchor)}`);
      }
    }
  }
  assert.deepEqual(missing, [], `shortcut inventory drift:\n${missing.join('\n')}`);
});

test('no local chord combines a second modifier beyond the justified exemptions', () => {
  // Same-line scan after stripping negated guards (!e.shiftKey and friends):
  // the handlers in this codebase write their chord conditions on one line,
  // and an exclusion is not a binding. Multi-line conditions evade this
  // scan, which is a known limitation of the static layer, not a proof.
  const exemptions: Array<{ file: string; snippet: string; reason: string }> = [
    {
      file: 'App.tsx',
      snippet: "(e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && !isAnyModalOpen",
      reason: 'Ctrl+Shift+N new category, fixed by the new-folder convention',
    },
    {
      file: 'App.tsx',
      snippet: "(e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.key === 'n'",
      reason: 'Ctrl+Shift+N search-input copy, same convention',
    },
    {
      file: 'CyberTerminal.tsx',
      snippet: "if (event.type !== 'keydown' || !event.ctrlKey || !event.shiftKey) return true;",
      reason: 'Ctrl+Shift+C and Ctrl+Shift+V copy/paste, fixed by the Windows console convention',
    },
    {
      file: 'CyberTerminal.tsx',
      snippet: "if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;",
      reason: 'terminal pass-through guard, not a binding',
    },
  ];
  const sourceFiles: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.tsx?$/.test(entry.name)) sourceFiles.push(full);
    }
  };
  walk('src');

  const violations: string[] = [];
  for (const file of sourceFiles) {
    const base = file.split(/[\\/]/).at(-1) ?? file;
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, index) => {
      const normalized = line.replace(/!(e|event)\.(shiftKey|ctrlKey|metaKey|altKey)/g, '');
      if (!/shiftKey/.test(normalized) || !/(ctrlKey|metaKey)/.test(normalized)) return;
      const exempt = exemptions.some((entry) => entry.file === base && line.includes(entry.snippet));
      if (!exempt) violations.push(`${file}:${index + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(
    violations,
    [],
    'two-modifier local chords are reserved for system-wide hotkeys (suite scope rule). ' +
      'If Windows fixes this exact chord for this exact action, add a justified exemption above; ' +
      `otherwise move the binding to a single modifier.\n${violations.join('\n')}`,
  );
});

test('two-modifier recording stays limited to the three global hotkey fields', () => {
  const recordingSources = appSource + '\n' + settingsSource + '\n' + drawerSource;
  const uses = recordingSources.match(/shortcutFromKeyEvent\(/g) ?? [];
  assert.equal(uses.length, 3, 'new shortcutFromKeyEvent call sites must be reviewed as global hotkeys');
  for (const assignment of [
    'setEditForm(prev => ({ ...prev, shortcut: result.shortcut }))',
    'setActivationShortcut(result.shortcut)',
    'setCyberBotShortcut(result.shortcut)',
  ]) {
    assert.ok(recordingSources.includes(assignment), `missing global hotkey recording target: ${assignment}`);
  }
});

test('global hotkeys register through the three sites and unregister on quit', () => {
  // Registration sites in electron/main.ts: the per-app shortcut list, the
  // main activation shortcut and the CyberBot shortcut. The chords are
  // user-configured, so this layer asserts the wiring, not any chord value.
  assert.equal(
    mainSource.split('globalShortcut.register(').length - 1,
    3,
    'expected exactly 3 globalShortcut.register sites (app list, main activation, CyberBot)',
  );
  assert.ok(mainSource.includes('globalShortcut.unregisterAll()'), 'quit path must release every global hotkey');
  assert.ok(mainSource.includes('function registerGlobalShortcut'), 'main activation registration is missing');
  assert.ok(mainSource.includes('function registerCyberBotGlobalShortcut'), 'CyberBot registration is missing');
  assert.ok(mainSource.includes('function registerAppShortcutsList'), 'per-app shortcut registration is missing');
});

test('dialogs route focus through the shared trap hook', () => {
  const trapUsers = ['src/App.tsx', 'src/AboutModal.tsx', 'src/components/OnboardingModal.tsx', 'src/components/AppConfirmModals.tsx', 'src/components/MissingShortcutModal.tsx', 'src/components/ShortcutsModal.tsx'];
  const missing = trapUsers.filter((file) => !readFileSync(file, 'utf8').includes('useDialogFocusTrap'));
  assert.deepEqual(missing, [], `shared focus trap no longer used by: ${missing.join(', ')}`);
});

test('the shortcuts sheet documents every verified local and contextual chord', () => {
  const documented = new Set(
    SHORTCUT_SHEET_GROUPS.flatMap((group) => group.entries.flatMap((entry) => entry.chords)),
  );
  const expected = new Set([
    'Ctrl+/', 'Ctrl+K', 'Ctrl+F', 'Ctrl+,', 'Alt+M', 'F1', 'Esc', 'Enter',
    '↑', '↓', '←', '→', 'Home', 'End', 'PageUp', 'PageDown', 'Shift+F10', 'Menu', 'Tab',
    'Ctrl+←', 'Ctrl+→',
    'Ctrl+N', 'Alt++', 'Ctrl+Shift+N', 'Ctrl+G', 'Ctrl+1', 'Ctrl+L', 'Ctrl+2', 'Ctrl+I',
    'Alt+B', 'Ctrl+B', 'Alt+P', 'Alt+1…9', 'Alt+0',
    'Ctrl+J', 'Ctrl+H', 'Ctrl+D', 'Ctrl+T', 'Ctrl+U',
    'Alt+Q', 'Alt+1', 'Alt+2', 'Alt+I', 'Alt+C', 'Ctrl+Shift+C',
    'Alt+V', 'Ctrl+Shift+V', 'Alt+O', 'Alt+E', 'Alt+L', 'Alt+R',
  ]);
  const missing = [...expected].filter((chord) => !documented.has(chord));
  const invented = [...documented].filter((chord) => !expected.has(chord));
  assert.deepEqual(missing, [], `shortcuts sheet is missing documented chords:\n${missing.join('\n')}`);
  assert.deepEqual(invented, [], `shortcuts sheet lists unverified chords:\n${invented.join('\n')}`);
  for (const group of SHORTCUT_SHEET_GROUPS) {
    assert.ok(group.entries.length > 0, `${group.id} must contain at least one entry`);
    for (const entry of group.entries) assert.ok(entry.chords.length > 0, `${entry.id} must list a chord`);
  }
});

test('Help menu and tray Help entries open the shortcuts sheet after restoring the window', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(rightSidebarSource.includes("t('more_menu_shortcuts')"), 'Help submenu item must use the localized label');
  assert.ok(rightSidebarSource.includes('aria-keyshortcuts="Control+/"'), 'Help submenu item must announce its shortcut');
  assert.ok(rightSidebarSource.includes('openShortcutsSheet(opener)'), 'Help submenu item must open the sheet');
  assert.ok(appSource.includes('restoreFocusRef={shortcutsOpenerRef}'), 'sheet must keep a persistent restore target');

  const mainSource = readFileSync('electron/main.ts', 'utf8');
  const trigger = mainSource.slice(
    mainSource.indexOf('function triggerOpenShortcuts'),
    mainSource.indexOf('function resolveOpenTaskbarSettingsExe'),
  );
  assert.ok(trigger.includes('showMainWindow()'), 'tray entry must restore/focus the main window first');
  assert.ok(trigger.includes("webContents.send('open-shortcuts')"), 'tray entry must signal the renderer');
  const trayHandler = mainSource.slice(mainSource.indexOf("ipcMain.on('tray-menu-action'"));
  assert.ok(trayHandler.includes("action === 'open-shortcuts'"), 'custom tray menu action must be handled');
  assert.ok(trayHandler.indexOf("action === 'open-shortcuts'") < trayHandler.indexOf('launch-recent'), 'action runs before the legacy launch branch');

  const traySource = readFileSync('public/tray/tray-menu.js', 'utf8');
  assert.ok(traySource.includes("action: 'open-shortcuts'"), 'custom tray Help flyout must include the item');
  assert.ok(traySource.includes("t('native_menu_keyboardShortcuts')"), 'tray item must use the catalog label');

  const preloadSource = readFileSync('electron/preload.ts', 'utf8');
  assert.ok(preloadSource.includes("ipcRenderer.on('open-shortcuts'"), 'preload must expose the open-shortcuts event');
});
