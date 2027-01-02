import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { EventEmitter } from 'node:events';
import ts from 'typescript';
import { LANGUAGES, resolveLanguage, languageInfo } from '../shared/i18n/languages';
import { translations } from '../shared/i18n/catalogs';
import { translate } from '../shared/i18n/translate';
import { nativeTrayLabels, trayMenuLabels, trayPinLabels, toastLabels, suiteDescriptions, desktopToastLocale } from '../shared/i18n/native';
import { cyberBotPhraseKeyForCount } from '../src/components/companion/cyberBotPhrases';
import { literalTranslationKeys } from '../scripts/lib/i18n-renderer.mjs';
import { nativeUiLiterals, htmlUiLiterals, generatedHtmlLiterals } from '../scripts/lib/i18n-native.mjs';

function loadNative(file: string, mocks: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const url = new URL('../electron/' + file, import.meta.url);
  const localRequire = createRequire(url);
  const source = fs.readFileSync(url, 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const module = { exports: {} as any };
  runInNewContext(code, { module, exports: module.exports, require: (id: string) => mocks[id] ?? localRequire(id), console: { log() {}, error() {} }, process: { platform: 'linux', arch: 'x64' }, setTimeout, clearTimeout, setInterval, clearInterval, Buffer, URL, ...globals });
  return module.exports;
}

for (const tag of ['en-US', 'es-CR', 'de-DE', 'fr-FR', 'it-IT', 'pt-BR']) {
  test(`native payloads for shipped locale ${tag} use complete registered catalogs`, () => {
    const language = resolveLanguage(undefined, tag);
    for (const labels of [nativeTrayLabels(language), trayMenuLabels(language), trayPinLabels(language), toastLabels(language), suiteDescriptions(language)]) {
      for (const label of Object.values(labels)) assert.ok(typeof label === 'string' && label.trim());
    }
    const envelope = desktopToastLocale(language);
    assert.equal(envelope.htmlLang, languageInfo(language).htmlLang);
    assert.equal(envelope.labels.dismiss, translations[language].native_dismiss_notice);
    assert.equal(trayMenuLabels(language).native_menu_hide, translations[language].native_menu_hide);
    assert.equal(translate(language, 'native_error_path_not_found', { path: '{detail}<a>&' }), translations[language].native_error_path_not_found.replace('{path}', '{detail}<a>&'));
    assert.ok(translate(language, 'native_startup_failed', { detail: 'ENOENT' }).endsWith('ENOENT'));
  });
}

test('interpolation is single-pass, replaces repeated tokens and retains unknown OS details', () => {
  assert.equal(translate('en', 'native_error_path_not_found', { path: '$&{path}' }), 'Path not found: $&{path}');
  assert.equal(translate('es', 'native_error_path_not_found', { path: 'C:\\Apps\\custom.exe' }), 'Ruta no encontrada: C:\\Apps\\custom.exe');
});

for (const { code, intlLocale } of LANGUAGES) {
  test(`phrase count grammar follows Intl.PluralRules in ${code}, with a separate zero message`, () => {
    for (const count of [0, 1, 1.5, 2, 14, 1000000]) {
      const expected = count === 0 ? 'cyberbot_chat_click_2_zero'
        : new Intl.PluralRules(intlLocale).select(count) === 'one' && count === 1 ? 'cyberbot_chat_click_2_one'
        : new Intl.PluralRules(intlLocale).select(count) === 'many' ? 'cyberbot_chat_click_2_many' : 'cyberbot_chat_click_2';
      assert.equal(cyberBotPhraseKeyForCount('cyberbot_chat_click_2', String(count), code), expected);
      assert.ok(translations[code][expected]);
    }
  });
}

test('system alerts keep thresholds and update language without firing extra health checks', async () => {
  let warmup: (() => void) | undefined, periodic: (() => void) | undefined;
  let freeGb = 21, freeRam = 8, totalRam = 16, now = 1000000;
  const payloads: any[] = [];
  const api = loadNative('system-alerts.ts', {
    electron: { Notification: { isSupported: () => false } },
    'node:fs': { statfsSync: () => ({ bavail: freeGb * 1024 ** 3, bsize: 1 }) },
    'node:os': { totalmem: () => totalRam * 1024 ** 3, freemem: () => freeRam * 1024 ** 3 },
  }, { Date: { now: () => now }, setTimeout: (fn: () => void) => { warmup = fn; return 1; }, setInterval: (fn: () => void) => { periodic = fn; return 2; }, clearTimeout() {}, clearInterval() {} });
  api.initSystemAlerts(() => null, () => '', () => {}, { language: 'en' }, async (payload: any) => { payloads.push(payload); return true; });
  warmup!(); assert.equal(payloads.length, 0);
  for (const limit of [20, 10, 5, 1]) { freeGb = limit; periodic!(); }
  assert.equal(payloads.length, 4);
  assert.deepEqual(payloads.map(p => p.level), ['warning', 'warning', 'critical', 'critical']);
  assert.ok(payloads.every(p => p.actionLabel === 'View storage' && p.dismissLabel === 'Dismiss notice'));
  api.updateSystemAlertsConfig({ language: 'es' });
  assert.equal(payloads.length, 4, 'A locale switch does not reset thresholds or send extra alerts');
  freeGb = 23; freeRam = 1; periodic!(); periodic!();
  assert.equal(payloads.length, 5, 'RAM still needs two consecutive samples');
  assert.equal(payloads.at(-1).actionLabel, 'Ver sistema');
  assert.match(payloads.at(-1).title, /RAM/);
  now += 13 * 60 * 1000;
  totalRam = 4; freeRam = 1.8; periodic!();
  assert.equal(payloads.length, 6);
  assert.equal(payloads.at(-1).title, translations.es.native_cyberlauncher_low_available_ram);
  assert.ok(payloads.every(p => !/\{\w+\}/.test(p.title + p.detail)), 'All measurement parameters are interpolated');
  api.stopSystemAlerts();
});

test('an already open floating session receives both language and catalog without recreating windows', () => {
  const windows: any[] = [];
  class Window extends EventEmitter {
    bounds: any;
    destroyed = false;
    webContents = Object.assign(new EventEmitter(), { send: (...args: any[]) => { this.messages.push(args); }, setWindowOpenHandler() {} });
    messages: any[] = [];
    constructor(bounds: any) { super(); this.bounds = bounds; windows.push(this); }
    setIgnoreMouseEvents() {} setBounds(bounds: any) { this.bounds = bounds; } getBounds() { return this.bounds; }
    isDestroyed() { return this.destroyed; } isVisible() { return false; }
    loadFile() { return Promise.resolve(); } destroy() { this.destroyed = true; }
  }
  const display = { id: 1, workArea: { x: 0, y: 0, width: 1280, height: 800 }, scaleFactor: 1 };
  const ipc = Object.assign(new EventEmitter(), { handle() {} });
  const api = loadNative('desktop-cyberbot-window.ts', { electron: { app: { isPackaged: false }, BrowserWindow: Window, ipcMain: ipc, Menu: {}, screen: Object.assign(new EventEmitter(), { getDisplayNearestPoint: () => display, getCursorScreenPoint: () => ({ x: 100, y: 100 }), getAllDisplays: () => [display] }) } });
  let catalog: any = { language: 'en', apps: [{ id: 7, name: 'Carlos custom', path: 'custom.exe' }], favoriteIds: [7], enableTooltips: true, rememberPosition: false, recentHistory: [] };
  const requestedChanges: boolean[] = [];
  let searchCancellations = 0;
  const controller = api.createDesktopCyberBotWindow({ rendererDirectory: '/', preloadPath: '', getCatalog: () => catalog, launch: async () => ({ success: true }), loadPosition: () => null, savePosition() {}, onLayoutChanged() {}, onRequestedChange: (requested: boolean) => requestedChanges.push(requested),
    search: { cancel() { searchCancellations++; } }, showAllResults() {},
  });
  controller.openSearch(); assert.equal(windows.length, 2);
  for (const { code } of LANGUAGES) {
    catalog = { ...catalog, language: code };
    controller.refreshCatalog();
    assert.equal(windows.length, 2);
    assert.equal(windows[1].messages.at(-1)[0], 'desktop-cyberbot:language');
    assert.equal(windows[1].messages.at(-1)[1], code);
    assert.equal(windows[0].messages.at(-1)[1].apps[0].name, 'Carlos custom');
    assert.equal(windows[0].messages.at(-1)[1].language, code);
  }
  ipc.emit('desktop-cyberbot:collapse-after-launch', { sender: windows[0].webContents });
  assert.equal(controller.isRequested(), true, 'collapsing after launch keeps the avatar requested');
  assert.deepEqual(requestedChanges, [true], 'collapse after launch must not persist a closed state');
  assert.ok(windows[0].messages.some((args: any[]) => args[0] === 'desktop-cyberbot:reset-search'));
  assert.deepEqual(windows[1].messages.at(-1), ['desktop-cyberbot:expanded', false]);
  assert.equal(searchCancellations, 1, 'Folding revokes pending searches and result launch grants');
  controller.destroy();
  assert.equal(searchCancellations, 2, 'Destroying the floating window revokes its search session');
});

test('native and generated markup guards reject literal copy without treating code, icons or data slots as prose', () => {
  for (const source of ["const menu = [{ label: 'Untranslated menu' }];", "dialog.showOpenDialog(win, { filters: [{ name: 'All files', extensions: ['*'] }] });", "button.textContent = 'Cerrar';", "dialog.showMessageBox(win, { buttons: ['Yes', 'No'] });", "tray.setToolTip('Open launcher');", "dialog.showErrorBox('CyberLauncher', 'Startup failed');"]) {
    assert.ok(nativeUiLiterals(ts.createSourceFile('native.ts', source, ts.ScriptTarget.Latest, true)).length, source);
  }
  for (const html of ['<p>Untranslated HTML</p>', '<button aria-label="Dismiss"></button>', '<input placeholder="Search">']) assert.ok(htmlUiLiterals(html).length);
  const generated = ts.createSourceFile('native.ts', 'const html = `<button aria-label="Dismiss">${escape(label)}</button>`;', ts.ScriptTarget.Latest, true);
  assert.ok(generatedHtmlLiterals(generated).length);
  assert.deepEqual(htmlUiLiterals('<style>.x { color: red }</style><span>__I18N_SLOT__</span><span>CyberLauncher</span>'), []);
});

function domHarness() {
  const nodes = new Map<string, any>();
  const create = () => {
    const classes = new Set<string>();
    const node: any = { textContent: '', innerHTML: '', className: '', dataset: {}, style: {}, attributes: {}, children: [], src: '', checked: false,
      classList: { add: (...names: string[]) => names.forEach(n => classes.add(n)), remove: (...names: string[]) => names.forEach(n => classes.delete(n)), toggle: (name: string, value: boolean) => value ? classes.add(name) : classes.delete(name), contains: (name: string) => classes.has(name) },
      addEventListener() {}, setAttribute(name: string, value: string) { this.attributes[name] = value; }, querySelectorAll: () => [], querySelector: () => null,
      getBoundingClientRect: () => ({ width: 380, height: 340 }), scrollHeight: 340, offsetWidth: 380,
      appendChild(child: any) { this.children.push(child); }, append(...children: any[]) { this.children.push(...children); }, prepend(child: any) { this.children.unshift(child); },
      replaceChildren(...children: any[]) { this.children = children; }, focus() {}, contains: () => false,
    };
    return node;
  };
  const document = { documentElement: { lang: '', dataset: {} as Record<string, string> }, title: '', addEventListener() {}, querySelector: () => null,
    getElementById: (id: string) => { if (!nodes.has(id)) nodes.set(id, create()); return nodes.get(id); },
    createElement: create, createElementNS: create, createTextNode: (text: string) => ({ textContent: text }),
  };
  return { document, nodes };
}

test('public tray menu and pin tip replace their text and metadata on a live locale payload', () => {
  for (const surface of ['tray-menu', 'tray-pin-tip']) {
    const { document, nodes } = domHarness();
    let receive: (data: any) => void = () => { throw new Error('IPC subscription missing'); };
    const api = { onData: (callback: typeof receive) => { receive = callback; }, onState: (callback: typeof receive) => { receive = callback; }, onShow() {}, onReset() {}, ready() {} };
    runInNewContext(fs.readFileSync(new URL(`../public/tray/${surface}.js`, import.meta.url), 'utf8'), {
      document, window: { trayMenu: api, trayPinTip: api, addEventListener() {} }, console: { log() {} },
      requestAnimationFrame: (fn: () => void) => { fn(); return 1; }, cancelAnimationFrame() {}, setTimeout, clearTimeout,
    });
    let step = 0;
    for (const { code } of LANGUAGES) {
      const surfaceTheme = ['default', 'gray', 'light', 'bogus'][step++ % 4];
      receive({ lang: code, htmlLang: languageInfo(code).htmlLang, windowTitle: 'CyberLauncher', labels: surface === 'tray-menu' ? trayMenuLabels(code) : trayPinLabels(code), recents: [], suiteApps: [], version: 'test', edge: 'bottom', tailOffset: 10, refresh: true, surfaceTheme });
      assert.equal(document.documentElement.lang, languageInfo(code).htmlLang);
      assert.equal(document.documentElement.dataset.surface, surfaceTheme === 'bogus' ? 'default' : surfaceTheme);
      if (surface === 'tray-menu') assert.equal(nodes.get('head').dataset.tooltip, translations[code].native_menu_about);
      else {
        assert.equal(nodes.get('title').textContent, translations[code].native_pin_title);
        assert.equal(nodes.get('closeBtn').attributes['aria-label'], translations[code].native_pin_dismiss);
        assert.equal(nodes.get('body').children[0].textContent, translations[code].native_pin_bodyPrefix);
        const inline = nodes.get('body').children[1];
        assert.equal(inline.className, 'overflow-inline');
        assert.ok(inline.children[0].innerHTML.includes('overflow-badge'));
        assert.equal(inline.children[1].textContent, translations[code].native_pin_bodyPunct);
        assert.equal(nodes.get('gotItBtnLabel').textContent, translations[code].native_pin_gotIt);
        assert.equal(nodes.get('settingsBtnLabel').textContent, translations[code].native_pin_openSettings);
      }
    }
  }
});

test('every finite tray label request is present in the native IPC snapshot', () => {
  const source = ts.createSourceFile('tray-menu.js', fs.readFileSync(new URL('../public/tray/tray-menu.js', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true);
  const keys = new Set<string>();
  function visit(node: ts.Node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't') {
      for (const key of literalTranslationKeys(node.arguments[0])) keys.add(key.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(keys.size > 20);
  for (const { code } of LANGUAGES) {
    const snapshot = trayMenuLabels(code);
    for (const key of keys) assert.ok(Object.hasOwn(snapshot, key), `${code}: missing IPC label ${key}`);
  }
});
