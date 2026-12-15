import { pathToFileURL } from 'node:url';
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
  }
  if (!opts.langs.length) throw new Error(`No valid languages specified. Supported: ${SUPPORTED_LANGS.join(', ')}`);
  return opts;
}

/** Published gallery dimensions for the maximized workspace views. */
export const WEBSITE_PUBLISH = { width: 1920, height: 1043 };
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

/** Captures a transparent float window over the app canvas token. */
async function captureFloatWindow(win, outDir, filename, lang, view, manifest, canvas = WEBSITE_CANVAS_COLOR) {
  const alphaPath = path.join(outDir, `.alpha-${view}-${lang}.png`);
  await win.screenshot({ path: alphaPath, omitBackground: true });
  const sharp = (await import('sharp')).default;
  const finalPath = path.join(outDir, filename);
  await sharp(alphaPath).flatten({ background: canvas }).png().toFile(finalPath);
  fs.rmSync(alphaPath, { force: true });
  const stat = fs.statSync(finalPath);
  manifest.push({ file: filename, lang, view, bytes: stat.size });
  console.log(`Captured ${filename} (${Math.round(stat.size / 1024)} KB)`);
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
 * Switches the live surface and waits for the shell attribute (and its
 * first-paint token) to follow. The config file is patched directly: the
 * main process only broadcasts reload-config for external file changes
 * (its own saves are suppressed as self-triggered), so this takes the same
 * path a second instance changing the surface would. Fails loudly when
 * the switch is ignored, so a dark frame can never publish under a Light
 * or Gray name (CyberTray applyLiveSurface pattern).
 */
async function applyLiveSurface(page, surface, configPath) {
  // The watcher drops file events that land while the app itself is saving,
  // so re-patch a few times instead of trusting a single write.
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    cfg.surfaceTheme = surface;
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
  await page.waitForTimeout(400);
}

/**
 * Launch history for the throwaway profile: repeated entries rank the
 * most-used panel and recent timestamps fill the most-recent panel, so the
 * featured capture never shows empty placeholder panels.
 */
function seedHistoryFor(lang) {
  const es = lang === 'es';
  const names = es
    ? [['Calculadora', 8], ['Bloc de notas', 5], ['Paint', 3], ['PowerShell', 4], ['Explorador de archivos', 2], ['Información del sistema', 1]]
    : [['Calculator', 8], ['Notepad', 5], ['Paint', 3], ['PowerShell', 4], ['File Explorer', 2], ['System Info', 1]];
  const paths = [
    'C:\\Windows\\System32\\calc.exe',
    'C:\\Windows\\System32\\notepad.exe',
    'C:\\Windows\\system32\\mspaint.exe',
    'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
    'C:\\Windows\\explorer.exe',
    'C:\\Windows\\System32\\msinfo32.exe',
  ];
  const now = Date.now();
  const items = [];
  names.forEach(([name, count], appIndex) => {
    for (let k = 0; k < count; k++) {
      items.push({
        id: `hist-${appIndex}-${k}`,
        name,
        path: paths[appIndex],
        type: 'app',
        timestamp: now - (appIndex * 7 + k * 3) * 60_000,
      });
    }
  });
  return items;
}

/** Hero scene contract shared by the Default capture and its surface twins. */
function launcherSceneCheck(closeLabel) {
  const categories = document.querySelector('[data-categories-scroll="true"]');
  const cards = document.querySelectorAll('[data-app-card="true"]').length;
  const recentsBox = document.querySelector('[class~="group/recents"]');
  const mostusedBox = document.querySelector('[class~="group/mostused"]');
  const floor = document.querySelector('[data-cyberbot-floor]');
  const recents = document.querySelectorAll('[class~="group/recents"] button[data-access-marquee-card="true"]').length;
  const mostused = document.querySelectorAll('[class~="group/mostused"] button[data-access-marquee-card="true"]').length;
  if (!categories) return { ok: false, why: 'the categories sidebar is missing' };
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
  return { ok: true };
}

async function captureLang(lang, outDir, manifest, webpOut) {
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
    await configureBounds(app, 1280, 800);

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
      await onboardingClose.click().catch(() => {});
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
    await page.evaluate((items) => {
      localStorage.setItem('cyber_launch_history', JSON.stringify(items));
    }, seedHistoryFor(lang));

    // Most-used ranks apps by the usage stored in the native config, and the
    // main process keeps that config in memory: patching the file under a
    // running app gets overwritten on the next save. Close the app, patch the
    // file on disk, then relaunch so the boot read carries the seeded usage.
    await app.close();
    app = null;
    const usageCounts = [9, 6, 4, 3, 2, 1];
    const configPath = path.join(dataDir, 'cyber-launcher-config.json');
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      // Keep system-alert bubbles out of every capture on this profile.
      cfg.systemAlertsEnabled = false;
      cfg.diskAlertsEnabled = false;
      cfg.ramAlertsEnabled = false;
      const holder = Array.isArray(cfg.apps) ? cfg : (cfg.settings && Array.isArray(cfg.settings.apps) ? cfg.settings : null);
      if (holder) {
        holder.apps.forEach((app, index) => {
          if (index < usageCounts.length) app.usage = usageCounts[index];
        });
        fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf8');
      }
    } catch { /* keep defaults if the config is unreadable */ }
    app = await electron.launch({
      args: [path.resolve(import.meta.dirname, '..')],
      env,
    });
    page = await waitForMainWindow(app);
    await configureBounds(app, 1280, 800);
    await page.locator('[data-app-card="true"]').first().waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(450);
    // Dismiss any CyberBot speech bubble (e.g. a low-disk system alert on
    // the capture machine) so it never overlaps the featured capture.
    const earlyLocale = JSON.parse(
      fs.readFileSync(path.join(import.meta.dirname, '..', 'shared', 'i18n', 'locales', `${lang}.json`), 'utf8'),
    );
    const earlyClose = page.locator(`button[aria-label="${earlyLocale.cyberbot_close_message}"]`).first();
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!(await earlyClose.isVisible().catch(() => false))) break;
      await earlyClose.click().catch(() => {});
      await page.waitForFunction(
        (label) => {
          const el = document.querySelector(`button[aria-label="${label}"]`);
          return !el || el.getClientRects().length === 0;
        },
        earlyLocale.cyberbot_close_message,
        { timeout: 3000 },
      ).catch(() => {});
      await page.waitForTimeout(300);
    }

    // The featured composition must show the categories sidebar, shortcut
    // cards, populated recents and most-used panels and the taskbar floor.
    await assertScene(page, launcherSceneCheck, 'launcher scene', earlyLocale.cyberbot_close_message);
    await capture(page, outDir, `launcher-${lang}.png`, { lang, view: 'launcher' }, manifest);

    // Surface twins of the hero in the same session and scene (the website
    // featured diagonal splits main/main-light): switch live, re-assert the
    // scene, capture, then return to Default for every later shot.
    for (const surface of ['light', 'gray']) {
      await applyLiveSurface(page, surface, configPath);
      const twinClose = page.locator(`button[aria-label="${earlyLocale.cyberbot_close_message}"]`).first();
      for (let attempt = 0; attempt < 3; attempt++) {
        if (!(await twinClose.isVisible().catch(() => false))) break;
        await twinClose.click().catch(() => {});
        await page.waitForTimeout(300);
      }
      await assertScene(page, launcherSceneCheck, 'launcher scene', earlyLocale.cyberbot_close_message);
      await capture(page, outDir, `launcher-${surface}-${lang}.png`, { lang, view: `main-${surface}` }, manifest);
    }
    await applyLiveSurface(page, 'default', configPath);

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
      if (await close.isVisible().catch(() => false)) await close.click();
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
    // Move off the home path first, then Clear-Host so no prompt line exposes
    // the capture machine's profile path (SUITE-CAPTURES).
    await page.keyboard.type('cd C:\\');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('PS C:\\>'),
      null,
      { timeout: 10000 },
    );
    await page.keyboard.type('Clear-Host');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    await page.keyboard.type('Get-Date -Format "yyyy-MM-dd HH:mm"; 1..3 | ForEach-Object { "step {0} ok" -f $_ }');
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('step 3 ok'),
      null,
      { timeout: 10000 },
    );
    await assertScene(
      page,
      () => {
        const text = document.querySelector('[data-cyber-terminal]')?.textContent ?? '';
        if (!text.includes('step 3 ok')) return { ok: false, why: 'the terminal command output is missing' };
        if (/Users\\[^\\\s]+/.test(text)) return { ok: false, why: 'a private home path is visible in the terminal' };
        return { ok: true };
      },
      'terminal scene',
    );
    await dismissToast();
    await capture(page, outDir, `terminal-${lang}.png`, { lang, view: 'terminal' }, manifest);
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
    const activeTab = page.locator('button[aria-current="true"]');
    await activeTab.waitFor({ state: 'visible' });
    await dismissToast();
    await capture(page, outDir, `settings-general-${lang}.png`, { lang, view: 'settings-general' }, manifest);

    const tabs = activeTab.locator('..').locator('button');
    await tabs.nth(1).click();
    await page.waitForTimeout(250);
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
    // so wait for the bubble window specifically (hash #bubble).
    const botPage = await waitForWindowBy(app, 'cyberbot-desktop.html#bubble', 10000);
    await botPage.waitForLoadState('domcontentloaded');
    // The transparent bubble mounts only once both renderer halves report
    // ready; capture after it is actually on screen and painted.
    await waitForWindowVisible(app, 'cyberbot-desktop.html#bubble');
    await botPage.waitForTimeout(800);
    await captureFloatWindow(botPage, outDir, `cyberbot-${lang}.png`, lang, 'cyberbot', manifest);
    await app.evaluate(() => globalThis.__cyberLauncherShots?.toggleCompanion());
    await app.evaluate(() => globalThis.__cyberLauncherShots?.showLauncher());
    await page.waitForTimeout(400);

    // 5. Custom tray menu with the Quick Launch flyout open. The window is
    // transparent, so it composites over the canvas like the companion.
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
      await trayPage.hover('[data-flyout-trigger="suite"]').catch(async () => {
        await trayPage.hover('[data-flyout-trigger]').catch(() => {});
      });
      await trayPage.waitForSelector('#flyoutSuite:not([aria-hidden="true"])', { state: 'visible', timeout: 5000 });
      await trayPage.waitForTimeout(450);
      // SUITE-CAPTURES: the flyout must sit aligned with the row that opened
      // it (clamped inside its slot), never floating at the card edge. Measured
      // on the same basis the app positions with: its inline top and offsetHeight.
      const alignment = await trayPage.evaluate(() => {
        const trigger = document.querySelector('[data-flyout-trigger="suite"]');
        const flyout = document.getElementById('flyoutSuite');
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
      await captureFloatWindow(trayPage, outDir, filename, lang, view, manifest, canvas);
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

    if (webpOut) {
      await exportWebsiteWebp(outDir, webpOut, lang, 'main', `launcher-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'main-light', `launcher-light-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'main-gray', `launcher-gray-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'terminal', `terminal-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'system', `system-${lang}.png`);
      await exportWebsiteWebp(outDir, webpOut, lang, 'storage', `storage-${lang}.png`);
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
    await captureLang(lang, outDir, manifest, webpOut);
  }

  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({ app: 'CyberLauncher', generatedAt: new Date().toISOString(), shots: manifest }, null, 2),
  );
  console.log(`Done: ${manifest.length} screenshots written to ${outDir}`);
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
