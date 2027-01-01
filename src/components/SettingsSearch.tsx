import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import type { TranslationKey } from '../locales';
import { clearSettingsSearch, nextSettingsSearchMatch, searchSettingsCards, settingsSearchWords,
  type SettingsSearchHit, type SettingsSearchTab } from '../settingsSearch';

interface Props<Tab extends string> {
  query: string;
  onQueryChange: (query: string) => void;
  tabs: readonly (SettingsSearchTab & { id: Tab })[];
  activeTab: Tab;
  onSelectTab: (tab: Tab) => void;
  onMatches: (counts: Record<string, number>) => void;
  contentRef: React.RefObject<HTMLDivElement>;
  inputRef: React.RefObject<HTMLInputElement>;
  captureFindShortcut?: boolean;
  t: (key: TranslationKey, params?: Record<string, string>) => string;
}

function paintMatches(root: HTMLElement, hits: SettingsSearchHit[], current: number) {
  const view = root.ownerDocument.defaultView as Window & {
    Highlight?: new (...ranges: Range[]) => unknown;
    CSS?: { highlights?: { set(key: string, value: unknown): void; delete(key: string): void } };
  };
  const registry = view?.CSS?.highlights;
  registry?.delete('cyberlauncher-settings-matches');
  registry?.delete('cyberlauncher-settings-current');
  if (!registry || !view.Highlight || !hits.length) return;
  registry.set('cyberlauncher-settings-matches', new view.Highlight(...hits.flatMap(hit => hit.range ? [hit.range] : [])));
  const range = hits[current]?.range;
  if (range) registry.set('cyberlauncher-settings-current', new view.Highlight(range));
}

export function SettingsSearch<Tab extends string>({ query, onQueryChange, tabs, activeTab, onSelectTab,
  onMatches, contentRef, inputRef, t, captureFindShortcut = true }: Props<Tab>) {
  const hits = useRef<SettingsSearchHit[]>([]);
  const current = useRef(0);
  const [position, setPosition] = useState(0);
  const [count, setCount] = useState(0);
  const [tabCounts, setTabCounts] = useState<Record<string, number>>({});
  const searching = settingsSearchWords(query).length > 0;

  const showMatch = useCallback((index: number) => {
    current.current = index;
    setPosition(hits.current.length ? index + 1 : 0);
    const root = contentRef.current;
    if (!root) return;
    paintMatches(root, hits.current, index);
    hits.current[index]?.element.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [contentRef]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    if (!searching) {
      hits.current = [];
      setCount(0);
      setTabCounts(previous => Object.keys(previous).length === 0 ? previous : {});
      onMatches({});
      clearSettingsSearch(root);
      paintMatches(root, [], 0);
      return;
    }
    let frame = 0;
    const rebuild = (keepPosition = false) => {
      const result = searchSettingsCards(root, tabs, query);
      hits.current = result.hits.filter(hit => hit.tab === activeTab);
      setCount(hits.current.length);
      setTabCounts(result.counts);
      onMatches(result.counts);
      showMatch(keepPosition ? Math.min(current.current, Math.max(0, hits.current.length - 1)) : 0);
    };
    rebuild();
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => rebuild(true));
    });
    observer.observe(root, { subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['aria-label', 'placeholder'] });
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame);
      clearSettingsSearch(root); paintMatches(root, [], 0);
    };
  }, [query, tabs, activeTab, onMatches, contentRef, searching, showMatch]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, [inputRef]);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const panel = inputRef.current?.closest('.settings-panel');
      if (!captureFindShortcut || event.defaultPrevented || !panel?.contains(event.target as Node)) return;
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault(); event.stopPropagation();
        inputRef.current?.focus(); inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', focusSearch, true);
    return () => window.removeEventListener('keydown', focusSearch, true);
  }, [inputRef, captureFindShortcut]);

  const move = (direction: 1 | -1) => showMatch(nextSettingsSearchMatch(current.current, count, direction));
  const otherTabs = tabs.filter(tab => tab.id !== activeTab && tabCounts[tab.id] > 0);
  const clear = () => { onQueryChange(''); inputRef.current?.focus(); };
  return <div className="px-2 pb-3 mb-2 border-b border-white/5 shrink-0 space-y-2 max-h-[50%] overflow-y-auto custom-scrollbar">
    <div className="flex flex-wrap items-center gap-2 min-w-0">
      <div className="cl-search-field flex items-center gap-1.5 w-full min-w-0 rounded-xl px-2">
        <Search className="cl-search-icon w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <input ref={inputRef} type="search" value={query} onChange={event => onQueryChange(event.target.value)}
          aria-label={t('settings_search_placeholder')} placeholder={t('settings_search_placeholder')}
          autoComplete="off" spellCheck={false} className="settings-search-input flex-1 w-0 min-w-0 py-2.5 text-xs"
          onKeyDown={event => {
            if (event.defaultPrevented) return;
            if (event.key === 'Enter') {
              event.preventDefault(); event.stopPropagation();
              if (!count && otherTabs.length) onSelectTab(otherTabs[0].id);
              else move(event.shiftKey ? -1 : 1);
            }
            else if (event.key === 'Escape' && query) { event.preventDefault(); event.stopPropagation(); clear(); }
            else if (event.key === 'ArrowDown' && otherTabs.length && !count) {
              event.preventDefault(); onSelectTab(otherTabs[0].id);
            }
          }} />
        {query ? <button type="button" aria-label={t('settings_search_clear')} onMouseDown={event => event.preventDefault()} onClick={clear}
          className="p-1 shrink-0 text-slate-400 hover:text-white rounded-lg cursor-pointer"><X className="w-3 h-3" aria-hidden="true" /></button>
          : null}
        <span className="cl-search-underline" aria-hidden="true" />
      </div>
      {searching && <>
        <span role="status" aria-live="polite" className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
          {t('settings_search_position', { current: String(position), count: String(count) })}
        </span>
        {([-1, 1] as const).map(direction => {
          const Icon = direction === -1 ? ChevronUp : ChevronDown;
          return <button key={direction} type="button" disabled={!count} onClick={() => move(direction)}
            aria-label={t(direction === -1 ? 'settings_search_previous' : 'settings_search_next')}
            className="p-1.5 rounded-lg text-cyan-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-default cursor-pointer">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </button>;
        })}
      </>}
    </div>
    {searching && otherTabs.length > 0 && <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="text-slate-500">{t('settings_search_other_tabs')}</span>
      {otherTabs.map(tab => <button key={tab.id} type="button" onClick={() => onSelectTab(tab.id)}
        aria-label={t('settings_search_tab_results', { tab: tab.label, count: String(tabCounts[tab.id]) })}
        className="px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 hover:bg-cyan-500/20 cursor-pointer">
        {tab.label} ({tabCounts[tab.id]})
      </button>)}
    </div>}
    {searching && !count && <p role="status" className="text-xs text-slate-400">
      {t(otherTabs.length ? 'settings_search_empty_tab' : 'settings_search_empty')}
    </p>}
  </div>;
}
