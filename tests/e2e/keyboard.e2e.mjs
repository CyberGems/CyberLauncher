#!/usr/bin/env node
/**
 * Keyboard Everywhere pilot for CyberLauncher (Electron + Playwright).
 *
 * Runtime layer of tests/keyboard-inventory.test.ts: this file proves the
 * behavior with real key events against the built app on an isolated
 * profile, instead of reading source. Covered flows, all keyboard-only:
 *
 * 1. First launch: focus lands inside the onboarding dialog (KB-001 fix:
 *    delayed search autofocus must not steal it back behind the modal),
 *    Escape completes onboarding and the result persists to the config.
 * 2. Ctrl+N opens the add-app drawer, focus settles inside and stays
 *    trapped while Tabbing to the name field, Escape closes it and focus
 *    returns to the main search input that had focus before it opened.
 * 3. Ctrl+, opens Settings, Ctrl+F captures to the settings search,
 *    Ctrl+N is refused while a modal is open (scope guard), the first
 *    Escape only clears the settings query, the second closes Settings
 *    and restores focus directly to the main search (KB-002 fix: the trap
 *    captures the pre-open element in a layout effect, before the
 *    settings search autofocuses itself).
 * 4. Ctrl+K opens the command palette with the combobox focused,
 *    ArrowDown moves aria-activedescendant to another option, End jumps to
 *    the last app in the virtualized list, Escape closes.
 * 5. A 200+ app profile exercises the virtualized grid with End and Home.
 *    The seeded right sidebar uses the compact titlebar, keeping its controls
 *    on one row with secondary tools in the overflow menu, and the active
 *    category highlight uses the accent.
 *
 * Profile isolation, launch and teardown mirror tests/e2e/launcher.e2e.mjs.
 * Setup between phases seeds the app's own config (alerts off) and
 * dismisses the companion bubble if one appears, exactly as the main E2E
 * does; neither is an asserted flow. The floating CyberBot stays enabled:
 * phase 2 waits for its greeting bubble while the drawer is open and then
 * types, guarding KB-003 (no focus steal while a modal is open).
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
    // KB-001 regression: delayed search autofocus used to steal initial
    // focus behind this modal. The trap must own it from the first paint.
    await waitForFocusInside(page, ONBOARDING, 'onboarding dialog on open (KB-001)');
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
    // out of the keyboard interaction surface. The floating CyberBot stays
    // enabled on purpose: phase 2 guards KB-003 with it running.
    const afterOnboarding = readConfig(configPath);
    assert.ok(afterOnboarding, 'the app must have written its configuration on first launch');
    const baseApps = Array.isArray(afterOnboarding.apps) ? afterOnboarding.apps : [];
    const seedCategory = baseApps[0]?.category ?? '';
    const virtualApps = Array.from({ length: 120 }, (_, index) => {
      const number = String(index + 1).padStart(3, '0');
      return {
        id: 9000 + index,
        name: `Virtual App ${number}`,
        path: `C:\\Virtual\\VirtualApp${number}.exe`,
        category: seedCategory,
        color: 'text-slate-300',
        usage: 0,
        isFav: false,
      };
    });
    const probeIconUrl = `local-resource:///${path.join(repoRoot, 'public', 'icon.png').replace(/\\/g, '/')}`;
    const iconProbeApp = {
      id: 8999,
      name: 'AAA Icon Probe',
      path: 'C:\\Virtual\\IconProbe.exe',
      category: seedCategory,
      color: 'text-slate-300',
      usage: 0,
      isFav: false,
      iconPath: probeIconUrl,
    };
    const seedApps = [iconProbeApp, ...baseApps, ...virtualApps];
    fs.writeFileSync(configPath, JSON.stringify({
      ...afterOnboarding,
      apps: seedApps,
      rightSidebarWidth: 240,
      accentTint: 'violet',
      systemAlertsEnabled: false,
      diskAlertsEnabled: false,
      ramAlertsEnabled: false,
    }, null, 2), 'utf8');
    log(`seeded config: ${seedApps.length} apps, alerts off, right sidebar 240px, violet accent`);

    // ---- Phase 2: drawer trap, typing reach and focus restore ----
    ({ electronApp: app, firstPage: page } = await launch());
    await dismissCyberBotBubble();
    const mainSearch = page.getByPlaceholder(locale.search_placeholder);
    await mainSearch.waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForFunction(
      () => getComputedStyle(document.documentElement).getPropertyValue('--color-accent-rgb').trim() === '167 139 250',
      null,
      { timeout: 15000 },
    );
    await page.waitForFunction(
      () => {
        const rgb = getComputedStyle(document.documentElement)
          .getPropertyValue('--color-accent-rgb')
          .trim()
          .split(/\s+/)
          .join(', ');
        const active = document.querySelector('[data-categories-scroll="true"] button[aria-current="true"]');
        return !!active && getComputedStyle(active).boxShadow.includes(`rgb(${rgb})`);
      },
      null,
      { timeout: 15000 },
    );

    const layoutMetrics = await page.evaluate(() => {
      const sidebar = document.querySelector('.launcher-right-sidebar');
      const titlebar = sidebar?.querySelector('.launcher-titlebar');
      const buttons = titlebar ? Array.from(titlebar.querySelectorAll('button')) : [];
      const rows = new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top)));
      const activeCategory = document.querySelector('[data-categories-scroll="true"] button[aria-current="true"]');
      const rootStyle = getComputedStyle(document.documentElement);
      return {
        viewportWidth: window.innerWidth,
        sidebarWidth: sidebar?.getBoundingClientRect().width ?? 0,
        titlebarRows: rows.size,
        buttonCount: buttons.length,
        buttonLabels: buttons.map((button) => button.getAttribute('aria-label') ?? ''),
        activeCategoryBoxShadow: activeCategory ? getComputedStyle(activeCategory).boxShadow : '',
        accent: rootStyle.getPropertyValue('--color-accent').trim(),
        accentRgb: rootStyle.getPropertyValue('--color-accent-rgb').trim(),
      };
    });
    if (layoutMetrics.viewportWidth >= 1150) {
      assert.ok(layoutMetrics.sidebarWidth >= 220 && layoutMetrics.sidebarWidth < 280,
        `seeded compact right sidebar rendered at ${layoutMetrics.sidebarWidth}px`);
      assert.equal(layoutMetrics.titlebarRows, 1, `right titlebar controls wrapped into ${layoutMetrics.titlebarRows} rows`);
      assert.equal(layoutMetrics.buttonCount, 7, `compact titlebar should expose 7 primary controls, found ${layoutMetrics.buttonCount}`);
      assert.ok(layoutMetrics.buttonLabels.includes(locale.tooltip_more_tools),
        'compact titlebar must expose the secondary tools overflow trigger');
      assert.equal(layoutMetrics.buttonLabels.includes(locale.cmd_palette_action_terminal), false,
        'compact titlebar should hide the terminal button behind the tools menu');
      assert.equal(layoutMetrics.buttonLabels.includes(locale.hud_clock), false,
        'compact titlebar should hide the clock button behind the tools menu');
      log(`compact right sidebar at ${Math.round(layoutMetrics.sidebarWidth)}px kept ${layoutMetrics.buttonCount} controls on one row`);

      const toolsTrigger = page.getByRole('button', { name: locale.tooltip_more_tools });
      await toolsTrigger.click();
      const toolsMenu = page.getByRole('menu', { name: locale.tooltip_more_tools });
      await toolsMenu.waitFor({ state: 'visible', timeout: 5000 });
      const toolsText = await toolsMenu.innerText();
      for (const label of [locale.more_menu_terminal, locale.more_menu_hud_clock, locale.more_tools_cyberbot]) {
        assert.ok(toolsText.includes(label), `compact tools menu is missing "${label}"`);
      }
      assert.ok(toolsText.includes('Ctrl+J') && toolsText.includes('Ctrl+T'),
        'compact tools menu must show the terminal and clock shortcuts');
      assert.ok(
        toolsText.includes(locale.more_tools_state_active) || toolsText.includes(locale.more_tools_state_inactive),
        'compact tools menu must show the CyberBot state badge',
      );
      await page.keyboard.press('Escape');
      await toolsMenu.waitFor({ state: 'detached', timeout: 5000 });
      const focusAfterToolsEscape = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
      assert.equal(focusAfterToolsEscape, locale.tooltip_more_tools,
        'Escape from the compact tools menu must restore focus to its trigger');
      await toolsTrigger.click();
      await toolsMenu.getByRole('menuitem', { name: locale.hud_clock }).click();
      const clockHud = page.locator('[role="dialog"][aria-labelledby="clock-hud-title"]');
      await clockHud.waitFor({ state: 'visible', timeout: 10000 });
      await page.keyboard.press('Escape');
      await clockHud.waitFor({ state: 'detached', timeout: 10000 });
      log('compact tools menu exposes secondary controls and restores focus');
    } else {
      const storedWidth = await page.evaluate(() => Number(localStorage.getItem('rightSidebarWidth')));
      assert.ok(Number.isFinite(storedWidth) && storedWidth >= 220,
        `narrow viewport persisted right sidebar width ${storedWidth}px, below its 220px floor`);
      assert.ok(layoutMetrics.sidebarWidth <= 60,
        `narrow viewport should use the collapsed right rail, got ${layoutMetrics.sidebarWidth}px`);
      log(`narrow viewport (${layoutMetrics.viewportWidth}px) collapsed the right rail; saved width clamped to ${storedWidth}px`);
    }
    assert.ok(layoutMetrics.buttonCount >= 7, `expected right titlebar controls, found ${layoutMetrics.buttonCount}`);
    const accentRgb = layoutMetrics.accentRgb.split(/\s+/).join(', ');
    assert.ok(accentRgb, 'accent RGB token is empty');
    assert.ok(layoutMetrics.activeCategoryBoxShadow.includes(`rgb(${accentRgb})`),
      `active category shadow does not use the accent: ${layoutMetrics.activeCategoryBoxShadow}`);
    log(`active category uses accent ${layoutMetrics.accent}`);

    // Extracted LeftSidebar and AppContextMenus must still hand off their
    // shared state to the real menus.
    const categoryMenuTarget = page.locator('[data-categories-scroll="true"] button').nth(1);
    await categoryMenuTarget.click({ button: 'right' });
    const categoryMenu = page.getByRole('menu', { name: locale.ctx_menu_label });
    await categoryMenu.waitFor({ state: 'visible', timeout: 5000 });
    const categoryMenuText = await categoryMenu.innerText();
    assert.ok(categoryMenuText.includes(locale.ctx_edit_category), 'category context menu is missing Edit');
    assert.ok(categoryMenuText.includes(locale.ctx_delete_category), 'category context menu is missing Delete');
    await page.keyboard.press('Escape');
    await categoryMenu.waitFor({ state: 'detached', timeout: 5000 });

    const firstAppCard = page.locator('[data-app-card]').first();
    await firstAppCard.click({ button: 'right' });
    const appMenu = page.getByRole('menu', { name: locale.ctx_menu_label });
    await appMenu.waitFor({ state: 'visible', timeout: 5000 });
    const appMenuText = await appMenu.innerText();
    assert.ok(appMenuText.includes(locale.ctx_edit_app), 'app context menu is missing Edit');
    assert.ok(appMenuText.includes(locale.ctx_delete_app), 'app context menu is missing Delete');
    await page.keyboard.press('Escape');
    await appMenu.waitFor({ state: 'detached', timeout: 5000 });
    log('category and app context menus work after extraction');

    await page.waitForFunction(() => {
      const img = document.querySelector('[data-app-id="8999"] img');
      return !!img && img.complete && img.naturalWidth > 0;
    }, null, { timeout: 15000 });
    await page.evaluate(() => performance.clearResourceTimings());
    const categoryButtons = page.locator('[data-categories-scroll="true"] button');
    const categoryButtonCount = await categoryButtons.count();
    let switchedAway = false;
    for (let index = 1; index < categoryButtonCount && !switchedAway; index += 1) {
      await categoryButtons.nth(index).click();
      await page.waitForTimeout(150);
      switchedAway = (await page.locator('[data-app-id="8999"]').count()) === 0;
    }
    assert.ok(switchedAway, 'no other category hid the seeded icon probe app');
    await categoryButtons.nth(0).click();
    await page.locator('[data-app-id="8999"]').waitFor({ state: 'visible', timeout: 10000 });
    const probeReload = await page.evaluate(() => {
      const img = document.querySelector('[data-app-id="8999"] img');
      return img ? { complete: img.complete, naturalWidth: img.naturalWidth, src: img.getAttribute('src') } : null;
    });
    assert.ok(probeReload && probeReload.complete && probeReload.naturalWidth > 0,
      'the seeded icon was not immediately ready after returning to the main category');
    const iconRequests = await page.evaluate((probeUrl) => (
      performance.getEntriesByType('resource').filter((entry) => entry.name.startsWith(probeUrl)).length
    ), probeIconUrl);
    assert.equal(iconRequests, 0, `switching categories requested the local icon again (${iconRequests} resource entries)`);
    log('returning to the main category reused the preloaded icon without a new resource load');

    await page.keyboard.press('Control+f');
    await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search via Ctrl+F');

    const drawer = page.locator(DRAWER);
    await page.keyboard.press('Control+n');
    await drawer.waitFor({ state: 'visible', timeout: 15000 });
    // Focus must settle inside and stay there across consecutive polls:
    // the KB-001 late-autofocus steal used to break this intermittently.
    let consecutiveInside = 0;
    for (let poll = 0; poll < 20 && consecutiveInside < 3; poll += 1) {
      const info = await activeInfo(page, DRAWER);
      consecutiveInside = info.inside ? consecutiveInside + 1 : 0;
      if (consecutiveInside < 3) await sleep(150);
    }
    assert.ok(consecutiveInside >= 3, 'focus never settled inside the add-app drawer (KB-001 race)');
    log('focus inside add-app drawer (settled)');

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

    // KB-003 regression: with the floating CyberBot enabled, its greeting
    // bubble may appear while this drawer is open. Focus and typing must
    // survive it: no delayed autofocus may steal the name field mid-type.
    // The bubble is polled for a bounded window; its absence is logged,
    // not failed, because greeting timing is environment dependent.
    const greetingClose = page.locator(`button[aria-label="${locale.cyberbot_close_message}"]`).first();
    const greetingDeadline = Date.now() + 12_000;
    let greetingSeen = false;
    while (Date.now() < greetingDeadline) {
      if (await greetingClose.isVisible().catch(() => false)) { greetingSeen = true; break; }
      const stillInName = await page.evaluate(
        (expected) => document.activeElement?.getAttribute?.('placeholder') === expected,
        locale.app_name_placeholder,
      );
      assert.ok(stillInName, 'focus left the drawer name field while waiting for the greeting bubble (KB-003)');
      await sleep(400);
    }
    log(greetingSeen ? 'greeting bubble appeared while the drawer was open; focus stayed in the name field' : 'no greeting bubble observed in the window; focus stayed in the name field');

    // Human-paced typing: zero-delay CDP key events can outrun the
    // controlled input's commit and drop characters.
    await page.keyboard.type('Keyboard Pilot App', { delay: 50 });
    const nameInput = drawer.getByPlaceholder(locale.app_name_placeholder);
    assert.equal(await nameInput.inputValue(), 'Keyboard Pilot App');
    await sleep(2_000);
    await waitForPlaceholderFocus(page, locale.app_name_placeholder, 'drawer name field two seconds after typing (KB-003)');
    log('typed into the drawer name field reached by Tab alone; focus held after typing');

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
    // KB-002 regression: close must restore focus directly to the main
    // search that opened Settings, not drop it to <body>.
    await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search after Settings Escape (KB-002 direct restore)');
    log('second Escape closed Settings and restored focus to the main search');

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

    const initialOptionCount = await palette.locator('[role="option"]').count();
    assert.ok(initialOptionCount > 0 && initialOptionCount < 80,
      `virtualized palette rendered ${initialOptionCount} options for ${seedApps.length}+ commands`);
    assert.equal(await palette.getByRole('option', { name: 'Virtual App 120' }).count(), 0,
      'the last app should not be mounted at the top of the virtualized palette');
    await page.keyboard.press('End');
    await page.waitForFunction(
      () => {
        const active = document.activeElement;
        const id = active?.getAttribute?.('aria-activedescendant');
        const option = id ? document.getElementById(id) : null;
        return option?.textContent?.includes('Virtual App 120');
      },
      null,
      { timeout: 10000 },
    );
    const endId = await combobox.getAttribute('aria-activedescendant');
    assert.ok(endId, 'End did not keep an active descendant');
    const endVisible = await page.evaluate((id) => {
      const option = document.getElementById(id);
      const list = document.getElementById('command-palette-listbox');
      if (!option || !list) return false;
      const optionRect = option.getBoundingClientRect();
      const listRect = list.getBoundingClientRect();
      return optionRect.top >= listRect.top - 1 && optionRect.bottom <= listRect.bottom + 1;
    }, endId);
    assert.ok(endVisible, 'End jumped to the last palette command without scrolling it into view');
    log(`End scrolled the virtualized palette to the last app (${initialOptionCount} rendered options)`);

    await page.keyboard.press('Escape');
    await palette.waitFor({ state: 'hidden', timeout: 15000 }).catch(async () => {
      assert.equal(await palette.count(), 0, 'command palette still present after Escape');
    });
    log('Escape closed the command palette');

    // ---- Phase 5: virtualized grid long jumps ----
    await waitForPlaceholderFocus(page, locale.search_placeholder, 'main search after palette Escape');
    const totalApps = seedApps.length;
    assert.ok(totalApps > 120, `expected a virtualized seed profile, got ${totalApps} apps`);
    await page.keyboard.press('End');
    await page.waitForSelector(`[data-nav-app-index="${totalApps - 1}"]`, { state: 'visible', timeout: 15000 });
    const gridEnd = await page.evaluate((lastIndex) => {
      const card = document.querySelector(`[data-nav-app-index="${lastIndex}"]`);
      const scroll = document.querySelector('.launcher-content');
      if (!card || !scroll) return null;
      const cardRect = card.getBoundingClientRect();
      const scrollRect = scroll.getBoundingClientRect();
      return {
        inView: cardRect.top < scrollRect.bottom && cardRect.bottom > scrollRect.top,
        scrollTop: scroll.scrollTop,
        cardIndex: card.getAttribute('data-nav-app-index'),
      };
    }, totalApps - 1);
    assert.ok(gridEnd && gridEnd.inView, 'End did not scroll the virtualized grid to the last app');
    assert.ok(gridEnd.scrollTop > 0, 'grid scrollTop stayed at the top after End');
    assert.equal(gridEnd.cardIndex, String(totalApps - 1));
    log(`End scrolled the virtualized grid to app ${gridEnd.cardIndex} (scrollTop ${Math.round(gridEnd.scrollTop)})`);

    await page.keyboard.press('Home');
    await page.waitForSelector('[data-nav-app-index="0"]', { state: 'visible', timeout: 15000 });
    const gridHome = await page.evaluate(() => {
      const card = document.querySelector('[data-nav-app-index="0"]');
      const scroll = document.querySelector('.launcher-content');
      if (!card || !scroll) return null;
      const cardRect = card.getBoundingClientRect();
      const scrollRect = scroll.getBoundingClientRect();
      return {
        inView: cardRect.top < scrollRect.bottom && cardRect.bottom > scrollRect.top,
        scrollTop: scroll.scrollTop,
      };
    });
    assert.ok(gridHome && gridHome.inView, 'Home did not scroll the virtualized grid back to the first app');
    assert.ok(gridHome.scrollTop < 400, `grid scrollTop stayed at ${gridHome.scrollTop} after Home`);
    log(`Home returned the virtualized grid to the first row (scrollTop ${Math.round(gridHome.scrollTop)})`);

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
