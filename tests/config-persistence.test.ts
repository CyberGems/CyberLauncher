import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { createConfigPersistence } from '../electron/config-persistence';
import { writeFileAtomic, writeFileAtomicSync } from '../shared/atomicFile';
import { normalizeSurfaceTheme } from '../shared/surface';

const original = {
  apps: [{ id: 1, name: 'Custom 日本語', path: 'C:\\Custom\\tool.exe', category: 'Mi categoría' }],
  categories: [{ id: 'custom', name: 'Mi categoría', userRenamed: true }],
  favoriteIds: [1], taskbarAppIds: [1], language: 'it',
  scheduledTasks: [{ id: 'timer', remainingSeconds: 314 }], customSetting: { keep: true },
};
function fixture(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'launcher-config-test-'));
  const file = path.join(root, 'config.json');
  fs.writeFileSync(file, JSON.stringify(original));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return { root, file, store: createConfigPersistence(file), read: () => JSON.parse(fs.readFileSync(file, 'utf8')) };
}
const failure = (code: string) => Object.assign(new Error(`Injected ${code}`), { code });

test('100 overlapping writes to a watched file finish in request order with intact custom data after reopening', async t => {
  const { file, store, read, root } = fixture(t);
  const watcher = fs.watch(file, () => {});
  try {
    await Promise.all(Array.from({ length: 100 }, (_, revision) => store.save({ ...original, revision })));
    assert.deepEqual(read(), { ...original, revision: 99 });
    assert.deepEqual(await createConfigPersistence(file).read(), { ...original, revision: 99 });
    assert.deepEqual(fs.readdirSync(root), ['config.json']);
  } finally { watcher.close(); }
});

test('transient EPERM, EACCES and EBUSY retries keep the previous destination intact until replacement', async t => {
  const { file, store, read } = fixture(t);
  const rename = fs.promises.rename;
  let attempts = 0;
  t.mock.method(fs.promises, 'rename', async (from, to) => {
    if (attempts < 3) {
      assert.deepEqual(read(), original);
      assert.equal(store.isBusy, true);
      throw failure(['EPERM', 'EACCES', 'EBUSY'][attempts++]);
    }
    attempts++;
    return rename(from, to);
  });
  await store.save({ ...original, revision: 1 });
  assert.equal(attempts, 4);
  assert.equal(read().revision, 1);
});

test('native patches read the latest queued snapshot and stale renderer saves preserve native and omitted fields', async t => {
  const { store, read } = fixture(t);
  const rename = fs.promises.rename;
  let unblock!: () => void;
  let entered!: () => void;
  const blocked = new Promise<void>(resolve => { unblock = resolve; });
  const started = new Promise<void>(resolve => { entered = resolve; });
  let first = true;
  t.mock.method(fs.promises, 'rename', async (from, to) => {
    if (first) { first = false; entered(); await blocked; }
    return rename(from, to);
  });
  const initial = store.save({ ...original, apps: [...original.apps, { id: 2, name: 'New custom app' }] });
  await started;
  const native = store.update(current => ({ ...current, hasSeenTrayPinTip: true, autoBackupLast: 'native timestamp' }));
  const final = store.save({ language: 'fr', hasSeenTrayPinTip: false, autoBackupLast: 'stale timestamp' });
  assert.deepEqual(read(), original);
  assert.equal(store.isBusy, true);
  unblock();
  await Promise.all([initial, native, final]);
  assert.equal(read().apps.length, 2);
  assert.deepEqual(read().categories, original.categories);
  assert.deepEqual(read().scheduledTasks, original.scheduledTasks);
  assert.deepEqual(read().customSetting, original.customSetting);
  assert.equal(read().hasSeenTrayPinTip, true);
  assert.equal(read().autoBackupLast, 'native timestamp');
  assert.equal(read().language, 'fr');
});

test('exhausted sharing retries reject, preserve original bytes, clean temporaries and do not poison later saves', async t => {
  const { file, store, read, root } = fixture(t);
  const bytes = fs.readFileSync(file);
  let attempts = 0;
  const mocked = t.mock.method(fs.promises, 'rename', async () => { attempts++; throw failure('EPERM'); });
  await assert.rejects(store.save({ apps: [] }), { code: 'EPERM' });
  assert.equal(attempts, 8);
  assert.deepEqual(fs.readFileSync(file), bytes);
  assert.deepEqual(fs.readdirSync(root), ['config.json']);
  mocked.mock.restore();
  await store.save({ revision: 2 });
  assert.deepEqual(read(), { ...original, revision: 2 });
});

test('non-transient rename failures propagate immediately without deleting the destination', async t => {
  const { store, read, root } = fixture(t);
  let attempts = 0;
  t.mock.method(fs.promises, 'rename', async () => { attempts++; throw failure('ENOSPC'); });
  await assert.rejects(store.save({ apps: [] }), { code: 'ENOSPC' });
  assert.equal(attempts, 1);
  assert.deepEqual(read(), original);
  assert.deepEqual(fs.readdirSync(root), ['config.json']);
});

test('partial temporary writes cannot truncate the destination or leave incomplete temporary files', async t => {
  const { store, read, root } = fixture(t);
  const write = fs.promises.writeFile;
  t.mock.method(fs.promises, 'writeFile', async (file, _content, options) => {
    await write(file, '{partial', options);
    throw failure('ENOSPC');
  });
  await assert.rejects(store.save({ apps: [] }), { code: 'ENOSPC' });
  assert.deepEqual(read(), original);
  assert.deepEqual(fs.readdirSync(root), ['config.json']);
});

test('invalid existing JSON is preserved on autosave and only an explicit valid restore replaces it', async t => {
  const { store, file, read } = fixture(t);
  fs.writeFileSync(file, '{damaged');
  await assert.rejects(store.save(original), SyntaxError);
  assert.equal(fs.readFileSync(file, 'utf8'), '{damaged');
  await assert.rejects(store.restore('[]'), /Invalid/);
  assert.equal(fs.readFileSync(file, 'utf8'), '{damaged');
  await store.restore(JSON.stringify(original));
  assert.deepEqual(read(), original);
});

test('explicit empty arrays remove entries while omitted fields remain and restore replaces rather than merges', async t => {
  const { store, read } = fixture(t);
  await store.save({ apps: [], categories: [], favoriteIds: [], taskbarAppIds: [] });
  assert.deepEqual(read(), { ...original, apps: [], categories: [], favoriteIds: [], taskbarAppIds: [] });
  await store.restore(JSON.stringify({ apps: [], categories: [], language: 'de' }));
  assert.deepEqual(read(), { apps: [], categories: [], language: 'de' });
});

test('queued snapshots cannot mutate while waiting and unrelated files are not blocked by a retry', async t => {
  const { file, store, root } = fixture(t);
  const rename = fs.promises.rename;
  let unblock!: () => void;
  const blocked = new Promise<void>(resolve => { unblock = resolve; });
  t.mock.method(fs.promises, 'rename', async (from, to) => {
    if (to === file) await blocked;
    return rename(from, to);
  });
  const snapshot = { apps: [{ name: 'Captured' }] };
  const pending = store.save(snapshot);
  snapshot.apps[0].name = 'Changed after request';
  const other = path.join(root, 'other.json');
  await writeFileAtomic(other, '{"independent":true}');
  assert.equal(fs.readFileSync(other, 'utf8'), '{"independent":true}');
  unblock();
  await pending;
  assert.equal((await store.read())!.apps[0].name, 'Captured');
});

test('standalone synchronous backup writes also retry sharing violations without truncating old data', t => {
  const { file, read } = fixture(t);
  const rename = fs.renameSync;
  let attempts = 0;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (attempts++ === 0) { assert.deepEqual(read(), original); throw failure('EPERM'); }
    return rename(from, to);
  });
  writeFileAtomicSync(file, JSON.stringify({ ...original, revision: 3 }));
  assert.equal(read().revision, 3);
  assert.equal(attempts, 2);
});

test('a legacy config without surfaceTheme keeps its data and normalizes to the default theme', async t => {
  const { store, read } = fixture(t);
  assert.equal(read().surfaceTheme, undefined);
  const legacy = await store.read();
  assert.ok(legacy);
  assert.equal(normalizeSurfaceTheme(legacy.surfaceTheme), 'default');
  assert.deepEqual(legacy.apps, original.apps);
  assert.deepEqual(legacy.categories, original.categories);
  assert.equal(legacy.language, 'it');
  assert.deepEqual(legacy.customSetting, { keep: true });
  await store.save({ ...legacy, surfaceTheme: normalizeSurfaceTheme(legacy.surfaceTheme) });
  assert.equal(read().surfaceTheme, 'default');
  assert.deepEqual(read().apps, original.apps);
  assert.deepEqual(read().customSetting, { keep: true });
});

test('watcher suppression covers queued work and ends only after the final write settles', async t => {
  const { store } = fixture(t);
  let now = 0;
  t.mock.method(Date, 'now', () => now);
  assert.equal(store.isBusy, false);
  const first = store.save({ revision: 1 });
  const second = store.update(current => ({ ...current, revision: 2 }));
  now = 10000;
  assert.equal(store.isBusy, true);
  await Promise.all([first, second]);
  assert.equal(store.isBusy, true);
  now += 351;
  assert.equal(store.isBusy, false);
});
