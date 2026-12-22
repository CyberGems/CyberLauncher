import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import test from 'node:test';

const require = createRequire(import.meta.url);
const builderRequire = createRequire(require.resolve('app-builder-lib/package.json'));

test('patched minimatch preserves builder inclusions, exclusions and directory traversal', async () => {
  const { FileMatcher } = builderRequire('./out/fileMatcher.js');
  const root = path.resolve('dependency-filter-fixture');
  const filter = new FileMatcher(root, root, value => value,
    ['dist/**/*', '!dist/**/*.map', 'public/**/*', '!public/private/**/*']).createFilter();
  const fileStat = { isDirectory: () => false };
  const directoryStat = { isDirectory: () => true };
  for (const [file, expected] of [['dist/main.js', true], ['dist/main.js.map', false],
    ['public/.asset', true], ['public/private/token.txt', false], ['src/main.ts', false]]) {
    assert.equal(filter(path.join(root, file), fileStat), expected, file);
  }
  assert.equal(filter(path.join(root, 'dist'), directoryStat), true);
  const universalRequire = createRequire(builderRequire.resolve('@electron/universal/package.json'));
  assert.equal(universalRequire('minimatch').minimatch('lib/native.node', '*.node', { matchBase: true }), true);
});

test('maintained ASAR preserves builder, Universal and Squirrel archive APIs', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-asar-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = path.join(root, 'source');
  await mkdir(path.join(source, 'assets'), { recursive: true });
  await mkdir(path.join(source, 'native'));
  await writeFile(path.join(source, 'package.json'), JSON.stringify({ name: 'asar-fixture', main: 'main.js' }));
  await writeFile(path.join(source, 'main.js'), 'module.exports = true;');
  await writeFile(path.join(source, 'assets', '.hidden.txt'), 'hidden fixture');
  await writeFile(path.join(source, 'assets', 'café.txt'), 'Unicode fixture');
  await writeFile(path.join(source, 'native', 'fixture.node'), 'unpacked fixture');
  const asar = builderRequire('@electron/asar');
  const archive = path.join(root, 'app.asar');
  await asar.createPackageWithOptions(source, archive, { dot: true, unpack: '*.node' });
  assert.equal(asar.extractFile(archive, 'assets/.hidden.txt').toString(), 'hidden fixture');
  assert.equal(asar.extractFile(archive, 'assets/café.txt').toString(), 'Unicode fixture');
  assert.equal(asar.statFile(archive, 'native/fixture.node').unpacked, true);
  assert.equal(await readFile(`${archive}.unpacked/native/fixture.node`, 'utf8'), 'unpacked fixture');
  const { checkFileInArchive } = builderRequire('./out/asar/asarFileChecker.js');
  assert.ok((await checkFileInArchive(archive, 'main.js', 'Fixture')).size > 0);
  await assert.rejects(checkFileInArchive(archive, 'absent.js', 'Fixture'));
  const universalRequire = createRequire(builderRequire.resolve('@electron/universal/package.json'));
  const integrity = universalRequire('./dist/cjs/asar-utils.js').generateAsarIntegrity(archive);
  assert.equal(integrity.algorithm, 'SHA256');
  assert.match(integrity.hash, /^[a-f0-9]{64}$/);
  const squirrelRequire = createRequire(builderRequire.resolve('electron-winstaller/package.json'));
  assert.equal(typeof squirrelRequire('./lib/index.js').createWindowsInstaller, 'function');
  assert.equal(JSON.parse(squirrelRequire('@electron/asar').extractFile(archive, 'package.json').toString()).name, 'asar-fixture');
  asar.uncacheAll();
});

test('patched tar preserves builder and node-gyp extraction with strip and entry filters', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-tar-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = path.join(root, 'source');
  const output = path.join(root, 'output');
  await mkdir(path.join(source, 'node', 'include'), { recursive: true });
  await mkdir(output);
  await writeFile(path.join(source, 'node', 'include', 'node.h'), 'header fixture\n');
  await writeFile(path.join(source, 'node', 'ignored.txt'), 'excluded fixture\n');
  const tar = builderRequire('tar');
  const archive = path.join(root, 'headers.tar.gz');
  await tar.create({ cwd: source, file: archive, gzip: true }, ['node']);
  const nodeGypRequire = createRequire(builderRequire.resolve('@electron/rebuild'));
  const gypRequire = createRequire(nodeGypRequire.resolve('node-gyp/package.json'));
  await gypRequire('tar').extract({ file: archive, cwd: output, strip: 1,
    filter: (name, entry) => entry.type === 'Directory' || name.endsWith('.h') });
  assert.equal(await readFile(path.join(output, 'include', 'node.h'), 'utf8'), 'header fixture\n');
  await assert.rejects(stat(path.join(output, 'ignored.txt')), { code: 'ENOENT' });
  const streamedOutput = path.join(root, 'streamed');
  await mkdir(streamedOutput);
  // This is the stream boundary used when node-gyp downloads Node headers on Linux.
  await pipeline(tar.create({ cwd: source, gzip: true }, ['node']),
    gypRequire('tar').extract({ cwd: streamedOutput, strip: 1,
      filter: (name, entry) => entry.type === 'Directory' || name.endsWith('.h') }));
  assert.equal(await readFile(path.join(streamedOutput, 'include', 'node.h'), 'utf8'), 'header fixture\n');
  await assert.rejects(stat(path.join(streamedOutput, 'ignored.txt')), { code: 'ENOENT' });
});

test('tar stream adapter propagates extraction errors before pipeline completion', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-tar-error-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, 'fixture.h'), 'fixture');
  const tar = builderRequire('tar');
  const failure = new Error('fixture extraction failure');
  await assert.rejects(pipeline(tar.create({ cwd: root }, ['fixture.h']),
    tar.extract({ cwd: root, filter() { throw failure; } })), error => error === failure);
});

test('tar stream adapter drains download padding after archive EOF without aborting its checksum source', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-tar-padding-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const sourceDir = path.join(root, 'source');
  const outputDir = path.join(root, 'output');
  await mkdir(sourceDir);
  await mkdir(outputDir);
  await writeFile(path.join(sourceDir, 'node.h'), 'header fixture');
  const tar = builderRequire('tar');
  const file = path.join(root, 'headers.tar');
  await tar.create({ file, cwd: sourceDir }, ['node.h']);
  const archive = await readFile(file);
  const padding = Buffer.alloc(256 * 1024);
  let checkedBytes = 0;
  let sourceFinished = false;
  const source = Readable.from((async function* () {
    yield archive;
    await new Promise(resolve => setImmediate(resolve));
    yield padding;
    sourceFinished = true;
  })());
  const checksum = new Transform({ transform(chunk, encoding, callback) {
    checkedBytes += chunk.length; callback(null, chunk);
  } });
  await pipeline(source, checksum, tar.extract({ cwd: outputDir }));
  assert.equal(sourceFinished, true);
  assert.equal(checkedBytes, archive.length + padding.length);
  assert.equal(await readFile(path.join(outputDir, 'node.h'), 'utf8'), 'header fixture');
});

test('tar stream adapter cancels extraction when its download source fails', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-tar-cancel-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const failure = new Error('fixture download failure');
  const source = Readable.from((async function* () { yield Buffer.alloc(100); throw failure; })());
  await assert.rejects(pipeline(source, builderRequire('tar').extract({ cwd: root })), error => error === failure);
});

test('patched updater YAML parser preserves release manifest fields', () => {
  const updaterRequire = createRequire(require.resolve('electron-updater/package.json'));
  const manifest = updaterRequire('js-yaml').load('version: 1.2.3\nfiles:\n  - url: CyberLauncher Setup.exe\n    sha512: abc123\n    size: 1234\n');
  assert.deepEqual(manifest, { version: '1.2.3', files: [{ url: 'CyberLauncher Setup.exe', sha512: 'abc123', size: 1234 }] });
});

test('patched cross-spawn preserves literal Windows batch arguments', { skip: process.platform !== 'win32' }, async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-spawn-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const script = path.join(root, 'args.cjs');
  const batch = path.join(root, 'forward.cmd');
  await writeFile(script, 'process.stdout.write(JSON.stringify(process.argv.slice(2)));');
  await writeFile(batch, `@"${process.execPath}" "${script}" %*\r\n`);
  const args = ['two words', '"quoted"', 'literal & value', '%CYBERLAUNCHER_LITERAL%', '!literal!', 'slash\\"quote'];
  const spawn = createRequire(require.resolve('builder-util/package.json'))('cross-spawn');
  const result = spawn.sync(batch, args, { encoding: 'utf8', env: { ...process.env, CYBERLAUNCHER_LITERAL: 'must-not-expand' } });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), args);
});

test('overridden plist preserves builder XML plist round-trip', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'cyberlauncher-plist-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = path.join(root, 'Info.plist');
  const expected = { CFBundleName: 'CyberLauncher', LSUIElement: true };
  const plistUtil = builderRequire('./out/util/plist.js');
  await plistUtil.savePlistFile(file, expected);
  assert.deepEqual(await plistUtil.parsePlistFile(file), expected);
  const plist = builderRequire('plist');
  assert.deepEqual(plist.parse(plist.build(expected)), expected);
});
