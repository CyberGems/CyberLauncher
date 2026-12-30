import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { translations } from '../shared/i18n/catalogs';
import { formatDiagnosticReport, type AppVersions } from '../shared/diagnostics';
import { LANGUAGES, type LanguageCode } from '../shared/i18n/languages';
import { nativeTrayLabels, trayMenuLabels } from '../shared/i18n/native';

type HelpKey =
  | 'shortcuts' | 'docs' | 'faq' | 'changelog' | 'report' | 'copy'
  | 'star' | 'website' | 'donate' | 'pin' | 'updates' | 'about';

const EXPECTED: Record<LanguageCode, Record<HelpKey, string>> = {
  en: {
    shortcuts: 'Keyboard shortcuts',
    docs: 'Online documentation',
    faq: 'FAQ',
    changelog: 'Changelog',
    report: 'Report an issue',
    copy: 'Copy diagnostic info',
    star: 'Star on GitHub',
    website: 'Official website',
    donate: 'Donate',
    pin: 'Keep visible in tray...',
    updates: 'Check for updates...',
    about: 'About CyberLauncher...',
  },
  es: {
    shortcuts: 'Atajos de teclado',
    docs: 'Documentación online',
    faq: 'Preguntas frecuentes',
    changelog: 'Registro de cambios',
    report: 'Reportar un problema',
    copy: 'Copiar info de diagnóstico',
    star: 'Dar una estrella en GitHub',
    website: 'Sitio web oficial',
    donate: 'Donar',
    pin: 'Mantener visible en la bandeja...',
    updates: 'Buscar actualizaciones...',
    about: 'Acerca de CyberLauncher...',
  },
  de: {
    shortcuts: 'Tastenkürzel',
    docs: 'Online-Dokumentation',
    faq: 'FAQ',
    changelog: 'Änderungsprotokoll',
    report: 'Ein Problem melden',
    copy: 'Diagnoseinformationen kopieren',
    star: 'Mit einem Stern auf GitHub markieren',
    website: 'Offizielle Website',
    donate: 'Spenden',
    pin: 'Im Infobereich sichtbar halten...',
    updates: 'Nach Updates suchen...',
    about: 'Über CyberLauncher...',
  },
  fr: {
    shortcuts: 'Raccourcis clavier',
    docs: 'Documentation en ligne',
    faq: 'FAQ',
    changelog: 'Journal des modifications',
    report: 'Signaler un problème',
    copy: 'Copier les informations de diagnostic',
    star: 'Mettre une étoile sur GitHub',
    website: 'Site officiel',
    donate: 'Faire un don',
    pin: 'Rester visible dans la zone de notification...',
    updates: 'Rechercher des mises à jour...',
    about: 'À propos de CyberLauncher...',
  },
  it: {
    shortcuts: 'Scorciatoie da tastiera',
    docs: 'Documentazione online',
    faq: 'FAQ',
    changelog: 'Registro modifiche',
    report: 'Segnala un problema',
    copy: 'Copia informazioni diagnostiche',
    star: 'Metti una stella su GitHub',
    website: 'Sito ufficiale',
    donate: 'Dona',
    pin: "Mantieni visibile nell'area di notifica...",
    updates: 'Controlla aggiornamenti...',
    about: 'Informazioni su CyberLauncher...',
  },
  pt: {
    shortcuts: 'Atalhos de teclado',
    docs: 'Documentação online',
    faq: 'Perguntas frequentes',
    changelog: 'Registro de alterações',
    report: 'Relatar um problema',
    copy: 'Copiar informações de diagnóstico',
    star: 'Dar uma estrela no GitHub',
    website: 'Site oficial',
    donate: 'Doar',
    pin: 'Manter visível na bandeja do sistema...',
    updates: 'Verificar atualizações...',
    about: 'Sobre o CyberLauncher...',
  },
};

// The table above is explicit per language so a wording change in one locale
// fails this guard instead of silently drifting from SUITE-TRAY-HELP.md.

const HELP_KEYS: Record<HelpKey, string> = {
  shortcuts: 'more_menu_shortcuts',
  docs: 'more_menu_docs',
  faq: 'more_menu_faq',
  changelog: 'more_menu_changelog',
  report: 'more_menu_report_issue',
  copy: 'about_copy_diagnostics',
  star: 'github_star_idle',
  website: 'more_menu_website',
  donate: 'more_menu_donate',
  pin: 'more_menu_pin_tray',
  updates: 'more_menu_updates',
  about: 'more_menu_about',
};

const TRAY_KEYS: Record<HelpKey, string> = {
  shortcuts: 'native_menu_keyboardShortcuts',
  docs: 'native_menu_docs',
  faq: 'native_menu_faq',
  changelog: 'native_menu_changelog',
  report: 'native_menu_reportIssue',
  copy: 'native_menu_copyDiagnostics',
  star: 'native_menu_star',
  website: 'native_menu_website',
  donate: 'native_menu_donate',
  pin: 'native_menu_pin',
  updates: 'native_menu_updates',
  about: 'native_menu_about',
};

test('Help labels match the suite standard in all six shipped languages', () => {
  for (const { code } of LANGUAGES) {
    for (const [key, expected] of Object.entries(EXPECTED[code]) as Array<[HelpKey, string]>) {
      assert.equal(translations[code][HELP_KEYS[key] as keyof typeof translations.en], expected,
        `${code}: More Help label ${HELP_KEYS[key]}`);
      assert.equal(translations[code][TRAY_KEYS[key] as keyof typeof translations.en], expected,
        `${code}: tray Help label ${TRAY_KEYS[key]}`);
    }
    assert.equal(translations[code].about_copy_diagnostics, EXPECTED[code].copy,
      `${code}: About must use the canonical Copy diagnostic info label`);
    assert.equal(translations[code].native_menu_copyDiagnostics, EXPECTED[code].copy,
      `${code}: tray snapshot copy label`);
    assert.equal(translations[code].more_menu_docs, EXPECTED[code].docs);
    assert.equal(translations[code].about_docs_tooltip, EXPECTED[code].docs);
    const legacy = nativeTrayLabels(code);
    assert.equal(legacy.faq, EXPECTED[code].faq);
    assert.equal(legacy.changelog, EXPECTED[code].changelog);
    assert.equal(legacy.homepage, EXPECTED[code].website);
    assert.equal(legacy.pinTrayIcon, EXPECTED[code].pin);
    assert.equal(legacy.about, EXPECTED[code].about);
    assert.equal(legacy.checkUpdates, EXPECTED[code].updates);
    assert.equal(legacy.docs, EXPECTED[code].docs);
    assert.equal(legacy.reportIssue, EXPECTED[code].report);
    assert.equal(legacy.copyDiagnostics, EXPECTED[code].copy);
    const snapshot = trayMenuLabels(code);
    for (const [key, catalogKey] of Object.entries(TRAY_KEYS)) {
      assert.equal(snapshot[catalogKey], EXPECTED[code][key as HelpKey], `${code}: snapshot ${catalogKey}`);
    }
  }
});

test('in-app More menu Help follows the fixed order, separators and destinations', () => {
  const sidebarSource = readFileSync('src/components/RightSidebar.tsx', 'utf8');
  const start = sidebarSource.indexOf('{isHelpSubmenuOpen && helpSubmenuPos && (');
  assert.ok(start >= 0, 'RightSidebar.tsx has no Help submenu portal');
  const end = sidebarSource.indexOf('</motion.div>', start);
  assert.ok(end > start, 'Help submenu portal is not closed');
  const help = sidebarSource.slice(start, end);

  const tokens = [...help.matchAll(/<button\b[\s\S]*?<\/button>|<div className="h-px bg-white\/10 my-1 mx-1\.5" \/>/g)];
  const kinds: string[] = [];
  const buttons: Array<{ source: string; key: string }> = [];
  for (const token of tokens) {
    if (token[0].startsWith('<button')) {
      kinds.push('row');
      const key = /\{t\('([^']+)'\)\}/.exec(token[0])?.[1];
      assert.ok(key, `Help row has no catalog label: ${token[0].slice(0, 120)}`);
      buttons.push({ source: token[0], key });
    } else {
      kinds.push('sep');
    }
  }
  assert.deepEqual(kinds, [
    'row', 'row', 'row', 'row', 'row', 'row',
    'sep',
    'row', 'row',
    'sep',
    'row',
    'sep',
    'row', 'row',
  ], 'More Help row/separator order');
  assert.deepEqual(buttons.map(({ key }) => key), [
    'more_menu_shortcuts', 'more_menu_docs', 'more_menu_faq', 'more_menu_changelog',
    'more_menu_report_issue', 'about_copy_diagnostics', 'github_star_idle',
    'more_menu_website', 'more_menu_pin_tray', 'more_menu_updates', 'more_menu_about',
  ]);
  const byKey = new Map(buttons.map(({ key, source }) => [key, source]));
  assert.ok(byKey.get('more_menu_shortcuts')!.includes('aria-keyshortcuts="Control+/"'));
  assert.ok(byKey.get('more_menu_shortcuts')!.includes('openShortcutsSheet(opener)'));
  assert.ok(byKey.get('more_menu_docs')!.includes('https://github.com/CyberGems/CyberLauncher/wiki'));
  assert.ok(byKey.get('more_menu_faq')!.includes('https://github.com/CyberGems/CyberLauncher/wiki/FAQ'));
  assert.ok(byKey.get('more_menu_changelog')!.includes('https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md'));
  assert.ok(byKey.get('more_menu_report_issue')!.includes('https://github.com/CyberGems/CyberLauncher/issues'));
  assert.ok(byKey.get('about_copy_diagnostics')!.includes('copyDiagnosticInfo()'));
  assert.ok(byKey.get('github_star_idle')!.includes('starRepository()'));
  assert.ok(byKey.get('more_menu_website')!.includes('https://cybergems.org'));
  assert.ok(byKey.get('more_menu_website')!.includes('<Gem '), 'website row must use the suite gem glyph');
  assert.ok(!byKey.get('more_menu_website')!.includes('<Globe '), 'website row must not use a globe');
  assert.ok(byKey.get('more_menu_pin_tray')!.includes('showTrayPinTip'));
  assert.ok(byKey.get('more_menu_updates')!.includes('setAboutAutoCheckSeq'));
  assert.ok(byKey.get('more_menu_about')!.includes('setIsAboutOpen(true)'));
  assert.ok(help.includes('w-[360px]'), 'More Help flyout must grow for the longest translation');
  assert.ok(!help.includes('truncate'), 'More Help rows must not trim labels');
});

test('custom tray Help follows the fixed order, separators and destinations', () => {
  const traySource = readFileSync('public/tray/tray-menu.js', 'utf8');
  const match = /function renderHelpFlyout\(\) \{([\s\S]*?)\n\}/.exec(traySource);
  assert.ok(match, 'public/tray/tray-menu.js has no renderHelpFlyout()');
  const body = match[1];
  const entries: Array<{ kind: string; action?: string; icon?: string; label?: string }> = [];
  for (const token of body.matchAll(/makeItem\(\{([\s\S]*?)\}\)|makeSeparator\(\)/g)) {
    if (!token[1]) {
      entries.push({ kind: 'sep' });
      continue;
    }
    entries.push({
      kind: 'row',
      action: /action:\s*'([^']+)'/.exec(token[1])?.[1],
      icon: /icon:\s*'([^']+)'/.exec(token[1])?.[1],
      label: /label:\s*t\('([^']+)'\)/.exec(token[1])?.[1],
    });
  }
  assert.deepEqual(entries.map(({ kind }) => kind), [
    'row', 'row', 'row', 'row', 'row', 'row',
    'sep',
    'row', 'row', 'row',
    'sep',
    'row',
    'sep',
    'row', 'row',
  ], 'tray Help row/separator order');
  const rows = entries.filter(({ kind }) => kind === 'row');
  assert.deepEqual(rows.map(({ action, icon, label }) => ({ action, icon, label })), [
    { action: 'open-shortcuts', icon: 'keyboard', label: 'native_menu_keyboardShortcuts' },
    { action: 'help-docs', icon: 'book', label: 'native_menu_docs' },
    { action: 'help-faq', icon: 'faq', label: 'native_menu_faq' },
    { action: 'help-changelog', icon: 'tag', label: 'native_menu_changelog' },
    { action: 'help-report-issue', icon: 'bug', label: 'native_menu_reportIssue' },
    { action: 'help-copy-diagnostics', icon: 'clipboard', label: 'native_menu_copyDiagnostics' },
    { action: 'help-star', icon: 'star', label: 'native_menu_star' },
    { action: 'help-website', icon: 'diamond', label: 'native_menu_website' },
    { action: 'help-donate', icon: 'heart', label: 'native_menu_donate' },
    { action: 'help-pin', icon: 'pin', label: 'native_menu_pin' },
    { action: 'check-updates', icon: 'update', label: 'native_menu_updates' },
    { action: 'about-modal', icon: 'about', label: 'native_menu_about' },
  ]);
  assert.ok(traySource.includes('diamond: \'<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/>'));
  assert.ok(!body.includes("icon: 'globe'"), 'tray website row must not use a globe');

  const mainSource = readFileSync('electron/main.ts', 'utf8');
  for (const fragment of [
    "action === 'open-shortcuts'",
    "action === 'help-docs'",
    "https://github.com/CyberGems/CyberLauncher/wiki",
    "action === 'help-faq'",
    "https://github.com/CyberGems/CyberLauncher/wiki/FAQ",
    "action === 'help-changelog'",
    "https://github.com/CyberGems/CyberLauncher/blob/main/CHANGELOG.md",
    "action === 'help-report-issue'",
    "https://github.com/CyberGems/CyberLauncher/issues",
    "action === 'help-copy-diagnostics'",
    "copyDiagnosticReport()",
    "action === 'help-website'",
    "shell.openExternal('https://cybergems.org')",
  ]) {
    assert.ok(mainSource.includes(fragment), `electron/main.ts lost ${fragment}`);
  }
  assert.ok(!mainSource.includes("help-changelog':\n    void shell.openExternal('https://github.com/CyberGems/CyberLauncher/releases')"),
    'tray changelog must point at CHANGELOG.md, not releases');
});

test('tray Help flyout grows and labels wrap without trimming', () => {
  const css = readFileSync('public/tray/tray-menu.css', 'utf8');
  assert.match(css, /\.flyout-slot\s*\{[^}]*width:\s*360px/s);
  assert.match(css, /\.flyout\s*\{[^}]*width:\s*360px/s);
  const labelRule = /\.item-label\s*\{[^}]*\}/s.exec(css)?.[0] ?? '';
  assert.match(labelRule, /white-space:\s*normal/);
  assert.match(labelRule, /overflow:\s*visible/);
  assert.match(labelRule, /overflow-wrap:\s*anywhere/);
  assert.match(labelRule, /text-overflow:\s*clip/);
  assert.ok(!/text-overflow:\s*ellipsis/.test(css), 'tray menu labels must never truncate');
  assert.match(css, /\.flyout\.is-open,\s*\.stage\[data-flyout-side="right"\] \.flyout\.is-open\s*\{[^}]*transform:\s*translateX\(0\) scale\(1\)/s,
    'an open flyout on the right must finish at its full width, not the closed offset transform');
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes('const TRAY_MENU_FLYOUT_WIDTH = 360;'));
  const appCss = readFileSync('src/index.css', 'utf8');
  assert.match(appCss, /\.help-submenu-item > span:not\(\.tooltip-shortcut\)\s*\{[^}]*white-space:\s*nowrap/s);
});

test('diagnostic copy is shared by About and both Help surfaces', () => {
  const versions: AppVersions = {
    app: '1.2.3',
    electron: '42.0.0',
    chrome: '136.0.0',
    node: '22.0.0',
    platform: 'win32',
    arch: 'x64',
    osRelease: '10.0.19045',
    osType: 'Windows_NT',
    isPortable: false,
  };
  assert.equal(formatDiagnosticReport(versions, 'es'), [
    'CyberLauncher 1.2.3',
    'Portable: No',
    'Electron: 42.0.0',
    'Chrome: 136.0.0',
    'Node: 22.0.0',
    'OS: Windows 10.0.19045 (x64)',
    'Locale: es',
  ].join('\n'));
  assert.ok(formatDiagnosticReport({ ...versions, isPortable: true }, 'en').startsWith('CyberLauncher 1.2.3 (Portable)'));
  const aboutSource = readFileSync('src/AboutModal.tsx', 'utf8');
  assert.ok(aboutSource.includes("from '../shared/diagnostics'"));
  assert.ok(aboutSource.includes('copyDiagnostics(language)'));
  assert.ok(aboutSource.includes("t('about_copy_diagnostics')"));
  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(appSource.includes('window.electronAPI?.copyDiagnostics?.(language)'));
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes("from '../shared/diagnostics'"));
  assert.ok(mainSource.includes('formatDiagnosticReport(getAppVersions(), language)'));
  const updaterSource = readFileSync('electron/updater.ts', 'utf8');
  assert.ok(updaterSource.includes("ipcMain.handle('app:copy-diagnostics'"));
  assert.ok(updaterSource.includes('formatDiagnosticReport(getAppVersions(), resolved)'));
});
