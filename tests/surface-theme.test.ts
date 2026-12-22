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
import {
  ACCENT_TINT_IDS,
  BRAND_ICON_PALETTES,
  DEFAULT_ACCENT_TINT,
  ACCENT_TINTS,
  accentTintVars,
  applyAccentTint,
  brandPaletteForSurface,
  isAccentTint,
  normalizeAccentTint,
} from '../shared/tints';
import { createConfigPersistence } from '../electron/config-persistence';

function relativeLuminance(hex: string): number {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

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

test('accent tints keep cyan first, include silver, fall back to cyan, and write all CSS tokens', () => {
  assert.equal(ACCENT_TINT_IDS[0], 'cyan', 'Cyan must remain first in the tint list');
  assert.equal(DEFAULT_ACCENT_TINT, 'cyan');
  assert.ok(ACCENT_TINT_IDS.includes('coral'), 'Coral must be included');
  assert.ok(ACCENT_TINT_IDS.includes('silver'), 'Silver must be included for pure monochrome Gray');
  assert.equal(ACCENT_TINT_IDS.length, 10, 'The suite standard is ten tints');
  assert.equal(ACCENT_TINTS.length, ACCENT_TINT_IDS.length);

  for (const id of ACCENT_TINT_IDS) {
    assert.equal(isAccentTint(id), true);
    assert.equal(normalizeAccentTint(id), id);
  }
  for (const bogus of [undefined, null, '', 'teal', 'CYAN', 'magenta', 'purple', 0, true, {}, []]) {
    assert.equal(isAccentTint(bogus), false);
    assert.equal(normalizeAccentTint(bogus), 'cyan');
  }

  const assigned = new Map<string, string>();
  const mockRoot = {
    dataset: {} as Record<string, string | undefined>,
    style: {
      setProperty(name: string, value: string) {
        assigned.set(name, value);
      },
    },
  };
  const applied = applyAccentTint(mockRoot, 'violet', 'gray');
  assert.equal(applied, 'violet');
  assert.equal(mockRoot.dataset.tint, 'violet');

  const expectedVars = accentTintVars('violet', 'gray');
  for (const [key, val] of Object.entries(expectedVars)) {
    assert.equal(assigned.get(key), val, `Expected ${key} to match accentTintVars`);
  }
  for (const requiredKey of [
    '--color-accent',
    '--color-accent-strong',
    '--color-accent-rgb',
    '--color-accent-on',
    '--color-cyan-50',
    '--color-cyan-400',
    '--color-cyan-950',
  ]) {
    assert.ok(assigned.has(requiredKey), `Missing CSS variable ${requiredKey}`);
  }
});

test('every accent tint satisfies WCAG 2.1 AA >= 4.5:1 across Default, Gray, and Light panels and onAccent ink', () => {
  const panelBackgrounds: Record<'default' | 'gray' | 'light', readonly string[]> = {
    default: ['#0d131f', '#151e2e'],
    gray: ['#18181b', '#27272a'],
    light: ['#ffffff', '#eef1f6'],
  };

  for (const tint of ACCENT_TINTS) {
    for (const surface of SURFACE_THEMES) {
      const face = tint[surface];
      for (const bg of panelBackgrounds[surface]) {
        const accentContrast = contrastRatio(face.accent, bg);
        const strongContrast = contrastRatio(face.accentStrong, bg);
        assert.ok(
          accentContrast >= 4.5,
          `${tint.id}/${surface} accent ${face.accent} vs ${bg} = ${accentContrast.toFixed(2)} (< 4.5)`
        );
        assert.ok(
          strongContrast >= 4.5,
          `${tint.id}/${surface} accentStrong ${face.accentStrong} vs ${bg} = ${strongContrast.toFixed(2)} (< 4.5)`
        );
      }
      const onContrast = contrastRatio(face.onAccent, face.accent);
      assert.ok(
        onContrast >= 4.5,
        `${tint.id}/${surface} onAccent ${face.onAccent} on ${face.accent} = ${onContrast.toFixed(2)} (< 4.5)`
      );
    }
  }
});

test('every pair of accent tints is visibly apart on each face', () => {
  // Two swatches that differ only in name are a trap: the colour is the whole
  // control. The floor is the one SUITE-TINTS.md sets (CIE Lab distance 20).
  const lab = (hex: string) => {
    const channels = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)).map(c => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    const [r, g, b] = channels;
    const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  };
  const deltaE = (a: string, b: string) => {
    const [l1, a1, b1] = lab(a);
    const [l2, a2, b2] = lab(b);
    return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
  };

  for (const surface of SURFACE_THEMES) {
    for (let i = 0; i < ACCENT_TINTS.length; i++) {
      for (let j = i + 1; j < ACCENT_TINTS.length; j++) {
        const a = ACCENT_TINTS[i][surface].accent;
        const b = ACCENT_TINTS[j][surface].accent;
        const distance = deltaE(a, b);
        assert.ok(
          distance >= 20,
          `${ACCENT_TINTS[i].id}/${ACCENT_TINTS[j].id} on ${surface} are only ${distance.toFixed(1)} apart`
        );
      }
    }
  }
});

test('accentTint survives the config-file persistence round trip and normalizes bogus values', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'launcher-tint-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'config.json');
  fs.writeFileSync(file, JSON.stringify({ apps: [], surfaceTheme: 'gray' }));
  const store = createConfigPersistence(file);

  await store.save({ accentTint: 'violet' });
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(saved.accentTint, 'violet');
  assert.equal(saved.surfaceTheme, 'gray');
  assert.equal(normalizeAccentTint(saved.accentTint), 'violet');

  await store.save({ accentTint: 'neon-pink' });
  const reopened = await createConfigPersistence(file).read();
  assert.equal(reopened?.accentTint, 'neon-pink');
  assert.equal(normalizeAccentTint(reopened?.accentTint), 'cyan');
});

test('Appearance tab places Accent Tint right after Surface Theme, keeps it enabled on Gray, and Gray CSS does not hardcode zinc cyan tokens', () => {
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const tabStart = appSource.indexOf('data-settings-search-tab="appearance"');
  assert.ok(tabStart > 0);
  const appearanceSection = appSource.slice(tabStart, appSource.indexOf('</section>', tabStart));

  const themeIdx = appearanceSection.indexOf('id="settings-surface-theme"');
  const tintIdx = appearanceSection.indexOf('id="settings-accent-tint"');
  const scaleIdx = appearanceSection.indexOf("t('general_scale')");
  assert.ok(
    themeIdx > 0 && tintIdx > themeIdx && scaleIdx > tintIdx,
    'Accent Tint must sit right after Surface Theme and before Scale in Appearance'
  );

  const tintBlock = appearanceSection.slice(tintIdx, scaleIdx);
  assert.match(tintBlock, /role="radiogroup"\s+aria-labelledby="settings-accent-tint"/);
  assert.match(tintBlock, /ACCENT_TINT_IDS\.map/);
  assert.doesNotMatch(tintBlock, /disabled\s*=|surfaceTheme\s*===\s*'gray'/, 'Accent Tint must never disable on Gray');

  const indexCss = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const grayStart = indexCss.indexOf('[data-surface="gray"] {');
  const grayEnd = indexCss.indexOf('}', grayStart);
  assert.ok(grayStart > 0 && grayEnd > grayStart);
  const grayVarsBlock = indexCss.slice(grayStart, grayEnd);
  assert.ok(!grayVarsBlock.includes('--color-cyan-400'), 'Gray surface rule must not hardcode --color-cyan-400');
  assert.ok(!grayVarsBlock.includes('--color-cyan-500'), 'Gray surface rule must not hardcode --color-cyan-500');
});

test('CyberLauncher uses suite adaptive branding across in-app surfaces while keeping TrayPinAnimation cyan', () => {
  const hexColor = /^#[0-9a-f]{6}$/;
  for (const surface of SURFACE_THEMES) {
    for (const tintId of ACCENT_TINT_IDS) {
      const palette = brandPaletteForSurface(tintId, surface);
      assert.deepEqual(palette, BRAND_ICON_PALETTES[surface][tintId]);
      const vars = accentTintVars(tintId, surface);
      for (const key of ['--brand-base', '--brand-mid', '--brand-bright', '--brand-tab', '--brand-line']) {
        assert.match(vars[key], hexColor, `${surface}/${tintId} ${key} must be #rrggbb`);
      }
      assert.equal(
        vars['--brand-wordmark-suffix'],
        `color-mix(in srgb, ${palette.bright} 55%, var(--brand-wordmark-base, #ffffff))`
      );
    }
  }
  assert.deepEqual(brandPaletteForSurface('silver', 'gray'), {
    base: '#1c1c1c',
    mid: '#8e8e8e',
    bright: '#c2c2c2',
    tab: '#d6d6d6',
    line: '#e2e2e2',
  });

  const brandIcon = fs.readFileSync(new URL('../src/components/BrandIcon.tsx', import.meta.url), 'utf8');
  assert.match(brandIcon, /cyberlauncher-clip-/);
  for (const token of ['--brand-base', '--brand-mid', '--brand-bright', '--brand-tab', '--brand-line']) {
    assert.ok(brandIcon.includes(token), `BrandIcon.tsx missing ${token}`);
  }

  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const aboutSource = fs.readFileSync(new URL('../src/AboutModal.tsx', import.meta.url), 'utf8');
  const trayMenuJs = fs.readFileSync(new URL('../public/tray/tray-menu.js', import.meta.url), 'utf8');
  const trayPinHtml = fs.readFileSync(new URL('../public/tray/tray-pin-tip.html', import.meta.url), 'utf8');

  assert.ok(appSource.includes('<BrandIcon') && appSource.includes('<BrandWordmark'));
  assert.ok(!appSource.includes('src="icon.png"'));
  assert.ok(aboutSource.includes('<BrandIcon') && aboutSource.includes('<BrandWordmark'));
  assert.ok(trayMenuJs.includes('cyberlauncher-tray-clip') && trayMenuJs.includes('brand-wordmark__suffix'));
  assert.ok(trayPinHtml.includes('id="headIcon" class="head-icon"') && trayPinHtml.includes('cyberlauncher-pin-clip'));
  assert.ok(trayPinHtml.includes('src="../icon.png" alt="" draggable="false" class="tray-pin-anim-app-img"'));
});
