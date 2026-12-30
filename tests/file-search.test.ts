import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  MAX_SYSTEM_SEARCH_QUERY_LENGTH,
  fileSearchBaseName,
  normalizeSearchPathKey,
  normalizeSystemSearchQuery,
  searchResultAppName,
} from '../shared/fileSearch';
import { normalizeSystemSearchOptions } from '../shared/systemSearch';
import { SystemSearchIndex } from '../electron/search-index-engine';
import { buildShortcutFromSearchResult, findSearchResultShortcut } from '../src/searchResultApp';
import { LANGUAGES } from '../shared/i18n/languages';

test('file search query normalization trims, lowercases, caps length and rejects non-strings', () => {
  assert.equal(normalizeSystemSearchQuery('  Chrome  '), 'chrome');
  assert.equal(normalizeSystemSearchQuery('A'.repeat(400)).length, MAX_SYSTEM_SEARCH_QUERY_LENGTH);
  assert.equal(normalizeSystemSearchQuery(null), '');
  assert.equal(normalizeSystemSearchQuery(123), '');
  assert.equal(normalizeSystemSearchQuery('   '), '');
});

test('base names keep dotfiles intact and strip only the final extension', () => {
  assert.equal(fileSearchBaseName('.codex'), '.codex');
  assert.equal(fileSearchBaseName('.env.local'), '.env');
  assert.equal(fileSearchBaseName('archive.tar.gz'), 'archive.tar');
  assert.equal(fileSearchBaseName('README'), 'README');
  assert.equal(searchResultAppName('Projects', 'folder'), 'Projects');
  assert.equal(searchResultAppName('v1.2', 'folder'), 'v1.2');
  assert.equal(searchResultAppName('.cursor', 'file'), '.cursor');
  assert.equal(searchResultAppName('Tool.exe', 'app'), 'Tool');
});

test('shortcut path keys ignore slash direction, trailing separators and case', () => {
  assert.equal(normalizeSearchPathKey(' C:/Program Files/Tool.exe/ '), 'c:\\program files\\tool.exe');
  assert.equal(normalizeSearchPathKey('C:\\Program Files\\Tool.exe'), 'c:\\program files\\tool.exe');
  assert.equal(normalizeSearchPathKey(''), '');
  assert.equal(normalizeSearchPathKey(undefined), '');
});

test('search result shortcut lookup and builder preserve category, icon and file names', () => {
  const apps = [{ id: 10, path: 'C:/Users/Test/App.exe' }, { id: 11 }];
  assert.equal(findSearchResultShortcut(apps, { path: 'c:\\users\\test\\app.exe' })?.id, 10);
  assert.equal(findSearchResultShortcut(apps, { path: 'C:\\Missing.exe' }), undefined);
  assert.equal(findSearchResultShortcut(apps, { path: '' }), undefined);

  const built = buildShortcutFromSearchResult({
    name: 'Report.pdf',
    path: 'C:\\Docs\\Report.pdf',
    ext: '.pdf',
    type: 'file',
    icon: 'data:image/png;base64,AA==',
  }, 'Uncategorized', 77);
  assert.equal(built.id, 77);
  assert.equal(built.name, 'Report');
  assert.equal(built.iconPath, 'data:image/png;base64,AA==');
  assert.equal(built.category, 'Uncategorized');
  assert.equal(built.isFav, false);
  assert.equal(built.isAdmin, false);

  const folder = buildShortcutFromSearchResult({
    name: 'v1.2',
    path: 'C:\\Docs\\v1.2',
    ext: '',
    type: 'folder',
  }, 'Uncategorized', 78);
  assert.equal(folder.name, 'v1.2');
  assert.equal(folder.iconPath, '');
});

test('search service wiring validates queries, resolves worker bundles and caches icon misses safely', () => {
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes('normalizeSystemSearchQuery(query)'));
  assert.ok(mainSource.includes('const gen = ++systemSearchGeneration;'));
  assert.ok(mainSource.includes('systemSearchService.build(settings, isCancelled)'));
  assert.ok(mainSource.includes('systemSearchService.search(normalizedQuery, searchOptions)'));
  assert.ok(mainSource.includes('systemFileIconMisses'));
  assert.ok(mainSource.includes("if (!(item.ext === '.lnk' && shortQuery)) cacheSystemFileIconMiss(item.path);"));

  const engineSource = readFileSync('electron/search-index-engine.ts', 'utf8');
  assert.ok(engineSource.includes('const seenPaths = new Set<string>();'));
  assert.ok(engineSource.includes('const seenDirs = new Map<string, number>();'));
  assert.ok(engineSource.includes('if (seenPaths.has(pathKey)) return true;'));
  assert.ok(engineSource.includes('if (seenDirs.has(dirKey) && seenDirs.get(dirKey)! >= remainingDepth) return;'));

  const serviceSource = readFileSync('electron/system-search-service.ts', 'utf8');
  assert.ok(serviceSource.includes('utilityProcess.fork(this.workerPath'));
  assert.ok(serviceSource.includes('fallbackEngine'));
  assert.ok(serviceSource.includes("'search-worker.cjs'"));
  assert.ok(serviceSource.includes('workerFailed'));

  const workerSource = readFileSync('electron/search-worker.ts', 'utf8');
  assert.ok(workerSource.includes("type: 'build'"));
  assert.ok(workerSource.includes("type: 'search'"));
  assert.ok(workerSource.includes('buildToken'));
  assert.ok(workerSource.includes('process as unknown as { parentPort?: UtilityParentPort }'));
  assert.ok(workerSource.includes('const message = event?.data;'));
  assert.equal(workerSource.includes("from 'node:worker_threads'"), false);

  const viteSource = readFileSync('vite.config.ts', 'utf8');
  assert.ok(viteSource.includes("fileName: () => 'search-worker.cjs'"));
  assert.ok(viteSource.includes("formats: ['cjs']"));
  const builderSource = readFileSync('electron-builder.cjs', 'utf8');
  assert.ok(builderSource.includes('"dist-electron/search-worker.cjs"'));
  assert.ok(builderSource.includes('"asarUnpack"'));
});

test('integrated search UI uses normalized queries, retry, stable result keys and shared shortcut helpers', () => {
  const source = readFileSync('src/App.tsx', 'utf8');
  assert.ok(source.includes('const systemSearchQuery = normalizeSystemSearchQuery(searchQuery);'));
  assert.ok(source.includes("maxLength={searchScope === 'system' ? MAX_SYSTEM_SEARCH_QUERY_LENGTH : undefined}"));
  assert.ok(source.includes('ref={systemSearchListRef}'));
  assert.ok(source.includes('key={item.path}'));
  assert.ok(source.includes("t('search_retry')"));
  assert.ok(source.includes("t('search_indexer_disabled_hint')"));
  assert.ok(source.includes('typeFilter: searchTypeFilter'));
  assert.ok(source.includes('offset: systemSearchResults.length'));
  assert.ok(source.includes('SYSTEM_SEARCH_PAGE_SIZE'));
  assert.ok(source.includes('loadMoreSystemResults'));
  assert.ok(source.includes("t('search_load_more')"));
  assert.ok(source.includes('systemSearchCounts'));
  assert.ok(source.includes('const existing = findSearchResultShortcut(apps, item);'));
  assert.ok(source.includes('buildShortcutFromSearchResult(item, getUncategorizedStorageName(), newId)'));
  assert.ok(source.includes("setActiveCategory(ALL_CATEGORY_ID);"));
  assert.ok(source.includes("setNewlyAddedAppId(newId);"));
  assert.ok(source.includes('alt="" className="w-7 h-7 object-contain"'));
  assert.equal(source.includes('name: item.name.replace'), false);
  assert.equal(source.includes("category: 'all'"), false);
});

test('system result context menu pins through shared helpers and uses copy/cut icons', () => {
  const source = readFileSync('src/components/AppContextMenus.tsx', 'utf8');
  assert.ok(source.includes('const pinSystemResult = (item: any, target: \'favorites\' | \'taskbar\')'));
  assert.ok(source.includes('const existing = findSearchResultShortcut(apps, item);'));
  assert.ok(source.includes('buildShortcutFromSearchResult(item, getUncategorizedStorageName(), appId)'));
  assert.ok(source.includes("pinSystemResult(systemContextMenu.item, 'favorites')"));
  assert.ok(source.includes("pinSystemResult(systemContextMenu.item, 'taskbar')"));
  assert.ok(source.includes("<Copy className=\"w-4 h-4"));
  assert.ok(source.includes("<Scissors className=\"w-4 h-4"));
  assert.equal(source.includes("systemContextMenu.item.name.replace"), false);
  assert.equal(source.includes("category: 'all'"), false);
});

test('taskbar buttons animate hover with a compositor-friendly CSS transform instead of a JS spring', () => {
  const source = readFileSync('src/components/Taskbar.tsx', 'utf8');
  assert.equal(source.includes('whileHover'), false);
  assert.ok(source.includes('hover:scale-105 hover:-translate-y-px'));
  assert.ok(source.includes('[will-change:transform]'));
  assert.ok(source.includes('whileDrag'));
  assert.equal(source.includes('group-hover:bg-white/10 transition-all'), false);
});

test('branding hover exists in both expanded and collapsed sidebar states using theme tokens', () => {
  const sidebar = readFileSync('src/components/LeftSidebar.tsx', 'utf8');
  assert.equal((sidebar.match(/brand-trigger/g) || []).length, 2);
  assert.equal((sidebar.match(/brand-logo/g) || []).length, 2);
  assert.equal(sidebar.includes('[filter:drop-shadow(0_0_5px'), false);

  const css = readFileSync('src/index.css', 'utf8');
  assert.ok(css.includes('.brand-trigger:hover .brand-logo'));
  assert.ok(css.includes('.brand-trigger:focus-visible .brand-logo'));
  assert.ok(css.includes('.brand-trigger:hover .brand-wordmark__suffix'));
  assert.ok(css.includes('var(--brand-bright'));
});

test('new search strings exist in every shipped locale with real translations', () => {
  const keys = ['search_retry', 'search_indexer_disabled_hint', 'search_load_more'] as const;
  const english = JSON.parse(readFileSync('shared/i18n/locales/en.json', 'utf8'));
  for (const { code } of LANGUAGES) {
    const catalog = JSON.parse(readFileSync(`shared/i18n/locales/${code}.json`, 'utf8'));
    for (const key of keys) {
      assert.equal(typeof catalog[key], 'string', `${code} missing ${key}`);
      assert.ok(catalog[key].trim().length > 0, `${code} has an empty ${key}`);
      if (code !== 'en') assert.notEqual(catalog[key], english[key], `${code} still has the English ${key}`);
    }
  }
});

test('system search options normalize defaults, bounds, filters and locale', () => {
  const defaults = normalizeSystemSearchOptions(undefined);
  assert.equal(defaults.typeFilter, 'all');
  assert.equal(defaults.sortOrder, 'asc');
  assert.equal(defaults.offset, 0);
  assert.equal(defaults.limit, 60);
  assert.equal(defaults.locale, undefined);

  const clamped = normalizeSystemSearchOptions({
    typeFilter: 'folders',
    sortOrder: 'desc',
    offset: -8,
    limit: 9999,
    locale: 'es-ES',
  });
  assert.deepEqual(clamped, {
    typeFilter: 'folders',
    sortOrder: 'desc',
    offset: 0,
    limit: 200,
    locale: 'es-ES',
  });

  const invalid = normalizeSystemSearchOptions({
    typeFilter: 'nope',
    sortOrder: 'sideways',
    offset: Number.NaN,
    limit: 0,
    locale: 'not a locale',
  });
  assert.equal(invalid.typeFilter, 'all');
  assert.equal(invalid.sortOrder, 'asc');
  assert.equal(invalid.offset, 0);
  assert.equal(invalid.limit, 1);
  assert.equal(invalid.locale, undefined);
});

test('search index crawls isolated folders with hidden rules, app classification and exact counts', async (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-search-engine-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'Docs'));
  mkdirSync(path.join(root, '.hidden-tool'));
  mkdirSync(path.join(root, 'node_modules'));
  for (const rel of [
    'Alpha.exe', 'Alpha.txt', 'alpha-notes.txt', 'Beta.lnk', 'Gamma.cmd', 'maze.txt',
    'Docs/Alpha.pdf', 'Docs/alpha-guide.md', '.hidden-tool/secret.txt', 'node_modules/skipped.js',
  ]) {
    writeFileSync(path.join(root, rel), '');
  }

  const index = new SystemSearchIndex();
  const baseSettings = {
    enabled: true,
    paths: [root],
    maxDepth: 2,
    includeHiddenFolders: false,
    indexHiddenContent: false,
  };
  const built = await index.build(baseSettings);
  assert.equal(built.cancelled, false);
  assert.equal(built.totalFiles, 9);

  const all = index.search('alpha', { typeFilter: 'all', limit: 2, offset: 0, locale: 'en' });
  assert.deepEqual(all.counts, { all: 5, apps: 1, folders: 0, files: 4 });
  assert.equal(all.total, 5);
  assert.equal(all.results.length, 2);
  assert.equal(all.offset, 0);
  assert.equal(all.hasMore, true);

  const secondPage = index.search('alpha', { typeFilter: 'all', limit: 10, offset: 2, locale: 'en' });
  assert.equal(secondPage.results.length, 3);
  assert.equal(secondPage.hasMore, false);
  const combinedPaths = [...all.results, ...secondPage.results].map((item) => item.path);
  assert.equal(new Set(combinedPaths).size, 5);

  const apps = index.search('alpha', { typeFilter: 'apps', locale: 'en' });
  assert.equal(apps.total, 1);
  assert.equal(apps.results[0].name, 'Alpha.exe');
  assert.equal(apps.results[0].type, 'app');
  assert.deepEqual(apps.counts, all.counts);

  const files = index.search('alpha', { typeFilter: 'files', locale: 'en' });
  assert.equal(files.total, 4);
  assert.ok(files.results.every((item) => item.type === 'file'));
  const folders = index.search('docs', { typeFilter: 'folders', locale: 'en' });
  assert.ok(folders.results.some((item) => item.name === 'Docs' && item.type === 'folder'));

  const ascNames = index.search('alpha', { limit: 20, locale: 'en' }).results.map((item) => item.name);
  const descNames = index.search('alpha', { limit: 20, sortOrder: 'desc', locale: 'en' }).results.map((item) => item.name);
  assert.notDeepEqual(ascNames, descNames);

  // A one-letter query only matches name prefixes, not letters inside a name.
  const short = index.search('z', { locale: 'en' });
  assert.equal(short.results.some((item) => item.name === 'maze.txt'), false);

  // node_modules is never indexed; hidden folders are opt-in and their contents need their own opt-in.
  assert.equal(index.search('skipped').total, 0);
  assert.equal(index.search('secret').total, 0);
  await index.build({ ...baseSettings, includeHiddenFolders: true });
  assert.equal(index.search('secret').total, 0);
  assert.ok(index.search('hidden-tool').results.some((item) => item.type === 'folder'));
  await index.build({ ...baseSettings, includeHiddenFolders: true, indexHiddenContent: true });
  assert.ok(index.search('secret').results.some((item) => item.name === 'secret.txt' && item.type === 'file'));

  // Overlapping roots must not duplicate rows.
  await index.build(baseSettings);
  const withOverlap = await index.build({ ...baseSettings, paths: [root, path.join(root, 'Docs')] });
  assert.equal(withOverlap.totalFiles, 9);
  assert.equal(index.search('alpha', { locale: 'en' }).total, 5);

  // Cancellation preserves the last complete index and disabled state clears it.
  let checks = 0;
  const cancelled = await index.build({ ...baseSettings, paths: [path.join(root, 'missing')] }, () => ++checks > 1);
  assert.equal(cancelled.cancelled, true);
  assert.equal(index.search('alpha', { locale: 'en' }).total, 5);
  await index.build({ ...baseSettings, enabled: false });
  assert.equal(index.size, 0);
  assert.equal(index.search('alpha').total, 0);
});

test('hover frame measurement script is valid and exposed as npm run perf:hover', () => {
  execFileSync(process.execPath, ['--check', 'scripts/measure-hover-frames.mjs']);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts['perf:hover'], 'npm run build && node scripts/measure-hover-frames.mjs');
});
