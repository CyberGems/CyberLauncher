import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import React, { act, useCallback, useRef, useState } from 'react';
import { Window } from 'happy-dom';
import { LANGUAGES } from '../shared/i18n/languages';
import { translations } from '../shared/i18n/catalogs';
import { translate } from '../shared/i18n/translate';
import { clearSettingsSearch, nextSettingsSearchMatch, searchSettingsCards, settingsTextMatches } from '../src/settingsSearch';
import { SettingsSearch } from '../src/components/SettingsSearch';
import { TextFieldContextMenu } from '../src/components/TextFieldContextMenu';

test('accent folding keeps original offsets, combining marks, emoji and German sharp s', () => {
  for (const [text, query, result] of [
    ['Préférences', 'preferences', 'Préférences'], ['Configurações', 'configuracoes', 'Configurações'],
    ['Größe', 'grosse', 'Größe'], ['🙂 Cafe\u0301', 'cafe', 'Cafe\u0301'], ['Opacità', 'OPACITA', 'Opacità'],
  ]) {
    const matches = settingsTextMatches(text, query);
    assert.equal(matches.length, 1);
    assert.equal(text.slice(matches[0].start, matches[0].end), result);
  }
  assert.deepEqual(settingsTextMatches('anything', '  '), []);
  assert.equal(nextSettingsSearchMatch(0, 3, -1), 2);
  assert.equal(nextSettingsSearchMatch(2, 3, 1), 0);
  assert.equal(nextSettingsSearchMatch(0, 0, -1), 0);
});

test('layout-only wrappers do not turn a whole tab into a single result or separate a heading from its control', async () => {
  const win = new Window();
  try {
    const root = win.document.createElement('div');
    root.innerHTML = '<section data-settings-search-tab="backup"><div class="space-y-6">'
      + '<div class="space-y-3" id="backup"><h3>Automatic backup</h3><button>Create snapshot</button></div>'
      + '<div class="space-y-3" id="reset"><h3>Factory reset</h3><button>Restore defaults</button></div>'
      + '</div></section>';
    const result = searchSettingsCards(root as unknown as HTMLElement, [{ id: 'backup', label: 'Data' }], 'automatic');
    assert.equal(result.counts.backup, 1);
    assert.equal(root.querySelector('#backup')!.hasAttribute('data-settings-search-hidden'), false);
    assert.equal(root.querySelector('#reset')!.hasAttribute('data-settings-search-hidden'), true);
    assert.equal(root.querySelector('#backup button')!.hasAttribute('data-settings-search-hidden'), false);
    clearSettingsSearch(root as unknown as HTMLElement);
    assert.equal(root.querySelector('[data-settings-search-hidden]'), null);
  } finally { await win.happyDOM.abort(); win.close(); }
});

for (const { code } of LANGUAGES) {
  test(`settings search in ${code} reaches inactive tabs, repeated General groups and accessible fields`, async () => {
    const win = new Window();
    try {
      const doc = win.document as unknown as Document;
      const root = doc.createElement('div');
      const first = doc.createElement('section'); first.dataset.settingsSearchTab = 'general';
      const later = doc.createElement('section'); later.dataset.settingsSearchTab = 'general';
      const backup = doc.createElement('section'); backup.dataset.settingsSearchTab = 'backup'; backup.hidden = true;
      for (const [section, text] of [[first, translations[code].general_language],
        [later, translations[code].general_hotspots], [backup, translations[code].backup_auto_confirm_restore_desc]] as const) {
        const card = doc.createElement('div'); card.textContent = text; section.append(card); root.append(section);
      }
      const iconOnly = doc.createElement('div');
      const splitWord = doc.createElement('div'); splitWord.innerHTML = '<span>Frame</span><strong>rate</strong>'; first.append(splitWord);
      const field = doc.createElement('input'); field.setAttribute('aria-label', 'Accessible needle'); iconOnly.append(field); later.append(iconOnly);
      const hidden = doc.createElement('div'); hidden.hidden = true; hidden.textContent = 'Invisible needle'; backup.append(hidden);
      doc.body.append(root);
      const tabs = [{ id: 'general', label: translations[code].tab_general }, { id: 'backup', label: translations[code].tab_backup }];
      let result = searchSettingsCards(root, tabs, translations[code].backup_auto_confirm_restore_desc);
      assert.equal(result.counts.backup, 1, 'Inactive tabs must be indexed without exposing their controls');
      assert.equal(backup.hidden, true);
      assert.equal(first.firstElementChild!.hasAttribute('data-settings-search-hidden'), true);
      result = searchSettingsCards(root, tabs, translations[code].general_hotspots);
      assert.equal(result.counts.general, 1, 'The second General body must participate');
      result = searchSettingsCards(root, tabs, 'accessible needle');
      assert.equal(result.counts.general, 1);
      assert.equal(result.hits[0].element, iconOnly);
      result = searchSettingsCards(root, tabs, 'invisible needle');
      assert.equal(result.counts.backup, 0);
      result = searchSettingsCards(root, tabs, 'framerate');
      assert.equal(result.counts.general, 1, 'Inline markup must not split a visible word in the index');
      result = searchSettingsCards(root, tabs, 'no-such-setting-9281');
      assert.equal(result.hits.length, 0);
      clearSettingsSearch(root);
      assert.equal(root.querySelector('[data-settings-search-hidden]'), null);
      assert.ok(translations[code].settings_search_empty);
      assert.doesNotMatch(translations[code].settings_title, /CyberLauncher/i);
    } finally { await win.happyDOM.abort(); win.close(); }
  });
}

test('mounted search supports tab jumps, Escape, Ctrl+F, changing text, highlight cleanup and the shared edit menu', async () => {
  const win = new Window({ url: 'http://localhost' });
  const globals = ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Node',
    'MutationObserver', 'Event', 'MouseEvent', 'KeyboardEvent', 'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT'];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    const value = key === 'IS_REACT_ACT_ENVIRONMENT' ? true
      : key === 'requestAnimationFrame' ? win.requestAnimationFrame.bind(win)
      : key === 'cancelAnimationFrame' ? win.cancelAnimationFrame.bind(win) : (win as any)[key];
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { readText: async () => 'Disk', writeText: async () => {} } });
  const highlights = new Map();
  Object.defineProperty(win, 'CSS', { configurable: true, value: {} });
  const doc = win.document as unknown as Document;
  const host = doc.createElement('div'); doc.body.append(host);
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);
  let parentEscapes = 0;
  win.addEventListener('keydown', event => { if ('key' in event && event.key === 'Escape' && !event.defaultPrevented) parentEscapes++; });
  const t = (key: Parameters<typeof translate>[1], params?: Record<string, string>) => translate('en', key, params);
  function Harness() {
    const [query, setQuery] = useState(''); const [tab, setTab] = useState('general');
    const [recording, setRecording] = useState(false);
    const contentRef = useRef<HTMLDivElement>(null), inputRef = useRef<HTMLInputElement>(null);
    const onMatches = useCallback(() => {}, []);
    const tabs = React.useMemo(() => [{ id: 'general', label: 'General' }, { id: 'system', label: 'System' }], []);
    return <div className="settings-panel"><SettingsSearch query={query} onQueryChange={setQuery} tabs={tabs}
      activeTab={tab} onSelectTab={setTab} onMatches={onMatches} contentRef={contentRef} inputRef={inputRef} t={t}
      captureFindShortcut={!recording} />
      <button id="record-shortcut" onClick={() => setRecording(true)}>Record shortcut</button>
      <div ref={contentRef}>
        <section data-settings-search-tab="general" hidden={tab !== 'general'}><div>Language preference</div></section>
        <section data-settings-search-tab="system" hidden={tab !== 'system'}><div id="disk-card">Disk space Disk alert</div><div>Memory</div></section>
      </div><TextFieldContextMenu t={t} /></div>;
  }
  const input = () => host.querySelector('input')!;
  async function type(value: string) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')!.set!.call(input(), value);
      input().dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  const button = (name: string) => [...host.querySelectorAll('button')].find(el => el.getAttribute('aria-label') === name)!;
  try {
    await act(async () => root.render(React.createElement(Harness)));
    assert.equal(doc.activeElement, input());
    assert.equal(input().type, 'search');
    await type('disk');
    const tabButton = button('Matches in System: 1'); assert.ok(tabButton);
    await act(async () => input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
    assert.equal(host.querySelector('[data-settings-search-tab="system"]')!.hasAttribute('hidden'), false, 'Enter jumps to the first tab with matches');
    assert.ok(host.textContent!.includes('1 of 2'));
    await act(async () => tabButton.click());
    assert.equal(host.querySelector('[data-settings-search-tab="system"]')!.hasAttribute('hidden'), false);
    assert.ok(host.textContent!.includes('1 of 2'));
    assert.equal(highlights.size, 0, 'Filtering/navigation must work without the Custom Highlight API');
    Object.defineProperty(win, 'CSS', { configurable: true, value: { highlights } });
    Object.defineProperty(win, 'Highlight', { configurable: true, value: class { constructor(..._ranges: Range[]) {} } });
    await act(async () => button('Next match').click());
    assert.ok(host.textContent!.includes('2 of 2'));
    await act(async () => input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true })));
    assert.ok(host.textContent!.includes('1 of 2'));
    assert.ok(highlights.has('cyberlauncher-settings-current'));
    await act(async () => {
      host.querySelector('#disk-card')!.firstChild!.textContent = 'Disk alert';
      await win.happyDOM.waitUntilComplete();
    });
    assert.ok(host.textContent!.includes('1 of 1'));
    await act(async () => input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    assert.equal(input().value, '');
    assert.equal(parentEscapes, 0, 'The first Escape clears the query without closing the parent');
    assert.equal(host.querySelector('[data-settings-search-hidden]'), null);
    assert.equal(highlights.has('cyberlauncher-settings-current'), false);
    await act(async () => input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    assert.equal(parentEscapes, 1, 'An empty search must leave Escape available to the modal');
    await type('no-results-123');
    assert.ok(host.textContent!.includes('No matching settings'));
    assert.equal(button('Next match').disabled, true);
    await act(async () => button('Clear settings search').click());
    await act(async () => {
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 });
      input().dispatchEvent(event);
      assert.equal(event.defaultPrevented, true, 'The native field menu must be suppressed');
      await Promise.resolve();
    });
    const menu = doc.querySelector('[data-text-field-context-menu]'); assert.ok(menu);
    assert.equal(menu.querySelectorAll('[role="menuitem"]').length, 7);
    const paste = [...menu.querySelectorAll<HTMLButtonElement>('button')].find(el => el.textContent!.includes('Paste'))!;
    assert.equal(paste.disabled, false);
    await act(async () => paste.click());
    assert.equal(input().value, 'Disk');
    assert.ok(host.textContent!.includes('1 of 1'), 'Pasting through the shared menu must update search results');
    await act(async () => {
      button('Next match').focus();
      button('Next match').dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }));
    });
    assert.equal(doc.activeElement, input());
    assert.equal(input().selectionEnd, input().value.length);
    await act(async () => {
      const record = host.querySelector<HTMLButtonElement>('#record-shortcut')!;
      record.focus(); record.click();
    });
    assert.equal(doc.activeElement?.id, 'record-shortcut', 'Enabling shortcut recording must not steal focus');
    const recordingKey = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true });
    await act(async () => host.querySelector('#record-shortcut')!.dispatchEvent(recordingKey));
    assert.equal(recordingKey.defaultPrevented, false, 'Search must not intercept a shortcut being recorded');
    assert.equal(doc.activeElement?.id, 'record-shortcut');
    await act(async () => root.unmount());
    assert.equal(highlights.has('cyberlauncher-settings-matches'), false);
    assert.equal(highlights.has('cyberlauncher-settings-current'), false);
  } finally {
    await act(async () => root.unmount());
    await win.happyDOM.abort(); win.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as any)[key];
    }
  }
});

test('blocks marked as skipped stay out of search and clear stale hidden state', async () => {
  const win = new Window();
  try {
    const root = win.document.createElement('div');
    root.innerHTML = '<section data-settings-search-tab="indexer">'
      + '<div id="skip" data-settings-search-skip><span>Indexer header</span><button>Toggle</button></div>'
      + '<div id="body"><span>Index depth</span></div></section>';
    let result = searchSettingsCards(root as unknown as HTMLElement, [{ id: 'indexer', label: 'Indexer' }], 'header');
    assert.equal(result.counts.indexer, 0);
    assert.equal(root.querySelector('#skip')!.hasAttribute('data-settings-search-hidden'), false);
    assert.equal(root.querySelector('#body')!.hasAttribute('data-settings-search-hidden'), true);
    result = searchSettingsCards(root as unknown as HTMLElement, [{ id: 'indexer', label: 'Indexer' }], 'index depth');
    assert.equal(result.counts.indexer, 1);
    assert.equal(root.querySelector('#skip')!.hasAttribute('data-settings-search-hidden'), false);
    assert.equal(root.querySelector('#body')!.hasAttribute('data-settings-search-hidden'), false);
  } finally { await win.happyDOM.abort(); win.close(); }
});

test('the app exposes all six settings tabs to search and preserves Escape priority', () => {
  const source = readFileSync('src/App.tsx', 'utf8');
  const settingsSource = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
  const tabs = [...settingsSource.matchAll(/data-settings-search-tab="([a-z]+)"/g)].map(match => match[1]);
  assert.equal(tabs.length, 6, 'Each of the six settings tabs must be a single indexed section');
  assert.equal(tabs.filter(tab => tab === 'general').length, 1);
  assert.equal(tabs.filter(tab => tab === 'indexer').length, 1);
  assert.deepEqual(new Set(tabs), new Set(['general', 'appearance', 'system', 'cyberbot', 'backup', 'indexer']));
  const skipStart = settingsSource.indexOf('data-settings-search-skip');
  assert.ok(skipStart > 0, 'The indexer header control must be excluded from search');
  const header = settingsSource.slice(skipStart, settingsSource.indexOf('</header>', skipStart));
  assert.ok(header.includes('data-settings-search-skip'), 'The indexer header control must be excluded from search');
  assert.equal(header.includes('data-settings-search-tab'), false);
  assert.match(source, /if \(settingsSearchQuery\) \{\s*setSettingsSearchQuery\(''\)/);
  assert.ok(source.indexOf('if (isFactoryResetModalOpen)') < source.lastIndexOf('if (settingsSearchQuery)'));
});
