import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ToggleSwitch } from '../src/components/ToggleSwitch';
import { translations } from '../src/locales';

test('ToggleSwitch renders CyberGems suite-standard geometry and states', () => {
  const offMarkup = renderToStaticMarkup(
    React.createElement(ToggleSwitch, {
      checked: false,
      onChange: () => {},
      ariaLabel: 'Test toggle off',
    })
  );

  assert.ok(offMarkup.includes('cl-toggle-switch'));
  assert.ok(offMarkup.includes('role="switch"'));
  assert.ok(offMarkup.includes('aria-checked="false"'));
  assert.ok(offMarkup.includes('w-11 h-6'));
  assert.ok(offMarkup.includes('bg-[var(--cl-switch-off)]'));
  assert.ok(offMarkup.includes('bg-[var(--cl-switch-thumb)]'));
  assert.ok(offMarkup.includes('translate-x-0'));

  const onMarkup = renderToStaticMarkup(
    React.createElement(ToggleSwitch, {
      checked: true,
      onChange: () => {},
      ariaLabel: 'Test toggle on',
    })
  );

  assert.ok(onMarkup.includes('aria-checked="true"'));
  assert.ok(onMarkup.includes('bg-accent-strong'));
  assert.ok(onMarkup.includes('shadow-[0_0_12px_var(--cl-accent-glow)]'));
  assert.ok(onMarkup.includes('translate-x-[20px] bg-[var(--cl-switch-thumb-on)]'));
  assert.ok(onMarkup.includes('cl-toggle-switch-thumb'));
  assert.equal(onMarkup.includes('bg-white'), false, 'checked thumb must not use the remapped white utility');
  assert.ok(onMarkup.includes('M3.2 8.35 6.45 11.45 12.8 4.7'));
});

test('Light switch tokens keep white thumbs, readable off tracks and no glow', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const lightStart = css.indexOf('[data-surface="light"] {');
  assert.ok(lightStart > 0, 'Light surface token block not found');
  const lightBlock = css.slice(lightStart, css.indexOf('}', lightStart));
  assert.match(lightBlock, /--cl-switch-off:\s*#64748b;/);
  assert.match(lightBlock, /--cl-switch-off-hover:\s*#475569;/);
  assert.match(lightBlock, /--cl-switch-thumb:\s*#ffffff;/);
  assert.match(lightBlock, /--cl-switch-thumb-on:\s*#ffffff;/);
  assert.match(lightBlock, /--cl-switch-check:\s*#0e7490;/);
  assert.match(css, /\[data-surface="light"\] \.cl-toggle-switch\[aria-checked="true"\]\s*\{[^}]*--tw-shadow:\s*0 0 #0000;/);
  assert.match(css, /\[data-surface="light"\] \.cl-toggle-switch-thumb\s*\{[^}]*box-shadow:\s*0 1px 2px rgb\(31 41 51 \/ 0\.22\);/);
});

test('Settings and onboarding share ToggleSwitch, and update notifications are configured in Settings', () => {
  const appSource = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
  const aboutSource = readFileSync('src/AboutModal.tsx', 'utf8');
  const onboardingSource = readFileSync('src/components/OnboardingModal.tsx', 'utf8');

  for (const [name, source] of [
    ['src/components/AppSettingsPanel.tsx', appSource],
    ['src/components/OnboardingModal.tsx', onboardingSource],
  ] as const) {
    assert.ok(source.includes('<ToggleSwitch'), `${name} should use ToggleSwitch`);
    assert.equal(
      /relative w-11 h-6 rounded-full/.test(source),
      false,
      `${name} must not define ad-hoc toggle button markup`
    );
  }
  assert.match(appSource, /<ToggleSwitch\s+checked=\{autoUpdate\}/);
  assert.doesNotMatch(aboutSource, /<ToggleSwitch|role=["']switch["']|onAutoUpdateChange/);
});

test('CyberBot Assistant wording is consistent in English and Spanish settings copy', () => {
  assert.ok(translations.es.tab_cyberbot.toLowerCase().includes('asistente'));
  assert.ok(translations.en.tab_cyberbot.toLowerCase().includes('assistant'));
  assert.ok(translations.es.cyberbot_settings_title.includes('Asistente CyberBot'));
  assert.ok(translations.en.cyberbot_settings_title.includes('CyberBot Assistant'));
  assert.ok(translations.es.cyberbot_disabled_confirmation.includes('Asistente CyberBot'));
  assert.ok(translations.en.cyberbot_disabled_confirmation.includes('CyberBot Assistant'));
});

