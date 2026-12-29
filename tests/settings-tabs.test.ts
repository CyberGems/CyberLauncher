import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getVisibleSettingsTabs, nextSettingsTab, SETTINGS_TABS, SETTINGS_TAB_IDS } from '../src/settingsTabs';
import { translations } from '../shared/i18n/catalogs';

const TABS = ['general', 'appearance', 'system', 'indexer'] as const;

test('getVisibleSettingsTabs keeps every tab while idle and keeps active or matching tabs while searching', () => {
  assert.deepEqual(getVisibleSettingsTabs(TABS, 'general', false, {}), ['general', 'appearance', 'system', 'indexer']);
  assert.deepEqual(getVisibleSettingsTabs(TABS, 'general', false, { system: 0 }), ['general', 'appearance', 'system', 'indexer']);
  assert.deepEqual(
    getVisibleSettingsTabs(TABS, 'appearance', true, { general: 2, system: 0, indexer: 1 }),
    ['general', 'appearance', 'indexer'],
    'the active tab stays reachable even without matches, and zero-match tabs are hidden',
  );
  assert.deepEqual(getVisibleSettingsTabs(TABS, 'system', true, {}), ['system']);
});

test('nextSettingsTab wraps arrow keys, supports Home/End, and ignores other keys or empty lists', () => {
  assert.equal(nextSettingsTab(TABS, 'general', 'ArrowRight'), 'appearance');
  assert.equal(nextSettingsTab(TABS, 'indexer', 'ArrowRight'), 'general');
  assert.equal(nextSettingsTab(TABS, 'general', 'ArrowLeft'), 'indexer');
  assert.equal(nextSettingsTab(TABS, 'appearance', 'ArrowDown'), 'system');
  assert.equal(nextSettingsTab(TABS, 'appearance', 'ArrowUp'), 'general');
  assert.equal(nextSettingsTab(TABS, 'system', 'Home'), 'general');
  assert.equal(nextSettingsTab(TABS, 'general', 'End'), 'indexer');
  assert.equal(nextSettingsTab(TABS, 'appearance', 'Enter'), null);
  assert.equal(nextSettingsTab(TABS, 'appearance', 'Tab'), null);
  assert.equal(nextSettingsTab(TABS, 'appearance', 'Escape'), null);
  assert.equal(nextSettingsTab([], 'general', 'ArrowRight'), null);
  assert.equal(nextSettingsTab(TABS, 'missing' as (typeof TABS)[number], 'ArrowRight'), 'general');
  assert.equal(nextSettingsTab(TABS, 'missing' as (typeof TABS)[number], 'ArrowLeft'), 'indexer');
});

test('the tab table is shared, complete and uses catalog-backed typed keys', () => {
  assert.deepEqual(SETTINGS_TAB_IDS, ['general', 'appearance', 'system', 'cyberbot', 'backup', 'indexer']);
  for (const id of SETTINGS_TAB_IDS) {
    const tab = SETTINGS_TABS[id];
    for (const code of Object.keys(translations) as Array<keyof typeof translations>) {
      assert.ok(translations[code][tab.labelKey]?.trim(), `${code}.${tab.labelKey}`);
      assert.ok(translations[code][tab.descriptionKey]?.trim(), `${code}.${tab.descriptionKey}`);
    }
  }
});

test('nextSettingsTab steps only across the visible tabs during a search', () => {
  const visible = getVisibleSettingsTabs(TABS, 'general', true, { system: 1 });
  assert.deepEqual(visible, ['general', 'system']);
  assert.equal(nextSettingsTab(visible, 'general', 'ArrowRight'), 'system');
  assert.equal(nextSettingsTab(visible, 'system', 'ArrowRight'), 'general');
  assert.equal(nextSettingsTab(visible, 'system', 'ArrowLeft'), 'general');
});
