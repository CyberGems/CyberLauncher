import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Tooltip from '../src/Tooltip';
import { LANGUAGES } from '../shared/i18n/languages';

const cornerKeys = [
  'hotspot_corner_top_left',
  'hotspot_corner_top_right',
  'hotspot_corner_bottom_left',
  'hotspot_corner_bottom_right',
] as const;

test('icon-only buttons inherit a catalog-backed name from their tooltip without shortcut chips', () => {
  const label = React.createElement(
    React.Fragment,
    null,
    React.createElement('span', null, 'Close panel'),
    React.createElement('kbd', { className: 'tooltip-shortcut' }, 'Esc'),
  );
  const markup = renderToStaticMarkup(
    React.createElement(
      Tooltip,
      { label },
      React.createElement('button', { type: 'button' }, React.createElement('svg')),
    ),
  );

  assert.match(markup, /aria-label="Close panel"/);
  assert.doesNotMatch(markup, /aria-label="Close panel Esc"/);
});

test('icon-only role=button controls inherit the tooltip name', () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      Tooltip,
      { label: 'Calculator Utilities' },
      React.createElement('div', { role: 'button', tabIndex: 0 }, React.createElement('svg')),
    ),
  );

  assert.match(markup, /role="button"/);
  assert.match(markup, /aria-label="Calculator Utilities"/);
});

test('tooltip does not overwrite an explicit accessible name or name a labelled button', () => {
  const existing = renderToStaticMarkup(
    React.createElement(
      Tooltip,
      { label: 'Close' },
      React.createElement('button', { type: 'button', 'aria-label': 'Dismiss' }, React.createElement('svg')),
    ),
  );
  assert.match(existing, /aria-label="Dismiss"/);
  assert.doesNotMatch(existing, /aria-label="Close"/);

  const visible = renderToStaticMarkup(
    React.createElement(
      Tooltip,
      { label: 'Open settings' },
      React.createElement('button', { type: 'button' }, 'Settings'),
    ),
  );
  assert.doesNotMatch(visible, /aria-label=/);
});

test('hotspot corner names exist in every locale and are used by the settings control', () => {
  for (const lang of LANGUAGES) {
    const catalog = JSON.parse(readFileSync(`shared/i18n/locales/${lang.code}.json`, 'utf8'));
    for (const key of cornerKeys) {
      assert.equal(typeof catalog[key], 'string', `${lang.code} missing ${key}`);
      assert.ok(catalog[key].trim().length > 0, `${lang.code} has an empty ${key}`);
    }
  }

  const settingsSource = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
  for (const key of cornerKeys) {
    assert.ok(settingsSource.includes(`'${key}'`), `${key} is not used by the settings control`);
  }
});
