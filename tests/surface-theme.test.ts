import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_SURFACE_THEME,
  SURFACE_THEMES,
  isSurfaceTheme,
  normalizeSurfaceTheme,
} from '../shared/surface';
import { createConfigPersistence } from '../electron/config-persistence';

test('normalizeSurfaceTheme keeps the three shipped values and falls back to default', () => {
  assert.deepEqual([...SURFACE_THEMES], ['default', 'gray', 'light']);
  assert.equal(DEFAULT_SURFACE_THEME, 'default');
  for (const value of SURFACE_THEMES) {
    assert.equal(normalizeSurfaceTheme(value), value);
    assert.equal(isSurfaceTheme(value), true);
  }
  for (const bogus of [undefined, null, '', 'LIGHT', 'Gray', 'sepia', ' gray ', 0, 1, true, {}, []]) {
    assert.equal(normalizeSurfaceTheme(bogus), 'default', `expected default for ${JSON.stringify(bogus)}`);
    assert.equal(isSurfaceTheme(bogus), false);
  }
});

test('surfaceTheme survives the config-file merge/restore round trip and normalizes on read', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'launcher-surface-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'config.json');
  fs.writeFileSync(file, JSON.stringify({ apps: [], language: 'en' }));
  const store = createConfigPersistence(file);

  await store.save({ surfaceTheme: 'light' });
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(saved.surfaceTheme, 'light');
  assert.equal(saved.language, 'en', 'partial saves keep omitted fields');
  assert.equal(normalizeSurfaceTheme(saved.surfaceTheme), 'light');

  await store.save({ surfaceTheme: 'bogus' });
  const reopened = await createConfigPersistence(file).read();
  assert.equal(reopened?.surfaceTheme, 'bogus', 'the store persists what the renderer sent');
  assert.equal(normalizeSurfaceTheme(reopened?.surfaceTheme), 'default', 'readers normalize before use');
});

test('Appearance tab places the Surface Theme preview cards at the top with intact group semantics', () => {
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const tabStart = appSource.indexOf('data-settings-search-tab="appearance"');
  assert.ok(tabStart > 0, 'Appearance settings tab section must exist');
  const appearanceSection = appSource.slice(tabStart, appSource.indexOf('</section>', tabStart));

  const themeHeadingIdx = appearanceSection.indexOf('id="settings-surface-theme"');
  const scaleIdx = appearanceSection.indexOf("t('general_scale')");
  const bgTypeIdx = appearanceSection.indexOf('id="settings-background-type"');
  assert.ok(themeHeadingIdx > 0 && scaleIdx > themeHeadingIdx && bgTypeIdx > scaleIdx,
    'Surface Theme selector must appear at the very top of the Appearance tab before Scale and Background Type');

  assert.match(appearanceSection, /role="group"\s+aria-labelledby="settings-surface-theme"\s+className="surface-theme-grid"/);
  assert.match(appearanceSection, /className="surface-theme-card"/);
  assert.match(appearanceSection, /className=\{\`surface-theme-preview surface-theme-preview--\$\{option\.id\}\`\}/);

  const indexCss = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  for (const variant of ['default', 'gray', 'light']) {
    assert.ok(indexCss.includes(`.surface-theme-preview--${variant}`), `Missing preview style for ${variant}`);
  }
  assert.ok(indexCss.includes('[data-surface="gray"] .surface-theme-card'));
  assert.ok(indexCss.includes('[data-surface="light"] .surface-theme-card'));
});
