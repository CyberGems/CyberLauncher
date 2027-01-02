import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron } from '@playwright/test';

const SUPPORTED_LANGS = ['en', 'es'];
const LANG_LABELS = {
  en: 'English',
  es: 'Español',
};

/**
 * Publishing rule: whenever the interface changes visibly, regenerate the
 * docs/screenshots PNGs in this repo and refresh the wiki copies
 * (CyberLauncher.wiki/images/) from the same captures, in the same task.
 * See the capture-maintenance note at the end of the wiki home pages.
 */

function parseArgs(argv) {
  const opts = {
    out: 'test-results/shots',
    langs: ['en', 'es'],
    transparentFloats: false,
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (arg === '--langs' && argv[i + 1]) {
      opts.langs = argv[++i]
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => SUPPORTED_LANGS.includes(s));
    } else if (arg === '--webp' && argv[i + 1]) opts.webp = argv[++i];
    else if (arg === '--transparent-floats') opts.transparentFloats = true;
    else if (arg === '--only' && argv[i + 1]) opts.only = argv[++i].trim().toLowerCase();
  }
  if (!opts.langs.length) throw new Error(`No valid languages specified. Supported: ${SUPPORTED_LANGS.join(', ')}`);
  return opts;
}

/** Published gallery dimensions for the maximized workspace views. */
export const WEBSITE_PUBLISH = { width: 1600, height: 900 };
/** Exact 1600:856 ratio matching desktop-maximized above the 44px Windows 11 taskbar. */
const MAXIMIZED_CAPTURE_BOUNDS = { width: 1536, height: 822 };
/** Transparent float windows composite over the app's own canvas token. */
const WEBSITE_CANVAS_COLOR = '#070b13';
const WEBSITE_CANVAS_GRAY = '#09090b';
const WEBSITE_CANVAS_LIGHT = '#eef1f6';
/** First-paint token per surface; twins assert it so a dark file can never ship under a Light name. */
const SURFACE_CANVAS = { default: '#0a0f18', gray: WEBSITE_CANVAS_GRAY, light: WEBSITE_CANVAS_LIGHT };

/** Publishes one lossless WebP for a view; sharp is a devDependency. */
async function exportWebsiteWebp(outDir, webpOut, lang, view, filename, dims = WEBSITE_PUBLISH) {
  const sharp = (await import('sharp')).default;
  fs.mkdirSync(webpOut, { recursive: true });
  const inPath = path.join(outDir, filename);
  const outPath = path.join(webpOut, `${view}-${lang}.webp`);
  let image = sharp(inPath);
  if (dims) {
    const meta = await image.metadata();
    // 125% capture machines already produce the publish size in physical pixels.
    if (meta.width !== dims.width || meta.height !== dims.height) {
      image = image.resize(dims.width, dims.height, { kernel: 'lanczos3' });
    }
  }
  await image.webp({ lossless: true, effort: 6 }).toFile(outPath);
  const stat = fs.statSync(outPath);
  console.log(`WebP ${path.basename(outPath)} (${Math.round(stat.size / 1024)} KB)`);
}

/** Waits for a Playwright window whose URL contains the given fragment. */
async function waitForWindowBy(app, urlPart, timeoutMs = 8000) {
  const started = Date.now();
  for (;;) {
    const win = app.windows().find((w) => w.url().includes(urlPart));
    if (win) return win;
    if (Date.now() - started > timeoutMs) throw new Error(`Window ${urlPart} never appeared.`);
    await new Promise((r) => setTimeout(r, 100));
  }
}

/** Waits until a native window with the given URL fragment is visible. */
async function waitForWindowVisible(app, urlPart, timeoutMs = 10000) {
  const started = Date.now();
  for (;;) {
    const visible = await app.evaluate(({ BrowserWindow }, part) => {
      return BrowserWindow.getAllWindows().some((w) => !w.isDestroyed() && w.isVisible() && w.webContents.getURL().includes(part));
    }, urlPart);
    if (visible) return;
    if (Date.now() - started > timeoutMs) throw new Error(`Window ${urlPart} never became visible.`);
    await new Promise((r) => setTimeout(r, 150));
  }
}

/** Captures a transparent float window, optionally keeping its alpha channel. */
async function captureFloatWindow(win, outDir, filename, lang, view, manifest, canvas = WEBSITE_CANVAS_COLOR, transparent = false) {
  const finalPath = path.join(outDir, filename);
  if (transparent) {
    await win.screenshot({ path: finalPath, omitBackground: true });
  } else {
    const alphaPath = path.join(outDir, `.alpha-${view}-${lang}.png`);
    await win.screenshot({ path: alphaPath, omitBackground: true });
    const sharp = (await import('sharp')).default;
    await sharp(alphaPath).flatten({ background: canvas }).png().toFile(finalPath);
    fs.rmSync(alphaPath, { force: true });
  }
  const stat = fs.statSync(finalPath);
  manifest.push({ file: filename, lang, view, bytes: stat.size });
  console.log(`Captured ${filename} (${Math.round(stat.size / 1024)} KB${transparent ? ', alpha' : ''})`);
}

/**
 * The floating desktop CyberBot is two real windows (the response bubble and
 * the avatar), so the capture composites both at their true relative bounds
 * instead of publishing the bubble alone (SUITE-CAPTURES multi-window rule).
 */
/**
 * The bubble window resizes while its content lays out, so a single
 * getBounds() read can land mid-resize. Poll until two reads agree.
 */
async function readStableBounds(app, fragment) {
  let previous = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const bounds = await app.evaluate(({ BrowserWindow }, frag) => {
      const win = BrowserWindow.getAllWindows().find((candidate) => !candidate.isDestroyed() && candidate.webContents.getURL().includes(frag));
      return win ? win.getBounds() : null;
    }, fragment);
    if (!bounds) return null;
    if (previous && ['x', 'y', 'width', 'height'].every((key) => bounds[key] === previous[key])) return bounds;
    previous = bounds;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return previous;
}

async function captureDesktopCompanion(app, outDir, filename, lang, manifest, canvas = WEBSITE_CANVAS_COLOR, transparent = false) {
  const bubblePage = await waitForWindowBy(app, 'cyberbot-desktop.html#bubble', 10000);
  const avatarPage = await waitForWindowBy(app, 'cyberbot-desktop.html#avatar', 10000);
  await bubblePage.waitForLoadState('domcontentloaded');
  await avatarPage.waitForLoadState('domcontentloaded');
  await waitForWindowVisible(app, 'cyberbot-desktop.html#bubble');
  await waitForWindowVisible(app, 'cyberbot-desktop.html#avatar');
  await bubblePage.waitForTimeout(800);

  const bubbleBounds = await readStableBounds(app, 'cyberbot-desktop.html#bubble');
  const avatarBounds = await readStableBounds(app, 'cyberbot-desktop.html#avatar');
  if (!bubbleBounds || !avatarBounds) {
    throw new Error('Capture assertion failed: the floating CyberBot windows are missing.');
  }

  // Bounds are DIP while page screenshots are physical pixels, and the
  // companion can sit on a display whose scale differs from the primary one.
  // Derive the scale from each window's own capture instead of the display
  // report, and require both windows to agree so the offsets stay exact.
  const sharp = (await import('sharp')).default;
  const captures = [];
  for (const [botPage, bounds] of [[bubblePage, bubbleBounds], [avatarPage, avatarBounds]]) {
    const alphaPath = path.join(outDir, `.alpha-${filename}-${captures.length}.png`);
    await botPage.screenshot({ path: alphaPath, omitBackground: true });
    const meta = await sharp(alphaPath).metadata();
    // DIP bounds are integers, so the physical size can differ by a pixel:
    // average both ratios and tolerate the rounding.
    const scale = (meta.width / bounds.width + meta.height / bounds.height) / 2;
    if (Math.abs(meta.width / bounds.width - meta.height / bounds.height) > 0.02) {
      fs.rmSync(alphaPath, { force: true });
      throw new Error(`Capture assertion failed: CyberBot window ${meta.width}x${meta.height} does not match its bounds ${bounds.width}x${bounds.height}.`);
    }
    captures.push({ alphaPath, bounds, scale, width: meta.width, height: meta.height });
  }
  const scale = captures[0].scale;
  if (captures.some((entry) => Math.abs(entry.scale - scale) > 0.02)) {
    for (const entry of captures) fs.rmSync(entry.alphaPath, { force: true });
    throw new Error('Capture assertion failed: CyberBot windows were captured at different scales.');
  }
  const minX = Math.min(...captures.map((entry) => entry.bounds.x));
  const minY = Math.min(...captures.map((entry) => entry.bounds.y));
  const pixelOffsets = captures.map((entry) => ({
    left: Math.round((entry.bounds.x - minX) * scale),
    top: Math.round((entry.bounds.y - minY) * scale),
  }));
  // Use the real PNG dimensions for the canvas so a one-pixel rounding
  // difference between DIP scaling and the captured bitmap never crops a layer.
  const width = Math.max(...captures.map((entry, index) => pixelOffsets[index].left + entry.width));
  const height = Math.max(...captures.map((entry, index) => pixelOffsets[index].top + entry.height));

  const layers = captures.map((entry, index) => ({
    input: entry.alphaPath,
    left: pixelOffsets[index].left,
    top: pixelOffsets[index].top,
  }));
  const finalPath = path.join(outDir, filename);
  const background = transparent ? { r: 0, g: 0, b: 0, alpha: 0 } : canvas;
  await sharp({ create: { width, height, channels: 4, background } })
    .composite(layers)
    .png()
    .toFile(finalPath);
  for (const layer of layers) fs.rmSync(layer.input, { force: true });
  const stat = fs.statSync(finalPath);
  manifest.push({ file: filename, lang, view: 'cyberbot', bytes: stat.size, width, height });
  console.log(`Captured ${filename} (${Math.round(stat.size / 1024)} KB, ${width}x${height}${transparent ? ', alpha' : ''})`);
}

async function waitForMainWindow(app) {
  const page = await app.firstWindow();
  await page.waitForLoadState('domcontentloaded');
  return page;
}

async function configureBounds(app, width = 1280, height = 800) {
  await app.evaluate(({ BrowserWindow, screen }, dims) => {
    const win = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed());
    if (!win) return;
    // Pin to the primary work area: centering can place the window across
    // displays with mixed DPI scales, which crops the right rail and makes
    // the EN/ES pair come out at different pixel sizes.
    const { workArea } = screen.getPrimaryDisplay();
    const w = Math.min(dims.width, workArea.width);
    const h = Math.min(dims.height, workArea.height);
    win.setBounds({
      x: workArea.x + Math.round((workArea.width - w) / 2),
      y: workArea.y + Math.round((workArea.height - h) / 2),
      width: w,
      height: h,
    });
    win.show();
  }, { width, height });
}

async function capture(page, outDir, filename, meta, manifest) {
  const target = path.join(outDir, filename);
  await page.waitForTimeout(250);
  await page.screenshot({ path: target });
  const stat = fs.statSync(target);
  manifest.push({ file: filename, ...meta, bytes: stat.size });
  console.log(`Captured ${filename} (${Math.round(stat.size / 1024)} KB)`);
}

/**
 * Refuses to publish pixels whose content does not match the running app
 * (SUITE-CAPTURES "Verify before saving"). `check` runs in the renderer and
 * returns { ok, why }.
 */
async function assertScene(page, check, what, arg) {
  const result = await page.evaluate(check, arg);
  if (!result?.ok) throw new Error(`Capture assertion failed: ${result?.why || what}.`);
}

/**
 * Refuses to publish the Settings -> General capture unless the drawer is
 * open on the General tab, in the requested language, with its real title,
 * search field and selected language visible (SUITE-CAPTURES "Verify before
 * saving").
 */
async function assertSettingsGeneralScene(page, lang, locale) {
  const state = await page.evaluate(() => {
    const panel = document.querySelector('.settings-panel');
    if (!panel) return { ok: false, why: 'the settings panel is not open' };
    const active = panel.querySelector('[role="tab"][aria-selected="true"]');
    const search = panel.querySelector('.settings-search-input');
    return {
      ok: true,
      title: panel.querySelector('#settings-title')?.textContent?.trim() || '',
      activeId: active?.id || '',
      activeLabel: active?.textContent?.trim() || '',
      pageTitle: panel.querySelector('.settings-page-title')?.textContent?.trim() || '',
      pageDesc: panel.querySelector('.settings-page-desc')?.textContent?.trim() || '',
      searchPlaceholder: search?.getAttribute('placeholder') || '',
    selectedLanguage: panel.querySelector('#settings-panel-general .settings-choice-group button[aria-pressed="true"]')?.textContent?.trim() || '',
    visible: panel.getBoundingClientRect().width > 0,
    openTooltips: [...document.querySelectorAll('[role="tooltip"]')].filter((el) => el.getClientRects().length > 0).length,
  };
  });
  if (!state.ok) throw new Error(`Capture assertion failed: ${state.why}.`);
  const problems = [];
  if (!state.visible) problems.push('the settings drawer has no size');
  if (state.title !== locale.settings_title) problems.push(`title ${JSON.stringify(state.title)} != ${JSON.stringify(locale.settings_title)}`);
  if (state.activeId !== 'settings-tab-general' || state.activeLabel !== locale.tab_general) problems.push(`active tab ${state.activeId}/${state.activeLabel}`);
  if (state.pageTitle !== locale.tab_general) problems.push(`page title ${JSON.stringify(state.pageTitle)}`);
  if (state.pageDesc !== locale.tab_general_desc) problems.push(`page description ${JSON.stringify(state.pageDesc)}`);
  if (state.searchPlaceholder !== locale.settings_search_placeholder) problems.push(`search placeholder ${JSON.stringify(state.searchPlaceholder)}`);
  if (state.selectedLanguage !== LANG_LABELS[lang]) problems.push(`selected language ${JSON.stringify(state.selectedLanguage)}`);
  if (state.openTooltips > 0) problems.push(`${state.openTooltips} hover tooltip(s) are open`);
  if (problems.length) throw new Error(`Capture assertion failed: ${problems.join('; ')}.`);
}

async function waitForShortcutIcons(page) {
  const ok = await page.waitForFunction(
    () => {
      const imgs = [...document.querySelectorAll('[data-app-card="true"] img')];
      return imgs.length >= 10 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    },
    null,
    { timeout: 18000 },
  ).then(() => true).catch(() => false);
  const stats = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('[data-app-card="true"] img')];
    return { total: imgs.length, loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length };
  });
  console.log(`waitForShortcutIcons -> ok=${ok} loaded=${stats.loaded}/${stats.total}`);
  await page.waitForTimeout(800);
}

async function ensureCyberBotClearOfRail(page) {
  const sidebarBox = await page.locator('.launcher-right-sidebar').boundingBox();
  const avatarBox = await page.locator('[data-cyberbot-control]').first().boundingBox();
  if (sidebarBox && avatarBox) {
    const startX = avatarBox.x + avatarBox.width / 2;
    const startY = avatarBox.y + avatarBox.height / 2;
    const dx = sidebarBox.x - 12 - avatarBox.width / 2 - startX;
    if (dx < -10) {
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      for (let step = 1; step <= 6; step++) {
        await page.mouse.move(startX + (dx * step) / 6, startY, { steps: 2 });
      }
      await page.mouse.up();
      await page.waitForTimeout(450);
    }
  }
  await page.mouse.move(12, 12);
  await page.waitForTimeout(200);
}

async function applyLiveSurface(page, surface, configPath, cyberBotEnabled = undefined, toggleLabels = null) {
  // The watcher drops file events that land while the app itself is saving,
  // so re-patch a few times instead of trusting a single write.
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    cfg.surfaceTheme = surface;
    if (cyberBotEnabled !== undefined) {
      cfg.cyberBotSettings = { ...(cfg.cyberBotSettings || {}), enabled: cyberBotEnabled };
    }
    fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf8');
    try {
      await page.waitForFunction(
        (value) => document.documentElement.dataset.surface === value,
        surface,
        { timeout: 3000 },
      );
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError) throw lastError;
  await assertScene(
    page,
    (expected) => {
      const token = getComputedStyle(document.documentElement).getPropertyValue('--color-surface-0').trim();
      return token === (expected === 'light' ? '#eef1f6' : expected === 'gray' ? '#09090b' : '#0a0f18')
        ? { ok: true }
        : { ok: false, why: `surface token ${token} does not match ${expected}` };
    },
    'surface twin',
    surface,
  );
  if (cyberBotEnabled === false) {
    const hidden = await page.waitForFunction(
      () => [...document.querySelectorAll('[data-cyberbot-control]')].every((el) => el.getClientRects().length === 0),
      null,
      { timeout: 2500 },
    ).then(() => true).catch(() => false);
    if (!hidden && toggleLabels?.active) {
      const btn = page.locator(`button[aria-label="${toggleLabels.active}"]`).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click();
        await page.mouse.move(12, 12);
        await page.waitForFunction(
          () => [...document.querySelectorAll('[data-cyberbot-control]')].every((el) => el.getClientRects().length === 0),
          null,
          { timeout: 4000 },
        );
      }
    }
  } else if (cyberBotEnabled === true) {
    const shown = await page.waitForFunction(
      () => [...document.querySelectorAll('[data-cyberbot-control]')].some((el) => el.getClientRects().length > 0),
      null,
      { timeout: 2500 },
    ).then(() => true).catch(() => false);
    if (!shown && toggleLabels?.inactive) {
      const btn = page.locator(`button[aria-label="${toggleLabels.inactive}"]`).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click();
        await page.mouse.move(12, 12);
        await page.waitForFunction(
          () => [...document.querySelectorAll('[data-cyberbot-control]')].some((el) => el.getClientRects().length > 0),
          null,
          { timeout: 4000 },
        );
      }
    }
  }
  await page.waitForTimeout(400);
}

/**
 * Populated workspace for the throwaway profile (CyberTray capture-seed
 * pattern): real Windows built-ins spread across the starter categories,
 * names in the capture language (SUITE-CAPTURES) and varied usage, instead of
 * the 11 starter shortcuts a fresh profile would show. The grid, sidebar
 * counts, taskbar floor and most-used panel all read from this seed.
 */
function seedWorkspaceFor(lang) {
  const es = lang === 'es';
  const L = (en, esText) => (es ? esText : en);
  // Include "All Items" / "Todos" plus 9 stock categories (4 core + 5 extra).
  const categories = [
    { id: 'all', name: L('All Items', 'Todos'), color: '#a1a1aa' },
    { id: 'dev', name: L('Development', 'Desarrollo'), color: '#38bdf8' },
    { id: 'design', name: L('Design', 'Diseño'), color: '#ef4444' },
    { id: 'office', name: L('Office', 'Oficina'), color: '#a78bfa' },
    { id: 'utils', name: L('Utilities', 'Utilidades'), color: '#60a5fa' },
    { id: 'browsers', name: L('Browsers', 'Navegadores'), color: '#f97316' },
    { id: 'ai', name: L('AI', 'IA'), color: '#34d399' },
    { id: 'comm', name: L('Communication', 'Comunicación'), color: '#6366f1' },
    { id: 'ent', name: L('Entertainment', 'Entretenimiento'), color: '#22c55e' },
    { id: 'gaming', name: L('Gaming', 'Juegos'), color: '#ec4899' },
  ];
  // 24 real Windows built-ins = 3 full rows x 8 cols in Grid View, every category populated,
  // and dense alphabetical groups (A, B, C, E) in List View.
  // [name, target, category id, icon, color, usage, favorite, admin]
  const rows = [
    [L('Color Management', 'Administración del color'), 'colorcpl.exe', 'design', 'Palette', 'text-emerald-400', 2, false],
    [L('Task Manager', 'Administrador de tareas'), 'taskmgr.exe', 'utils', 'Activity', 'text-emerald-400', 7, true],
    [L('Installed Apps', 'Aplicaciones instaladas'), 'ms-settings:appsfeatures', 'utils', 'Package', 'text-fuchsia-400', 4, false],
    [L('Game Bar', 'Barra de juegos'), 'ms-settings:gaming-gamebar', 'gaming', 'Package', 'text-pink-400', 2, false],
    [L('Notepad', 'Bloc de notas'), 'notepad.exe', 'office', 'FileText', 'text-blue-400', 8, true],
    [L('Bluetooth & Devices', 'Bluetooth y dispositivos'), 'ms-settings:bluetooth', 'comm', 'Wifi', 'text-indigo-400', 3, false],
    [L('Search & AI', 'Búsqueda e IA'), 'ms-settings:search', 'ai', 'Cpu', 'text-emerald-400', 3, false],
    [L('Calculator', 'Calculadora'), 'calc.exe', 'utils', 'Calculator', 'text-amber-400', 9, true],
    [L('Settings', 'Configuración'), 'ms-settings:', 'utils', 'Settings', 'text-indigo-400', 6, true],
    [L('System Configuration', 'Configuración del sistema'), 'msconfig.exe', 'dev', 'Settings', 'text-cyan-400', 3, false],
    [L('Registry Editor', 'Editor del Registro'), 'regedit.exe', 'dev', 'Cpu', 'text-indigo-400', 2, false, true],
    [L('Remote Desktop', 'Escritorio remoto'), 'mstsc.exe', 'comm', 'Cpu', 'text-sky-400', 4, false],
    [L('File Explorer', 'Explorador de archivos'), 'explorer.exe', 'utils', 'Folder', 'text-yellow-400', 12, true],
    [L('System Information', 'Información del sistema'), 'msinfo32.exe', 'utils', 'Cpu', 'text-teal-400', 2, false],
    [L('Magnifier', 'Lupa'), 'magnify.exe', 'design', 'Package', 'text-orange-400', 1, false],
    [L('Character Map', 'Mapa de caracteres'), 'charmap.exe', 'office', 'Palette', 'text-violet-400', 1, false],
    [L('Resource Monitor', 'Monitor de recursos'), 'resmon.exe', 'dev', 'Activity', 'text-rose-400', 2, false],
    [L('Media & Sound', 'Multimedia y sonido'), 'ms-settings:sound', 'ent', 'Activity', 'text-emerald-400', 3, false],
    [L('Default Browser', 'Navegador predeterminado'), 'ms-settings:defaultapps', 'browsers', 'Settings', 'text-orange-400', 4, false],
    [L('Paint', 'Paint'), 'mspaint.exe', 'design', 'Palette', 'text-pink-400', 4, true],
    [L('Control Panel', 'Panel de control'), 'control.exe', 'utils', 'Package', 'text-purple-400', 3, false],
    [L('PowerShell', 'PowerShell'), 'powershell.exe', 'dev', 'Terminal', 'text-cyan-400', 11, true, true],
    [L('Snipping Tool', 'Recortes'), 'snippingtool.exe', 'design', 'Palette', 'text-rose-400', 3, false],
    [L('Network & Wi-Fi', 'Red y Wi-Fi'), 'ms-settings:network', 'browsers', 'Wifi', 'text-teal-400', 5, true],
  ];
  const apps = rows.map(([name, path, categoryId, icon, color, usage, isFav, isAdmin], index) => ({
    id: 2001 + index,
    name,
    path,
    category: categories.find((cat) => cat.id === categoryId).name,
    icon,
    color,
    usage,
    isFav,
    ...(isAdmin ? { isAdmin: true } : {}),
  }));
  return { categories, apps };
}

/**
 * Launch history matching the seeded workspace: repeated entries rank the
 * most-used panel and recent timestamps fill the most-recent panel, so the
 * featured capture never shows empty placeholder panels.
 */
function seedHistoryFor(apps) {
  const now = Date.now();
  const items = [];
  apps.slice(0, 10).forEach((app, appIndex) => {
    const repeats = app.usage >= 8 ? 3 : app.usage >= 5 ? 2 : 1;
    for (let k = 0; k < repeats; k++) {
      items.push({
        id: `hist-${app.id}-${k}`,
        name: app.name,
        path: app.path,
        type: 'app',
        timestamp: now - (appIndex * 9 + k * 4) * 60_000,
      });
    }
  });
  return items;
}

/** Hero scene contract shared by the Default capture and its surface twins. */
function launcherSceneCheck({ closeLabel, expectCyberBot = true }) {
  const categories = document.querySelector('[data-categories-scroll="true"]');
  const cards = document.querySelectorAll('[data-app-card="true"]').length;
  const recentsBox = document.querySelector('[class~="group/recents"]');
  const mostusedBox = document.querySelector('[class~="group/mostused"]');
  const floor = document.querySelector('[data-cyberbot-floor]');
  const recents = document.querySelectorAll('[class~="group/recents"] button[data-access-marquee-card="true"]').length;
  const mostused = document.querySelectorAll('[class~="group/mostused"] button[data-access-marquee-card="true"]').length;
  if (!categories) return { ok: false, why: 'the categories sidebar is missing' };
  const catButtons = categories.querySelectorAll('button').length;
  if (catButtons < 10) return { ok: false, why: `expected All Items plus 9 categories (>=10 rows), found ${catButtons}` };
  if (cards < 1) return { ok: false, why: 'no shortcut card is rendered' };
  if (!recentsBox || !mostusedBox) return { ok: false, why: 'the recents or most-used panel is missing' };
  if (recents < 1) return { ok: false, why: 'the most-recent panel is empty' };
  if (mostused < 1) return { ok: false, why: 'the most-used panel is empty' };
  if (!floor) return { ok: false, why: 'the taskbar floor is missing' };
  if (recentsBox.getBoundingClientRect().right > window.innerWidth - 4) {
    return { ok: false, why: 'the right rail is cropped by the window edge' };
  }
  const bubbleClose = document.querySelector(`button[aria-label="${closeLabel}"]`);
  if (bubbleClose && bubbleClose.getClientRects().length > 0) {
    return { ok: false, why: 'the CyberBot speech bubble overlaps the capture' };
  }
  const visibleBot = [...document.querySelectorAll('[data-cyberbot-control]')].find((el) => el.getClientRects().length > 0);
  if (!expectCyberBot && visibleBot) {
    return { ok: false, why: 'CyberBot must be hidden on Light-surface captures' };
  }
  if (expectCyberBot) {
    if (!visibleBot) return { ok: false, why: 'CyberBot avatar is missing' };
    const rail = document.querySelector('.launcher-right-sidebar')?.getBoundingClientRect();
    if (rail && visibleBot.getBoundingClientRect().right > rail.left) {
      return { ok: false, why: 'CyberBot avatar overlaps the right sidebar' };
    }
  }
  const tooltips = [...document.querySelectorAll('[role="tooltip"]')].filter((el) => el.getClientRects().length > 0).length;
  if (tooltips > 0) return { ok: false, why: `${tooltips} hover tooltip(s) are open` };
  const dialog = [...document.querySelectorAll('[role="dialog"]')].find((el) => el.getClientRects().length > 0);
  if (dialog) return { ok: false, why: 'an overlay dialog is open over the capture' };
  return { ok: true };
}

/**
 * Polls for CyberBot greeting bubbles and dismisses them until the surface is
 * stable: greetings mount a few seconds after launch, so a single early check
 * would capture a half-typed message.
 */
async function dismissCyberBotMessages(page, closeLabel) {
  const close = page.locator(`button[aria-label="${closeLabel}"]`).first();
  let stable = 0;
  const deadline = Date.now() + 6000;
  while (Date.now() < deadline && stable < 2) {
    if (await close.isVisible().catch(() => false)) {
      await clickWithoutPointer(close);
      stable = 0;
      await page.waitForTimeout(350);
    } else {
      stable++;
      await page.waitForTimeout(300);
    }
  }
}

/**
 * Closes the CyberBot prompt when a stray click opened it. A bare Escape with
 * nothing open hides the launcher to the tray, so only press it while a dialog
 * is actually visible; retries cover a prompt that mounts after an animation.
 */
async function closeOverlayIfOpen(page) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const open = await page.evaluate(
      () => [...document.querySelectorAll('[role="dialog"]')].some((el) => el.getClientRects().length > 0),
    );
    if (!open) return;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
}

/**
 * Clicks without moving the pointer: the bubble close button can disappear on
 * mousedown, and a real click would then land on the avatar underneath and
 * open the prompt.
 */
async function clickWithoutPointer(locator) {
  await locator.evaluate((el) => el.click()).catch(() => {});
}

async function captureLang(lang, outDir, manifest, webpOut, transparentFloats = false, onlyView = null) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), `cyberlauncher-shots-${lang}-`));
  let app;

  try {
    const env = { ...process.env, CYBERLAUNCHER_USER_DATA_DIR: dataDir, CYBERLAUNCHER_SHOTS_HOOK: '1' };
    delete env.ELECTRON_RUN_AS_NODE;

    app = await electron.launch({
      args: [path.resolve(import.meta.dirname, '..')],
      env,
    });

    let page = await waitForMainWindow(app);
    // Match desktop-maximized work-area ratio (1600:856 above the 44px taskbar).
    await configureBounds(app, MAXIMIZED_CAPTURE_BOUNDS.width, MAXIMIZED_CAPTURE_BOUNDS.height);

    // 1. Onboarding in target language.
    const onboarding = page.locator('[role="dialog"][aria-labelledby="onboarding-title"]');
    await onboarding.waitFor({ state: 'visible' });
    await onboarding.locator('button[aria-pressed]', { hasText: LANG_LABELS[lang] }).click();
    await page.waitForTimeout(200);
    // A system-alert bubble can also land over the onboarding capture.
    const onboardingLocale = JSON.parse(
      fs.readFileSync(path.join(import.meta.dirname, '..', 'shared', 'i18n', 'locales', `${lang}.json`), 'utf8'),
    );
    const onboardingClose = page.locator(`button[aria-label="${onboardingLocale.cyberbot_close_message}"]`).first();
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!(await onboardingClose.isVisible().catch(() => false))) break;
      await clickWithoutPointer(onboardingClose);
      await page.waitForTimeout(400);
    }
    await capture(page, outDir, `onboarding-${lang}.png`, { lang, view: 'onboarding' }, manifest);

    // Complete onboarding -> starter categories populate workspace.
    await onboarding.locator('button[type="submit"]').click();
    await onboarding.waitFor({ state: 'hidden' });
    await page.waitForTimeout(450);
    // Seed launch history and per-app usage, then reload, so the most-used
    // and most-recent panels show real entries; a fresh profile would show
    // empty placeholders. Most-used ranks apps by `usage`, most-recent by the
    // deduplicated history entries.
    const seeded = seedWorkspaceFor(lang);
    await page.evaluate((items) => {
      localStorage.setItem('cyber_launch_history', JSON.stringify(items));
    }, seedHistoryFor(seeded.apps));

    // Most-used ranks apps by the usage stored in the native config, and the
    // main process keeps that config in memory: patching the file under a
    // running app gets overwritten on the next save. Close the app, patch the
    // file on disk, then relaunch so the boot read carries the seeded usage.
    await app.close();
    app = null;
    const configPath = path.join(dataDir, 'cyber-launcher-config.json');
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      // Keep system-alert bubbles out of every capture on this profile.
      cfg.systemAlertsEnabled = false;
      cfg.diskAlertsEnabled = false;
      cfg.ramAlertsEnabled = false;
      // Minimal chatter suppresses the greeting bubble that mounts seconds
      // after launch and would otherwise be captured half-typed.
      cfg.cyberBotSettings = { ...(cfg.cyberBotSettings || {}), chatterLevel: 'minimal' };
      const holder = Array.isArray(cfg.apps) ? cfg : (cfg.settings && Array.isArray(cfg.settings.apps) ? cfg.settings : null);
      if (holder) {
        // Replace the sparse starter set with the populated workspace so the
        // grid, sidebar counts, taskbar floor and most-used panel all show a
        // launcher in daily use (CyberTray capture-seed pattern).
        holder.apps = seeded.apps;
        holder.categories = seeded.categories;
        const favoriteIds = seeded.apps.filter((app) => app.isFav).map((app) => app.id);
        cfg.favoriteIds = favoriteIds;
        cfg.taskbarAppIds = favoriteIds;
      }
      fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf8');
    } catch { /* keep defaults if the config is unreadable */ }
    app = await electron.launch({
      args: [path.resolve(import.meta.dirname, '..')],
      env,
    });
    page = await waitForMainWindow(app);
    await configureBounds(app, MAXIMIZED_CAPTURE_BOUNDS.width, MAXIMIZED_CAPTURE_BOUNDS.height);
    await page.locator('[data-app-card="true"]').first().waitFor({ state: 'visible', timeout: 10000 });
    await waitForShortcutIcons(page);
    // Dismiss any CyberBot speech bubble (greeting or a low-disk system alert
    // on the capture machine) so it never overlaps the featured capture.
    const earlyLocale = JSON.parse(
      fs.readFileSync(path.join(import.meta.dirname, '..', 'shared', 'i18n', 'locales', `${lang}.json`), 'utf8'),
    );
    const botToggleLabels = {
      active: earlyLocale.cyberbot_toggle_active,
      inactive: earlyLocale.cyberbot_toggle_inactive,
    };
    await dismissCyberBotMessages(page, earlyLocale.cyberbot_close_message);

    // The bubble's close button lives inside the avatar control, so its click
    // can bubble and open the CyberBot prompt: close that too before capturing.
    await closeOverlayIfOpen(page);

    // Place the avatar left of the right column for the capture, the way a
    // user drags it out of the way. The offset lives for this session only,
    // so the app keeps its normal anchor after the capture profile closes.
    await ensureCyberBotClearOfRail(page);

    // The featured composition must show the categories sidebar, shortcut
    // cards, populated recents and most-used panels and the taskbar floor.
    await configureBounds(app, MAXIMIZED_CAPTURE_BOUNDS.width, MAXIMIZED_CAPTURE_BOUNDS.height);
    await page.mouse.move(12, 12);
    await page.waitForTimeout(250);
    if (onlyView !== 'terminal') {
      await assertScene(page, launcherSceneCheck, 'launcher scene', { closeLabel: earlyLocale.cyberbot_close_message, expectCyberBot: true });
      await capture(page, outDir, `launcher-${lang}.png`, { lang, view: 'launcher' }, manifest);

      // Log raw dimensions so staging knows the exact aspect ratio before desktop-maximized framing.
      const sharpCheck = (await import('sharp')).default;
      const launcherMeta = await sharpCheck(path.join(outDir, `launcher-${lang}.png`)).metadata();
      console.log(`launcher-${lang}.png raw size: ${launcherMeta.width}x${launcherMeta.height} (ratio ${(launcherMeta.width / launcherMeta.height).toFixed(4)})`);

      // List view capture (Ctrl+2) with Favorites collapsed for maximum panel density.
      const favToggle = page.locator('button', { hasText: earlyLocale.title_favorites }).first();
      await favToggle.click();
      await page.locator('[data-cl-drop="favorites"]').waitFor({ state: 'hidden', timeout: 5000 });
      const listBtn = page.locator('button[aria-keyshortcuts="Control+2"]').first();
      const gridBtn = page.locator('button[aria-keyshortcuts="Control+1"]').first();
      await listBtn.click();
      await page.locator('button[aria-keyshortcuts="Control+2"][aria-pressed="true"]').waitFor({ state: 'visible', timeout: 5000 });
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.dispatchEvent(new Event('cyber-hide-tooltips'));
      });
      await page.mouse.move(12, 12);
      await page.waitForTimeout(350);
      await assertScene(
        page,
        ({ closeLabel }) => {
          const activeList = document.querySelector('button[aria-keyshortcuts="Control+2"]')?.getAttribute('aria-pressed') === 'true';
          if (!activeList) return { ok: false, why: 'list view toggle is not active' };
          const favGrid = document.querySelector('[data-cl-drop="favorites"]');
          if (favGrid && favGrid.getClientRects().length > 0) {
            return { ok: false, why: 'favorites section must be collapsed in list view' };
          }
          const cards = document.querySelectorAll('[data-app-card="true"]').length;
          if (cards < 12) return { ok: false, why: `expected >= 12 list rows visible, found ${cards}` };
          const visibleBot = [...document.querySelectorAll('[data-cyberbot-control]')].find((el) => el.getClientRects().length > 0);
          if (!visibleBot) return { ok: false, why: 'CyberBot avatar is missing in list view' };
          const rail = document.querySelector('.launcher-right-sidebar')?.getBoundingClientRect();
          if (rail && visibleBot.getBoundingClientRect().right > rail.left) {
            return { ok: false, why: 'CyberBot avatar overlaps the right sidebar in list view' };
          }
          const bubbleClose = document.querySelector(`button[aria-label="${closeLabel}"]`);
          if (bubbleClose && bubbleClose.getClientRects().length > 0) {
            return { ok: false, why: 'the CyberBot speech bubble overlaps list view' };
          }
          const tooltips = [...document.querySelectorAll('[role="tooltip"]')].filter((el) => el.getClientRects().length > 0).length;
          if (tooltips > 0) return { ok: false, why: `${tooltips} hover tooltip(s) are open in list view` };
          const dialog = [...document.querySelectorAll('[role="dialog"]')].find((el) => el.getClientRects().length > 0);
          if (dialog) return { ok: false, why: 'an overlay dialog is open over list view' };
          return { ok: true };
        },
        'list view scene',
        { closeLabel: earlyLocale.cyberbot_close_message },
      );
      await capture(page, outDir, `list-view-${lang}.png`, { lang, view: 'list-view' }, manifest);
      await gridBtn.click();
      await page.locator('button[aria-keyshortcuts="Control+1"][aria-pressed="true"]').waitFor({ state: 'visible', timeout: 5000 });
      await favToggle.click();
      await page.locator('[data-cl-drop="favorites"]').waitFor({ state: 'visible', timeout: 5000 });
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.dispatchEvent(new Event('cyber-hide-tooltips'));
      });
      await page.mouse.move(12, 12);
      await page.waitForTimeout(350);

      // Keyboard shortcuts sheet in every surface; the Default shot is the wiki
      // illustration. Verify the localized title, search placeholder and groups
      // before saving pixels.
      const captureShortcutsSheet = async (surface) => {
        await page.keyboard.press('Control+/');
        const shortcutsSheet = page.locator(
          '[role="dialog"][aria-modal="true"][data-cyberbot-obstacle="center"]',
        );
        await shortcutsSheet.waitFor({ state: 'visible', timeout: 8000 });
        const shortcutsTitle = (await shortcutsSheet.locator('h2').first().textContent())?.trim();
        if (shortcutsTitle !== earlyLocale.shortcuts_sheet_title) {
          throw new Error(
            `Shortcuts sheet title failed for ${lang}: expected "${earlyLocale.shortcuts_sheet_title}", got "${shortcutsTitle}"`,
          );
        }
        const searchPlaceholder = await shortcutsSheet
          .locator('input[type="search"]')
          .getAttribute('placeholder');
        if (searchPlaceholder !== earlyLocale.shortcuts_sheet_search_placeholder) {
          throw new Error(
            `Shortcuts search placeholder failed for ${lang}: expected "${earlyLocale.shortcuts_sheet_search_placeholder}", got "${searchPlaceholder}"`,
          );
        }
        const shortcutGroups = await shortcutsSheet.locator('section').count();
        if (shortcutGroups < 5) {
          throw new Error(`Shortcuts sheet shows only ${shortcutGroups} groups for ${lang} (${surface})`);
        }
        await capture(
          page,
          outDir,
          `shortcuts-modal-${lang}-${surface}.png`,
          { lang, surface, view: 'shortcuts-modal' },
          manifest,
        );
        await page.keyboard.press('Escape');
        await shortcutsSheet.waitFor({ state: 'hidden', timeout: 5000 });
      };
      await captureShortcutsSheet('default');

      // Surface twins of the hero in the same session and scene: hide CyberBot on
      // Light surface per suite maintainer instruction until Light contrast is updated.
      for (const surface of ['light', 'gray']) {
        const expectCyberBot = surface !== 'light';
        await applyLiveSurface(page, surface, configPath, expectCyberBot, botToggleLabels);
        await dismissCyberBotMessages(page, earlyLocale.cyberbot_close_message);
        await closeOverlayIfOpen(page);
        if (expectCyberBot) await ensureCyberBotClearOfRail(page);
        await page.evaluate(() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          window.dispatchEvent(new Event('cyber-hide-tooltips'));
        });
        await page.mouse.move(12, 12);
        await page.waitForTimeout(250);
        await assertScene(page, launcherSceneCheck, 'launcher scene', { closeLabel: earlyLocale.cyberbot_close_message, expectCyberBot });
        await capture(page, outDir, `launcher-${surface}-${lang}.png`, { lang, view: `main-${surface}` }, manifest);
        await captureShortcutsSheet(surface);
      }
      await applyLiveSurface(page, 'default', configPath, true, botToggleLabels);
    }

    // 2. Secondary gallery views: Cyber Terminal and the system/storage HUDs,
    // driven through the app's own controls (hotkey and header badges).
    const locale = JSON.parse(
      fs.readFileSync(path.join(import.meta.dirname, '..', 'shared', 'i18n', 'locales', `${lang}.json`), 'utf8'),
    );
    // The CyberBot speech bubble types a marquee message; dismiss it before
    // capturing so the gallery never shows a half-typed sentence. Its close
    // button has its own label, distinct from the HUD drawer's.
    const dismissToast = async () => {
      const close = page.locator(`button[aria-label="${locale.cyberbot_close_message}"]`).first();
      if (await close.isVisible().catch(() => false)) await clickWithoutPointer(close);
      await page.waitForTimeout(250);
    };

    await page.keyboard.press('Control+j');
    await page.waitForSelector('[data-cyber-terminal]', { state: 'visible', timeout: 8000 });
    // Run real commands so the terminal shows output, not a bare prompt, and
    // keep everything neutral: `cd C:\` moves the cwd chip off the capture
    // machine's home path, and the ISO date format avoids leaking the system
    // locale into the other language's capture (SUITE-CAPTURES). Wait for the
    // shell prompt instead of fixed sleeps: typing before the PTY is ready
    // loses the commands and leaves the private home path on screen.
    await page.waitForFunction(
      () => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('PS '),
      null,
      { timeout: 20000 },
    );
    await page.evaluate(() => {
      document.querySelector('[data-cyber-terminal] .xterm-helper-textarea')?.focus();
    });
    // Move into the repo root (unless it contains a private Users\<name> path),
    // then Clear-Host so no prompt line exposes the capture machine's profile.
    const repoRoot = path.resolve(import.meta.dirname, '..');
    const safeCwd = /Users\\[^\\\s]+/i.test(repoRoot) ? 'C:\\' : repoRoot;
    await page.keyboard.type(`cd "${safeCwd}"`);
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      (cwd) => (document.querySelector('[data-cyber-terminal]')?.textContent ?? '').toLowerCase().includes(`ps ${cwd.toLowerCase()}>`),
      safeCwd,
      { timeout: 15000 },
    );
    await page.keyboard.type('Clear-Host');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    await page.keyboard.type('git log -n 4 --oneline');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    await page.keyboard.type('npm run test:assets');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => {
        const text = document.querySelector('[data-cyber-terminal]')?.textContent ?? '';
        return text.includes('pass 5') && text.includes('fail 0');
      },
      null,
      { timeout: 25000 },
    );
    await page.keyboard.type('node -v; git status -sb | Select-Object -First 1');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => (document.querySelector('[data-cyber-terminal]')?.textContent ?? '').includes('## '),
      null,
      { timeout: 10000 },
    );
    await page.waitForTimeout(300);
    await assertScene(
      page,
      () => {
        const text = document.querySelector('[data-cyber-terminal]')?.textContent ?? '';
        if (!text.includes('pass 5') || !text.includes('fail 0')) {
          return { ok: false, why: 'the npm run test:assets summary is missing' };
        }
        if (!text.includes('## ')) return { ok: false, why: 'the git status branch header is missing' };
        if (/Users\\[^\\\s]+/i.test(text)) return { ok: false, why: 'a private home path is visible in the terminal' };
        return { ok: true };
      },
      'terminal scene',
    );
    // CyberBot retires itself from the terminal after a short delay: wait for
    // the app's own parked state so the capture never shows the avatar.
    await page.waitForSelector('[data-cyberbot-context-parked="true"]', { state: 'attached', timeout: 8000 });
    await dismissToast();
    await page.mouse.move(12, 12);
    await capture(page, outDir, `terminal-${lang}.png`, { lang, view: 'terminal' }, manifest);
    if (onlyView === 'terminal') return;
    // The close hotkey is captured inside the container, so refocus it after
    // the bubble dismissal moved focus to the close button.
    await page.locator('[data-cyber-terminal]').click();
    await page.keyboard.press('Control+j');
    await page.waitForSelector('[data-cyber-terminal]', { state: 'hidden', timeout: 5000 }).catch(() => {});

    for (const [badge, title, filename] of [
      [locale.hud_system, locale.hud_system_title, `system-${lang}.png`],
      [locale.hud_storage, locale.hud_storage_title, `storage-${lang}.png`],
    ]) {
      await page.locator(`button[aria-label="${badge}"]`).first().click();
      await page.getByText(title, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 });
      await page.waitForTimeout(600);
      await dismissToast();
      await page.mouse.move(12, 12);
      await page.waitForTimeout(200);
      await capture(page, outDir, filename, { lang, view: filename.split('-')[0] }, manifest);
      // Close the drawer through its own header button; the HUDs have no
      // scrim, and the bubble close shares the tooltip label only nowhere.
      await page
        .locator(`div.fixed.right-0 button[aria-label="${locale.tooltip_close}"]`)
        .first()
        .click();
      await page.waitForTimeout(400);
    }

    // 3. Settings -> General and Appearance. Captured before the float
    // windows: hiding and re-showing the main window destabilizes focus,
    // and the settings capture needs it stable.
    await page.keyboard.press('Control+,');
    const settingsPanel = page.locator('.settings-panel');
    await settingsPanel.waitFor({ state: 'visible', timeout: 10000 });
    await settingsPanel.locator('[role="tab"][aria-selected="true"]').waitFor({ state: 'visible' });
    await dismissToast();
    await page.mouse.move(12, 12);
    await page.waitForTimeout(250);
    await assertSettingsGeneralScene(page, lang, locale);
    await capture(page, outDir, `settings-general-${lang}.png`, { lang, view: 'settings-general' }, manifest);

    await page.locator('#settings-tab-appearance').click();
    await page.waitForTimeout(350);
    await assertScene(
      page,
      (expected) => {
        const panel = document.querySelector('.settings-panel');
        const active = panel?.querySelector('[role="tab"][aria-selected="true"]');
        const section = panel?.querySelector('#settings-panel-appearance');
        if (!panel || active?.id !== 'settings-tab-appearance' || !section || section.hidden) {
          return { ok: false, why: 'the Appearance tab is not active' };
        }
        const title = panel.querySelector('.settings-page-title')?.textContent?.trim();
        if (title !== expected.title) return { ok: false, why: `page title ${JSON.stringify(title)}` };
        return { ok: true };
      },
      'settings appearance scene',
      { title: locale.tab_appearance },
    );
    await dismissToast();
    await capture(page, outDir, `settings-appearance-${lang}.png`, { lang, view: 'settings-appearance' }, manifest);

    // Preset background picker, further down the Appearance tab. Align the
    // heading to the top of the scrolling content so the grid is in frame.
    await dismissToast();
    await page.getByText(locale.app_bg_presets, { exact: true }).evaluate((el) => {
      el.scrollIntoView({ block: 'start' });
    });
    await page.waitForTimeout(450);
    await dismissToast();
    await assertScene(
      page,
      () => {
        const presets = [...document.querySelectorAll('.settings-panel button[class*="aspect-video"]')];
        const visible = presets.filter((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().bottom <= window.innerHeight);
        if (visible.length < 2) return { ok: false, why: 'the preset background grid is not in frame' };
        return { ok: true };
      },
      'settings presets scene',
    );
    await capture(page, outDir, `settings-presets-${lang}.png`, { lang, view: 'settings-presets' }, manifest);
    await page.keyboard.press('Escape');

    // 4. Desktop CyberBot companion with its search bubble open, then closed
    // again so the float never leaks into later captures. The companion only
    // presents while the launcher window is hidden, so hide it around this.
    await app.evaluate(() => globalThis.__cyberLauncherShots?.hideLauncher());
    await page.waitForTimeout(400);
    await app.evaluate(() => globalThis.__cyberLauncherShots?.openCompanionSearch());
    // openSearch expands the session: the avatar window also loads the page,
    // so wait for both windows (hash #bubble and #avatar) and composite them.
    await captureDesktopCompanion(app, outDir, `cyberbot-${lang}.png`, lang, manifest, WEBSITE_CANVAS_COLOR, transparentFloats);
    await app.evaluate(() => globalThis.__cyberLauncherShots?.toggleCompanion());
    await app.evaluate(() => globalThis.__cyberLauncherShots?.showLauncher());
    await page.waitForTimeout(400);

    // 5. Custom tray menu with the Quick Launch flyout open. The window is
    // transparent, so it composites over the canvas like the companion.
    // The launcher stays hidden while the tray menu is open (its real use):
    // the menu destroys itself on blur, and a visible launcher steals focus
    // back mid-capture.
    await app.evaluate(() => globalThis.__cyberLauncherShots?.hideLauncher());
    await page.waitForTimeout(400);
    const captureTrayScene = async (view, filename, canvas) => {
      await app.evaluate(() => globalThis.__cyberLauncherShots?.showTrayMenu());
      const trayPage = await waitForWindowBy(app, 'tray-menu.html');
      await trayPage.waitForLoadState('domcontentloaded');
      for (let attempt = 0; attempt < 6; attempt++) {
        const released = await trayPage
          .evaluate(() => !document.querySelector('#stage')?.classList.contains('is-offscreen'))
          .catch(() => false);
        if (released) break;
        await new Promise((r) => setTimeout(r, 500));
        await app.evaluate(() => globalThis.__cyberLauncherShots?.revealTrayMenu());
      }
      await trayPage.waitForSelector('#stage:not(.is-offscreen)', { state: 'visible', timeout: 10000 });
      // The prewarmed window first renders with the default flyout side; wait
      // for the positioned state (main card left, flyout right) before hover.
      await trayPage.waitForFunction(
        () => document.querySelector('#stage')?.dataset.flyoutSide === 'right',
        null,
        { timeout: 10000 },
      );
      await trayPage.hover('[data-flyout-trigger="recents"]').catch(async () => {
        await trayPage.hover('[data-flyout-trigger]').catch(() => {});
      });
      await trayPage.waitForSelector('#flyoutRecents:not([aria-hidden="true"])', { state: 'visible', timeout: 5000 });
      // Match installed release chrome: hide the dev-only header badge in published captures.
      await trayPage.evaluate(() => {
        document.querySelectorAll('.head-dev').forEach((el) => el.remove());
      });
      await trayPage.waitForTimeout(450);
      const stillOpen = await trayPage
        .evaluate(() => {
          const el = document.getElementById('flyoutRecents');
          return !!el && el.getAttribute('aria-hidden') !== 'true' && el.getClientRects().length > 0;
        })
        .catch(() => false);
      if (!stillOpen) {
        await trayPage.hover('[data-flyout-trigger="recents"]');
        await trayPage.waitForSelector('#flyoutRecents:not([aria-hidden="true"])', { state: 'visible', timeout: 5000 });
        await trayPage.waitForTimeout(450);
      }
      // SUITE-CAPTURES: the flyout must sit aligned with the row that opened
      // it (clamped inside its slot), never floating at the card edge. Measured
      // on the same basis the app positions with: its inline top and offsetHeight.
      const alignment = await trayPage.evaluate(() => {
        const trigger = document.querySelector('[data-flyout-trigger="recents"]');
        const flyout = document.getElementById('flyoutRecents');
        if (!trigger || !flyout || !flyout.parentElement) return null;
        const slotRect = flyout.parentElement.getBoundingClientRect();
        const triggerRect = trigger.getBoundingClientRect();
        const maxTop = Math.max(0, slotRect.height - flyout.offsetHeight);
        const expected = Math.min(Math.max(triggerRect.top - slotRect.top, 0), maxTop);
        const actual = flyout.style.top ? parseFloat(flyout.style.top) : null;
        return { actual, expected };
      });
      if (!alignment || alignment.actual === null || Math.abs(alignment.actual - alignment.expected) > 2) {
        throw new Error(`Capture assertion failed: tray flyout is not aligned with its trigger row (top ${alignment?.actual}px, expected ${alignment?.expected}px).`);
      }
      await captureFloatWindow(trayPage, outDir, filename, lang, view, manifest, canvas, transparentFloats);
      await app.evaluate(() => globalThis.__cyberLauncherShots?.hideTrayMenu());
      await page.waitForTimeout(300);
    };
    await captureTrayScene('tray-menu', `tray-menu-${lang}.png`);
    // Surface twins: switch the live surface first; the tray state payload
    // carries it on the next show, and each canvas matches its surface.
    for (const surface of ['light', 'gray']) {
      await applyLiveSurface(page, surface, configPath);
      await captureTrayScene(`tray-menu-${surface}`, `tray-menu-${surface}-${lang}.png`, SURFACE_CANVAS[surface]);
    }
    await applyLiveSurface(page, 'default', configPath);
    await app.evaluate(() => globalThis.__cyberLauncherShots?.showLauncher());
    await page.waitForTimeout(300);

    if (webpOut) {
      await exportWebsiteWebp(outDir, webpOut, lang, 'main', `launcher-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'main-light', `launcher-light-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'main-gray', `launcher-gray-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'list-view', `list-view-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'terminal', `terminal-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'system', `system-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'storage', `storage-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'settings', `settings-general-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'cyberbot', `cyberbot-${lang}.png`, null);
      await exportWebsiteWebp(outDir, webpOut, lang, 'tray-menu', `tray-menu-${lang}.png`, null);
      await exportWebsiteWebp(outDir, webpOut, lang, 'tray-menu-light', `tray-menu-light-${lang}.png`, null);
      await exportWebsiteWebp(outDir, webpOut, lang, 'tray-menu-gray', `tray-menu-gray-${lang}.png`, null);
    }
  } finally {
    if (app) await app.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(process.cwd(), opts.out);
  fs.mkdirSync(outDir, { recursive: true });

  const manifest = [];
  const webpOut = opts.webp ? path.resolve(process.cwd(), opts.webp) : null;
  for (const lang of opts.langs) {
    await captureLang(lang, outDir, manifest, webpOut, opts.transparentFloats, opts.only);
  }

  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({ app: 'CyberLauncher', generatedAt: new Date().toISOString(), shots: manifest }, null, 2),
  );
  console.log(`Done: ${manifest.length} screenshots written to ${outDir}`);
}

export function isCaptureShotsDirectRun(entryPath = process.argv[1], moduleUrl = import.meta.url) {
  if (!entryPath) return false;
  try {
    const entry = fs.realpathSync.native(path.resolve(entryPath));
    const self = fs.realpathSync.native(fileURLToPath(moduleUrl));
    return process.platform === 'win32' ? entry.toLowerCase() === self.toLowerCase() : entry === self;
  } catch {
    return moduleUrl === pathToFileURL(path.resolve(entryPath)).href;
  }
}

if (isCaptureShotsDirectRun()) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
