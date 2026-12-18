#!/usr/bin/env node
/**
 * Desktop end-to-end check for CyberLauncher (Electron + Playwright).
 *
 * It drives the real built app against an isolated profile, never the user's:
 *
 * 1. First launch on a fresh temporary profile -> complete onboarding with real
 *    clicks, which makes the app write its own configuration file.
 * 2. Close it, seed a real shortcut row into that configuration and relaunch,
 *    so the test data comes from the app's own store, not from the machine.
 * 3. Add another shortcut through the UI (Ctrl+N, typing, right-click on a text
 *    field to open the app's context menu, Enter/click to submit).
 * 4. Assert the final effect in the persisted configuration, not only in the DOM,
 *    then relaunch once more to prove it survives a restart.
 *
 * The temporary profile is removed in a finally block, also when a step fails.
 *
 * Usage:
 *   node tests/e2e/launcher.e2e.mjs                 # built app, English
 *   node tests/e2e/launcher.e2e.mjs --lang=es       # built app, Spanish
 *   node tests/e2e/launcher.e2e.mjs --packaged      # release/win-unpacked build
 *   node tests/e2e/launcher.e2e.mjs --packaged --lang=es
 *   node tests/e2e/launcher.e2e.mjs --exe=<app.exe>  # any packaged executable
 *
 * `npm run test:e2e` builds first. The packaged variant expects an unpacked
 * build already produced by `npx electron-builder --win dir`.
 */
import { _electron as electron } from '@playwright/test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONFIG_FILE_NAME = 'cyber-launcher-config.json';
const FAILURE_SCREENSHOT = path.join(repoRoot, 'test-results', 'e2e-failure.png');

// Single source of truth for shipped languages, shared with the app itself.
const LANGUAGE_REGISTRY = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'shared', 'i18n', 'languages.json'), 'utf8'),
);
const PACKAGED_EXE = path.join(repoRoot, 'release', 'win-unpacked', 'CyberLauncher.exe');

function parseArgs(argv) {
  const options = { lang: 'en', packaged: false, exe: null };
  for (const argument of argv) {
    if (argument === '--packaged') options.packaged = true;
    else if (argument.startsWith('--lang=')) options.lang = argument.slice('--lang='.length);
    else if (argument.startsWith('--exe=')) options.exe = argument.slice('--exe='.length);
    else throw new Error(`Unknown argument "${argument}". Use --lang=<code>, --packaged and/or --exe=<path>.`);
  }
  if (options.exe) options.packaged = true;
  if (!LANGUAGE_REGISTRY.languages.some((entry) => entry.code === options.lang)) {
    throw new Error(
      `Unknown language "${options.lang}". Supported: ${LANGUAGE_REGISTRY.languages.map((entry) => entry.code).join(', ')}`,
    );
  }
  return options;
}

const SEEDED_APP = {
  name: 'E2E Seeded Notepad',
  path: 'C:\\Windows\\System32\\notepad.exe',
  color: 'text-cyan-400',
};
const ADDED_APP = {
  name: 'E2E Added Calculator',
  path: 'C:\\Windows\\System32\\calc.exe',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(`[e2e] ${message}`);

function readConfig(configPath) {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    return null;
  }
}

async function waitForConfig(configPath, predicate, label, timeoutMs = 20000) {
  const started = Date.now();
  let last = null;
  while (Date.now() - started < timeoutMs) {
    last = readConfig(configPath);
    if (last && predicate(last)) return last;
    await sleep(150);
  }
  throw new Error(
    `Timed out waiting for the persisted config to satisfy "${label}". ` +
      `Last readable keys: ${last ? Object.keys(last).join(', ') : 'none (file missing or unreadable)'}`,
  );
}

async function closeApp(app) {
  if (!app) return;
  const child = app.process();
  // The window close handler only hides to the tray, so close() can never
  // resolve on its own; the config is already on disk when this is called.
  try {
    await Promise.race([app.close(), sleep(5000)]);
  } catch {
    // The app may already be gone.
  }
  try {
    // The evaluate reply may never arrive once the app exits; bound it.
    await Promise.race([app.evaluate(({ app: electronApp }) => electronApp.exit(0)), sleep(5000)]);
  } catch {
    // Already closed, or the connection is gone.
  }
  try {
    child?.kill();
  } catch {
    // Already exited.
  }
  if (child && child.exitCode === null && child.signalCode === null) {
    // child.kill() can be ignored on Windows; target only this app's tree.
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  // Give the process tree time to release the profile files before deleting it.
  if (child && child.exitCode === null && child.signalCode === null) {
    await Promise.race([new Promise((resolve) => child.once('exit', resolve)), sleep(10000)]);
    if (child.exitCode === null && child.signalCode === null) {
      console.error(`[e2e] WARNING: app process ${child.pid} did not exit`);
    }
  }
}

async function dismissCyberBotBubble(page, locale) {
  const close = page.locator(`button[aria-label="${locale.cyberbot_close_message}"]`).first();
  if (!(await close.isVisible().catch(() => false))) return;
  await close.click().catch(() => {});
  await close.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
}

async function main() {
  const { lang, packaged, exe } = parseArgs(process.argv.slice(2));
  const language = LANGUAGE_REGISTRY.languages.find((entry) => entry.code === lang);
  const locale = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'shared', 'i18n', 'locales', `${lang}.json`), 'utf8'),
  );
  const executable = exe ? path.resolve(exe) : PACKAGED_EXE;
  const variant = `${packaged ? (exe ? 'installed' : 'packaged') : 'built'} / ${lang}`;

  if (packaged) {
    assert.ok(fs.existsSync(executable), `Missing ${executable}. Build or install the app first.`);
  } else {
    for (const relative of ['dist/index.html', 'dist-electron/main.js']) {
      assert.ok(fs.existsSync(path.join(repoRoot, relative)), `Missing ${relative}. Run "npm run build" first.`);
    }
  }

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-e2e-'));
  const configPath = path.join(dataDir, CONFIG_FILE_NAME);
  let app = null;
  let page = null;

  const launch = async () => {
    const env = { ...process.env, CYBERLAUNCHER_USER_DATA_DIR: dataDir };
    // Force the built renderer/main pair and a plain Electron process.
    delete env.ELECTRON_RUN_AS_NODE;
    delete env.VITE_DEV_SERVER_URL;
    app = await electron.launch(
      packaged ? { executablePath: executable, args: [], env } : { args: [repoRoot], env },
    );
    // The preloaded desktop CyberBot can appear first. A new window may also
    // still be at about:blank when Playwright reports its creation.
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      const launcher = app.windows().find(candidate => /\/index\.html(?:[?#]|$)/.test(candidate.url()));
      if (launcher) {
        launcher.on('pageerror', (error) => console.error('[e2e][renderer error]', error));
        await launcher.waitForLoadState('domcontentloaded');
        return launcher;
      }
      await sleep(50);
    }
    throw new Error(`Launcher window missing. Open URLs: ${app.windows().map(candidate => candidate.url()).join(', ')}`);
  };

  try {
    log(`variant: ${variant}`);
    log(`isolated profile: ${dataDir}`);

    // ---- Phase 1: first launch creates the app's own configuration ----
    page = await launch();
    const reportedUserData = await app.evaluate(({ app: electronMainApp }) => electronMainApp.getPath('userData'));
    assert.equal(
      path.resolve(reportedUserData),
      path.resolve(dataDir),
      'the app must run on the isolated test profile, never the user profile',
    );

    const onboarding = page.locator('[role="dialog"][aria-labelledby="onboarding-title"]');
    await onboarding.waitFor({ state: 'visible', timeout: 30000 });
    await dismissCyberBotBubble(page, locale);
    await onboarding.locator('button[aria-pressed]', { hasText: language.nativeName }).click();
    await onboarding.locator('button[type="submit"]').click();
    await onboarding.waitFor({ state: 'hidden', timeout: 15000 });
    log('onboarding completed with real clicks');

    await waitForConfig(
      configPath,
      (config) => config.onboardingCompleted === true && config.language === lang,
      `onboarding completed and language "${lang}" persisted`,
    );
    await closeApp(app);
    app = null;
    page = null;

    // ---- Phase 2: seed a real shortcut row, then relaunch ----
    const initial = readConfig(configPath);
    assert.ok(initial, 'the app must have written its configuration on first launch');
    const categoryName =
      initial.categories?.find((category) => category.id === 'uncategorized')?.name ??
      initial.categories?.[0]?.name ??
      'Uncategorized';
    const seededConfig = {
      ...initial,
      // Keep OS-dependent alert bubbles out of the interaction surface.
      systemAlertsEnabled: false,
      diskAlertsEnabled: false,
      ramAlertsEnabled: false,
      apps: [
        ...(Array.isArray(initial.apps) ? initial.apps : []),
        {
          id: 1700000000001,
          name: SEEDED_APP.name,
          path: SEEDED_APP.path,
          category: categoryName,
          color: SEEDED_APP.color,
          isFav: false,
          usage: 0,
          isAdmin: false,
        },
      ],
    };
    fs.writeFileSync(configPath, JSON.stringify(seededConfig, null, 2), 'utf8');

    page = await launch();
    const seededCard = page.locator('[data-app-card="true"]').filter({ hasText: SEEDED_APP.name });
    await seededCard.waitFor({ state: 'visible', timeout: 30000 });
    log('seeded shortcut is rendered after relaunch');

    // ---- Phase 3: add a shortcut through real UI events ----
    await page.keyboard.press('Control+n');
    const drawer = page.locator('[role="dialog"][aria-labelledby="app-drawer-title"]');
    await drawer.waitFor({ state: 'visible', timeout: 15000 });

    const nameInput = drawer.getByPlaceholder(locale.app_name_placeholder);
    await nameInput.click();
    await page.keyboard.type(ADDED_APP.name);

    // Right click must open the app's own styled text menu, not the Chromium one.
    await nameInput.click({ button: 'right' });
    const textMenu = page.locator('[data-text-field-context-menu]');
    await textMenu.waitFor({ state: 'visible', timeout: 5000 });
    await textMenu.locator('[role="menuitem"]').filter({ hasText: locale.text_menu_select_all }).click();
    const selection = await nameInput.evaluate((element) => ({
      start: element.selectionStart,
      end: element.selectionEnd,
      length: element.value.length,
    }));
    assert.deepEqual(selection, { start: 0, end: ADDED_APP.name.length, length: ADDED_APP.name.length });
    log('right-click text menu selected the field contents');

    const pathInput = drawer.getByPlaceholder(locale.app_path_placeholder);
    await pathInput.click();
    await page.keyboard.type(ADDED_APP.path);

    await drawer.getByRole('button', { name: `${locale.app_add_submit} ${locale.key_enter}`, exact: true }).click();
    await drawer.waitFor({ state: 'hidden', timeout: 15000 });
    await page.locator('[data-app-card="true"]').filter({ hasText: ADDED_APP.name }).waitFor({ state: 'visible', timeout: 15000 });
    log('shortcut added through the drawer');

    // ---- Phase 4: the effect must land in the app's store ----
    const persisted = await waitForConfig(
      configPath,
      (config) => (config.apps ?? []).some((entry) => entry.name === ADDED_APP.name),
      `shortcut "${ADDED_APP.name}" persisted`,
    );
    const persistedMatches = persisted.apps.filter((entry) => entry.name === ADDED_APP.name);
    assert.equal(persistedMatches.length, 1, 'the shortcut must be stored exactly once');
    assert.equal(persistedMatches[0].path, ADDED_APP.path);
    assert.ok(
      persisted.apps.some((entry) => entry.name === SEEDED_APP.name),
      'the seeded shortcut must still be in the store',
    );

    // ---- Phase 5: change a setting through the Settings panel ----
    await page.keyboard.press('Control+,');
    const settings = page.locator('[role="dialog"][aria-labelledby="settings-title"]');
    await settings.waitFor({ state: 'visible', timeout: 15000 });
    await dismissCyberBotBubble(page, locale);
    await settings.getByRole('button', { name: locale.tab_appearance, exact: true }).click();
    const clockToggle = settings.getByRole('switch', { name: locale.sys_show_header_clock });
    assert.equal(
      await clockToggle.getAttribute('aria-checked'),
      'false',
      'the header clock must start hidden on a fresh profile',
    );
    await clockToggle.click();
    assert.equal(await clockToggle.getAttribute('aria-checked'), 'true');

    const html = page.locator('html');
    assert.equal(
      await html.getAttribute('data-surface'),
      'default',
      'a fresh profile must start on the default surface theme',
    );
    const surfaceGroup = settings.locator('[role="group"][aria-labelledby="settings-surface-theme"]');
    const surfaceToken = () =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--color-surface-0').trim(),
      );
    const seenTokens = new Set([await surfaceToken()]);
    for (const [theme, label] of [
      ['gray', locale.app_surface_gray],
      ['light', locale.app_surface_light],
    ]) {
      await surfaceGroup.getByRole('button', { name: label, exact: true }).click();
      assert.equal(await html.getAttribute('data-surface'), theme, `the ${theme} surface theme must apply immediately`);
      const token = await surfaceToken();
      assert.ok(
        token && !seenTokens.has(token),
        `the ${theme} theme must remap the surface tokens, not only the attribute`,
      );
      seenTokens.add(token);
    }
    log('surface themes applied through the settings panel');

    await page.keyboard.press('Escape');
    await settings.waitFor({ state: 'hidden', timeout: 15000 });
    await page
      .locator('.launcher-header-tools')
      .getByRole('button', { name: locale.hud_clock })
      .waitFor({ state: 'visible', timeout: 15000 });
    await waitForConfig(configPath, (config) => config.showHeaderClock === true, 'showHeaderClock persisted');
    await waitForConfig(configPath, (config) => config.surfaceTheme === 'light', 'surfaceTheme persisted');
    log('settings changed, applied and persisted');

    // ---- Phase 6: relaunch proves both survive a restart ----
    await closeApp(app);
    app = null;
    page = null;
    page = await launch();
    await page.locator('[data-app-card="true"]').filter({ hasText: ADDED_APP.name }).waitFor({ state: 'visible', timeout: 30000 });
    const afterRestart = readConfig(configPath);
    assert.equal(
      afterRestart.apps.filter((entry) => entry.name === ADDED_APP.name).length,
      1,
      'the shortcut must survive a restart exactly once',
    );
    assert.equal(afterRestart.showHeaderClock, true, 'the setting must survive a restart');
    assert.equal(afterRestart.surfaceTheme, 'light', 'the surface theme must survive a restart');
    assert.equal(await page.locator('html').getAttribute('data-surface'), 'light');
    await page
      .locator('.launcher-header-tools')
      .getByRole('button', { name: locale.hud_clock })
      .waitFor({ state: 'visible', timeout: 30000 });
    log('shortcut and setting survived a restart');

    // ---- Phase 7: the Cyber Terminal runs a real command and toggles closed ----
    const terminal = page.locator('[data-cyber-terminal]');
    // Right after a relaunch the global key listener can miss the very first
    // press while React finishes mounting. Retry only while the terminal is
    // absent from the DOM, so a retry can never toggle an open terminal closed.
    for (let attempt = 1; ; attempt++) {
      await page.keyboard.press('Control+j');
      try {
        await terminal.waitFor({ state: 'visible', timeout: 2500 });
        break;
      } catch (error) {
        if (await terminal.count()) throw error;
        if (attempt === 5) throw error;
        log(`terminal did not open on attempt ${attempt}, retrying`);
      }
    }
    assert.equal(
      await terminal.getByRole('button', { name: 'PowerShell' }).getAttribute('aria-pressed'),
      'true',
      'a fresh profile must start the terminal in PowerShell',
    );
    // Wait for the shell to be ready and for its prompt before typing, or the
    // keystrokes are lost. Fail fast if the shell exits instead of starting.
    const shellState = await page.waitForFunction(
      ({ online, closed }) => {
        const text = document.querySelector('[data-cyber-terminal] [role="status"]')?.textContent ?? '';
        if (text.includes(online)) return 'online';
        if (text.includes(closed)) return 'closed';
        return false;
      },
      { online: locale.terminal_status_online, closed: locale.terminal_status_closed },
      { timeout: 60000 },
    );
    assert.equal(await shellState.jsonValue(), 'online', 'the terminal shell must start instead of exiting');
    await page.waitForFunction(
      () => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('PS '),
      null,
      { timeout: 60000 },
    );
    await terminal.locator('.xterm-screen').click();
    // The concatenation keeps the marker out of the echoed command line, so
    // finding it in the buffer proves the shell actually produced the output.
    await page.keyboard.type("Write-Output ('E2E-' + 'TERMINAL-OK')");
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('E2E-TERMINAL-OK'),
      null,
      { timeout: 30000 },
    );
    log('terminal executed a real command');

    // Regression: restoring the launcher used to focus the search field, whose
    // onFocus closes the terminal and kills its PTY.
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows().find((candidate) => !candidate.isDestroyed() && candidate.webContents.getURL().includes('index.html'));
      win?.minimize();
      win?.restore();
    });
    await terminal.waitFor({ state: 'visible', timeout: 5000 });
    assert.ok(
      await page.evaluate(() => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('E2E-TERMINAL-OK')),
      'the terminal output must survive a minimize/restore',
    );
    // Type without clicking again: the restore must have returned focus to the
    // terminal input, and the shell session must still be alive.
    await page.keyboard.type("Write-Output ('STILL-' + 'ALIVE')");
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => document.querySelector('[data-cyber-terminal]')?.textContent?.includes('STILL-ALIVE'),
      null,
      { timeout: 30000 },
    );
    log('terminal survived a minimize/restore and still accepts input');

    await page.keyboard.press('Control+j');
    await terminal.waitFor({ state: 'detached', timeout: 15000 });
    log('terminal toggled closed');

    log('PASS');
  } catch (error) {
    if (page && !page.isClosed()) {
      fs.mkdirSync(path.dirname(FAILURE_SCREENSHOT), { recursive: true });
      await page.screenshot({ path: FAILURE_SCREENSHOT }).catch(() => {});
      console.error(`[e2e] failure screenshot: ${FAILURE_SCREENSHOT}`);
    }
    throw error;
  } finally {
    await closeApp(app);
    try {
      fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 40, retryDelay: 500 });
      log(`removed isolated profile: ${dataDir}`);
    } catch (cleanupError) {
      // Never mask the real failure with a cleanup error; report the leak instead.
      console.error(`[e2e] WARNING: could not remove the isolated profile ${dataDir}:`, cleanupError.message);
    }
  }
}

main().catch((error) => {
  console.error('[e2e] FAIL');
  console.error(error);
  process.exitCode = 1;
});
