import assert from 'node:assert/strict';
import { test } from 'node:test';
import React, { act, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { ShortcutsModal } from '../src/components/ShortcutsModal';
import { SHORTCUT_SHEET_GROUPS } from '../src/keyboardShortcuts';
import { TextFieldContextMenu } from '../src/components/TextFieldContextMenu';
import { LANGUAGES } from '../shared/i18n/languages';
import { translations, type TranslationKey } from '../src/locales';

function makeTranslator(code: keyof typeof translations) {
  return (key: TranslationKey, variables?: Record<string, string>) => {
    let text: string = translations[code][key] || key;
    if (variables) {
      for (const [name, value] of Object.entries(variables)) {
        text = text.replace(`{${name}}`, value);
      }
    }
    return text;
  };
}

test('ShortcutsModal exposes localized dialog semantics in every shipped language', () => {
  for (const { code } of LANGUAGES) {
    const t = makeTranslator(code);
    const html = renderToStaticMarkup(
      React.createElement(ShortcutsModal, {
        t,
        onClose: () => {},
        activationShortcut: 'Alt+Shift+L',
        cyberBotShortcut: 'Alt+Shift+B',
        floatingCyberBotEnabled: true,
      }),
    );
    assert.ok(html.includes('role="dialog"'), `${code}: role dialog`);
    assert.ok(html.includes('aria-modal="true"'), `${code}: aria-modal`);
    const labelledBy = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    assert.ok(labelledBy, `${code}: dialog must be labelled`);
    assert.ok(html.includes(`<h2 id="${labelledBy}"`), `${code}: heading must exist`);
    assert.ok(html.includes(translations[code].shortcuts_sheet_title), `${code}: localized title`);
    assert.ok(html.includes(translations[code].shortcuts_sheet_subtitle), `${code}: localized subtitle`);
    assert.ok(html.includes(translations[code].shortcuts_sheet_group_basics), `${code}: group label`);
    assert.ok(html.includes(translations[code].shortcuts_sheet_item_open), `${code}: entry label`);
    assert.ok(html.includes(translations[code].shortcuts_sheet_search_placeholder), `${code}: search placeholder`);
    assert.ok(html.includes(translations[code].shortcuts_sheet_search_label), `${code}: search label`);
    assert.ok(html.includes(translations[code].tooltip_close), `${code}: close label`);
    assert.ok(html.includes('>Alt<') && html.includes('>Shift<') && html.includes('>L<'), `${code}: configured launcher shortcut`);
    assert.ok(html.includes('>Ctrl<') && html.includes('>/<'), `${code}: sheet opening shortcut`);
    assert.equal(html.includes('shortcuts_sheet_'), false, `${code}: raw keys must not render`);
  }
});

test('the shortcuts sheet renders every catalog label and the dynamic disabled state', () => {
  for (const { code } of LANGUAGES) {
    for (const group of SHORTCUT_SHEET_GROUPS) {
      assert.ok(translations[code][group.labelKey]?.trim(), `${code}: missing ${group.labelKey}`);
      for (const entry of group.entries) {
        assert.ok(translations[code][entry.labelKey]?.trim(), `${code}: missing ${entry.labelKey}`);
      }
    }
  }
  const html = renderToStaticMarkup(
    React.createElement(ShortcutsModal, {
      t: makeTranslator('en'),
      onClose: () => {},
      activationShortcut: '',
      cyberBotShortcut: 'Alt+Shift+B',
      floatingCyberBotEnabled: false,
    }),
  );
  assert.ok(html.includes(translations.en.shortcuts_sheet_item_toggle_launcher));
  assert.ok(html.includes(translations.en.shortcuts_sheet_item_toggle_floating_cyberbot));
  assert.ok(html.includes(translations.en.shortcut_disabled));
  assert.equal(html.includes('Alt+Shift+B'), false, 'a disabled floating CyberBot must not advertise its chord');
});

function installHappyDom(win: Window): () => void {
  const globals = ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement',
    'Node', 'MutationObserver', 'Event', 'MouseEvent', 'KeyboardEvent', 'requestAnimationFrame',
    'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT'];
  const previous = globals.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    const value = key === 'IS_REACT_ACT_ENVIRONMENT' ? true
      : key === 'requestAnimationFrame' ? win.requestAnimationFrame.bind(win)
      : key === 'cancelAnimationFrame' ? win.cancelAnimationFrame.bind(win)
      : (win as any)[key];
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  Object.defineProperty(win.navigator, 'clipboard', {
    configurable: true,
    value: { readText: async () => '', writeText: async () => {} },
  });
  return () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    }
  };
}

test('ShortcutsModal filters, traps focus, closes by Escape, X, backdrop and restores focus', async () => {
  const win = new Window({ url: 'http://localhost' });
  const restore = installHappyDom(win);
  const doc = win.document as unknown as Document;
  const host = doc.createElement('div');
  doc.body.append(host);
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);
  const t = makeTranslator('en');
  let parentEscapes = 0;
  win.addEventListener('keydown', (event) => {
    if ('key' in event && event.key === 'Escape' && !event.defaultPrevented) parentEscapes += 1;
  });

  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <div>
        <button id="opener" type="button" onClick={() => setOpen(true)}>Open shortcuts</button>
        {open && (
          <ShortcutsModal
            t={t}
            onClose={() => setOpen(false)}
            activationShortcut="Alt+Shift+L"
            cyberBotShortcut="Alt+Shift+B"
            floatingCyberBotEnabled
          />
        )}
        <TextFieldContextMenu t={t} />
      </div>
    );
  }

  const dialog = () => host.querySelector('[role="dialog"]') as HTMLElement | null;
  const opener = () => host.querySelector('#opener') as HTMLButtonElement;
  const searchInput = () => dialog()!.querySelector('input[type="search"]') as HTMLInputElement;
  const keydown = (target: Element, init: { key: string; shiftKey?: boolean }) => {
    const event = new (win as any).KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };
  const type = async (value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')!.set!.call(searchInput(), value);
      searchInput().dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  const openModal = async () => {
    await act(async () => {
      opener().focus();
      opener().click();
    });
  };
  const closeByX = async () => {
    const close = dialog()!.querySelector('button[aria-label="Close"]') as HTMLButtonElement;
    assert.ok(close, 'header close button must have a localized accessible name');
    await act(async () => close.click());
  };

  try {
    await act(async () => root.render(React.createElement(Harness)));
    await openModal();
    assert.ok(dialog(), 'dialog must open');
    assert.equal(doc.activeElement, searchInput(), 'search field receives focus on open');

    // Focus trap wraps Tab and Shift+Tab inside the dialog.
    for (const control of dialog()!.querySelectorAll<HTMLElement>('button, input')) {
      control.getClientRects = () => [{}] as unknown as DOMRectList;
    }
    const controls = [...dialog()!.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')];
    const first = controls[0];
    const last = controls[controls.length - 1];
    last.focus();
    keydown(last, { key: 'Tab' });
    assert.equal(doc.activeElement, first, 'Tab on last control wraps to first');
    keydown(first, { key: 'Tab', shiftKey: true });
    assert.equal(doc.activeElement, last, 'Shift+Tab on first control wraps to last');

    // Filtering and layered Escape (clear query first, then close).
    await type('terminal');
    assert.ok(dialog()!.textContent!.includes(translations.en.shortcuts_sheet_item_terminal_close));
    assert.equal(dialog()!.textContent!.includes(translations.en.shortcuts_sheet_item_new_shortcut), false);
    await type('zzzz-no-match');
    assert.ok(dialog()!.textContent!.includes(translations.en.shortcuts_sheet_no_results));
    searchInput().focus();
    await act(async () => {
      keydown(searchInput(), { key: 'Escape' });
    });
    assert.equal(searchInput().value, '', 'Escape clears the query first');
    assert.ok(dialog(), 'dialog stays open after clearing the query');
    assert.equal(doc.activeElement, searchInput());
    assert.equal(parentEscapes, 0, 'the modal handles Escape before the app');
    await act(async () => {
      keydown(searchInput(), { key: 'Escape' });
    });
    assert.equal(dialog(), null, 'second Escape closes the dialog');
    assert.equal(doc.activeElement, opener(), 'focus returns to the opener');

    // The shared text-field menu opens on the search field and closes without closing the modal.
    await openModal();
    await act(async () => {
      const event = new (win as any).MouseEvent('contextmenu', {
        bubbles: true, cancelable: true, clientX: 12, clientY: 12,
      });
      searchInput().dispatchEvent(event);
      assert.equal(event.defaultPrevented, true, 'native field menu is suppressed');
      await Promise.resolve();
    });
    const menu = doc.querySelector('[data-text-field-context-menu]') as HTMLElement | null;
    assert.ok(menu, 'shared text-field context menu must open on the sheet search field');
    assert.equal(menu!.querySelectorAll('[role="menuitem"]').length, 7);
    await act(async () => {
      keydown(menu!.querySelector('[role="menuitem"]')!, { key: 'Escape' });
    });
    assert.equal(doc.querySelector('[data-text-field-context-menu]'), null, 'Escape closes the field menu');
    assert.ok(dialog(), 'closing the field menu does not close the sheet');

    // X button closes and restores focus.
    await closeByX();
    assert.equal(dialog(), null);
    assert.equal(doc.activeElement, opener());

    // Backdrop click closes and restores focus; clicking the panel does not.
    await openModal();
    await act(async () => {
      dialog()!.dispatchEvent(new (win as any).MouseEvent('click', { bubbles: true }));
    });
    assert.ok(dialog(), 'clicking the panel must not close the dialog');
    const overlay = dialog()!.parentElement!;
    await act(async () => {
      overlay.dispatchEvent(new (win as any).MouseEvent('click', { bubbles: true }));
    });
    assert.equal(dialog(), null, 'backdrop click closes the dialog');
    assert.equal(doc.activeElement, opener());
    assert.equal(parentEscapes, 0, 'the app-level Escape handler never ran');
  } finally {
    await act(async () => root.unmount());
    restore();
    win.close();
  }
});

test('ShortcutsModal restores focus to a persistent opener when the menu item unmounts', async () => {
  const win = new Window({ url: 'http://localhost' });
  const restore = installHappyDom(win);
  const doc = win.document as unknown as Document;
  const host = doc.createElement('div');
  doc.body.append(host);
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);
  const t = makeTranslator('en');

  function MenuHarness() {
    const [open, setOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(true);
    const persistentRef = useRef<HTMLButtonElement>(null);
    return (
      <div>
        <button id="persistent" type="button" ref={persistentRef}>More options</button>
        {menuOpen && (
          <button
            id="menu-item"
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setOpen(true);
            }}
          >
            Keyboard shortcuts
          </button>
        )}
        {open && (
          <ShortcutsModal
            t={t}
            onClose={() => setOpen(false)}
            activationShortcut="Alt+Shift+L"
            cyberBotShortcut="Alt+Shift+B"
            floatingCyberBotEnabled
            restoreFocusRef={persistentRef}
          />
        )}
      </div>
    );
  }

  try {
    await act(async () => root.render(React.createElement(MenuHarness)));
    const menuItem = host.querySelector('#menu-item') as HTMLButtonElement;
    await act(async () => {
      menuItem.focus();
      menuItem.click();
    });
    assert.equal(host.querySelector('#menu-item'), null, 'the clicked menu item unmounts');
    const dialog = host.querySelector('[role="dialog"]') as HTMLElement;
    assert.ok(dialog, 'dialog opens after the menu item unmounts');
    const search = dialog.querySelector('input[type="search"]') as HTMLInputElement;
    assert.equal(doc.activeElement, search, 'focus lands in the sheet search field');
    await act(async () => {
      search.dispatchEvent(new (win as any).KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    assert.equal(host.querySelector('[role="dialog"]'), null);
    assert.equal(doc.activeElement, host.querySelector('#persistent'), 'focus returns to the persistent More options button');
  } finally {
    await act(async () => root.unmount());
    restore();
    win.close();
  }
});
