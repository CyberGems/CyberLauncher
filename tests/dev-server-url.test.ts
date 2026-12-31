import assert from 'node:assert/strict';
import { test } from 'node:test';
import { electronDevServerUrl } from '../scripts/dev-server-url.mjs';

test('Electron uses the IPv4 Vite listener even when localhost resolves to another IPv6 service', () => {
  assert.equal(electronDevServerUrl('http://localhost:3000/'), 'http://127.0.0.1:3000/');
  assert.equal(electronDevServerUrl('http://localhost:3001/base/?review=1'), 'http://127.0.0.1:3001/base/?review=1');
  assert.equal(electronDevServerUrl('http://127.0.0.1:3002/'), 'http://127.0.0.1:3002/');
  assert.equal(electronDevServerUrl('https://[::1]:3003/'), 'https://[::1]:3003/');
  assert.throws(() => electronDevServerUrl(undefined), /did not provide/);
  assert.throws(() => electronDevServerUrl('invalid URL'));
});

test('Vite pins root to the real project path so junction builds emit relative HTML entries', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { resolveConfig } = await import('vite');
  const config = await resolveConfig({ logLevel: 'silent' }, 'build');
  const realRoot = fs.realpathSync(process.cwd());
  assert.equal(path.resolve(config.root!).toLowerCase(), realRoot.toLowerCase());
  const inputs = Object.values(config.build.rollupOptions.input ?? {});
  assert.equal(inputs.length, 3);
  for (const input of inputs) {
    assert.equal(path.resolve(input as string).toLowerCase(), path.resolve(realRoot, path.basename(input as string)).toLowerCase());
  }
  const serveConfig = await resolveConfig({ logLevel: 'silent' }, 'serve');
  assert.equal(path.resolve(serveConfig.root!).toLowerCase(), path.resolve(process.cwd()).toLowerCase());
});

test('capture-shots detects direct execution through a directory junction', async t => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const { isCaptureShotsDirectRun } = await import('../scripts/capture-shots.mjs');
  const repoRoot = fs.realpathSync(path.resolve('.'));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-capture-junction-'));
  const link = path.join(temp, 'repo');
  fs.symlinkSync(repoRoot, link, process.platform === 'win32' ? 'junction' : 'dir');
  t.after(() => {
    try {
      if (process.platform === 'win32') fs.rmdirSync(link);
      else fs.unlinkSync(link);
    } catch { /* already removed */ }
    fs.rmSync(temp, { recursive: true, force: true });
  });
  const realScript = path.join(repoRoot, 'scripts', 'capture-shots.mjs');
  const moduleUrl = pathToFileURL(realScript).href;
  assert.equal(isCaptureShotsDirectRun(path.join(link, 'scripts', 'capture-shots.mjs'), moduleUrl), true);
  assert.equal(isCaptureShotsDirectRun(path.join(repoRoot, 'scripts', 'check-i18n.mjs'), moduleUrl), false);
  assert.equal(isCaptureShotsDirectRun(undefined, moduleUrl), false);
});

test('the development watcher keeps source files but excludes Windows installer output', async t => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { createServer, resolveConfig } = await import('vite');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-dev-watch-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'src'));
  fs.mkdirSync(path.join(dir, 'release/win-unpacked'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src/main.ts'), 'export {};');
  fs.writeFileSync(path.join(dir, 'release/win-unpacked/electron.exe'), 'fixture');
  const config = await resolveConfig({ logLevel: 'silent' }, 'serve');
  // Load real watch options, but omit Electron plugins and use middleware mode: no GUI or port.
  const server = await createServer({ configFile: false, root: dir, logLevel: 'silent', plugins: [],
    optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: config.server.watch } });
  t.after(() => server.close());
  const watched = () => Object.keys(server.watcher.getWatched()).map(p => p.split(path.sep).join('/'));
  // Vite adds several watch batches; the first ready event can precede the root's child scan.
  const deadline = Date.now() + 10000;
  while (!watched().some(p => p.endsWith('/src')) && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.ok(watched().some(p => p.endsWith('/src')), 'Application source must still be watched');
  assert.equal(watched().some(p => p.includes('/release')), false, 'Packaging executables must never be watched');
});

test('every tsx test runner loads the tsconfig real-path preload before tsx', async () => {
  const fs = await import('node:fs');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const tsxScripts = Object.entries<string>(pkg.scripts).filter(([, command]) => command.includes('--import tsx'));
  assert.ok(tsxScripts.length >= 10, `expected tsx test scripts, found ${tsxScripts.length}`);
  for (const [name, command] of tsxScripts) {
    const preloadIndex = command.indexOf('./scripts/tsx-tsconfig.mjs');
    assert.ok(preloadIndex >= 0, `${name} must preload scripts/tsx-tsconfig.mjs`);
    assert.ok(preloadIndex < command.indexOf('--import tsx'), `${name} must load tsx-tsconfig before tsx`);
  }
  const smoke = fs.readFileSync('scripts/smoke.mjs', 'utf8');
  const invocations = smoke.split('\n').filter(line => line.includes("'--import', 'tsx'"));
  assert.ok(invocations.length >= 3, 'smoke tsx invocations not found');
  for (const line of invocations) {
    const preloadIndex = line.indexOf("'./scripts/tsx-tsconfig.mjs'");
    assert.ok(preloadIndex >= 0, 'smoke tsx invocation must preload scripts/tsx-tsconfig.mjs');
    assert.ok(preloadIndex < line.indexOf("'tsx'"), 'smoke must load tsx-tsconfig before tsx');
  }
});

test('the tsx preload keeps JSX working when tests run through a directory junction', async t => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const repoRoot = fs.realpathSync(path.resolve('.'));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-tsx-junction-'));
  const link = path.join(temp, 'repo');
  fs.symlinkSync(repoRoot, link, process.platform === 'win32' ? 'junction' : 'dir');
  t.after(() => {
    try {
      if (process.platform === 'win32') fs.rmdirSync(link);
      else fs.unlinkSync(link);
    } catch { /* already removed */ }
    fs.rmSync(temp, { recursive: true, force: true });
  });
  const env = { ...process.env };
  delete env.TSX_TSCONFIG_PATH;
  const probe = spawnSync(process.execPath, ['--import', './scripts/tsx-tsconfig.mjs', '-e', 'console.log(process.env.TSX_TSCONFIG_PATH)'], {
    cwd: link,
    env,
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(probe.status, 0, probe.stderr);
  assert.equal(probe.stdout.trim(), fs.realpathSync(path.join(repoRoot, 'tsconfig.json')));
  const child = spawnSync(process.execPath, [
    '--import', './scripts/tsx-tsconfig.mjs',
    '--import', 'tsx',
    '--test', 'tests/accessible-names.test.ts',
  ], {
    cwd: link,
    env,
    encoding: 'utf8',
    timeout: 60000,
  });
  assert.equal(child.status, 0, child.stderr || child.stdout);
});
