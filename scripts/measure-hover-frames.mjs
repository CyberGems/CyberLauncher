import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron } from '@playwright/test';

/**
 * Reproducible shortcut-hover frame measurement.
 *
 * Launches the built app (run `npm run build` first, or use `npm run perf:hover`)
 * against a throwaway profile with a seeded workspace and an image background,
 * then records requestAnimationFrame intervals while sweeping the pointer across
 * favorite cards, grid cards and taskbar buttons. It reports frame statistics
 * without failing on a threshold, so runs can be compared between changes.
 *
 * Usage:
 *   node scripts/measure-hover-frames.mjs [--rounds=3] [--mode=all|favorites|grid|taskbar]
 *     [--compare-legacy] [--json]
 */

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const argValue = (name, fallback) => {
  const index = args.findIndex((arg) => arg === name || arg.startsWith(`${name}=`));
  if (index === -1) return fallback;
  const arg = args[index];
  return arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : (args[index + 1] ?? fallback);
};

const rounds = Math.max(1, Number.parseInt(argValue('--rounds', '3'), 10) || 3);
const requestedModes = argValue('--mode', 'all').toLowerCase();
const VALID_MODES = ['favorites', 'grid', 'taskbar'];
const modes = requestedModes === 'all'
  ? VALID_MODES
  : requestedModes.split(',').map((mode) => mode.trim()).filter((mode) => VALID_MODES.includes(mode));
if (modes.length === 0) {
  throw new Error(`No valid mode in --mode=${requestedModes}. Use all, ${VALID_MODES.join(', ')} or a comma list.`);
}
const jsonOutput = hasFlag('--json');
const compareLegacy = hasFlag('--compare-legacy');

const MODE_SELECTORS = {
  favorites: '[data-fav-id]',
  grid: '[data-app-card="true"]',
  taskbar: '[data-taskbar-btn]',
};

const LEGACY_CARD_CSS = `
  [data-app-card="true"], [data-fav-id] {
    backdrop-filter: blur(12px) !important;
    -webkit-backdrop-filter: blur(12px) !important;
    will-change: auto !important;
  }
`;

function seedConfig(cfg) {
  const categories = [
    { id: 'dev', name: 'Development', color: '#38bdf8' },
    { id: 'design', name: 'Design', color: '#ef4444' },
    { id: 'office', name: 'Office', color: '#a78bfa' },
    { id: 'utils', name: 'Utilities', color: '#60a5fa' },
  ];
  const icons = ['Package', 'Settings', 'Folder', 'Calculator', 'Terminal', 'FileText', 'Palette', 'Activity'];
  const colors = ['text-cyan-400', 'text-violet-400', 'text-emerald-400', 'text-amber-400', 'text-pink-400', 'text-sky-400'];
  const systemTools = ['notepad.exe', 'cmd.exe', 'mspaint.exe', 'calc.exe', 'charmap.exe', 'magnify.exe', 'resmon.exe', 'taskmgr.exe'];
  const apps = Array.from({ length: 48 }, (_, index) => ({
    id: 5001 + index,
    name: `Benchmark ${String(index + 1).padStart(2, '0')}`,
    path: `C:\\Windows\\System32\\${systemTools[index % systemTools.length]}`,
    category: categories[index % categories.length].name,
    icon: icons[index % icons.length],
    color: colors[index % colors.length],
    usage: index % 9,
    isFav: index < 8,
  }));
  const favoriteIds = apps.slice(0, 8).map((app) => app.id);
  const taskbarAppIds = apps.slice(0, 8).map((app) => app.id);

  cfg.apps = apps;
  cfg.categories = categories;
  cfg.favoriteIds = favoriteIds;
  cfg.taskbarAppIds = taskbarAppIds;
  if (cfg.settings && typeof cfg.settings === 'object' && !Array.isArray(cfg.settings)) {
    cfg.settings.apps = apps;
    cfg.settings.categories = categories;
    cfg.settings.favoriteIds = favoriteIds;
    cfg.settings.taskbarAppIds = taskbarAppIds;
  }
  cfg.surfaceTheme = 'gray';
  cfg.accentTint = 'violet';
  cfg.bgType = 'image';
  cfg.bgImage = 'bg_waves.jpg';
  cfg.bgOpacity = 70;
  cfg.glassIntensity = 70;
  cfg.language = 'en';
  cfg.startMinimized = false;
  cfg.hideOnBlur = false;
  cfg.hideOnClickDeadSpot = false;
  cfg.onboardingCompleted = true;
  cfg.systemAlertsEnabled = false;
  cfg.diskAlertsEnabled = false;
  cfg.ramAlertsEnabled = false;
  cfg.cyberBotSettings = { ...(cfg.cyberBotSettings || {}), chatterLevel: 'minimal' };
  return cfg;
}

async function waitForMainWindow(app) {
  const page = await app.firstWindow();
  await page.waitForLoadState('domcontentloaded');
  return page;
}

async function configureWindow(app) {
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows().find((candidate) => !candidate.isDestroyed());
    if (!win) return;
    win.setBounds({ x: 80, y: 80, width: 1400, height: 900 });
    win.show();
    win.focus();
  });
}

function summarize(frames) {
  const samples = frames.slice(1).filter((value) => Number.isFinite(value) && value > 0);
  if (samples.length === 0) {
    return { samples: 0, meanMs: 0, fps: 0, p50Ms: 0, p95Ms: 0, maxMs: 0, slowFrames: 0, slowPercent: 0, jankFrames: 0 };
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const round = (value) => Math.round(value * 100) / 100;
  const pick = (ratio) => sorted[Math.min(sorted.length - 1, Math.floor(ratio * (sorted.length - 1)))];
  const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const slow = samples.filter((value) => value > 25).length;
  const jank = samples.filter((value) => value > 50).length;
  return {
    samples: samples.length,
    meanMs: round(mean),
    fps: round(1000 / mean),
    p50Ms: round(pick(0.5)),
    p95Ms: round(pick(0.95)),
    maxMs: round(sorted[sorted.length - 1]),
    slowFrames: slow,
    slowPercent: round((slow / samples.length) * 100),
    jankFrames: jank,
  };
}

async function collectPoints(page, selector, limit = 24) {
  return page.evaluate(({ selector, limit }) => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const points = [...document.querySelectorAll(selector)]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height };
      })
      .filter((point) => point.width > 0 && point.height > 0
        && point.x > 0 && point.y > 0
        && point.x < viewportWidth && point.y < viewportHeight);
    points.sort((a, b) => (Math.abs(a.y - b.y) > 24 ? a.y - b.y : a.x - b.x));
    return points.slice(0, limit).map(({ x, y }) => ({ x, y }));
  }, { selector, limit });
}

async function installSampler(page) {
  await page.evaluate(() => {
    const state = { frames: [], running: false, rafId: 0, last: 0 };
    window.__hoverPerf = state;
    const tick = (now) => {
      if (!state.running) return;
      state.frames.push(now - state.last);
      state.last = now;
      state.rafId = requestAnimationFrame(tick);
    };
    state.start = () => {
      state.frames = [];
      state.last = performance.now();
      state.running = true;
      state.rafId = requestAnimationFrame(tick);
    };
    state.stop = () => {
      state.running = false;
      cancelAnimationFrame(state.rafId);
      const frames = state.frames.slice();
      state.frames = [];
      return frames;
    };
  });
}

async function movePoint(page, from, to, steps = 9) {
  for (let step = 1; step <= steps; step++) {
    const ratio = step / steps;
    await page.mouse.move(from.x + (to.x - from.x) * ratio, from.y + (to.y - from.y) * ratio);
    await page.waitForTimeout(14);
  }
  await page.waitForTimeout(45);
}

async function measureModeRaw(page, points) {
  await page.mouse.move(points[0].x, points[0].y);
  await page.waitForTimeout(150);

  for (let index = 1; index < Math.min(points.length, 4); index++) {
    await movePoint(page, points[index - 1], points[index], 5);
  }
  await page.mouse.move(points[0].x, points[0].y);
  await page.waitForTimeout(180);

  const frames = [];
  const roundStats = [];
  for (let round = 0; round < rounds; round++) {
    const ordered = round % 2 === 0 ? points : [...points].reverse();
    await page.mouse.move(ordered[0].x, ordered[0].y);
    await page.waitForTimeout(120);
    await page.evaluate(() => window.__hoverPerf.start());
    for (let index = 1; index < ordered.length; index++) {
      await movePoint(page, ordered[index - 1], ordered[index]);
    }
    const batch = await page.evaluate(() => window.__hoverPerf.stop());
    roundStats.push(summarize(batch));
    frames.push(...batch.slice(1));
    await page.waitForTimeout(120);
  }
  return { aggregate: summarize(frames), rounds: roundStats };
}

function printModeReport(mode, result, legacy) {
  const line = (label, stats) => {
    console.log(`${label}: samples=${stats.samples} mean=${stats.meanMs}ms (${stats.fps}fps) p50=${stats.p50Ms}ms p95=${stats.p95Ms}ms max=${stats.maxMs}ms slow(>25ms)=${stats.slowFrames} (${stats.slowPercent}%) jank(>50ms)=${stats.jankFrames}`);
  };
  console.log(`\n[${mode}]`);
  line('current', result.aggregate);
  if (legacy) line('legacy ', legacy.aggregate);
}

async function main() {
  const mainEntry = path.join(REPO_ROOT, 'dist-electron', 'main.js');
  if (!fs.existsSync(mainEntry)) {
    throw new Error('dist-electron/main.js is missing. Run `npm run build` first (or use `npm run perf:hover`).');
  }

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-hover-'));
  let app;
  try {
    const env = { ...process.env, CYBERLAUNCHER_USER_DATA_DIR: dataDir };
    delete env.ELECTRON_RUN_AS_NODE;

    app = await electron.launch({ args: [REPO_ROOT], env });
    let page = await waitForMainWindow(app);
    await configureWindow(app);
    const onboarding = page.locator('[role="dialog"][aria-labelledby="onboarding-title"]');
    if (await onboarding.isVisible().catch(() => false)) {
      await page.keyboard.press('Escape');
      await onboarding.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }
    // Keep startup icon verification from adding unrelated work to the hover frames.
    await page.evaluate(() => {
      localStorage.setItem('cyber_auto_check_icons', 'false');
      localStorage.setItem('cyber_verify_broken_apps', 'false');
      localStorage.setItem('cyber_onboarding_done', 'true');
    });
    await app.close();
    app = null;

    const configPath = path.join(dataDir, 'cyber-launcher-config.json');
    if (!fs.existsSync(configPath)) {
      throw new Error(`The first launch did not create ${configPath}; cannot seed the measurement profile.`);
    }
    const cfg = seedConfig(JSON.parse(fs.readFileSync(configPath, 'utf8')));
    fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf8');

    app = await electron.launch({ args: [REPO_ROOT], env });
    page = await waitForMainWindow(app);
    await configureWindow(app);
    await page.bringToFront();
    await page.locator('[data-app-card="true"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(1400);
    await installSampler(page);

    const report = {
      timestamp: new Date().toISOString(),
      rounds,
      modes: {},
    };

    const modePoints = {};
    for (const mode of modes) {
      const selector = MODE_SELECTORS[mode];
      const points = await collectPoints(page, selector);
      if (points.length < 2) {
        throw new Error(`Mode ${mode} found only ${points.length} visible hover target(s) with ${selector}.`);
      }
      modePoints[mode] = points;
    }

    // Prime hover styles and compositor layers across every surface so the first
    // recorded sweep measures steady-state hovering instead of first-use costs.
    for (const mode of modes) {
      const points = modePoints[mode];
      await page.mouse.move(points[0].x, points[0].y);
      await page.waitForTimeout(80);
      for (const point of points) {
        await page.mouse.move(point.x, point.y);
        await page.waitForTimeout(30);
      }
      for (const point of [...points].reverse()) {
        await page.mouse.move(point.x, point.y);
        await page.waitForTimeout(20);
      }
    }
    await page.waitForTimeout(350);

    for (const mode of modes) {
      const points = modePoints[mode];
      const current = await measureModeRaw(page, points);
      let legacy = null;
      if (compareLegacy && mode !== 'taskbar') {
        const handle = await page.addStyleTag({ content: LEGACY_CARD_CSS });
        await page.waitForTimeout(300);
        legacy = await measureModeRaw(page, points);
        await handle.evaluate((element) => element.remove());
        await page.waitForTimeout(250);
      }
      report.modes[mode] = { points: points.length, current, legacy };
      if (!jsonOutput) printModeReport(mode, current, legacy);
    }

    if (!jsonOutput) {
      console.log('\nFrame intervals are recorded with requestAnimationFrame during synthetic pointer sweeps.');
      console.log('Run with `--compare-legacy` to compare against the old blurred shortcut cards.');
    } else {
      console.log(JSON.stringify(report, null, 2));
    }
  } finally {
    if (app) {
      await app.close().catch(() => {});
    }
    try {
      fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    } catch {
      // The OS may keep a lock briefly after Electron exits; the temp profile is safe to leave.
    }
  }
}

await main();
