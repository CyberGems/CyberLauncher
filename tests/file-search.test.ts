import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  MAX_SYSTEM_SEARCH_QUERY_LENGTH,
  fileSearchBaseName,
  normalizeSearchPathKey,
  normalizeSystemSearchQuery,
  searchResultAppName,
} from '../shared/fileSearch';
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

test('main-process indexer deduplicates overlapping roots, validates queries and caches icon misses safely', () => {
  const source = readFileSync('electron/main.ts', 'utf8');
  assert.ok(source.includes('normalizeSystemSearchQuery(query)'));
  assert.ok(source.includes('const gen = ++systemSearchGeneration;'));
  assert.ok(source.includes('const seenPaths = new Set<string>();'));
  assert.ok(source.includes('const seenDirs = new Map<string, number>();'));
  assert.ok(source.includes('if (seenPaths.has(pathKey)) return true;'));
  assert.ok(source.includes('if (seenDirs.has(dirKey) && seenDirs.get(dirKey)! >= remainingDepth) return;'));
  assert.ok(source.includes('systemFileIconMisses'));
  assert.ok(source.includes("if (!(item.ext === '.lnk' && shortQuery)) cacheSystemFileIconMiss(item.path);"));
});

test('integrated search UI uses normalized queries, retry, stable result keys and shared shortcut helpers', () => {
  const source = readFileSync('src/App.tsx', 'utf8');
  assert.ok(source.includes('const systemSearchQuery = normalizeSystemSearchQuery(searchQuery);'));
  assert.ok(source.includes("maxLength={searchScope === 'system' ? MAX_SYSTEM_SEARCH_QUERY_LENGTH : undefined}"));
  assert.ok(source.includes('ref={systemSearchListRef}'));
  assert.ok(source.includes('key={item.path}'));
  assert.ok(source.includes("t('search_retry')"));
  assert.ok(source.includes("t('search_indexer_disabled_hint')"));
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
  const keys = ['search_retry', 'search_indexer_disabled_hint'] as const;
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

test('hover frame measurement script is valid and exposed as npm run perf:hover', () => {
  execFileSync(process.execPath, ['--check', 'scripts/measure-hover-frames.mjs']);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts['perf:hover'], 'npm run build && node scripts/measure-hover-frames.mjs');
});
