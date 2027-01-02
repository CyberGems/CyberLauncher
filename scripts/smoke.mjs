import { execFileSync } from 'node:child_process';
// Minimal deterministic smoke check for CyberLauncher.
// Verifies that the repo still has its entry points and the core domain vocabulary.
import fs from 'node:fs';
import path from 'node:path';

// Release workflow hardening (SUITE-SECURITY.md section 6): pinned actions,
// build provenance, SBOM and reusable-workflow pins must stay in place.
execFileSync(process.execPath, ['scripts/check-release-workflow.mjs'], { stdio: 'inherit' });

const APP = path.basename(process.cwd());
const CHECKS = {
  "CyberClock": {
    "files": [
      "src-tauri/tauri.conf.json",
      "src"
    ],
    "keywords": [
      "clock",
      "timer",
      "calendar"
    ]
  },
  "CyberFeeds": {
    "files": [
      "package.json",
      "src"
    ],
    "keywords": [
      "rss",
      "feed",
      "youtube"
    ]
  },
  "CyberFiles": {
    "files": [
      "src-tauri/tauri.conf.json",
      "src"
    ],
    "keywords": [
      "dual",
      "pane",
      "file"
    ]
  },
  "CyberGo": {
    "files": [
      "package.json",
      "src"
    ],
    "keywords": [
      "reminder",
      "agenda",
      "task"
    ]
  },
  "CyberLauncher": {
    "files": [
      "package.json",
      "src"
    ],
    "keywords": [
      "hotkey",
      "launcher",
      "terminal"
    ]
  },
  "CyberManager": {
    "files": [
      "Directory.Build.props",
      "src"
    ],
    "keywords": [
      "process",
      "task manager",
      "compact"
    ]
  },
  "CyberNotes": {
    "files": [
      "package.json",
      "src"
    ],
    "keywords": [
      "note",
      "folder",
      "floating"
    ]
  },
  "CyberPaste": {
    "files": [
      "src-tauri/tauri.conf.json",
      "frontend"
    ],
    "keywords": [
      "clipboard",
      "history",
      "local"
    ],
    "walk": [
      "frontend",
      "src-tauri",
      "scripts"
    ]
  },
  "CyberSnap": {
    "files": [
      "Directory.Build.props",
      "tests/CyberSnap.ResultTabs.Smoke"
    ],
    "keywords": [
      "capture",
      "annotation",
      "ocr"
    ]
  },
  "CyberTray": {
    "files": [
      "package.json",
      "src"
    ],
    "keywords": [
      "hotspot",
      "tray",
      "shortcut"
    ]
  },
  "CyberViewer": {
    "files": [
      "package.json",
      "main.js"
    ],
    "keywords": [
      "viewer",
      "video",
      "audio"
    ],
    "walk": [
      "."
    ]
  },
  "CyberWall": {
    "files": [
      "Directory.Build.props",
      "src"
    ],
    "keywords": [
      "firewall",
      "mode",
      "connection"
    ]
  }
};
const cfg = CHECKS[APP];
if (!cfg) {
  console.error(`No smoke config for ${APP}`);
  process.exit(1);
}

const problems = [];
for (const rel of cfg.files) {
  if (!fs.existsSync(path.resolve(rel))) problems.push(`missing: ${rel}`);
}

const skip = new Set(['node_modules', 'dist', 'target', 'bin', 'obj', '.git', 'artifacts']);
const exts = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.cs', '.rs', '.json', '.html', '.css']);
const chunks = [];
function walk(dir, depth = 0) {
  if (depth > 8 || !fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, depth + 1);
    else if (exts.has(path.extname(entry.name))) {
      try { chunks.push(fs.readFileSync(full, 'utf8')); } catch {}
    }
  }
}
for (const dir of cfg.walk ?? ['src', 'tests', 'src-tauri']) walk(dir);
const corpus = chunks.join('\n').toLowerCase();

for (const kw of cfg.keywords) {
  if (!corpus.includes(kw.toLowerCase())) problems.push(`missing keyword: ${kw}`);
}

if (fs.existsSync('package.json')) {
  try {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    if (!pkg.scripts?.build && !pkg.scripts?.dev && !pkg.scripts?.start) problems.push('package.json has no build/dev/start script');
  } catch (err) {
    problems.push(`invalid package.json: ${err.message}`);
  }
}

if (fs.existsSync('src-tauri/Cargo.toml')) {
  const cargo = fs.readFileSync('src-tauri/Cargo.toml', 'utf8');
  if (!cargo.includes('[package]')) problems.push('src-tauri/Cargo.toml has no [package] section');
}

if (!fs.existsSync('LICENSE')) problems.push('missing: LICENSE');

if (problems.length) {
  console.error(`SMOKE FAIL ${APP}`);
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}
console.log(`SMOKE PASS ${APP} (${cfg.files.length} paths, ${cfg.keywords.length} keywords)`);

// Renderer isolation: every BrowserWindow must set sandbox: true and
// webSecurity: true explicitly. Relying on Electron's default is not
// compliance, and a `sandbox: false` here would let a compromised renderer
// read Node from the preload. The check walks every main-process file, so a
// new window created without the flags fails instead of shipping.
const windowFiles = ['electron/main.ts', 'electron/desktop-cyberbot-window.ts'];
const windowProblems = [];
let windowCount = 0;
for (const file of windowFiles) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/new BrowserWindow\(\{([\s\S]*?)\}\)/g)) {
    windowCount += 1;
    const body = match[1];
    if (!/sandbox:\s*true/.test(body)) windowProblems.push(`${file}: a BrowserWindow does not set sandbox: true`);
    if (!/webSecurity:\s*true/.test(body)) windowProblems.push(`${file}: a BrowserWindow does not set webSecurity: true`);
    if (!/contextIsolation:\s*true/.test(body)) windowProblems.push(`${file}: a BrowserWindow does not set contextIsolation: true`);
    if (!/nodeIntegration:\s*false/.test(body)) windowProblems.push(`${file}: a BrowserWindow does not set nodeIntegration: false`);
  }
}
if (windowCount === 0) windowProblems.push('no BrowserWindow factories found');
if (windowProblems.length) {
  console.error('SMOKE FAIL renderer isolation (sandbox / webSecurity):');
  for (const problem of windowProblems) console.error(` - ${problem}`);
  process.exit(1);
}
console.log(`SMOKE PASS every BrowserWindow sets sandbox: true (${windowCount} windows scanned)`);

execFileSync(process.execPath, ['scripts/check-github-star.mjs'], { stdio: 'inherit' });
// Settings and renderer copy must remain wired to the shared catalogs.
execFileSync(process.execPath, ['scripts/check-i18n.mjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/check-installer-langs.mjs'], { stdio: 'inherit' });
// Documentation must keep pointing at real files, catalog keys and settings tabs.
execFileSync(process.execPath, ['scripts/check-docs.mjs'], { stdio: 'inherit' });
// Packaging consumers use native Node ESM interop, without the TypeScript loader.
execFileSync(process.execPath, ['--test', 'tests/dependency-compatibility.test.mjs', 'tests/squirrel-temp.test.mjs', 'tests/update-dependencies.test.mjs', 'tests/packaging-proxy.test.mjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['--import', './scripts/tsx-tsconfig.mjs', '--import', 'tsx', '--test', 'tests/hotspot-gesture.test.ts', 'tests/windows-hotspot-cursor.test.ts', 'tests/indexer-settings.test.tsx', 'tests/file-search.test.ts', 'tests/admin-launch.test.ts', 'tests/accessible-names.test.ts', 'tests/uwp-icon.test.ts', 'tests/config-persistence.test.ts', 'tests/dev-server-url.test.ts', 'tests/workspace-i18n.test.ts', 'tests/native-i18n.test.ts', 'tests/history-quiet-i18n.test.ts', 'tests/settings-search.test.tsx', 'tests/shortcuts-sheet.test.tsx', 'tests/help-standard.test.ts'], { stdio: 'inherit' });
// Static layer of the Keyboard Everywhere pilot: the documented local
// shortcut inventory must still exist at its dispatch sites, and no local
// chord may take a second modifier beyond the justified exemptions. The
// runtime half (real key events against the built app) is `npm run
// test:keyboard`; it stays out of smoke because it builds and launches
// Electron, and smoke must remain fast and deterministic.
execFileSync(process.execPath, ['--import', './scripts/tsx-tsconfig.mjs', '--import', 'tsx', '--test', 'tests/keyboard-inventory.test.ts'], { stdio: 'inherit' });
// Render the production companion artwork and exercise its deterministic idle timers.
execFileSync(process.execPath, ['--import', './scripts/tsx-tsconfig.mjs', '--import', './scripts/cyberbot-test-assets.mjs', '--import', 'tsx', '--test', 'tests/cyberbot.test.ts', 'tests/cyberbot-search.test.tsx'], { stdio: 'inherit' });
