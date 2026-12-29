import React, { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { motion } from 'motion/react';
import { Keyboard, Search, X } from 'lucide-react';
import { EscKeyBadge, KeyBadge } from '../KeyBadge';
import { useDialogFocusTrap } from './useDialogFocusTrap';
import { SHORTCUT_SHEET_GROUPS } from '../keyboardShortcuts';
import type { TranslationKey } from '../locales';

export interface ShortcutsModalProps {
  t: (key: TranslationKey, variables?: Record<string, string>) => string;
  onClose: () => void;
  activationShortcut: string;
  cyberBotShortcut: string;
  floatingCyberBotEnabled: boolean;
  /** Persistent focus target used when the opener (for example a menu item) unmounts. */
  restoreFocusRef?: RefObject<HTMLElement | null>;
}

interface SheetEntry {
  id: string;
  label: string;
  chords: string[];
  empty: string;
}

interface SheetGroup {
  id: string;
  label: string;
  entries: SheetEntry[];
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function chordParts(chord: string): string[] {
  const parts: string[] = [];
  let rest = chord;
  for (const modifier of ['Ctrl', 'Alt', 'Shift', 'Win']) {
    if (rest.length > modifier.length + 1 && rest.startsWith(`${modifier}+`)) {
      parts.push(modifier);
      rest = rest.slice(modifier.length + 1);
    }
  }
  if (rest) parts.push(rest);
  return parts;
}

function KeyChips({ chord }: { chord: string }): React.JSX.Element {
  const parts = chordParts(chord);
  return (
    <span className="inline-flex items-center gap-1">
      {parts.map((part, index) => (
        <span key={`${part}-${index}`} className="inline-flex items-center gap-1">
          {index > 0 && (
            <span className="text-[11px] text-slate-400" aria-hidden="true">
              +
            </span>
          )}
          <KeyBadge className="text-slate-200">{part}</KeyBadge>
        </span>
      ))}
    </span>
  );
}

export function ShortcutsModal({
  t,
  onClose,
  activationShortcut,
  cyberBotShortcut,
  floatingCyberBotEnabled,
  restoreFocusRef,
}: ShortcutsModalProps): React.JSX.Element {
  const [query, setQuery] = useState('');
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const clearQuery = useCallback(() => {
    setQuery('');
    searchRef.current?.focus();
  }, []);

  const handleEscape = useCallback(() => {
    if (query) {
      clearQuery();
    } else {
      onClose();
    }
  }, [query, clearQuery, onClose]);

  useDialogFocusTrap(panelRef, true, handleEscape, restoreFocusRef);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const needle = normalize(query.trim());

  const matches = (label: string, chords: string[], empty: string): boolean =>
    !needle
    || normalize(label).includes(needle)
    || normalize(empty).includes(needle)
    || chords.some((chord) => normalize(chord).includes(needle));

  const staticGroups: SheetGroup[] = SHORTCUT_SHEET_GROUPS.map((group) => {
    const label = t(group.labelKey);
    const groupMatches = Boolean(needle) && normalize(label).includes(needle);
    const entries = group.entries
      .map((entry) => ({
        id: entry.id,
        label: t(entry.labelKey),
        chords: entry.chords,
        empty: '',
      }))
      .filter((entry) => groupMatches || matches(entry.label, entry.chords, entry.empty));
    return { id: group.id, label, entries };
  });

  const activation = activationShortcut.trim();
  const cyberBot = cyberBotShortcut.trim();
  const globalEntries: SheetEntry[] = [
    {
      id: 'global-launcher',
      label: t('shortcuts_sheet_item_toggle_launcher'),
      chords: activation ? [activation] : [],
      empty: t('shortcut_disabled'),
    },
    {
      id: 'global-cyberbot',
      label: t('shortcuts_sheet_item_toggle_floating_cyberbot'),
      chords: floatingCyberBotEnabled && cyberBot ? [cyberBot] : [],
      empty: t('shortcut_disabled'),
    },
  ].filter((entry) => matches(entry.label, entry.chords, entry.empty));

  const groups: SheetGroup[] = [
    ...staticGroups,
    { id: 'global', label: t('shortcuts_sheet_group_global'), entries: globalEntries },
  ].filter((group) => group.entries.length > 0);

  const title = t('shortcuts_sheet_title');
  const closeLabel = t('tooltip_close');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      data-no-hide
      className="fixed inset-0 z-[190] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={(event) => {
        event.stopPropagation();
        onClose();
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ scale: 0.96, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 12 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        onClick={(event) => event.stopPropagation()}
        data-no-hide
        data-cyberbot-obstacle="center"
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-3/95 shadow-[0_18px_40px_rgba(0,0,0,0.78),0_0_12px_rgba(34,211,238,0.06)] backdrop-blur-2xl outline-none"
      >
        <div className="flex shrink-0 items-start gap-3 border-b border-white/10 px-5 py-4">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-400"
            aria-hidden="true"
          >
            <Keyboard className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-base font-semibold text-white">
              {title}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              {t('shortcuts_sheet_subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="shrink-0 border-b border-white/10 px-5 py-3">
          <div className="cl-search-field flex items-center gap-2 rounded-xl px-3 py-2">
            <Search className="cl-search-icon h-4 w-4 shrink-0" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('shortcuts_sheet_search_placeholder')}
              aria-label={t('shortcuts_sheet_search_label')}
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 text-sm"
            />
            {query && (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={clearQuery}
                aria-label={t('clear_search')}
                className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="cl-search-underline" aria-hidden="true" />
          </div>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {groups.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400" role="status">
              {t('shortcuts_sheet_no_results')}
            </p>
          ) : (
            groups.map((group) => (
              <section key={group.id} className="space-y-2" aria-labelledby={`${titleId}-${group.id}`}>
                <h3
                  id={`${titleId}-${group.id}`}
                  className="text-[11px] font-cyber font-bold uppercase tracking-wider text-cyan-400"
                >
                  {group.label}
                </h3>
                <dl className="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 divide-y divide-white/5">
                  {group.entries.map((entry) => (
                    <div key={entry.id} className="flex items-start justify-between gap-4 py-2">
                      <dt className="min-w-0 text-xs leading-relaxed text-slate-200">{entry.label}</dt>
                      <dd className="shrink-0 pt-0.5 text-right">
                        {entry.chords.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            {entry.empty || t('shortcut_disabled')}
                          </span>
                        ) : (
                          <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {entry.chords.map((chord, index) => (
                              <span key={`${chord}-${index}`} className="inline-flex items-center gap-1.5">
                                {index > 0 && (
                                  <span className="text-[11px] text-slate-400" aria-hidden="true">
                                    /
                                  </span>
                                )}
                                <KeyChips chord={chord} />
                              </span>
                            ))}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-white/10 bg-black/20 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2 cursor-pointer"
          >
            <span>{closeLabel}</span>
            <EscKeyBadge label={t('key_escape')} />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default ShortcutsModal;
