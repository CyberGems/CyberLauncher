#!/usr/bin/env node
/**
 * Installed-build E2E for CyberLauncher.
 *
 * Installs the NSIS package into a temporary directory, runs the desktop E2E
 * against the installed executable and uninstalls everything afterwards, also
 * when a step fails. The install directory is always temporary, never the
 * user's installation.
 *
 * Usage:
 *   node tests/e2e/installed.e2e.mjs                 # newest release installer
 *   node tests/e2e/installed.e2e.mjs --lang=es
 *   node tests/e2e/installed.e2e.mjs --installer=release/CyberLauncher-Setup-x.y.z.exe
 *
 * Requires an NSIS installer built by `npx electron-builder --win nsis`.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(`[e2e:installed] ${message}`);

function parseArgs(argv) {
  const options = { lang: 'en', installer: null };
  for (const argument of argv) {
    if (argument.startsWith('--lang=')) options.lang = argument.slice('--lang='.length);
    else if (argument.startsWith('--installer=')) options.installer = argument.slice('--installer='.length);
    else throw new Error(`Unknown argument "${argument}". Use --lang=<code> and/or --installer=<path>.`);
  }
  return options;
}

function newestInstaller() {
  const release = path.join(repoRoot, 'release');
  const candidates = fs.existsSync(release)
    ? fs.readdirSync(release).filter((name) => /^CyberLauncher-Setup-.*\.exe$/i.test(name))
    : [];
  if (!candidates.length) {
    throw new Error('No NSIS installer found in release/. Run "npx electron-builder --win nsis" first.');
  }
  return candidates
    .map((name) => ({ name, time: fs.statSync(path.join(release, name)).mtimeMs }))
    .sort((a, b) => b.time - a.time)[0].name;
}

function findUninstaller(installDir) {
  try {
    const name = fs.readdirSync(installDir).find((entry) => /^Uninstall.*\.exe$/i.test(entry));
    return name ? path.join(installDir, name) : null;
  } catch {
    return null;
  }
}

async function waitFor(predicate, label, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (predicate()) return;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function main() {
  const { lang, installer } = parseArgs(process.argv.slice(2));
  const installerPath = path.resolve(installer ?? path.join(repoRoot, 'release', newestInstaller()));
  if (!fs.existsSync(installerPath)) throw new Error(`Installer not found: ${installerPath}`);

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-installed-e2e-'));
  const installDir = path.join(workDir, 'app');
  const installedExe = path.join(installDir, 'CyberLauncher.exe');

  try {
    log(`installer: ${installerPath}`);
    log(`temporary install dir: ${installDir}`);
    // NSIS requires /D to be last and unquoted; the path has no spaces.
    const install = spawnSync(installerPath, ['/S', `/D=${installDir}`], {
      stdio: 'inherit',
      windowsHide: true,
      timeout: 240000,
    });
    if (install.error) throw install.error;
    if (install.status !== 0) throw new Error(`Installer exited with code ${install.status}`);

    await waitFor(() => fs.existsSync(installedExe), `installed executable at ${installedExe}`, 120000);
    log(`installed executable: ${installedExe}`);

    const inner = spawnSync(
      process.execPath,
      [path.join(repoRoot, 'tests', 'e2e', 'launcher.e2e.mjs'), `--exe=${installedExe}`, `--lang=${lang}`],
      { stdio: 'inherit', timeout: 300000 },
    );
    if (inner.error) throw inner.error;
    if (inner.status !== 0) throw new Error(`Desktop E2E against the installed app failed with code ${inner.status}`);
  } finally {
    const uninstaller = findUninstaller(installDir);
    if (uninstaller) {
      log(`uninstalling: ${uninstaller}`);
      const uninstall = spawnSync(uninstaller, ['/S'], { stdio: 'inherit', windowsHide: true, timeout: 240000 });
      if (uninstall.error) console.error('[e2e:installed] uninstall error:', uninstall.error);
    }
    await waitFor(() => !fs.existsSync(installDir), 'the install directory to be removed', 60000).catch((error) => {
      console.error('[e2e:installed]', error.message);
    });
    fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 30, retryDelay: 500 });
    log(`removed temporary install: ${workDir}`);
  }
}

main().catch((error) => {
  console.error('[e2e:installed] FAIL');
  console.error(error);
  process.exitCode = 1;
});
