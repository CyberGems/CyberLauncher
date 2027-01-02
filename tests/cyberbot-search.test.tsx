import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import React, { act } from 'react';
import { Window } from 'happy-dom';
import { CyberBotSearchSession } from '../electron/cyberbot-search-session';
import { emptySystemSearchResponse, type SystemSearchResponse, type SystemSearchResultItem } from '../shared/systemSearch';
import type { CyberBotIndexState, CyberBotSearchProvider, CyberBotSearchResponse } from '../shared/cyberBotSearch';
import { LANGUAGES } from '../shared/i18n/languages';
import { translate } from '../shared/i18n/translate';
import { CyberBotPrompt } from '../src/components/companion/CyberBotPrompt';
import { TextFieldContextMenu } from '../src/components/TextFieldContextMenu';

const file: SystemSearchResultItem = { name: 'CyberGems guide.txt', path: 'C:\\CyberGems\\guide.txt', ext: '.txt', type: 'file' };
const folder: SystemSearchResultItem = { name: 'CyberGems assets', path: 'C:\\CyberGems\\assets', ext: '', type: 'folder' };
function page(results = [file, folder]): SystemSearchResponse {
  return { results, counts: { all: results.length, apps: 0, folders: 1, files: results.length - 1 }, total: results.length, offset: 0, hasMore: false };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

test('independent bot sessions discard late responses and revoke old launch grants', async () => {
  const pending: Array<{ query: string; current: () => boolean; result: ReturnType<typeof deferred<SystemSearchResponse>> }> = [];
  const opened: SystemSearchResultItem[] = [];
  const create = () => new CyberBotSearchSession({
    indexState: () => 'ready',
    search: (query, options, current) => {
      assert.equal(options.limit, 30);
      const result = deferred<SystemSearchResponse>(); pending.push({ query, current, result }); return result.promise;
    },
    open: async item => { opened.push(item); return { success: true }; },
  });
  const integrated = create(), desktop = create();
  const first = integrated.search('  CYBERGEMS  '), other = desktop.search('assets');
  assert.equal(pending[0].query, 'cybergems');
  const latest = integrated.search('guide');
  assert.equal(pending[0].current(), false);
  assert.equal(pending[1].current(), true, 'The desktop query must survive integrated cancellation');
  pending[0].result.resolve(page());
  assert.equal((await first).results.length, 0);
  assert.equal((await integrated.open(file.path)).success, false);
  pending[1].result.resolve(page([folder])); await other;
  pending[2].result.resolve(page([file])); await latest;
  assert.equal((await integrated.open('c:/CyberGems/GUIDE.txt')).success, true);
  assert.equal((await integrated.open(folder.path)).success, false);
  integrated.cancel();
  assert.equal((await integrated.open(file.path)).success, false);
  assert.equal((await desktop.open(folder.path)).success, true);
  await desktop.search('');
  assert.equal((await desktop.open(folder.path)).success, false);
  assert.deepEqual(opened, [file, folder]);
});

test('index states, duplicate opens and actual launch failures propagate without granting arbitrary paths', async () => {
  let state: CyberBotIndexState = 'disabled';
  let searches = 0;
  const launch = deferred<{ success: boolean; code: 'not-found' }>();
  const session = new CyberBotSearchSession({
    indexState: () => state,
    search: async () => { searches++; return page(); },
    open: () => launch.promise,
  });
  assert.equal((await session.search('guide')).indexState, 'disabled');
  state = 'offline'; assert.equal((await session.search('guide')).indexState, 'offline');
  assert.equal(searches, 0);
  state = 'indexing'; assert.equal((await session.search('guide')).indexState, 'indexing');
  const opening = session.open(file.path);
  assert.equal((await session.open(file.path)).success, false, 'A double click must not launch twice');
  launch.resolve({ success: false, code: 'not-found' });
  assert.deepEqual(await opening, { success: false, code: 'not-found' });
  state = 'disabled'; assert.equal((await session.open(folder.path)).success, false);
});

for (const desktop of [false, true]) {
  test(`${desktop ? 'floating' : 'integrated'} prompt searches, deduplicates, opens and hands off in every shipped language`, async () => {
    const win = new Window({ url: 'http://localhost' });
    const globals = ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Node',
      'MutationObserver', 'Event', 'MouseEvent', 'KeyboardEvent', 'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT'];
    const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
    for (const key of globals) Object.defineProperty(globalThis, key, { configurable: true, writable: true,
      value: key === 'IS_REACT_ACT_ENVIRONMENT' ? true : key === 'requestAnimationFrame' ? win.requestAnimationFrame.bind(win)
        : key === 'cancelAnimationFrame' ? win.cancelAnimationFrame.bind(win) : (win as any)[key] });
    win.HTMLElement.prototype.scrollIntoView = () => {};
    Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { readText: async () => 'CyberGems', writeText: async () => {} } });
    const host = document.createElement('div'); document.body.append(host);
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(host);
    const input = () => host.querySelector('input')!;
    const pause = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 310)); });
    const type = async (value: string) => act(async () => {
      Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')!.set!.call(input(), value);
      input().dispatchEvent(new Event('input', { bubbles: true }));
    });
    const key = async (value: string) => act(async () => {
      input().dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
    });
    try {
      for (const language of LANGUAGES) {
        let closed = 0, folded = 0, created = 0, successful = false, searchFailure = false;
        let currentPage: CyberBotSearchResponse | undefined;
        const opened: string[] = [], all: string[] = [], queries: string[] = [];
        const pending = deferred<CyberBotSearchResponse>();
        const provider: CyberBotSearchProvider = {
          search: query => {
            queries.push(query);
            if (!query) return Promise.resolve({ ...emptySystemSearchResponse(), indexState: 'ready' });
            if (searchFailure) return Promise.reject(new Error('Search worker unavailable'));
            return currentPage ? Promise.resolve(currentPage) : pending.promise;
          },
          open: async path => { opened.push(path); return { success: successful }; },
          showAll: async query => { all.push(query); },
        };
        const t = (name: Parameters<typeof translate>[1], params?: Record<string, string>) => translate(language.code, name, params);
        await act(async () => root.render(<React.Fragment key={language.code}>
          <CyberBotPrompt isOpen onClose={() => closed++} onFold={() => folded++} onResultOpened={() => folded++} t={t}
            apps={[{ id: 1, name: 'CyberGems saved', path: file.path, category: 'CyberGems' }]}
            onLaunchApp={() => {}} onAddNewApp={() => created++} searchProvider={provider} searchLocale={language.intlLocale}
            desktop={desktop ? { maxHeight: 410, tailLeft: 100, side: 'above', feedback: '', launching: false } : undefined} />
          <TextFieldContextMenu t={t} />
        </React.Fragment>));
        await type('CyberGems');
        await pause();
        assert.ok(host.textContent!.includes(t('search_results_searching')));
        assert.equal(host.textContent!.includes(t('cyberbot_prompt_create_app', { name: 'CyberGems' })), false);
        // A query without a saved match must not create a shortcut while the index is pending.
        await type('guide-only'); await key('Enter'); assert.equal(created, 0);
        await type('CyberGems'); await pause();
        const extra = Array.from({ length: 8 }, (_, i) => ({ ...file, name: `CyberGems ${i}.txt`, path: `C:\\CyberGems\\${i}.txt` }));
        await act(async () => pending.resolve({ ...page([file, folder, ...extra]), indexState: 'ready' }));
        const results = () => host.querySelector('[data-cyberbot-system-results]')!;
        assert.equal(results().querySelectorAll('[role="option"]').length, 7, 'Six preview rows and one handoff');
        assert.equal(results().textContent!.includes(file.name), false, 'Saved paths must not be repeated');
        assert.ok(results().textContent!.includes(folder.path));
        assert.ok(results().textContent!.includes(t('cyberbot_search_all')));
        await key('ArrowDown'); await key('Enter');
        assert.deepEqual(opened, [folder.path]);
        assert.equal(closed, 0); assert.equal(folded, 0, 'Failed opens keep the prompt available');
        assert.ok(host.textContent!.includes(t('launch_failed_message', { name: folder.name })));
        assert.equal(host.querySelector('[role="alert"]')!.closest('[role="listbox"]'), null, 'Open failures remain visible above the scrolling result list');
        successful = true;
        await key('Enter'); assert.equal(desktop ? folded : closed, 1);
        await key('End');
        const selectedId = input().getAttribute('aria-activedescendant');
        await act(async () => results().querySelector('[role="option"]')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
        assert.equal(input().getAttribute('aria-activedescendant'), selectedId, 'Scrolling under a stationary pointer must preserve keyboard selection');
        await key('Enter'); assert.deepEqual(all, ['CyberGems']);
        await act(async () => input().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })));
        assert.ok(document.querySelector('[data-text-field-context-menu]'), 'The existing editable field keeps the shared context menu');
        await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
        await type('another');
        assert.equal(results().textContent!.includes(folder.path), false, 'Old results disappear immediately on query change');
        assert.ok(queries.includes(''), 'A changed query must cancel only this provider');
        if (language.code === LANGUAGES[0].code) {
          currentPage = { ...emptySystemSearchResponse(), indexState: 'disabled' };
          await type('disabled'); await pause();
          assert.ok(host.textContent!.includes(t('search_indexer_disabled_hint')));
          assert.equal(host.textContent!.includes(t('cyberbot_prompt_no_results', { query: 'disabled' })), false);
          currentPage = { ...emptySystemSearchResponse(), indexState: 'indexing' };
          await type('building'); await pause();
          assert.ok(host.textContent!.includes(t('cyberbot_search_indexing')));
          currentPage = { ...page([folder]), indexState: 'ready' };
          await act(async () => { await new Promise(resolve => setTimeout(resolve, 1550)); });
          assert.ok(results().textContent!.includes(folder.path), 'Index completion refreshes the same query');
          searchFailure = true;
          await type('retry'); await pause();
          assert.ok(host.textContent!.includes(t('search_system_failed')));
          searchFailure = false;
          await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === t('search_retry'))!.click());
          await pause();
          assert.ok(results().textContent!.includes(folder.path));
          assert.equal(host.textContent!.includes(t('search_system_failed')), false);
        }
      }
    } finally {
      await act(async () => root.unmount());
      await win.happyDOM.abort(); win.close();
      for (const [key, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as any)[key];
      }
    }
  });
}

test('floating and integrated IPC retain sender checks and share the index and handoff', () => {
  const main = readFileSync('electron/main.ts', 'utf8');
  const desktop = readFileSync('electron/desktop-cyberbot-window.ts', 'utf8');
  assert.ok(main.includes("handleMain('cyberbot-search'"));
  assert.ok(main.includes("handleMain('cyberbot-open-result'"));
  assert.ok(main.includes('searchSystemFiles(query, options, isCurrent)'));
  assert.ok(main.includes("() => mainWindow?.webContents.send('cyberbot-show-system-results', displayQuery)"));
  assert.ok(main.includes('(query as string).trim().slice(0, MAX_SYSTEM_SEARCH_QUERY_LENGTH)'));
  assert.ok(desktop.includes("getSession(event, 'bubble')"));
  assert.ok(desktop.includes('options.search.open(target)'));
  assert.ok(desktop.includes('options.search.cancel()'));
  assert.equal(readFileSync('public/cyberbot-desktop-preload.cjs', 'utf8').includes("invoke('launch-app'"), false);
});
