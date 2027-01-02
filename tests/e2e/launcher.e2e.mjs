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
  isAdmin: true,
};
const ADMIN_FOLDER_APP = {
  name: 'E2E Windows Folder',
  path: 'C:\\Windows',
};
const NON_ADMIN_EXE_APP = {
  name: 'E2E Standard Explorer',
  path: 'C:\\Windows\\explorer.exe',
};
const ADDED_APP = {
  name: 'E2E Added Calculator',
  path: 'C:\\Windows\\System32\\calc.exe',
};
const SEARCH_PROBE_PREFIX = 'ZzyzxE2EIndexProbe';
const SEARCH_PROBE_FILE_COUNT = 61;

const HELP_LANGUAGES = ['en', 'es', 'de', 'fr', 'it', 'pt'];
const HELP_SURFACES = ['default', 'gray', 'light'];
const htmlLangFor = (code) =>
  LANGUAGE_REGISTRY.languages.find((entry) => entry.code === code)?.htmlLang ?? code;
const HELP_COPY = Object.fromEntries(
  HELP_LANGUAGES.map((code) => [
    code,
    JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'shared', 'i18n', 'locales', `${code}.json`), 'utf8'),
    ),
  ]),
);
const HELP_SURFACE_BG = {
  default: 'rgba(12, 18, 30, 0.95)',
  gray: 'rgb(17, 17, 19)',
  light: 'rgb(255, 255, 255)',
};
const HELP_TRAY_CARD_BG = {
  default: 'rgba(15, 23, 42, 0.97)',
  gray: 'rgba(24, 24, 27, 0.97)',
  light: 'rgba(255, 255, 255, 0.98)',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(`[e2e] ${message}`);

function hasVisibleBoxShadow(value) {
  if (!value || value === 'none') return false;
  return value.split(/,(?![^(]*\))/).some((part) => {
    const color = part.match(/rgba?\(([^)]+)\)/);
    if (!color) return true;
    const channels = color[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    const alpha = channels.length >= 4 ? channels[3] : 1;
    const lengths = [...part.matchAll(/(-?[\d.]+)px/g)].map((match) => Number(match[1]));
    if (lengths.length < 3) return true;
    return alpha > 0 && lengths.some((length) => length !== 0);
  });
}

async function waitForBoxWidth(locator, expectedWidth, label, timeout = 4000) {
  await waitFor(
    async () => {
      const box = await locator.boundingBox();
      return !!box && Math.abs(box.width - expectedWidth) < 1.5;
    },
    label,
    timeout,
  );
  return locator.boundingBox();
}

async function readTooltipCategoryLed(page) {
  const led = page.locator('[data-tooltip-category-led="true"]');
  await waitFor(async () => (await led.count()) === 1, 'the enriched tooltip to show one category LED', 3000);
  return led.evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, shadow: style.boxShadow };
  });
}

async function checkHudWidths(page, locale) {
  await dismissCyberBotBubble(page, locale);
  for (const [label, titleId, titleKey, subtitleKey] of [
    [locale.hud_system, 'system-hud-title', 'hud_system_title', 'hud_system_subtitle'],
    [locale.hud_storage, 'storage-hud-title', 'hud_storage_title', 'hud_storage_subtitle'],
  ]) {
    const trigger = page.locator(`[data-resource-badge="true"][aria-label=${JSON.stringify(label)}]`).first();
    await trigger.waitFor({ state: 'visible', timeout: 5000 });
    await trigger.click();
    const dialog = page.locator(`[role="dialog"][aria-labelledby="${titleId}"]`);
    await dialog.waitFor({ state: 'visible', timeout: 5000 });
    const box = await waitForBoxWidth(dialog, 460, `${titleId} to settle at 460px`);
    assert.ok(box.width <= 460.5, `${titleId} must stay within its responsive 460px cap`);
    await waitFor(
      () => dialog.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return Math.abs(window.innerWidth - rect.right) < 1;
      }),
      `${titleId} to finish sliding in`,
      5000,
    );
    assert.equal((await dialog.locator(`#${titleId}`).textContent())?.trim(), locale[titleKey]);
    assert.ok(await dialog.getByText(locale[subtitleKey], { exact: true }).isVisible(),
      `${titleId} must show its subtitle`);
    await dialog.getByRole('button', { name: locale.tooltip_close, exact: true }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
  }
}

function relativeLuminanceCss(value) {
  const match = String(value).match(/rgba?\(([^)]+)\)/);
  if (!match) return NaN;
  const channels = match[1].split(/[,\s/]+/).filter(Boolean).slice(0, 3).map(Number);
  if (channels.length < 3 || channels.some(Number.isNaN)) return NaN;
  const linear = channels.map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatioCss(foreground, background) {
  const foregroundLuminance = relativeLuminanceCss(foreground);
  const backgroundLuminance = relativeLuminanceCss(background);
  if (Number.isNaN(foregroundLuminance) || Number.isNaN(backgroundLuminance)) return NaN;
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
    / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
}

function readConfig(configPath) {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    return null;
  }
}

async function waitFor(check, message, timeoutMs = 20000) {
  const started = Date.now();
  for (;;) {
    const value = await Promise.resolve()
      .then(() => check())
      .catch(() => null);
    if (value) return value;
    if (Date.now() - started > timeoutMs) throw new Error(`Timed out: ${message}`);
    await sleep(100);
  }
}

async function waitForMenuSettled(locator, label) {
  await waitFor(
    () =>
      locator.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          style.opacity === '1' &&
          (style.transform === 'none' || style.transform === 'matrix(1, 0, 0, 1, 0, 0)')
        );
      }),
    label,
    5000,
  );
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

function expectedMoreHelpRows(copy) {
  return [
    { kind: 'item', label: copy.more_menu_shortcuts },
    { kind: 'item', label: copy.more_menu_docs },
    { kind: 'item', label: copy.more_menu_faq },
    { kind: 'item', label: copy.more_menu_changelog },
    { kind: 'item', label: copy.more_menu_report_issue },
    { kind: 'item', label: copy.about_copy_diagnostics },
    { kind: 'separator' },
    { kind: 'item', label: copy.github_star_idle },
    { kind: 'item', label: copy.more_menu_website },
    { kind: 'separator' },
    { kind: 'item', label: copy.more_menu_pin_tray },
    { kind: 'separator' },
    { kind: 'item', label: copy.more_menu_updates },
    { kind: 'item', label: copy.more_menu_about },
  ];
}

function expectedTrayHelpRows(copy) {
  return [
    { kind: 'item', label: copy.native_menu_keyboardShortcuts },
    { kind: 'item', label: copy.native_menu_docs },
    { kind: 'item', label: copy.native_menu_faq },
    { kind: 'item', label: copy.native_menu_changelog },
    { kind: 'item', label: copy.native_menu_reportIssue },
    { kind: 'item', label: copy.native_menu_copyDiagnostics },
    { kind: 'separator' },
    { kind: 'item', label: copy.native_menu_star },
    { kind: 'item', label: copy.native_menu_website },
    { kind: 'item', label: copy.native_menu_donate },
    { kind: 'separator' },
    { kind: 'item', label: copy.native_menu_pin },
    { kind: 'separator' },
    { kind: 'item', label: copy.native_menu_updates },
    { kind: 'item', label: copy.native_menu_about },
  ];
}

async function applyHelpAppearance(app, page, configPath, copy, lang, surface, { waitForUi = true } = {}) {
  const expectedHtmlLang = htmlLangFor(lang);
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const current = readConfig(configPath);
    assert.ok(current, 'the launcher configuration must exist before changing Help appearance');
    const next = { ...current, language: lang, surfaceTheme: surface };
    if (next.settings && typeof next.settings === 'object' && !Array.isArray(next.settings)) {
      next.settings = { ...next.settings, language: lang, surfaceTheme: surface };
    }
    const saved = await page.evaluate(async (config) => window.electronAPI.saveConfig(config), next);
    assert.equal(saved, true, `saveConfig must accept ${lang}/${surface}`);
    // Save through the app's own API, then send the same reload event the file
    // watcher emits so the renderer picks up the new language and surface
    // without going through a page reload (whose beforeunload would rewrite
    // the stale React snapshot over the saved config).
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows().find(
        (candidate) => !candidate.isDestroyed() && /\/index\.html(?:[?#]|$)/.test(candidate.webContents.getURL()),
      );
      win?.webContents.send('reload-config');
    });
    try {
      await waitFor(
        () =>
          page.evaluate(
            ({ language, theme }) =>
              localStorage.getItem('cyber_lang') === language &&
              localStorage.getItem('surfaceTheme') === theme,
            { language: lang, theme: surface },
          ),
        `the ${lang}/${surface} config reload`,
        3000,
      );
      if (waitForUi) {
        await waitFor(
          () =>
            page.evaluate(
              ({ htmlLang, theme, moreLabel }) =>
                document.documentElement.lang === htmlLang &&
                document.documentElement.dataset.surface === theme &&
                [...document.querySelectorAll('button[aria-label]')].some(
                  (button) => button.getAttribute('aria-label') === moreLabel,
                ),
              { htmlLang: expectedHtmlLang, theme: surface, moreLabel: copy.tooltip_more },
            ),
          `the ${lang}/${surface} interface to render`,
        );
      }
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      await sleep(200);
    }
  }
  if (lastError) throw lastError;
  await dismissCyberBotBubble(page, copy);
}

function trayPages(app) {
  return app
    .windows()
    .filter((candidate) => !candidate.isClosed() && candidate.url().includes('tray-menu.html'));
}

async function openTrayHelpWindow(app) {
  await app.evaluate(() => globalThis.__cyberLauncherShots?.showTrayMenu());
  await waitFor(() => trayPages(app).length > 0, 'the tray menu window', 20000);
  // A hidden prewarmed tray window can coexist briefly with the shown one.
  // Reveal the active window and wait for whichever tray page actually comes
  // on-stage with its localized Help rows.
  const deadline = Date.now() + 20000;
  for (;;) {
    for (const candidate of trayPages(app)) {
      await candidate.waitForLoadState('domcontentloaded').catch(() => {});
      const ready = await candidate
        .evaluate(() => {
          const stage = document.getElementById('stage');
          return Boolean(
            stage &&
              !stage.classList.contains('is-offscreen') &&
              document.querySelectorAll('#flyoutHelp .item-label').length > 0,
          );
        })
        .catch(() => false);
      if (ready) return candidate;
    }
    await app.evaluate(() => globalThis.__cyberLauncherShots?.revealTrayMenu());
    if (Date.now() > deadline) throw new Error('Timed out: the tray menu window to reveal');
    await sleep(150);
  }
}

async function hideTrayHelpWindow(app) {
  await app.evaluate(() => globalThis.__cyberLauncherShots?.hideTrayMenu());
  await waitFor(
    async () => {
      for (const candidate of trayPages(app)) {
        const offscreen = await candidate
          .evaluate(() => document.getElementById('stage')?.classList.contains('is-offscreen') ?? true)
          .catch(() => true);
        if (!offscreen) return false;
      }
      return true;
    },
    'the tray menu window to close',
    10000,
  );
}

async function checkAdminShortcutUi(page, locale) {
  const seededCard = page.locator('[data-app-card="true"]').filter({ hasText: SEEDED_APP.name });
  const folderCard = page.locator('[data-app-card="true"]').filter({ hasText: ADMIN_FOLDER_APP.name });
  await seededCard.waitFor({ state: 'visible', timeout: 15000 });
  await folderCard.waitFor({ state: 'visible', timeout: 15000 });

  const stack = seededCard.locator('[data-app-badge-stack="true"]');
  await stack.waitFor({ state: 'visible', timeout: 10000 });
  await stack.getByRole('img', { name: locale.tooltip_in_favorites }).waitFor({ state: 'visible', timeout: 5000 });
  await stack.getByRole('img', { name: locale.app_admin_badge }).waitFor({ state: 'visible', timeout: 5000 });
  const stackOrder = await stack.evaluate((element) => {
    const badges = [...element.querySelectorAll('[data-app-badge]')];
    const rects = badges.map((badge) => badge.getBoundingClientRect());
    return {
      ids: badges.map((badge) => badge.getAttribute('data-app-badge')),
      lefts: rects.map((rect) => Math.round(rect.left)),
      tops: rects.map((rect) => Math.round(rect.top)),
    };
  });
  assert.deepEqual(stackOrder.ids, ['favorite', 'admin'], 'favorite and admin badges must stack in order');
  assert.equal(stackOrder.lefts[0], stackOrder.lefts[1], 'stacked badges must share one vertical column');
  assert.ok(stackOrder.tops[1] > stackOrder.tops[0], 'the second badge must sit below the first');
  const badgePaint = await stack.evaluate((element) => {
    return Object.fromEntries([...element.querySelectorAll('[data-app-badge]')].map((badge) => {
      const svg = badge.querySelector('svg');
      const style = svg ? getComputedStyle(svg) : null;
      return [badge.getAttribute('data-app-badge'), {
        color: style?.color ?? '',
        fill: style?.fill ?? '',
        filter: getComputedStyle(badge).filter,
      }];
    }));
  });
  assert.ok(badgePaint.favorite.color);
  assert.equal(badgePaint.favorite.fill, 'none', 'card badges must be outline-only');
  assert.equal(badgePaint.admin.color, badgePaint.favorite.color, 'favorite and admin badges must share the neutral stroke');
  assert.equal(badgePaint.admin.fill, 'none', 'admin badge must be outline-only');
  assert.notEqual(badgePaint.admin.filter, 'none', 'Default theme keeps the badge drop shadow');

  await seededCard.hover();
  const tooltipRows = page.locator('[data-tooltip-row="true"]');
  await waitFor(
    async () => (await tooltipRows.count()) === 2,
    'the card hover to list both badge details',
    5000,
  );
  const rowTexts = await tooltipRows.allTextContents();
  assert.deepEqual(rowTexts.map((text) => text.trim()), [locale.tooltip_in_favorites, locale.app_admin_badge]);
  assert.equal(await tooltipRows.first().locator('svg').count(), 1, 'each badge detail row must include its icon');
  await page.mouse.move(0, 0);
  await waitFor(async () => (await tooltipRows.count()) === 0, 'the card tooltip to close', 5000);

  const favoritesArea = page.locator('[data-cl-drop="favorites"]');
  await favoritesArea.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(
    await favoritesArea.locator('[data-app-badge-stack="true"]').count(),
    0,
    'favorites cards must omit badge icons',
  );
  const favoriteCard = favoritesArea.getByRole('button', { name: SEEDED_APP.name, exact: true });
  await favoriteCard.hover();
  await waitFor(
    async () => (await tooltipRows.count()) === 1,
    'the favorite card tooltip to list its badge detail',
    5000,
  );
  assert.deepEqual((await tooltipRows.allTextContents()).map((text) => text.trim()), [locale.app_admin_badge]);
  assert.equal(await tooltipRows.first().locator('svg').count(), 1, 'favorite tooltip badge detail must include its icon');
  const favoriteLed = await readTooltipCategoryLed(page);
  assert.equal(favoriteLed.background, 'rgb(113, 113, 122)', 'favorite tooltip must show the category color LED');
  assert.ok(hasVisibleBoxShadow(favoriteLed.shadow), 'Default category LED must keep its soft glow');
  await page.mouse.move(0, 0);
  await waitFor(async () => (await tooltipRows.count()) === 0, 'the favorite tooltip to close', 5000);

  const taskbarArea = page.locator('[data-cl-drop="taskbar"]');
  await taskbarArea.waitFor({ state: 'visible', timeout: 5000 });
  const taskbarSeeded = taskbarArea.getByRole('button', { name: SEEDED_APP.name, exact: true });
  await taskbarSeeded.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(
    await taskbarSeeded.locator('[data-app-badge-stack="true"], [data-app-badge], [data-admin-badge]').count(),
    0,
    'taskbar icons must omit status badges',
  );
  await taskbarSeeded.hover();
  await waitFor(
    async () => (await tooltipRows.count()) === 2,
    'the taskbar tooltip to list both badge details',
    5000,
  );
  assert.deepEqual(
    (await tooltipRows.allTextContents()).map((text) => text.trim()),
    [locale.tooltip_in_favorites, locale.app_admin_badge],
  );
  const taskbarTooltipCard = tooltipRows.first().locator('..');
  const taskbarTooltipText = (await taskbarTooltipCard.textContent()) ?? '';
  assert.ok(taskbarTooltipText.includes(SEEDED_APP.name), 'taskbar tooltip must keep the app name');
  assert.ok(taskbarTooltipText.includes(locale.cat_uncategorized), 'taskbar tooltip must show the category like favorites');
  assert.equal(await tooltipRows.first().locator('svg').count(), 1, 'taskbar badge detail rows must include their icons');
  const taskbarLed = await readTooltipCategoryLed(page);
  assert.equal(taskbarLed.background, 'rgb(113, 113, 122)', 'taskbar tooltip must show the category color LED');
  await page.mouse.move(0, 0);
  await waitFor(async () => (await tooltipRows.count()) === 0, 'the taskbar tooltip to close', 5000);

  await waitFor(
    async () => (await folderCard.getByRole('img', { name: locale.app_admin_badge }).count()) === 0,
    'unsupported folder admin badge to be cleared',
    10000,
  );

  const menu = page.getByRole('menu', { name: locale.ctx_menu_label });
  await seededCard.click({ button: 'right' });
  await menu.waitFor({ state: 'visible', timeout: 5000 });
  await menu.getByRole('menuitem').filter({ hasText: locale.ctx_run_as_admin }).waitFor({ state: 'visible', timeout: 5000 });
  const favMenuPaint = await menu.getByRole('menuitem').filter({ hasText: locale.ctx_remove_fav }).locator('svg').evaluate((element) => {
    const style = getComputedStyle(element);
    return { fill: style.fill, color: style.color };
  });
  const adminMenuPaint = await menu.getByRole('menuitem').filter({ hasText: locale.ctx_run_as_admin }).locator('svg').evaluate((element) => {
    const style = getComputedStyle(element);
    return { fill: style.fill, color: style.color };
  });
  assert.equal(favMenuPaint.fill, 'none', 'context-menu favorite star must be outline-only');
  assert.equal(favMenuPaint.color, adminMenuPaint.color, 'context-menu favorite and admin icons must share the neutral stroke');
  await menu.getByRole('menuitem').filter({ hasText: locale.ctx_edit_app }).click();
  const drawer = page.locator('[role="dialog"][aria-labelledby="app-drawer-title"]');
  await drawer.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal((await drawer.locator('#app-drawer-title').textContent())?.trim(), locale.app_edit_title);
  assert.ok(await drawer.getByText(locale.app_edit_subtitle, { exact: true }).isVisible(),
    'edit shortcut header must show its subtitle');
  const showAdvanced = drawer.getByRole('button', { name: locale.app_advanced_show });
  if (await showAdvanced.count()) await showAdvanced.click();
  const exeSwitch = drawer.getByRole('switch', { name: locale.app_admin_title });
  await exeSwitch.waitFor({ state: 'visible', timeout: 5000 });
  assert.ok(await drawer.getByText(locale.app_advanced_subtitle, { exact: true }).isVisible(),
    'advanced options header must show its subtitle');
  assert.equal(await exeSwitch.isEnabled(), true, 'executable shortcuts must allow enabling Run as Administrator');
  assert.equal(await exeSwitch.getAttribute('aria-checked'), 'true', 'seeded elevated shortcut must show its switch checked');
  assert.ok(await drawer.getByText(locale.app_admin_desc).isVisible());
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'hidden', timeout: 5000 });

  await folderCard.click({ button: 'right' });
  await menu.waitFor({ state: 'visible', timeout: 5000 });
  await waitFor(
    async () => (await menu.getByRole('menuitem').filter({ hasText: locale.ctx_run_as_admin }).count()) === 0,
    'unsupported folder context menu to omit Run as Administrator',
    5000,
  );
  await menu.getByRole('menuitem').filter({ hasText: locale.ctx_edit_app }).click();
  await drawer.waitFor({ state: 'visible', timeout: 5000 });
  const showFolderAdvanced = drawer.getByRole('button', { name: locale.app_advanced_show });
  if (await showFolderAdvanced.count()) await showFolderAdvanced.click();
  const folderSwitch = drawer.getByRole('switch', { name: locale.app_admin_title });
  await folderSwitch.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await folderSwitch.isDisabled(), true, 'folder targets cannot use Run as Administrator');
  assert.equal(await folderSwitch.getAttribute('aria-checked'), 'false', 'unsupported targets must not show the switch checked');
  assert.ok(await drawer.getByText(locale.app_admin_unsupported_desc).isVisible());
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'hidden', timeout: 5000 });
  log('admin badge, context menu and properties switch match shortcut capabilities');
}

function createSearchProbe(rootDir) {
  fs.mkdirSync(rootDir, { recursive: true });
  fs.mkdirSync(path.join(rootDir, `${SEARCH_PROBE_PREFIX}Folder`));
  fs.writeFileSync(path.join(rootDir, `${SEARCH_PROBE_PREFIX}Tool.exe`), '');
  for (let index = 1; index <= SEARCH_PROBE_FILE_COUNT; index += 1) {
    const suffix = String(index).padStart(2, '0');
    fs.writeFileSync(path.join(rootDir, `${SEARCH_PROBE_PREFIX}File_${suffix}.txt`), '');
  }
  return rootDir;
}

async function waitForIndexerOnline(page) {
  return waitFor(
    async () => {
      const stats = await page.evaluate(() => window.electronAPI.getIndexerStats());
      const expectedMinimum = SEARCH_PROBE_FILE_COUNT + 2;
      return stats && stats.status === 'ONLINE' && stats.totalFiles >= expectedMinimum ? stats : null;
    },
    'the system search index to finish building',
    120000,
  );
}

async function checkSystemSearchApi(page) {
  const report = await page.evaluate(async ({ prefix }) => {
    const api = window.electronAPI;
    const summarize = (response) => ({
      counts: response.counts,
      total: response.total,
      offset: response.offset,
      hasMore: response.hasMore,
      names: response.results.map((item) => item.name),
      types: response.results.map((item) => item.type),
    });
    const options = { sortOrder: 'asc', locale: 'en-US' };
    const all = await api.searchSystemFiles(prefix, { ...options, typeFilter: 'all', offset: 0, limit: 60 });
    const allSecond = await api.searchSystemFiles(prefix, { ...options, typeFilter: 'all', offset: 60, limit: 60 });
    const apps = await api.searchSystemFiles(prefix, { ...options, typeFilter: 'apps', offset: 0, limit: 60 });
    const folders = await api.searchSystemFiles(prefix, { ...options, typeFilter: 'folders', offset: 0, limit: 60 });
    const filesFirst = await api.searchSystemFiles(prefix, { ...options, typeFilter: 'files', offset: 0, limit: 60 });
    const filesSecond = await api.searchSystemFiles(prefix, { ...options, typeFilter: 'files', offset: 60, limit: 60 });
    return {
      all: summarize(all),
      allSecond: summarize(allSecond),
      apps: summarize(apps),
      folders: summarize(folders),
      filesFirst: summarize(filesFirst),
      filesSecond: summarize(filesSecond),
    };
  }, { prefix: SEARCH_PROBE_PREFIX });

  const expectedCounts = {
    all: SEARCH_PROBE_FILE_COUNT + 2,
    apps: 1,
    folders: 1,
    files: SEARCH_PROBE_FILE_COUNT,
  };
  for (const key of ['all', 'allSecond', 'apps', 'folders', 'filesFirst', 'filesSecond']) {
    assert.deepEqual(report[key].counts, expectedCounts, `${key} counts must be exact across filters`);
  }
  assert.equal(report.all.total, expectedCounts.all);
  assert.equal(report.all.names.length, 60);
  assert.equal(report.all.hasMore, true);
  assert.equal(report.all.offset, 0);
  assert.equal(report.allSecond.total, expectedCounts.all);
  assert.equal(report.allSecond.names.length, 3);
  assert.equal(report.allSecond.offset, 60);
  assert.equal(report.allSecond.hasMore, false);
  assert.equal(report.apps.total, 1);
  assert.equal(report.apps.names[0], `${SEARCH_PROBE_PREFIX}Tool.exe`);
  assert.equal(report.apps.types[0], 'app');
  assert.equal(report.folders.total, 1);
  assert.equal(report.folders.names[0], `${SEARCH_PROBE_PREFIX}Folder`);
  assert.equal(report.folders.types[0], 'folder');
  assert.equal(report.filesFirst.total, SEARCH_PROBE_FILE_COUNT);
  assert.equal(report.filesFirst.names.length, 60);
  assert.equal(report.filesFirst.hasMore, true);
  assert.equal(report.filesSecond.total, SEARCH_PROBE_FILE_COUNT);
  assert.equal(report.filesSecond.names.length, 1);
  assert.equal(report.filesSecond.hasMore, false);
  assert.ok(report.filesFirst.types.every((type) => type === 'file'));
  log('system search API returned exact counts, filters and pagination');
}

async function checkSystemSearchUi(page, locale) {
  const searchInput = page.getByPlaceholder(locale.search_placeholder);
  const scopeLabel = page.locator('.launcher-search-scope');
  await searchInput.click();
  assert.equal((await scopeLabel.textContent()).trim(), locale.scope_launcher);
  await page.getByRole('button', { name: locale.scope_launcher, exact: true }).click();
  await waitFor(async () => (await scopeLabel.textContent()).trim() === locale.scope_system, 'search scope to switch to system');
  await searchInput.fill(SEARCH_PROBE_PREFIX);

  await waitFor(
    async () => (await page.locator('[data-search-result-index]').count()) === 60,
    'the first page of 60 system results',
    60000,
  );
  const loadMore = page.getByRole('button', { name: locale.search_load_more, exact: true });
  await loadMore.waitFor({ state: 'visible', timeout: 10000 });
  assert.ok(
    await page.getByText(locale.search_results_matches.replace('{count}', String(SEARCH_PROBE_FILE_COUNT + 2)), { exact: true }).isVisible(),
    'the UI must show the exact total match count',
  );
  for (const [key, count] of [
    ['search_filter_mixed', SEARCH_PROBE_FILE_COUNT + 2],
    ['search_filter_apps', 1],
    ['search_filter_folders', 1],
    ['search_filter_files', SEARCH_PROBE_FILE_COUNT],
  ]) {
    const filter = page.locator('button[aria-pressed]').filter({ hasText: `${locale[key]} (${count})` });
    await filter.waitFor({ state: 'visible', timeout: 10000 });
  }

  await loadMore.click();
  await waitFor(
    async () => (await page.locator('[data-search-result-index]').count()) === SEARCH_PROBE_FILE_COUNT + 2,
    'the loaded second page of system results',
    60000,
  );
  assert.equal(await page.getByRole('button', { name: locale.search_load_more, exact: true }).count(), 0);

  const appsFilter = page.locator('button[aria-pressed]').filter({ hasText: `${locale.search_filter_apps} (1)` });
  await appsFilter.click();
  await waitFor(
    async () => (await page.locator('[data-search-result-index]').count()) === 1,
    'the UI app filter result',
    30000,
  );
  assert.ok(
    (await page.locator('[data-search-result-index]').first().textContent())?.includes(`${SEARCH_PROBE_PREFIX}Tool.exe`),
    'the UI app filter must show the indexed executable',
  );

  const mixedFilter = page.locator('button[aria-pressed]').filter({ hasText: `${locale.search_filter_mixed} (${SEARCH_PROBE_FILE_COUNT + 2})` });
  await mixedFilter.click();
  await waitFor(
    async () => (await page.locator('[data-search-result-index]').count()) === 60,
    'the UI mixed filter to reset to the first page',
    30000,
  );

  await searchInput.fill('');
  await waitFor(
    async () => (await page.locator('[data-search-result-index]').count()) === 0,
    'system search results to clear',
    15000,
  );
  await page.getByRole('button', { name: locale.scope_system, exact: true }).click();
  await waitFor(async () => (await scopeLabel.textContent()).trim() === locale.scope_launcher, 'search scope to return to launcher');
  log('system search UI paginated, showed exact counts and filtered by type');
}

async function checkMoreNewSubmenu(page, locale) {
  const moreButton = page.getByRole('button', { name: locale.tooltip_more, exact: true }).first();
  const moreMenu = page.locator('[role="menu"]').filter({ has: page.locator('button.more-menu-item') }).first();
  const newSubmenu = page.getByRole('menu', { name: locale.more_menu_new, exact: true });
  const storeDialog = page.locator('[role="dialog"][aria-labelledby="store-importer-title"]');
  const appDrawer = page.locator('[role="dialog"][aria-labelledby="app-drawer-title"]');

  await moreButton.click();
  await moreMenu.waitFor({ state: 'visible', timeout: 5000 });
  await moreMenu.getByRole('menuitem', { name: locale.more_menu_new, exact: true }).hover();
  await newSubmenu.waitFor({ state: 'visible', timeout: 5000 });
  const labels = (await newSubmenu.getByRole('menuitem').allTextContents()).map((text) => text.trim());
  assert.deepEqual(labels, [locale.more_menu_new_shortcut, locale.more_menu_import_store]);
  assert.ok((await newSubmenu.locator('svg').count()) >= 2, 'New submenu rows must show their icons');
  await newSubmenu.getByRole('menuitem', { name: locale.more_menu_import_store, exact: true }).click();
  await storeDialog.waitFor({ state: 'visible', timeout: 5000 });
  await waitFor(async () => (await moreMenu.count()) === 0, 'More menu to close after Store import', 5000);
  await page.keyboard.press('Escape');
  await storeDialog.waitFor({ state: 'hidden', timeout: 5000 });

  await moreButton.click();
  await moreMenu.waitFor({ state: 'visible', timeout: 5000 });
  await moreMenu.getByRole('menuitem', { name: locale.more_menu_new, exact: true }).hover();
  await newSubmenu.waitFor({ state: 'visible', timeout: 5000 });
  await newSubmenu.getByRole('menuitem', { name: locale.more_menu_new_shortcut, exact: true }).click();
  await appDrawer.waitFor({ state: 'visible', timeout: 5000 });
  await waitFor(async () => (await moreMenu.count()) === 0, 'More menu to close after New shortcut', 5000);
  await page.keyboard.press('Escape');
  await appDrawer.waitFor({ state: 'hidden', timeout: 5000 });
  log('More New submenu opens shortcut creation and Store import');
}

async function checkTrayNewSubmenu(app, page, locale) {
  const openNewFlyout = async (tray) => {
    await tray.evaluate(() => document.querySelector('[data-flyout-trigger="new"]')?.click());
    await waitFor(
      () => tray.evaluate(() => document.getElementById('flyoutNew')?.classList.contains('is-open')),
      'tray New submenu to open',
      5000,
    );
    return tray.evaluate(() => ({
      trigger: document.querySelector('[data-flyout-trigger="new"] .item-label')?.textContent?.trim() ?? '',
      rows: [...document.querySelectorAll('#flyoutNew .item-label')].map((node) => node.textContent?.trim() ?? ''),
      icons: document.querySelectorAll('#flyoutNew .item-ico svg').length,
    }));
  };
  const clickNewRow = async (tray, label) => {
    await tray.evaluate((rowLabel) => {
      const button = [...document.querySelectorAll('#flyoutNew button.item')]
        .find((node) => node.textContent?.includes(rowLabel));
      button?.click();
    }, label);
  };

  let tray = await openTrayHelpWindow(app);
  try {
    const snapshot = await openNewFlyout(tray);
    assert.equal(snapshot.trigger, locale.native_menu_new);
    assert.deepEqual(snapshot.rows, [locale.native_menu_newAccess, locale.native_menu_importStore]);
    assert.equal(snapshot.icons, 2, 'tray New submenu rows must show their icons');
    await clickNewRow(tray, locale.native_menu_newAccess);
    const appDrawer = page.locator('[role="dialog"][aria-labelledby="app-drawer-title"]');
    await appDrawer.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await appDrawer.waitFor({ state: 'hidden', timeout: 5000 });
  } finally {
    await hideTrayHelpWindow(app);
  }

  tray = await openTrayHelpWindow(app);
  try {
    await openNewFlyout(tray);
    await clickNewRow(tray, locale.native_menu_importStore);
    const storeDialog = page.locator('[role="dialog"][aria-labelledby="store-importer-title"]');
    await storeDialog.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await storeDialog.waitFor({ state: 'hidden', timeout: 5000 });
  } finally {
    await hideTrayHelpWindow(app);
  }
  log('tray New submenu opens shortcut creation and Store import');
}

async function checkTrayRecentAdminAction(app, locale) {
  const tray = await openTrayHelpWindow(app);
  try {
    await tray.waitForFunction(
      (seededName) => {
        const row = [...document.querySelectorAll('#group .item-row')]
          .find((element) => element.textContent?.includes(seededName));
        return Boolean(row?.querySelector('.item-admin-action'));
      },
      SEEDED_APP.name,
      { timeout: 20000 },
    );
    const report = await tray.evaluate(({ seededName, folderName, standardName }) => {
      const rows = [...document.querySelectorAll('#group .item-row')];
      const summarize = (name) => {
        const row = rows.find((element) => element.textContent?.includes(name));
        if (!row) return null;
        const action = row.querySelector('.item-admin-action');
        return {
          hasAdmin: Boolean(action),
          ariaLabel: action?.getAttribute('aria-label') ?? '',
          tooltip: action?.getAttribute('data-tooltip') ?? '',
          hasShield: Boolean(action?.querySelector('svg')),
        };
      };
      const seededRow = rows.find((element) => element.textContent?.includes(seededName));
      const seededAction = seededRow?.querySelector('.item-admin-action');
      const pseudo = seededAction ? getComputedStyle(seededAction, '::after') : null;
      const shield = seededAction?.querySelector('svg');
      const shieldStyle = shield ? getComputedStyle(shield) : null;
      return {
        seeded: summarize(seededName),
        folder: summarize(folderName),
        standard: summarize(standardName),
        shieldStroke: shieldStyle?.stroke ?? '',
        shieldFill: shieldStyle?.fill ?? '',
        tooltipBox: pseudo
          ? {
              width: parseFloat(pseudo.width),
              height: parseFloat(pseudo.height),
              whiteSpace: pseudo.whiteSpace,
            }
          : null,
      };
    }, {
      seededName: SEEDED_APP.name,
      folderName: ADMIN_FOLDER_APP.name,
      standardName: NON_ADMIN_EXE_APP.name,
    });
    assert.ok(report.seeded, 'the seeded shortcut must appear in tray recents');
    assert.equal(report.seeded.hasAdmin, true, 'configured admin recents must expose the admin action');
    assert.equal(report.seeded.ariaLabel, locale.app_admin_title);
    assert.equal(report.seeded.tooltip, locale.app_admin_title);
    assert.equal(report.seeded.hasShield, true, 'the tray admin action must show the shield icon');
    assert.equal(report.shieldStroke, 'rgb(148, 163, 184)', 'the tray shield must use the neutral badge stroke');
    assert.equal(report.shieldFill, 'none', 'the tray shield must be outline-only');
    assert.ok(report.tooltipBox, 'the tray admin tooltip must be rendered');
    assert.ok(
      report.tooltipBox.width > report.tooltipBox.height,
      `the tray admin tooltip must stay horizontal, got ${report.tooltipBox.width}x${report.tooltipBox.height}`,
    );
    assert.ok(report.folder, 'the folder history item must appear in tray recents');
    assert.equal(report.folder.hasAdmin, false, 'unsupported tray recents must omit the admin action');
    assert.ok(report.standard, 'the standard executable history item must appear in tray recents');
    assert.equal(report.standard.hasAdmin, false, 'executables without configured elevation must omit the admin action');
  } finally {
    await hideTrayHelpWindow(app);
  }
  log('tray recents expose Run as Administrator only for supported targets');
}

function assertHelpRowGeometry(report, rows, expected, context) {
  const actual = rows.map((row) =>
    row.kind === 'separator' ? { kind: 'separator' } : { kind: 'item', label: row.label },
  );
  assert.deepEqual(actual, expected, `${context} rows differ from the standard: ${JSON.stringify(actual)}`);
  for (const row of rows.filter((entry) => entry.kind === 'item')) {
    assert.ok(
      row.labelScroll <= row.labelClient + 1,
      `${context} label is clipped: ${row.label} (${row.labelScroll} > ${row.labelClient})`,
    );
    assert.notEqual(row.textOverflow, 'ellipsis', `${context} label uses ellipsis: ${row.label}`);
    assert.ok(
      row.whiteSpace === 'normal' || row.whiteSpace === 'nowrap',
      `${context} label has unexpected white-space: ${row.label}`,
    );
    assert.ok(
      row.rowLeft >= report.flyout.left - 1 &&
        row.rowRight <= report.flyout.right + 1 &&
        row.labelRight <= report.flyout.right + 1,
      `${context} row leaves the flyout: ${row.label}`,
    );
  }
}

async function measureMoreHelp(page, copy, lang, surface) {
  const context = `${lang}/${surface} More Help`;
  const expected = expectedMoreHelpRows(copy);
  const moreButton = page.getByRole('button', { name: copy.tooltip_more, exact: true }).first();
  await moreButton.click();
  const moreMenu = page
    .locator('[role="menu"]')
    .filter({ has: page.locator('button.more-menu-item') })
    .first();
  await moreMenu.waitFor({ state: 'visible', timeout: 5000 });
  await waitForMenuSettled(moreMenu, `${context} More menu to settle`);
  const menuBefore = await moreMenu.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    rows: element.querySelectorAll(':scope > button').length,
    directChildren: element.children.length,
  }));
  const firstTopRow = await moreMenu.locator('button.more-menu-item').first().textContent();
  assert.equal(firstTopRow?.trim(), copy.more_menu_donate, `${context} should keep Donate first`);

  // The row opens on pointer hover and the click toggles, so a real mouse
  // click both opens (mouseenter) and closes it again. Activate the click
  // handler without moving the pointer over the row.
  await moreMenu.locator('button[aria-haspopup="menu"]').filter({ hasText: copy.more_menu_help }).first().evaluate((button) => button.click());
  const flyout = page
    .locator('[role="menu"]')
    .filter({ has: page.locator('.help-submenu-item') })
    .first();
  await flyout.waitFor({ state: 'visible', timeout: 5000 });
  await waitForMenuSettled(flyout, `${context} More Help flyout to settle`);

  const report = await page.evaluate(() => {
    const menus = [...document.querySelectorAll('[role="menu"]')];
    const mainMenu = menus.find((menu) => menu.querySelector('button.more-menu-item'));
    const flyoutNode = menus.find((menu) => menu.querySelector('.help-submenu-item'));
    if (!mainMenu || !flyoutNode) return { error: 'missing More Help nodes' };
    const mainRect = mainMenu.getBoundingClientRect();
    const flyoutRect = flyoutNode.getBoundingClientRect();
    const gap =
      flyoutRect.left >= mainRect.right
        ? flyoutRect.left - mainRect.right
        : mainRect.left - flyoutRect.right;
    const overlaps = !(
      flyoutRect.right <= mainRect.left + 0.5 ||
      flyoutRect.left >= mainRect.right - 0.5 ||
      flyoutRect.bottom <= mainRect.top + 0.5 ||
      flyoutRect.top >= mainRect.bottom - 0.5
    );
    const rows = [...flyoutNode.children].map((child) => {
      if (!child.classList.contains('help-submenu-item')) return { kind: 'separator' };
      const label = child.querySelector('span:not(.tooltip-shortcut)') ?? child.querySelector('span');
      const icon = child.querySelector('svg');
      const rowRect = child.getBoundingClientRect();
      const labelRect = label?.getBoundingClientRect();
      const labelStyle = label ? getComputedStyle(label) : null;
      return {
        kind: 'item',
        label: label?.textContent?.trim() ?? '',
        icon: icon?.getAttribute('class') ?? '',
        labelScroll: label?.scrollWidth ?? 0,
        labelClient: label?.clientWidth ?? 0,
        rowLeft: rowRect.left,
        rowRight: rowRect.right,
        labelRight: labelRect?.right ?? 0,
        whiteSpace: labelStyle?.whiteSpace ?? '',
        textOverflow: labelStyle?.textOverflow ?? '',
      };
    });
    return {
      parentIsBody: flyoutNode.parentElement === document.body,
      surface: document.documentElement.dataset.surface,
      surfaceBg: getComputedStyle(flyoutNode).backgroundColor,
      rows,
      flyout: {
        left: flyoutRect.left,
        right: flyoutRect.right,
        top: flyoutRect.top,
        bottom: flyoutRect.bottom,
        width: flyoutRect.width,
        scrollWidth: flyoutNode.scrollWidth,
        clientWidth: flyoutNode.clientWidth,
      },
      menuAfter: {
        height: mainRect.height,
        rows: mainMenu.querySelectorAll(':scope > button').length,
        directChildren: mainMenu.children.length,
      },
      gap,
      overlaps,
      insideViewport:
        flyoutRect.left >= -0.5 &&
        flyoutRect.top >= -0.5 &&
        flyoutRect.right <= window.innerWidth + 0.5 &&
        flyoutRect.bottom <= window.innerHeight + 0.5,
      noHorizontalOverflow: flyoutNode.scrollWidth <= flyoutNode.clientWidth + 1,
      viewportW: window.innerWidth,
      viewportH: window.innerHeight,
    };
  });
  assert.ok(!report.error, `${context}: ${report.error}`);
  assert.ok(report.parentIsBody, `${context} must portal to body`);
  assert.equal(report.surface, surface, `${context} surface attribute mismatch`);
  assert.equal(report.surfaceBg, HELP_SURFACE_BG[surface], `${context} surface background mismatch`);
  assert.ok(
    Math.abs(report.menuAfter.height - menuBefore.height) <= 0.5,
    `${context} changed the More menu height: ${menuBefore.height} -> ${report.menuAfter.height}`,
  );
  assert.equal(report.menuAfter.rows, menuBefore.rows, `${context} changed the More menu rows`);
  assert.equal(report.menuAfter.directChildren, menuBefore.directChildren, `${context} changed the More menu children`);
  assert.ok(Math.abs(report.gap - 6) <= 1, `${context} gap is ${report.gap}px`);
  assert.ok(!report.overlaps, `${context} overlaps the More menu`);
  assert.ok(report.insideViewport, `${context} leaves the window`);
  assert.ok(report.noHorizontalOverflow, `${context} overflows horizontally`);
  assertHelpRowGeometry(report, report.rows, expected, context);
  const website = report.rows.find((row) => row.kind === 'item' && row.label === copy.more_menu_website);
  assert.ok(
    website && website.icon.includes('lucide-gem') && !website.icon.includes('globe'),
    `${context} website row must use the suite gem icon`,
  );

  await page.keyboard.press('Escape');
  await waitFor(
    () => page.locator('.help-submenu-item').count().then((count) => count === 0),
    `${context} flyout to close on Escape`,
  );
  assert.ok(
    (await page.locator('[role="menu"]').filter({ has: page.locator('button.more-menu-item') }).count()) > 0,
    `${context} first Escape must keep the More menu open`,
  );
  await page.keyboard.press('Escape');
  await waitFor(
    () => page.locator('[role="menu"]').count().then((count) => count === 0),
    `${context} More menu to close on the second Escape`,
  );
  return report;
}

async function measureTrayHelp(tray, app, page, copy, lang, surface, configPath) {
  const context = `${lang}/${surface} tray Help`;
  const expected = expectedTrayHelpRows(copy);
  const expectedHtmlLang = htmlLangFor(lang);
  await applyHelpAppearance(app, page, configPath, copy, lang, surface, { waitForUi: false });
  await waitFor(
    () =>
      tray.evaluate(
        ({ surfaceTheme, firstLabel, htmlLang }) =>
          document.documentElement.dataset.surface === surfaceTheme &&
          document.documentElement.lang === htmlLang &&
          document.querySelector('#flyoutHelp .item-label')?.textContent === firstLabel,
        { surfaceTheme: surface, firstLabel: expected[0].label, htmlLang: expectedHtmlLang },
      ),
    `${context} labels`,
  );

  await tray.evaluate(() => {
    const flyout = document.getElementById('flyoutHelp');
    if (flyout?.classList.contains('is-open')) {
      document.querySelector('[data-flyout-trigger="help"]')?.click();
    }
  });
  await waitFor(
    () => tray.evaluate(() => !document.getElementById('flyoutHelp')?.classList.contains('is-open')),
    `${context} flyout to start closed`,
  );
  await tray.evaluate(() => {
    document.querySelector('[data-flyout-trigger="help"]')?.click();
  });
  await waitFor(
    () =>
      tray.evaluate(() => {
        const flyout = document.getElementById('flyoutHelp');
        if (!flyout?.classList.contains('is-open')) return false;
        const style = getComputedStyle(flyout);
        return (
          style.opacity === '1' &&
          (style.transform === 'none' || style.transform === 'matrix(1, 0, 0, 1, 0, 0)')
        );
      }),
    `${context} flyout to settle open`,
  );

  const report = await tray.evaluate(() => {
    const card = document.getElementById('card');
    const slot = document.getElementById('flyoutSlot');
    const flyoutNode = document.getElementById('flyoutHelp');
    const group = flyoutNode?.querySelector('.group');
    if (!card || !slot || !flyoutNode || !group) return { error: 'missing tray Help nodes' };
    const cardRect = card.getBoundingClientRect();
    const slotRect = slot.getBoundingClientRect();
    const flyoutRect = flyoutNode.getBoundingClientRect();
    const rows = [...group.children].map((child) => {
      if (child.classList.contains('submenu-divider')) return { kind: 'separator' };
      const label = child.querySelector('.item-label');
      const icon = child.querySelector('.item-ico svg');
      const rowRect = child.getBoundingClientRect();
      const labelRect = label?.getBoundingClientRect();
      const labelStyle = label ? getComputedStyle(label) : null;
      return {
        kind: 'item',
        label: label?.textContent?.trim() ?? '',
        icon: icon?.outerHTML ?? '',
        labelScroll: label?.scrollWidth ?? 0,
        labelClient: label?.clientWidth ?? 0,
        rowLeft: rowRect.left,
        rowRight: rowRect.right,
        labelRight: labelRect?.right ?? 0,
        whiteSpace: labelStyle?.whiteSpace ?? '',
        textOverflow: labelStyle?.textOverflow ?? '',
      };
    });
    const floatingLabel = card.querySelector('[role="menuitemcheckbox"] .item-label');
    const floatingLabelRect = floatingLabel?.getBoundingClientRect();
    const floatingLabelStyle = floatingLabel ? getComputedStyle(floatingLabel) : null;
    return {
      rows,
      floatingCyberBot: floatingLabel ? {
        text: floatingLabel.textContent?.trim() ?? '',
        scrollWidth: floatingLabel.scrollWidth,
        clientWidth: floatingLabel.clientWidth,
        scrollHeight: floatingLabel.scrollHeight,
        clientHeight: floatingLabel.clientHeight,
        labelRight: floatingLabelRect?.right ?? 0,
        whiteSpace: floatingLabelStyle?.whiteSpace ?? '',
        textOverflow: floatingLabelStyle?.textOverflow ?? '',
      } : null,
      surface: document.documentElement.dataset.surface,
      htmlLang: document.documentElement.lang,
      cardBackground: getComputedStyle(card).backgroundImage,
      flyout: {
        left: flyoutRect.left,
        right: flyoutRect.right,
        top: flyoutRect.top,
        bottom: flyoutRect.bottom,
        width: flyoutRect.width,
        scrollWidth: flyoutNode.scrollWidth,
        clientWidth: flyoutNode.clientWidth,
      },
      card: { left: cardRect.left, right: cardRect.right, width: cardRect.width },
      slot: { left: slotRect.left, right: slotRect.right, width: slotRect.width },
      side: document.getElementById('stage')?.dataset.flyoutSide,
      insideViewport:
        flyoutRect.left >= -0.5 &&
        flyoutRect.top >= -0.5 &&
        flyoutRect.right <= window.innerWidth + 0.5 &&
        flyoutRect.bottom <= window.innerHeight + 0.5,
      noHorizontalOverflow: flyoutNode.scrollWidth <= flyoutNode.clientWidth + 1,
    };
  });
  assert.ok(!report.error, `${context}: ${report.error}`);
  assert.equal(report.surface, surface, `${context} surface attribute mismatch`);
  assert.equal(report.htmlLang, expectedHtmlLang, `${context} html lang mismatch`);
  assert.ok(
    report.cardBackground.includes(HELP_TRAY_CARD_BG[surface]),
    `${context} card background is ${report.cardBackground}`,
  );
  assert.ok(
    report.flyout.left >= report.slot.left - 1 &&
      report.flyout.right <= report.slot.right + 1 &&
      Math.abs(report.slot.width - 360) <= 1,
    `${context} flyout does not fit its 360px slot: ${JSON.stringify(report.slot)}`,
  );
  assert.ok(report.flyout.width <= report.slot.width + 1, `${context} flyout is wider than its slot`);
  assert.ok(Math.abs(report.card.width - 292) <= 1, `${context} card width is ${report.card.width}px`);
  const gap =
    report.side === 'left' ? report.card.left - report.flyout.right : report.flyout.left - report.card.right;
  assert.ok(Math.abs(gap - 4) <= 1, `${context} gap is ${gap}px`);
  assert.ok(report.insideViewport, `${context} leaves the window`);
  assert.ok(report.noHorizontalOverflow, `${context} overflows horizontally`);
  assert.ok(report.floatingCyberBot, `${context} floating CyberBot row is missing`);
  assert.equal(report.floatingCyberBot.text, copy.native_menu_floatingCyberBot, `${context} floating CyberBot label differs`);
  assert.ok(
    report.floatingCyberBot.scrollWidth <= report.floatingCyberBot.clientWidth + 1,
    `${context} floating CyberBot label is clipped horizontally`,
  );
  assert.ok(
    report.floatingCyberBot.scrollHeight <= report.floatingCyberBot.clientHeight + 1,
    `${context} floating CyberBot label is clipped vertically`,
  );
  assert.notEqual(report.floatingCyberBot.textOverflow, 'ellipsis', `${context} floating CyberBot label uses ellipsis`);
  assert.ok(
    report.floatingCyberBot.labelRight <= report.card.right + 1,
    `${context} floating CyberBot label leaves the card`,
  );
  assertHelpRowGeometry(report, report.rows, expected, context);
  const website = report.rows.find((row) => row.kind === 'item' && row.label === copy.native_menu_website);
  assert.ok(
    website && website.icon.includes('M6 3h12l4 6-10 12L2 9z') && !website.icon.includes('<circle'),
    `${context} website row must use the suite diamond icon`,
  );

  await tray.evaluate(() => {
    document.querySelector('[data-flyout-trigger="help"]')?.click();
  });
  await waitFor(
    () => tray.evaluate(() => !document.getElementById('flyoutHelp')?.classList.contains('is-open')),
    `${context} flyout to close`,
  );
  return report;
}

async function checkHelpMenus(app, page, configPath, restoreLanguage, restoreSurface) {
  const results = {};
  for (const lang of HELP_LANGUAGES) {
    for (const surface of HELP_SURFACES) {
      const copy = HELP_COPY[lang];
      await applyHelpAppearance(app, page, configPath, copy, lang, surface);
      results[`${lang}/${surface}`] = {
        more: await measureMoreHelp(page, copy, lang, surface),
      };
    }
  }
  const tray = await openTrayHelpWindow(app);
  try {
    for (const lang of HELP_LANGUAGES) {
      for (const surface of HELP_SURFACES) {
        const copy = HELP_COPY[lang];
        results[`${lang}/${surface}`].tray = await measureTrayHelp(
          tray,
          app,
          page,
          copy,
          lang,
          surface,
          configPath,
        );
      }
    }
  } finally {
    await hideTrayHelpWindow(app);
  }
  await applyHelpAppearance(
    app,
    page,
    configPath,
    HELP_COPY[restoreLanguage],
    restoreLanguage,
    restoreSurface,
  );
  for (const lang of HELP_LANGUAGES) {
    for (const surface of HELP_SURFACES) {
      const entry = results[`${lang}/${surface}`];
      console.log(
        `[e2e] Help ${lang}/${surface}: More ${Math.round(entry.more.flyout.width)}px, ` +
          `tray card ${Math.round(entry.tray.card.width)}px / slot ${Math.round(entry.tray.slot.width)}px ` +
          `(flyout ${Math.round(entry.tray.flyout.width)}px)`,
      );
    }
  }
  log('Help menus match the suite standard in six languages and three themes without clipping');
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
    const env = {
      ...process.env,
      CYBERLAUNCHER_USER_DATA_DIR: dataDir,
      // Exposes the app's own tray show/reveal paths so the Help flyout can be
      // measured in the real tray window without a physical tray click.
      CYBERLAUNCHER_SHOTS_HOOK: '1',
    };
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
    const seededHistory = [
      {
        id: '1700000000101',
        name: SEEDED_APP.name,
        path: SEEDED_APP.path,
        type: 'app',
        timestamp: 1700000000101,
        icon: '',
      },
      {
        id: '1700000000102',
        name: ADMIN_FOLDER_APP.name,
        path: ADMIN_FOLDER_APP.path,
        type: 'folder',
        timestamp: 1700000000102,
        icon: '',
      },
      {
        id: '1700000000103',
        name: NON_ADMIN_EXE_APP.name,
        path: NON_ADMIN_EXE_APP.path,
        type: 'app',
        timestamp: 1700000000103,
        icon: '',
      },
    ];
    await page.evaluate(
      (items) => localStorage.setItem('cyber_launch_history', JSON.stringify(items)),
      seededHistory,
    );
    await closeApp(app);
    app = null;
    page = null;

    // ---- Phase 2: seed real shortcut rows and search fixtures, then relaunch ----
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
          isFav: true,
          usage: 0,
          isAdmin: SEEDED_APP.isAdmin,
        },
        {
          id: 1700000000002,
          name: ADMIN_FOLDER_APP.name,
          path: ADMIN_FOLDER_APP.path,
          category: categoryName,
          color: 'text-amber-400',
          isFav: false,
          usage: 0,
          isAdmin: true,
        },
        {
          id: 1700000000003,
          name: NON_ADMIN_EXE_APP.name,
          path: NON_ADMIN_EXE_APP.path,
          category: categoryName,
          color: 'text-cyan-400',
          isFav: false,
          usage: 0,
          isAdmin: false,
        },
      ],
      favoriteIds: [1700000000001],
      taskbarAppIds: [...new Set([
        ...(Array.isArray(initial.taskbarAppIds) ? initial.taskbarAppIds : []),
        1700000000001,
      ])],
    };
    fs.writeFileSync(configPath, JSON.stringify(seededConfig, null, 2), 'utf8');
    const searchProbeRoot = createSearchProbe(path.join(dataDir, 'search-probe'));
    fs.writeFileSync(
      path.join(dataDir, 'indexer_settings.json'),
      JSON.stringify({
        enabled: true,
        maxDepth: 2,
        paths: [searchProbeRoot],
        includeHiddenFolders: true,
        indexHiddenContent: false,
        _migrateDotfolders2026: true,
      }, null, 2),
      'utf8',
    );

    page = await launch();
    const seededCard = page.locator('[data-app-card="true"]').filter({ hasText: SEEDED_APP.name });
    await seededCard.waitFor({ state: 'visible', timeout: 30000 });
    log('seeded shortcuts are rendered after relaunch');

    await checkHudWidths(page, locale);
    await checkAdminShortcutUi(page, locale);
    await waitForIndexerOnline(page);
    await checkSystemSearchApi(page);
    await checkSystemSearchUi(page, locale);

    await checkHelpMenus(
      app,
      page,
      configPath,
      initial.language ?? lang,
      initial.surfaceTheme ?? 'default',
    );
    await checkMoreNewSubmenu(page, locale);
    await checkTrayRecentAdminAction(app, locale);
    await checkTrayNewSubmenu(app, page, locale);

    // ---- Phase 3: add a shortcut through real UI events ----
    await page.keyboard.press('Control+n');
    const drawer = page.locator('[role="dialog"][aria-labelledby="app-drawer-title"]');
    await drawer.waitFor({ state: 'visible', timeout: 15000 });
    await waitForBoxWidth(drawer.locator('[data-app-form-panel="true"]'), 480, 'app drawer right section to settle at 480px');
    assert.equal((await drawer.locator('#app-drawer-title').textContent())?.trim(), locale.app_add_title);
    assert.ok(await drawer.getByText(locale.app_add_subtitle, { exact: true }).isVisible(),
      'add shortcut header must show its subtitle');

    const storeTrigger = drawer.getByRole('button').filter({ hasText: locale.uwp_header_title }).first();
    await storeTrigger.click();
    const storeDialog = page.locator('[role="dialog"][aria-labelledby="store-importer-title"]');
    await storeDialog.waitFor({ state: 'visible', timeout: 5000 });
    const storePanel = page.locator('[data-store-importer-panel="true"]');
    await waitFor(
      async () => {
        const box = await storePanel.boundingBox();
        if (!box || Math.abs(box.width - 480) >= 1.5) return false;
        const viewportWidth = await page.evaluate(() => window.innerWidth);
        return Math.abs(viewportWidth - (box.x + box.width)) < 1.5;
      },
      'Microsoft Store importer to slide out as a 480px right panel',
      4000,
    );
    const storeGeometry = await storePanel.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        position: style.position,
        radius: style.borderTopLeftRadius,
        width: rect.width,
        rightGap: window.innerWidth - rect.right,
      };
    });
    assert.equal(storeGeometry.position, 'fixed', 'store importer must be a fixed right-side drawer');
    assert.equal(storeGeometry.radius, '0px', 'store importer must adopt the sharp drawer corners');
    assert.ok(Math.abs(storeGeometry.width - 480) < 1.5, 'store importer must use the 480px drawer width');
    assert.ok(Math.abs(storeGeometry.rightGap) < 1.5, 'store importer drawer must align with the right edge');
    const storeInitial = await storePanel.evaluate((panel) => {
      const icon = panel.querySelector('[data-store-empty-icon="true"]');
      const text = panel.querySelector('p[role="status"]');
      const group = icon?.parentElement;
      if (!icon || !text || !group) return null;
      const iconRect = icon.getBoundingClientRect();
      const textRect = text.getBoundingClientRect();
      const groupRect = group.getBoundingClientRect();
      const childRects = [...group.children].map((child) => child.getBoundingClientRect());
      const contentTop = Math.min(...childRects.map((rect) => rect.top));
      const contentBottom = Math.max(...childRects.map((rect) => rect.bottom));
      const title = panel.querySelector('#store-importer-title');
      return {
        iconWidth: iconRect.width,
        iconTag: icon.tagName.toLowerCase(),
        iconClass: icon.getAttribute('class') ?? '',
        iconIsDirectChild: icon.parentElement === group && group.firstElementChild === icon,
        iconAboveText: iconRect.bottom <= textRect.top,
        horizontalOffset: Math.abs((iconRect.left + iconRect.right) / 2 - (groupRect.left + groupRect.right) / 2),
        verticalOffset: Math.abs((contentTop + contentBottom) / 2 - (groupRect.top + groupRect.bottom) / 2),
        title: title?.textContent?.trim() ?? '',
        subtitle: title?.nextElementSibling?.textContent?.trim() ?? '',
        titleTransform: title ? getComputedStyle(title).textTransform : '',
      };
    });
    assert.ok(storeInitial, 'the store initial view must show its large icon and prompt');
    assert.equal(storeInitial.iconTag, 'svg');
    assert.equal(storeInitial.iconIsDirectChild, true, 'the store icon must not sit inside a button-like container');
    assert.ok(storeInitial.iconWidth >= 52, 'the store initial icon must be larger than before');
    assert.ok(storeInitial.iconClass.includes('size-14') && storeInitial.iconClass.includes('text-slate-400'),
      'the store initial icon must be large and neutral');
    assert.equal(storeInitial.iconAboveText, true, 'the store initial icon must sit above the prompt text');
    assert.ok(storeInitial.horizontalOffset < 2, 'the store initial content must be horizontally centered');
    assert.ok(storeInitial.verticalOffset < 2, 'the store initial content must be vertically centered');
    assert.equal(storeInitial.title, locale.uwp_header_title);
    assert.equal(storeInitial.subtitle, locale.uwp_header_desc, 'the store header must keep its subtitle');
    assert.equal(storeInitial.titleTransform, 'none', 'the store panel title must not be forced uppercase');
    await storeDialog.getByRole('button', { name: locale.tooltip_close, exact: true }).click();
    await storeDialog.waitFor({ state: 'hidden', timeout: 5000 });
    await drawer.waitFor({ state: 'visible', timeout: 5000 });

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
    await page.evaluate(() => {
      window.__settingsFirstOpenSamples = [];
      window.__settingsFirstOpenStop = false;
      const sample = () => {
        if (window.__settingsFirstOpenStop) return;
        const panel = document.querySelector('.settings-panel');
        if (panel) {
          const content = panel.querySelector('[data-settings-content]');
          window.__settingsFirstOpenSamples.push({
            content: content?.getAttribute('data-settings-content') ?? null,
            opacity: Number(getComputedStyle(panel).opacity),
          });
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.keyboard.press('Control+,');
    const settings = page.locator('[role="dialog"][aria-labelledby="settings-title"]');
    await settings.waitFor({ state: 'visible', timeout: 15000 });
    await waitFor(
      () => settings.evaluate((element) => {
        const content = element.querySelector('[data-settings-content]');
        return content?.getAttribute('data-settings-content') === 'ready'
          && Number(getComputedStyle(element).opacity) > 0.99;
      }),
      'the first Settings open to finish fading with its content mounted',
      5000,
    );
    const firstOpenSamples = await page.evaluate(() => {
      window.__settingsFirstOpenStop = true;
      return window.__settingsFirstOpenSamples ?? [];
    });
    assert.ok(firstOpenSamples.length > 0, 'the first Settings open must produce animation frames');
    assert.equal(
      firstOpenSamples.some((sample) => sample.content === 'pending' && sample.opacity > 0.01),
      false,
      'the Settings panel must stay hidden while its content is mounting',
    );
    assert.ok(
      firstOpenSamples.some((sample) => sample.content === 'ready' && sample.opacity > 0.01),
      'the Settings panel must fade in only after its content is ready',
    );
    assert.equal((await settings.locator('#settings-title').textContent())?.trim(), locale.settings_title);
    assert.ok(await settings.getByText(locale.settings_subtitle, { exact: true }).isVisible(),
      'settings header must show its subtitle');
    const settingsBackdrop = await settings.evaluate((element) => getComputedStyle(element).backdropFilter);
    assert.equal(settingsBackdrop, 'none', 'the settings drawer must not pay for a backdrop blur');
    const settingsWillChange = await settings.evaluate((element) => getComputedStyle(element).willChange);
    assert.equal(settingsWillChange, 'opacity', 'the settings drawer must fade in place instead of sliding');
    await dismissCyberBotBubble(page, locale);
    await settings.getByRole('tab', { name: locale.tab_appearance, exact: true }).click();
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
    const readPeekState = () => page.evaluate(() => {
      const panel = document.querySelector('.settings-panel');
      const scrim = panel?.previousElementSibling;
      if (!panel || !scrim) return null;
      const scrimStyle = getComputedStyle(scrim);
      const panelStyle = getComputedStyle(panel);
      const scrimRect = scrim.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      return {
        scrimBg: scrimStyle.backgroundColor,
        scrimTransition: scrimStyle.transitionProperty,
        scrimTransform: scrimStyle.transform,
        scrimWidth: scrimRect.width,
        panelShadow: panelStyle.boxShadow,
        panelWidth: panelRect.width,
        viewportWidth: window.innerWidth,
      };
    });
    const peekBaseline = await readPeekState();
    assert.ok(peekBaseline, 'settings scrim and panel must be rendered');
    assert.ok(peekBaseline.scrimTransition.includes('background-color'),
      'appearance peek must transition the scrim background instead of compressing it');
    assert.ok(peekBaseline.scrimWidth >= peekBaseline.viewportWidth - 1,
      'the settings scrim must span the full viewport');
    assert.notEqual(peekBaseline.scrimBg, 'rgba(0, 0, 0, 0)');
    await surfaceGroup.getByRole('button', { name: locale.app_surface_default, exact: true }).click();
    await waitFor(
      async () => {
        const state = await readPeekState();
        return state && (state.scrimBg === 'rgba(0, 0, 0, 0)' || /\/ 0\)$/.test(state.scrimBg));
      },
      'appearance peek to fade the scrim out',
      3000,
    );
    const peekState = await readPeekState();
    assert.ok(peekState, 'settings scrim and panel must remain rendered while peeking');
    assert.equal(peekState.scrimTransform, 'none', 'appearance peek must not compress the scrim');
    assert.ok(Math.abs(peekState.scrimWidth - peekBaseline.scrimWidth) < 1,
      'appearance peek must keep the scrim at full width');
    assert.ok(Math.abs(peekState.panelWidth - peekBaseline.panelWidth) < 1,
      'appearance peek must keep the settings panel at full width');
    assert.equal(peekState.panelShadow, peekBaseline.panelShadow,
      'appearance peek must keep the panel shadow stable instead of casting a dark side shadow');
    await waitFor(
      async () => {
        const state = await readPeekState();
        return state && state.scrimBg !== 'rgba(0, 0, 0, 0)' && !/\/ 0\)$/.test(state.scrimBg);
      },
      'appearance peek to fade the scrim back in',
      4000,
    );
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
        { timeout: 10000 },
      );
      const categoryHighlight = await page.evaluate(() => {
        const rgb = getComputedStyle(document.documentElement)
          .getPropertyValue('--color-accent-rgb')
          .trim()
          .split(/\s+/)
          .join(', ');
        const active = document.querySelector('[data-categories-scroll="true"] button[aria-current="true"]');
        const style = active ? getComputedStyle(active) : null;
        return {
          rgb,
          boxShadow: style?.boxShadow ?? '',
          backgroundColor: style?.backgroundColor ?? '',
        };
      });
      assert.ok(categoryHighlight.boxShadow.includes(`rgb(${categoryHighlight.rgb})`),
        `the ${theme} active category highlight must use the accent`);
      assert.ok(
        categoryHighlight.backgroundColor !== '' && categoryHighlight.backgroundColor !== 'rgba(0, 0, 0, 0)',
        `the ${theme} active category highlight must keep a visible tint`,
      );
    }
    const lightSwitches = await settings.locator('[role="switch"]').evaluateAll((switches) =>
      switches.map((element) => {
        const thumb = element.querySelector('.cl-toggle-switch-thumb');
        const check = element.querySelector('svg path');
        const style = getComputedStyle(element);
        const thumbStyle = thumb ? getComputedStyle(thumb) : null;
        return {
          checked: element.getAttribute('aria-checked') === 'true',
          shadow: style.boxShadow,
          thumbBackground: thumbStyle?.backgroundColor ?? '',
          checkStroke: check ? getComputedStyle(check).stroke : '',
        };
      }),
    );
    assert.ok(lightSwitches.length >= 4, 'expected the visible-items switches in settings');
    for (const sw of lightSwitches) {
      assert.equal(hasVisibleBoxShadow(sw.shadow), false, `Light switches must not draw an accent halo: ${JSON.stringify(sw)}`);
      if (sw.checked) {
        assert.equal(sw.thumbBackground, 'rgb(255, 255, 255)', 'checked switch thumb must stay white in Light');
        assert.notEqual(sw.checkStroke, sw.thumbBackground, 'checked switch mark must contrast with its thumb');
      }
    }
    await settings.getByRole('tab', { name: locale.tab_general, exact: true }).click();
    const hotspotButtons = settings.locator('.cl-hotspot-corner');
    await hotspotButtons.first().waitFor({ state: 'visible', timeout: 5000 });
    const initialHotspots = await hotspotButtons.evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-pressed')),
    );
    const activatedHotspot = !initialHotspots.includes('true');
    if (activatedHotspot) {
      await hotspotButtons.first().click();
      await waitFor(
        async () => (await hotspotButtons.first().getAttribute('aria-pressed')) === 'true',
        'hotspot corner activated for the Light check',
        5000,
      );
    }
    const activeHotspots = await hotspotButtons.evaluateAll((buttons) =>
      buttons
        .filter((button) => button.getAttribute('aria-pressed') === 'true')
        .map((button) => ({
          button: getComputedStyle(button).boxShadow,
          dot: button.firstElementChild ? getComputedStyle(button.firstElementChild).boxShadow : '',
        })),
    );
    assert.ok(activeHotspots.length >= 1, 'expected an active hotspot corner');
    for (const hotspot of activeHotspots) {
      assert.equal(hasVisibleBoxShadow(hotspot.button), false, `Light hotspot corners must not draw a halo: ${hotspot.button}`);
      assert.equal(hasVisibleBoxShadow(hotspot.dot), false, `Light hotspot dots must not glow: ${hotspot.dot}`);
    }
    if (activatedHotspot) {
      await hotspotButtons.first().click();
      await waitFor(
        async () => (await hotspotButtons.first().getAttribute('aria-pressed')) === 'false',
        'hotspot corner restored after the Light check',
        5000,
      );
    }
    log('surface themes applied through the settings panel');

    await page.keyboard.press('Escape');
    await settings.waitFor({ state: 'hidden', timeout: 15000 });
    await page
      .locator('.launcher-header-tools')
      .getByRole('button', { name: locale.hud_clock })
      .waitFor({ state: 'visible', timeout: 15000 });
    const lightIconFilters = await page.evaluate(() =>
      [...document.querySelectorAll('.cl-icon-shadow')].map((element) => ({
        tag: element.tagName,
        filter: getComputedStyle(element).filter,
      })),
    );
    assert.ok(lightIconFilters.length >= 3, 'expected icon shadow targets on the main screen');
    for (const entry of lightIconFilters) {
      assert.equal(entry.filter, 'none', `${entry.tag} icon must render without shadow in Light`);
    }
    const lightFooter = await page.evaluate(() => {
      const floor = document.querySelector('[data-cyberbot-floor]');
      if (!floor) return null;
      const style = getComputedStyle(floor);
      return {
        backgroundColor: style.backgroundColor,
        backdropFilter: style.backdropFilter,
        borderTopColor: style.borderTopColor,
      };
    });
    assert.ok(lightFooter, 'the taskbar/footer must be rendered');
    assert.equal(lightFooter.backgroundColor, 'rgb(244, 247, 251)', 'Light footer must be a solid pale bar');
    assert.equal(lightFooter.backdropFilter, 'none', 'Light footer must not rely on a blurred scrim');
    assert.notEqual(lightFooter.borderTopColor, 'rgba(0, 0, 0, 0)', 'Light footer must keep a visible top edge');
    const lightHeaderBadges = await page.evaluate(() => {
      const left = document.querySelector('aside:not(.launcher-right-sidebar)');
      const right = document.querySelector('aside.launcher-right-sidebar');
      const leftChevron = left?.querySelector('[data-sidebar-header="true"] svg.text-slate-400');
      const rightChevron = right?.querySelector('.launcher-titlebar svg.text-slate-400');
      const leftHeading = left?.querySelector('[data-sidebar-header="true"] > span');
      const rightHeading = right?.querySelector('[data-sidebar-heading="true"]');
      const badge = document.querySelector('[data-app-card="true"] [data-app-badge]');
      return {
        leftChevron: leftChevron ? getComputedStyle(leftChevron).color : '',
        rightChevron: rightChevron ? getComputedStyle(rightChevron).color : '',
        leftHeading: leftHeading ? getComputedStyle(leftHeading).color : '',
        rightHeading: rightHeading ? getComputedStyle(rightHeading).color : '',
        badgeOpacity: badge ? getComputedStyle(badge).opacity : '',
      };
    });
    assert.equal(lightHeaderBadges.leftChevron, 'rgb(51, 65, 85)', 'Light left sidebar chevron must use strong header ink');
    assert.equal(lightHeaderBadges.rightChevron, 'rgb(51, 65, 85)', 'Light right sidebar chevron must use strong header ink');
    if (lightHeaderBadges.leftHeading) {
      assert.equal(lightHeaderBadges.leftHeading, 'rgb(51, 65, 85)', 'Light left sidebar header label must stay crisp');
    }
    if (lightHeaderBadges.rightHeading) {
      assert.equal(lightHeaderBadges.rightHeading, 'rgb(51, 65, 85)', 'Light right sidebar headings must stay crisp');
    }
    assert.equal(lightHeaderBadges.badgeOpacity, '0.82', 'Light card badges must soften their opacity a touch');
    const lightChrome = await page.evaluate(() => {
      const left = document.querySelector('aside:not(.launcher-right-sidebar)');
      const right = document.querySelector('aside.launcher-right-sidebar');
      const fav = document.querySelector('[data-fav-card="true"]:not([data-fav-active="true"]):not([data-fav-dragging="true"])');
      const icon = fav?.querySelector('svg, img');
      if (!left || !right || !fav || !icon) return null;
      const favRect = fav.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();
      return {
        leftShadow: getComputedStyle(left).boxShadow,
        rightShadow: getComputedStyle(right).boxShadow,
        favoriteShadow: getComputedStyle(fav).boxShadow,
        favoriteWidth: favRect.width,
        favoriteHeight: favRect.height,
        iconWidth: iconRect.width,
        iconHeight: iconRect.height,
        accentRgb: getComputedStyle(document.documentElement)
          .getPropertyValue('--color-accent-rgb')
          .trim()
          .split(/\s+/)
          .join(', '),
      };
    });
    assert.ok(lightChrome, 'Light sidebars and a resting favorite card must be rendered');
    assert.equal(lightChrome.rightShadow, lightChrome.leftShadow, 'right sidebar must match the left sidebar shadow');
    assert.ok(lightChrome.favoriteShadow.includes('3px 8px'), 'Light favorite cards must use the softened resting shadow');
    assert.ok(lightChrome.iconWidth >= 27 && lightChrome.iconHeight >= 27, 'favorite icons must use more of the card');
    assert.ok(lightChrome.iconWidth / lightChrome.favoriteWidth > 0.5, 'favorite icon must fill more than half the card width');
    assert.ok(lightChrome.iconHeight / lightChrome.favoriteHeight > 0.5, 'favorite icon must fill more than half the card height');
    const lightHalos = await page.evaluate(() => {
      const chips = [...document.querySelectorAll('[data-resource-badge="true"]')];
      const indicator = document.querySelector('[data-taskbar-indicator] > div');
      const sidebar = document.querySelector('aside:not(.launcher-right-sidebar)');
      const currentCategory = sidebar?.querySelector('button[aria-current="true"]');
      const sidebarDots = [...(sidebar?.querySelectorAll('.cl-sidebar-dot') ?? [])];
      const sidebarIndicator = sidebar?.querySelector('.cl-sidebar-indicator');
      const rootStyle = getComputedStyle(document.documentElement);
      return {
        chipShadows: chips.map((chip) => getComputedStyle(chip).boxShadow),
        chips: chips.map((chip) => ({
          tone: chip.getAttribute('data-resource-tone'),
          color: getComputedStyle(chip).color,
          background: getComputedStyle(chip).backgroundColor,
          border: getComputedStyle(chip).borderTopColor,
        })),
        indicatorShadow: indicator ? getComputedStyle(indicator).boxShadow : null,
        currentCategoryShadow: currentCategory ? getComputedStyle(currentCategory).boxShadow : null,
        sidebarDotShadows: sidebarDots.map((dot) => getComputedStyle(dot).boxShadow),
        sidebarIndicatorShadow: sidebarIndicator ? getComputedStyle(sidebarIndicator).boxShadow : null,
        accentGlow: rootStyle.getPropertyValue('--cl-accent-glow').trim(),
        amberGlow: rootStyle.getPropertyValue('--cl-check-amber-glow').trim(),
      };
    });
    assert.ok(lightHalos.chipShadows.length >= 2, 'expected system resource chips in the header');
    for (const shadow of lightHalos.chipShadows) {
      assert.equal(hasVisibleBoxShadow(shadow), false, `Light resource chips must not draw a halo: ${shadow}`);
    }
    assert.equal(lightHalos.accentGlow, 'transparent', 'Light accent glow token must be disabled');
    assert.equal(lightHalos.amberGlow, 'transparent', 'Light amber checkbox glow token must be disabled');
    for (const chip of lightHalos.chips) {
      if (chip.tone === 'normal') {
        assert.equal(chip.color, 'rgb(21, 94, 117)', 'Light normal resource chip ink must use accent-strong');
      } else if (chip.tone === 'warning') {
        assert.equal(chip.color, 'rgb(146, 64, 14)', 'Light warning resource chip ink must use amber-700');
      }
      assert.notEqual(chip.background, 'rgba(0, 0, 0, 0)', 'Light resource chips must keep a visible tint');
      assert.notEqual(chip.border, 'rgba(0, 0, 0, 0)', 'Light resource chips must keep a visible border');
    }
    assert.ok(lightHalos.indicatorShadow !== null, 'the taskbar indicator must be rendered');
    assert.equal(hasVisibleBoxShadow(lightHalos.indicatorShadow), false,
      `Light taskbar indicator must not glow: ${lightHalos.indicatorShadow}`);
    assert.ok(lightHalos.sidebarDotShadows.length >= 2, 'expected sidebar indicator dots');
    for (const shadow of lightHalos.sidebarDotShadows) {
      assert.equal(hasVisibleBoxShadow(shadow), false, `Light sidebar dots must not glow: ${shadow}`);
    }
    assert.ok(lightHalos.currentCategoryShadow !== null, 'expected an active sidebar category');
    assert.equal(lightHalos.currentCategoryShadow.includes('0px 0px 8px'), false,
      'Light active sidebar category must not keep its glow');
    assert.equal(lightHalos.currentCategoryShadow.includes('0px 0px 12px'), false,
      'Light active sidebar category context state must not keep its glow');
    if (lightHalos.sidebarIndicatorShadow !== null) {
      assert.equal(hasVisibleBoxShadow(lightHalos.sidebarIndicatorShadow), false,
        `Light sidebar indicator bar must not glow: ${lightHalos.sidebarIndicatorShadow}`);
    }
    await page.keyboard.press('Control+t');
    const clockHud = page.locator('[role="dialog"][aria-labelledby="clock-hud-title"]');
    await clockHud.waitFor({ state: 'visible', timeout: 10000 });
    await waitForBoxWidth(clockHud.locator('[data-clock-form-panel="true"]'), 480, 'task scheduler right section to settle at 480px');
    assert.equal((await clockHud.locator('#clock-hud-title').textContent())?.trim(), locale.hud_clock_title);
    assert.ok(await clockHud.getByText(locale.hud_clock_subtitle, { exact: true }).isVisible(),
      'task scheduler header must show its subtitle');
    assert.ok(await clockHud.getByText(locale.hud_clock_status_subtitle, { exact: true }).isVisible(),
      'task scheduler status panel must show its subtitle');
    const clockWatermark = await clockHud.evaluate((dialog) => {
      const svg = [...dialog.querySelectorAll('svg')].find((node) => node.getAttribute('viewBox') === '0 0 1164 1164');
      const fills = svg ? [...svg.querySelectorAll('path')].map((path) => getComputedStyle(path).fill) : [];
      return {
        hasVector: Boolean(svg),
        hasRaster: Boolean(dialog.querySelector('image')),
        fills,
        hasBaseTile: fills.includes('rgb(26, 36, 48)'),
      };
    });
    assert.equal(clockWatermark.hasVector, true, 'analog clock watermark must use the inline SVG BrandIcon');
    assert.equal(clockWatermark.hasRaster, false, 'analog clock watermark must not use the raster icon');
    assert.equal(clockWatermark.hasBaseTile, false, 'analog clock watermark must omit the dark icon base tile');
    assert.ok(clockWatermark.fills.includes('rgb(25, 147, 173)'),
      'analog clock watermark must inherit the Light brand accent from theme tokens');
    await page.keyboard.press('Escape');
    await clockHud.waitFor({ state: 'hidden', timeout: 5000 });
    const lightMenu = page.getByRole('menu', { name: locale.ctx_menu_label });
    const lightCard = page.locator('[data-app-card="true"]').filter({ hasText: NON_ADMIN_EXE_APP.name });
    await lightCard.waitFor({ state: 'visible', timeout: 10000 });
    await page.mouse.move(0, 0);
    await lightCard.hover();
    await waitFor(
      async () => (await lightCard.evaluate((element) => getComputedStyle(element).backgroundColor)) === 'rgba(255, 255, 255, 0.72)',
      'Light app card hover to brighten the card',
      5000,
    );
    const lightCardHover = await lightCard.evaluate((element) => ({
      highlighted: element.getAttribute('data-app-highlighted'),
      background: getComputedStyle(element).backgroundColor,
      border: getComputedStyle(element).borderTopColor,
    }));
    assert.equal(lightCardHover.highlighted, 'false');
    assert.notEqual(lightCardHover.border, 'rgba(0, 0, 0, 0)', 'Light app card hover must keep a visible border');
    await page.mouse.move(0, 0);

    const favoriteCard = page.locator('[data-fav-card="true"]').first();
    await favoriteCard.hover();
    await waitFor(
      async () => (await favoriteCard.evaluate((element) => getComputedStyle(element).backgroundColor)) === 'rgba(255, 255, 255, 0.72)',
      'Light favorite card hover to brighten the card',
      5000,
    );
    await favoriteCard.click({ button: 'right' });
    await lightMenu.waitFor({ state: 'visible', timeout: 5000 });
    const expectedActiveBackground = `rgba(${lightChrome.accentRgb}, 0.12)`;
    await waitFor(
      async () => (await favoriteCard.evaluate((element) => getComputedStyle(element).backgroundColor)) === expectedActiveBackground,
      'Light active favorite card to settle on its accent tint',
      5000,
    );
    const activeFavorite = await favoriteCard.evaluate((element) => ({
      active: element.getAttribute('data-fav-active'),
      shadow: getComputedStyle(element).boxShadow,
      background: getComputedStyle(element).backgroundColor,
    }));
    assert.equal(activeFavorite.active, 'true', 'the favorite card must enter its active state');
    assert.equal(activeFavorite.shadow, lightChrome.favoriteShadow, 'Light active favorite cards must keep only the soft card shadow');
    assert.equal(
      activeFavorite.background,
      expectedActiveBackground,
      'Light active favorite cards must use a light accent tint instead of dark ink',
    );
    await page.keyboard.press('Escape');
    await lightMenu.waitFor({ state: 'hidden', timeout: 5000 });
    const taskbarButton = page.locator('[data-taskbar-btn]').first();
    await taskbarButton.click({ button: 'right' });
    await lightMenu.waitFor({ state: 'visible', timeout: 5000 });
    const activeTaskbar = await taskbarButton.evaluate((element) => ({
      active: element.getAttribute('data-context-active'),
      shadow: getComputedStyle(element).boxShadow,
    }));
    assert.equal(activeTaskbar.active, 'true', 'the taskbar button must enter its active state');
    assert.equal(hasVisibleBoxShadow(activeTaskbar.shadow), false,
      `Light active taskbar buttons must not draw a halo: ${activeTaskbar.shadow}`);
    await page.keyboard.press('Escape');
    await lightMenu.waitFor({ state: 'hidden', timeout: 5000 });

    const initialViewportWidth = await page.evaluate(() => window.innerWidth);
    if (initialViewportWidth < 1150) {
      // Zoom just enough to cross the rail-collapse breakpoint so the row stays
      // close to the painted area on narrow CI displays.
      const zoom = Math.max(0.25, Math.min(0.95, initialViewportWidth / 1152));
      await app.evaluate(({ BrowserWindow }, factor) => {
        const win = BrowserWindow.getAllWindows().find((candidate) => !candidate.isDestroyed() && candidate.webContents.getURL().includes('index.html'));
        win?.webContents.setZoomFactor(factor);
      }, zoom);
      await waitFor(
        async () => (await page.evaluate(() => window.innerWidth)) >= 1150,
        'zoomed viewport to widen for right sidebar rows',
        5000,
      );
    }
    const recentRow = page.locator('[data-access-marquee-card="true"]').filter({ hasText: SEEDED_APP.name }).first();
    await recentRow.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(
      await recentRow.locator('[data-app-badge-stack="true"], [data-app-badge], [data-admin-badge]').count(),
      0,
      'right sidebar row icons must omit status badges',
    );
    const accessTooltipRows = page.locator('[data-tooltip-row="true"]');
    await waitFor(
      () => page.evaluate(() => !document.body.hasAttribute('data-context-menu-active')),
      'context menu tooltip gate to clear',
      5000,
    );
    const recentRowBox = await recentRow.boundingBox();
    assert.ok(recentRowBox, 'the recent row must have a bounding box');
    // Hover the leading edge of the row: after zooming out on a narrow display
    // the row center can fall into the unpainted margin of the window.
    await page.mouse.move(recentRowBox.x + 32, recentRowBox.y + recentRowBox.height / 2);
    await waitFor(
      async () => (await accessTooltipRows.count()) === 2,
      'the recent row tooltip to list both badge details',
      5000,
    );
    assert.deepEqual(
      (await accessTooltipRows.allTextContents()).map((text) => text.trim()),
      [locale.tooltip_in_favorites, locale.app_admin_badge],
    );
    const recentTooltipText = await accessTooltipRows.first().locator('..').textContent();
    assert.ok(recentTooltipText.includes(SEEDED_APP.name), 'recent row tooltip must keep the app name');
    assert.ok(recentTooltipText.includes(locale.cat_uncategorized), 'recent row tooltip must show the category like favorites');
    const recentLed = await readTooltipCategoryLed(page);
    assert.equal(recentLed.background, 'rgb(113, 113, 122)', 'recent row tooltip must show the category color LED');
    assert.equal(recentLed.shadow, 'none', 'Light category LEDs must not glow');
    await page.mouse.move(0, 0);
    await waitFor(async () => (await accessTooltipRows.count()) === 0, 'the recent row tooltip to close', 5000);
    await recentRow.click({ button: 'right' });
    await waitFor(
      async () => (await recentRow.getAttribute('data-access-row-active')) === 'true',
      'recent row to enter its active state',
      5000,
    );
    const activeRecentShadow = await recentRow.evaluate((element) => getComputedStyle(element).boxShadow);
    assert.equal(activeRecentShadow.includes('10px'), false, `Light active recent rows must not glow: ${activeRecentShadow}`);
    assert.ok(activeRecentShadow.includes('1px'), 'Light active recent rows must keep their crisp ring');
    await page.keyboard.press('Escape');
    await waitFor(
      async () => (await recentRow.getAttribute('data-access-row-active')) === 'false',
      'recent row context menu to close',
      5000,
    );

    const searchScope = page.locator('.launcher-search-scope');
    await page.getByRole('button', { name: locale.scope_launcher, exact: true }).click();
    await waitFor(
      async () => (await searchScope.textContent()).trim() === locale.scope_system,
      'search scope to switch to system for the Light check',
      5000,
    );
    const systemScopeShadow = await searchScope.evaluate((element) => getComputedStyle(element).boxShadow);
    assert.equal(hasVisibleBoxShadow(systemScopeShadow), false, `Light system search scope must not glow: ${systemScopeShadow}`);
    await page.getByRole('button', { name: locale.scope_system, exact: true }).click();
    await waitFor(
      async () => (await searchScope.textContent()).trim() === locale.scope_launcher,
      'search scope to return to launcher',
      5000,
    );
    const searchUnderlineShadow = await page.locator('.cl-search-underline').evaluate((element) => getComputedStyle(element).boxShadow);
    assert.equal(hasVisibleBoxShadow(searchUnderlineShadow), false, `Light search underline must not glow: ${searchUnderlineShadow}`);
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
    const shellToggle = await terminal.locator('.cl-terminal-shell-toggle').evaluate((element) => {
      const options = [...element.querySelectorAll('.cl-terminal-shell-option')];
      const active = options.find((option) => option.getAttribute('aria-pressed') === 'true');
      const inactive = options.find((option) => option.getAttribute('aria-pressed') !== 'true');
      return {
        count: options.length,
        trackBackground: getComputedStyle(element).backgroundColor,
        activeBackground: active ? getComputedStyle(active).backgroundColor : '',
        activeColor: active ? getComputedStyle(active).color : '',
        inactiveColor: inactive ? getComputedStyle(inactive).color : '',
      };
    });
    assert.equal(shellToggle.count, 2, 'PowerShell and CMD options must both render');
    assert.equal(shellToggle.trackBackground, 'rgb(234, 240, 245)', 'Light shell toggle must use a pale track');
    assert.equal(shellToggle.activeBackground, 'rgb(255, 255, 255)', 'Light active shell option must use a white pill');
    assert.ok(
      contrastRatioCss(shellToggle.activeColor, shellToggle.activeBackground) >= 7,
      `Light active shell option contrast is too low: ${shellToggle.activeColor} on ${shellToggle.activeBackground}`,
    );
    assert.ok(
      contrastRatioCss(shellToggle.inactiveColor, shellToggle.trackBackground) >= 4.5,
      `Light inactive shell option contrast is too low: ${shellToggle.inactiveColor} on ${shellToggle.trackBackground}`,
    );
    const exitButton = terminal.locator('[data-terminal-exit="true"]');
    await exitButton.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await exitButton.textContent())?.trim(), locale.terminal_close, 'terminal exit button must carry a visible localized label');
    assert.equal(await exitButton.locator('svg').count(), 1, 'terminal exit button must include an icon');
    const exitBox = await exitButton.boundingBox();
    const terminalBox = await terminal.boundingBox();
    assert.ok(exitBox && terminalBox, 'terminal and exit button must have layout boxes');
    assert.ok(exitBox.x + exitBox.width > terminalBox.x + terminalBox.width * 0.75, 'terminal exit button must sit at the top right');
    assert.ok(exitBox.y < terminalBox.y + 80, 'terminal exit button must sit in the top toolbar');
    const terminalShadow = await terminal.evaluate((element) => getComputedStyle(element).boxShadow);
    assert.ok(terminalShadow.includes('10px 22px'), 'Light terminal frame must use the reduced shadow');
    assert.equal(terminalShadow.includes('50px'), false, 'Light terminal frame must not use shadow-2xl');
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

    await exitButton.click();
    await terminal.waitFor({ state: 'detached', timeout: 15000 });
    await page.locator('[data-app-card="true"]').first().waitFor({ state: 'visible', timeout: 10000 });
    log('terminal exit button returned to the main panel');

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
