#!/usr/bin/env node
/**
 * Keyboard Everywhere pilot for CyberLauncher (Electron + Playwright).
 *
 * Runtime layer of tests/keyboard-inventory.test.ts: this file proves the
 * behavior with real key events against the built app on an isolated
 * profile, instead of reading source. Covered flows, all keyboard-only:
 *
 * 1. First launch: Escape completes onboarding and the result persists to
 *    the config. Initial focus placement is a known defect (KB-001 in
 *    SUITE-KEYBOARD.md): focus intermittently sits in the main search
 *    input behind the onboarding modal, and Tab cannot recover it from
 *    there because the search input intercepts Tab to toggle its scope
 *    and the trap ignores default-prevented events. This pilot logs the
 *    initial placement and asserts the Escape completion, which works
 *    from any focus via the capture listener, until KB-001 is fixed by
 *    its own authorized change.
 * 2. Ctrl+N opens the add-app drawer, focus stays trapped inside while
 *    Tabbing to the name field, Escape closes it and focus returns to the
 *    main search input that had focus before the drawer opened.
 * 3. Ctrl+, opens Settings, Ctrl+F captures to the settings search,
 *    Ctrl+N is refused while a modal is open (scope guard), the first
 *    Escape only clears the settings query, the second closes Settings.
 *    Focus restore to the main search is a known defect (KB-002 in
 *    SUITE-KEYBOARD.md): focus is currently lost to <body> on close here,
 *    unlike the drawer. This pilot asserts the Ctrl+F recovery path and
 *    accepts a future fix that restores focus directly.
 * 4. Ctrl+K opens the command palette with the combobox focused,
 *    ArrowDown moves aria-activedescendant to another option, Escape closes.
 *
 * Profile isolation, launch and teardown mirror tests/e2e/launcher.e2e.mjs.
 * Setup between phases seeds the app's own config (alerts off, floating
 * CyberBot off) and dismisses the companion bubble if one appears, exactly
 * as the main E2E does; neither is an asserted flow. Disabling the floating
 * bot is required for determinism: its greeting bubble can steal focus
 * while a modal is open (KB-003 in SUITE-KEYBOARD.md).
 *
 * Global hotkeys (main activation, CyberBot, per-app) are deliberately NOT
 * exercised here: pressing one hides or toggles the window outside the
 * page, which would make the run nondeterministic. Their registration
 * wiring is covered by the static layer; the chords themselves stay
 * NOT TESTED at runtime (see SUITE-KEYBOARD.md).
 *
 * Usage:
 *   npm run test:keyboard   (builds first, then runs this file)
 *   node tests/e2e/keyboard.e2e.mjs --packaged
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
const FAILURE_SCREENSHOT = path.join(repoRoot, 'test-results', 'keyboard-e2e-failure.png');

let locale = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'shared', 'i18n', 'locales', 'en.json'), 'utf8'),
);

const DRAWER = '[role="dialog"][aria-labelledby="app-drawer-title"]';
const SETTINGS = '[role="dialog"][aria-labelledby="settings-title"]';
const ONBOARDING = '[role="dialog"][aria-labelledby="onboarding-title"]';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(`[keyboard-e2e] ${message}`);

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
  throw new Error(`Timed out waiting for the persisted config to satisfy "${label}".`);
}

async function closeApp(app) {
  if (!app) return;
  const child = app.process();
  try {
    await Promise.race([app.close(), sleep(5000)]);
  } catch {
    // The app may already be gone.
  }
  try {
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
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  if (child && child.exitCode === null && child.signalCode === null) {
    await Promise.race([new Promise((resolve) => child.once('exit', resolve)), sleep(10000)]);
    if (child.exitCode === null && child.signalCode === null) {
      console.error(`[keyboard-e2e] WARNING: app process ${child.pid} did not exit`);
    }
  }
}

// Focus assertions read the live document, never pixel self-reports.
async function waitForFocusInside(page, selector, label, timeoutMs = 10000) {
  await page.waitForFunction(
    (sel) => {
      const root = document.querySelector(sel);
      const active = document.activeElement;
      return !!root && !!active && (active === root || root.contains(active));
    },
    selector,
    { timeout: timeoutMs },
  );
  log(`focus inside ${label}`);
}

async function activeInfo(page, selector) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    const active = document.activeElement;
    return {
      tag: active?.tagName ?? null,
      placeholder: active?.getAttribute?.('placeholder'),
      role: active?.getAttribute?.('role'),
      inside: !!root && !!active && (active === root || root.contains(active)),
    };
  }, selector);
}

async function waitForPlaceholderFocus(page, placeholder, label, timeoutMs = 10000) {
  await page.waitForFunction(
    (expected) => document.activeElement?.getAttribute?.('placeholder') === expected,
    placeholder,
    { timeout: timeoutMs },
  );
  log(`focus restored/landed: ${label}`);
}

async function main() {
  const packaged = process.argv.includes('--packaged');
  assert.equal(process.argv.filter((arg) => arg.startsWith('--lang')).length, 0, 'this pilot runs in English only; the Spanish variant is not implemented yet');
  const executable = path.join(repoRoot, 'release', 'win-unpacked', 'CyberLauncher.exe');

  if (packaged) {
    assert.ok(fs.existsSync(executable), `Missing ${executable}. Build or install the app first.`);
  } else {
    for (const relative of ['dist/index.html', 'dist-electron/main.js']) {
      assert.ok(fs.existsSync(path.join(repoRoot, relative)), `Missing ${relative}. Run "npm run build" first.`);
    }
  }

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-keyboard-e2e-'));
  const configPath = path.join(dataDir, CONFIG_FILE_NAME);
  let app = null;
  let page = null;

  const launch = async () => {
    const env = { ...process.env, CYBERLAUNCHER_USER_DATA_DIR: dataDir };
    delete env.ELECTRON_RUN_AS_NODE;
    delete env.VITE_DEV_SERVER_URL;
    const electronApp = await electron.launch(
      packaged ? { executablePath: executable, args: [], env } : { args: [repoRoot], env },
    );
    const firstPage = await electronApp.firstWindow();
    await firstPage.waitForLoadState('domcontentloaded');
    firstPage.on('pageerror', (error) => console.error('[keyboard-e2e][renderer error]', error));
    return { electronApp, firstPage };
  };

  const dismissCyberBotBubble = async () => {
    const close = page.locator(`button[aria-label="${locale.cyberbot_close_message}"]`).first();
    if (!(await close.isVisible().catch(() => false))) return;
    await close.click().catch(() => {});
    await close.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
  };

  try {
    log(`variant: ${packaged ? 'packaged' : 'built'}`);
    log(`isolated profile: ${dataDir}`);

    // ---- Phase 1: onboarding completes from the keyboard alone ----
    ({ electronApp: app, firstPage: page } = await launch());
    const reportedUserData = await app.evaluate(({ app: electronMainApp }) => electronMainApp.getPath('userData'));
    assert.equal(
      path.resolve(reportedUserData),
      path.resolve(dataDir),
      'the app must run on the isolated test profile, never the user profile',
    );

    const onboarding = page.locator(ONBOARDING);
    await onboarding.waitFor({ state: 'visible', timeout: 30000 });
    // KB-001: initial focus placement races between the panel and the
    // main search input behind the modal, and Tab cannot recover it from
    // the search input (it intercepts Tab for its scope toggle). Log the
    // placement as evidence; assert only the Escape completion below,
    // whose capture listener works from any focus location.
    const initialFocus = await activeInfo(page, ONBOARDING);
    log(`onboarding initial focus: ${initialFocus.inside ? 'inside dialog' : `outside dialog (tag=${initialFocus.tag}, placeholder=${initialFocus.placeholder}) - KB-001`}`);
    await page.keyboard.press('Escape');
    await onboarding.waitFor({ state: 'hidden', timeout: 15000 });
    await waitForConfig(configPath, (config) => config.onboardingCompleted === true, 'onboarding completed via Escape');
    log('onboarding completed with Escape alone and persisted');
    // Escape keeps the language the onboarding opened with (the system
    // language, not necessarily English), so the remaining phases must
    // read their strings from the catalog the app actually persisted.
    const persistedLanguage = readConfig(configPath)?.language;
    const registry = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'shared', 'i18n', 'languages.json'), 'utf8'),
    );
    if (persistedLanguage && persistedLanguage !== 'en'
      && registry.languages.some((entry) => entry.code === persistedLanguage)) {
      locale = JSON.parse(
        fs.readFileSync(path.join(repoRoot, 'shared', 'i18n', 'locales', `${persistedLanguage}.json`), 'utf8'),
      );
      log(`persisted onboarding language: ${persistedLanguage} (selectors adapted)`);
    }
    await closeApp(app);
    app = null;
    page = null;

    // Setup seed (same pattern as launcher.e2e.mjs): keep OS alert bubbles
    // and the floating CyberBot out of the keyboard interaction surface.
    // The bot is seeded off because its greeting bubble can take focus
    // while a modal is open (KB-003); that defect stays open in the suite
    // standard instead of being hidden here.
    const afterOnboarding = readConfig(configPath);
    assert.ok(afterOnboarding, 'the app must have written its configuration on first launch');
    fs.writeFileSync(configPath, JSON.stringify({
      ...afterOnboarding,
      systemAlertsEnabled: false,
      diskAlertsEnabled: false,
      ramAlertsEnabled: false,
      cyberBotSettings: { ...(afterOnboarding.cyberBotSettings ?? {}), floatingEnabled: false },
    }, null, 2), 'utf8');
    log('seeded config: alerts off, floating CyberBot off (KB-003 setup)');

    // ---- Phase 2: drawer trap, typing reach and focus restore ----
    ({ electronApp: app, firstPage: page } = await launch());
    await dismissCyberBotBubble();
    const mainSearch = page.getByPlaceholder(locale.search_placeholder);
    await mainSearch.waitFor({ state: 'visible', timeout: 30000 });

    await page.keyboard.press('Control+f');
    await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search via Ctrl+F');

    const drawer = page.locator(DRAWER);
    // The drawer trap focuses the panel on open, but the late search
    // autofocus race behind KB-001 can steal focus back to the main
    // search shortly after. Require focus to settle inside across three
    // consecutive polls, and reopen (Escape, then Ctrl+N) if it was
    // stolen; the trap behaviour under test is unchanged by the retry.
    let drawerFocusSettled = false;
    for (let cycle = 0; cycle < 3 && !drawerFocusSettled; cycle += 1) {
      if (cycle > 0) {
        await page.keyboard.press('Escape');
        await drawer.waitFor({ state: 'hidden', timeout: 15000 });
        await page.keyboard.press('Control+f');
        await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search before drawer retry');
      }
      await page.keyboard.press('Control+n');
      await drawer.waitFor({ state: 'visible', timeout: 15000 });
      let consecutiveInside = 0;
      for (let poll = 0; poll < 20 && consecutiveInside < 3; poll += 1) {
        const info = await activeInfo(page, DRAWER);
        consecutiveInside = info.inside ? consecutiveInside + 1 : 0;
        if (consecutiveInside < 3) await sleep(150);
      }
      drawerFocusSettled = consecutiveInside >= 3;
      if (drawerFocusSettled) log(`focus inside add-app drawer (settled, cycle ${cycle + 1})`);
      else console.error(`[keyboard-e2e] drawer focus stolen shortly after open (cycle ${cycle + 1}); reopening`);
    }
    assert.ok(drawerFocusSettled, 'focus never settled inside the add-app drawer (KB-001 race)');

    // Tab must reach the name field without ever leaving the drawer.
    let reachedName = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const info = await activeInfo(page, DRAWER);
      assert.ok(info.inside, `focus escaped the drawer while tabbing to the name field (step ${attempt})`);
      if (info.placeholder === locale.app_name_placeholder) {
        reachedName = true;
        break;
      }
      await page.keyboard.press('Tab');
    }
    assert.ok(reachedName, 'name field was not reachable by Tab inside the drawer');
    // Human-paced typing: zero-delay CDP key events can outrun the
    // controlled input's commit and drop characters.
    await page.keyboard.type('Keyboard Pilot App', { delay: 50 });
    const nameInput = drawer.getByPlaceholder(locale.app_name_placeholder);
    assert.equal(await nameInput.inputValue(), 'Keyboard Pilot App');
    log('typed into the drawer name field reached by Tab alone');

    await page.keyboard.press('Shift+Tab');
    assert.ok((await activeInfo(page, DRAWER)).inside, 'Shift+Tab escaped the drawer');
    log('Shift+Tab stays inside the drawer');

    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden', timeout: 15000 });
    await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search after drawer Escape (focus restore)');
    log('Escape closed the drawer and restored focus to the main search');

    // ---- Phase 3: Settings scope, search capture and layered Escape ----
    await page.keyboard.press('Control+,');
    const settings = page.locator(SETTINGS);
    await settings.waitFor({ state: 'visible', timeout: 15000 });
    await waitForFocusInside(page, SETTINGS, 'settings dialog');

    await page.keyboard.press('Control+n');
    await sleep(400);
    assert.equal(await page.locator(DRAWER).count(), 0, 'Ctrl+N opened the drawer behind Settings; the no-modal scope guard failed');
    assert.ok(await settings.isVisible(), 'settings disappeared after Ctrl+N');
    log('Ctrl+N correctly refused while Settings is open');

    await page.keyboard.press('Control+f');
    await waitForPlaceholderFocus(page, locale.settings_search_placeholder, 'settings search via Ctrl+F capture');
    await page.keyboard.type('clock', { delay: 50 });
    const settingsSearch = settings.locator('.settings-search-input');
    assert.equal(await settingsSearch.inputValue(), 'clock', 'settings search did not receive the typed query');

    await page.keyboard.press('Escape');
    await page.waitForFunction(
      (expected) => {
        const input = document.querySelector('.settings-search-input');
        return input && input.value === '' && document.activeElement === input;
      },
      null,
      { timeout: 10000 },
    );
    assert.ok(await settings.isVisible(), 'first Escape closed Settings instead of clearing the query');
    log('first Escape cleared the settings query and kept focus in the field');

    await page.keyboard.press('Escape');
    await settings.waitFor({ state: 'hidden', timeout: 15000 });
    // KB-002: Settings close currently drops focus to <body> instead of
    // restoring it to the main search (the drawer restores correctly).
    // Give a future fix a short window to restore directly; otherwise
    // assert the loss and recover through the documented Ctrl+F path.
    const restoredDirectly = await page.waitForFunction(
      (expected) => document.activeElement?.getAttribute?.('placeholder') === expected,
      locale.search_placeholder,
      { timeout: 3000 },
    ).then(() => true).catch(() => false);
    if (restoredDirectly) {
      log('second Escape closed Settings and restored focus to the main search');
    } else {
      const lostToBody = await page.evaluate(() => document.activeElement === document.body);
      assert.ok(lostToBody, 'focus after Settings close is neither the main search nor <body>; inspect KB-002 again');
      console.error('[keyboard-e2e] KB-002 reproduced: focus lost to <body> after Settings close');
      await page.keyboard.press('Control+f');
      await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search via Ctrl+F recovery after KB-002');
      log('second Escape closed Settings; KB-002 focus loss recovered with Ctrl+F');
    }

    // ---- Phase 4: command palette keyboard model ----
    await page.keyboard.press('Control+k');
    const palette = page.locator('[role="dialog"]', { has: page.locator('[role="combobox"]') });
    await palette.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForFunction(
      () => document.activeElement?.getAttribute?.('role') === 'combobox',
      null,
      { timeout: 10000 },
    );
    log('command palette opened with the combobox focused');

    const combobox = palette.locator('[role="combobox"]');
    const before = await combobox.getAttribute('aria-activedescendant');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(
      (previous) => document.activeElement?.getAttribute?.('aria-activedescendant') !== previous,
      before,
      { timeout: 10000 },
    );
    const after = await combobox.getAttribute('aria-activedescendant');
    assert.ok(after && after !== before, `ArrowDown did not move the active descendant (before=${before}, after=${after})`);
    assert.equal(await palette.locator(`#${after}`).count(), 1, 'aria-activedescendant does not resolve to an option');
    log('ArrowDown moved aria-activedescendant to a rendered option');

    await page.keyboard.press('Escape');
    await palette.waitFor({ state: 'hidden', timeout: 15000 }).catch(async () => {
      assert.equal(await palette.count(), 0, 'command palette still present after Escape');
    });
    log('Escape closed the command palette');

    log('PASS');
  } catch (error) {
    if (page && !page.isClosed()) {
      const activeAtFailure = await page.evaluate(() => {
        const active = document.activeElement;
        return {
          tag: active?.tagName ?? null,
          placeholder: active?.getAttribute?.('placeholder'),
          ariaLabel: active?.getAttribute?.('aria-label'),
          role: active?.getAttribute?.('role'),
          tabIndex: active?.tabIndex,
          text: String(active?.textContent ?? '').trim().slice(0, 60),
        };
      }).catch(() => null);
      console.error('[keyboard-e2e] activeElement at failure:', JSON.stringify(activeAtFailure));
      fs.mkdirSync(path.dirname(FAILURE_SCREENSHOT), { recursive: true });
      await page.screenshot({ path: FAILURE_SCREENSHOT }).catch(() => {});
      console.error(`[keyboard-e2e] failure screenshot: ${FAILURE_SCREENSHOT}`);
    }
    throw error;
  } finally {
    await closeApp(app);
    try {
      fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 40, retryDelay: 500 });
      log(`removed isolated profile: ${dataDir}`);
    } catch (cleanupError) {
      console.error(`[keyboard-e2e] WARNING: could not remove the isolated profile ${dataDir}:`, cleanupError.message);
    }
  }
}

main().catch((error) => {
  console.error('[keyboard-e2e] FAIL');
  console.error(error);
  process.exitCode = 1;
});
