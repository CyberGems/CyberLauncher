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
  tintScaleForSurface,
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
  const appSource = fs.readFileSync(new URL('../src/components/AppSettingsPanel.tsx', import.meta.url), 'utf8');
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
  const appSource = fs.readFileSync(new URL('../src/components/AppSettingsPanel.tsx', import.meta.url), 'utf8');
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

test('Light surface removes icon drop shadows while Default and Gray keep them', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-surface="light"\] \.cl-icon-shadow\s*\{[^}]*filter:\s*none\s*!important;/);
  assert.equal(/^\s*\.cl-icon-shadow\s*\{[^}]*filter:\s*none/m.test(css), false, 'only Light may suppress icon shadows');
  assert.match(css, /\[data-surface="light"\] \.animate-caret-breathe\s*\{[^}]*filter:\s*none;/);
  const sources = [
    'src/components/AppBadges.tsx',
    'src/components/AppIcon.tsx',
    'src/components/RightSidebar.tsx',
    'src/components/AppDrawer.tsx',
    'src/AboutModal.tsx',
    'src/App.tsx',
    'src/components/LeftSidebar.tsx',
  ];
  for (const file of sources) {
    const source = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.ok(source.includes('cl-icon-shadow'), `${file} must let Light suppress its icon shadow`);
  }
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const headerClockStart = appSource.indexOf('const HeaderClock = React.memo');
  const headerClockEnd = appSource.indexOf('const FooterDateTime', headerClockStart);
  assert.ok(headerClockStart >= 0 && headerClockEnd > headerClockStart, 'HeaderClock component not found');
  assert.ok(appSource.slice(headerClockStart, headerClockEnd).includes('cl-icon-shadow'),
    'header digital clock glow must be suppressed in Light');
});

test('Light sidebar headers, scrollbars and card badges keep crisp contrast', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const badgeRule = css.match(/\[data-surface="light"\] \[data-app-badge\]\s*\{([^}]*)\}/s);
  assert.ok(badgeRule, 'Light card badge opacity rule must exist');
  assert.match(badgeRule[1], /opacity:\s*0\.82;/);
  const headerRule = css.match(/\[data-surface="light"\] \.launcher-titlebar button\.text-slate-400,[\s\S]*?\{([^}]*)\}/);
  assert.ok(headerRule, 'Light sidebar header contrast rule must exist');
  assert.match(headerRule[1], /color:\s*#334155;/);
  assert.ok(contrastRatio('#334155', '#f7f9fc') >= 4.5, 'Light sidebar header ink must stay AA on pale glass');

  const leftSource = fs.readFileSync(new URL('../src/components/LeftSidebar.tsx', import.meta.url), 'utf8');
  assert.ok(leftSource.includes('data-sidebar-header="true"'), 'left sidebar header must opt into the Light contrast rule');
  const rightSource = fs.readFileSync(new URL('../src/components/RightSidebar.tsx', import.meta.url), 'utf8');
  assert.equal((rightSource.match(/data-sidebar-heading="true"/g) ?? []).length, 2,
    'right sidebar section headings must opt into the Light contrast rule');

  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(appSource.includes('[data-surface="light"] .custom-scrollbar.scrollbar-active'));
  assert.ok(appSource.includes('rgba(71, 85, 105, 0.18)'), 'Light scrollbar track must use a pale slate cap');
  assert.ok(appSource.includes('linear-gradient(180deg, #0891b2 0%, #4f46e5 50%, #a21caf 100%)'),
    'Light scrollbar thumb must use darker accent ink for contrast');
});

test('Light taskbar/footer uses a solid pale surface with readable ink', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const rule = css.match(/\[data-surface="light"\] \[data-cyberbot-floor\]\s*\{([^}]*)\}/s);
  assert.ok(rule, 'Light taskbar/footer override must exist');
  assert.match(rule[1], /background-color:\s*#f4f7fb;/);
  assert.match(rule[1], /backdrop-filter:\s*none;/);
  assert.equal(/rgba\(|transparent/.test(rule[1].match(/background-color:[^;]+;/)?.[0] ?? ''), false,
    'Light footer background must be opaque');
  assert.ok(contrastRatio('#475569', '#f4f7fb') >= 4.5);
  assert.ok(contrastRatio('#5b6b7f', '#f4f7fb') >= 4.5);
});

test('Light softens favorite cards and leaves more room for their icons', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const rule = css.match(/\[data-surface="light"\] \[data-fav-card="true"\]\s*\{([^}]*)\}/s);
  assert.ok(rule, 'Light favorites card shadow override must exist');
  assert.match(rule[1], /box-shadow:\s*0 3px 8px rgb\(31 41 51 \/ 0\.1\);/);
  assert.equal(rule[0].includes(':not('), false, 'Light removes favorite halos in every state');
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const favStart = appSource.indexOf('data-fav-card="true"');
  assert.ok(favStart >= 0, 'favorites card marker not found');
  const favBlock = appSource.slice(favStart, appSource.indexOf('</Tooltip>', favStart));
  assert.ok(favBlock.includes('data-fav-active={isFavActive ? \'true\' : undefined}'));
  assert.ok(favBlock.includes('data-fav-dragging={isBeingDragged ? \'true\' : undefined}'));
  assert.ok(favBlock.includes('shadow-lg'), 'Default and Gray keep the original favorites card shadow');
  assert.ok(favBlock.includes('w-7 h-7 z-10 transition-transform duration-100'), 'favorite icons must use 28px');
  assert.equal(favBlock.includes('w-6 h-6 z-10 transition-transform duration-100'), false);
});

test('Light removes taskbar, indicator and resource chip halos while keeping state cues', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const taskbarRule = css.match(/\[data-surface="light"\] \[data-taskbar-btn\]\[data-context-active="true"\],\s*\[data-surface="light"\] \[data-taskbar-btn\]\[data-taskbar-dragging="true"\]\s*\{([^}]*)\}/s);
  assert.ok(taskbarRule, 'Light taskbar halo removal rule must exist');
  assert.match(taskbarRule[1], /box-shadow:\s*none;/);
  const indicatorRule = css.match(/\[data-surface="light"\] \[data-taskbar-indicator\]\s*>\s*div\s*\{([^}]*)\}/s);
  assert.ok(indicatorRule, 'Light taskbar indicator shadow removal rule must exist');
  assert.match(indicatorRule[1], /box-shadow:\s*none;/);
  const chipRule = css.match(/\[data-surface="light"\] \[data-resource-badge="true"\],\s*\[data-surface="light"\] \[data-resource-badge="true"\]:hover\s*\{([^}]*)\}/s);
  assert.ok(chipRule, 'Light resource chip halo removal rule must exist');
  assert.match(chipRule[1], /box-shadow:\s*none;/);
  const chipBaseRule = css.match(/\[data-surface="light"\] \[data-resource-badge="true"\]\s*\{([^}]*)\}/s);
  assert.ok(chipBaseRule, 'Light resource chip base style must exist');
  assert.match(chipBaseRule[1], /color:\s*var\(--color-accent-strong\);/);
  assert.match(chipBaseRule[1], /background-color:\s*rgb\(var\(--color-accent-rgb\) \/ 0\.11\);/);
  const warningChipRule = css.match(/\[data-surface="light"\] \[data-resource-badge="true"\]\[data-resource-tone="warning"\]\s*\{([^}]*)\}/s);
  assert.ok(warningChipRule, 'Light warning resource chip style must exist');
  assert.match(warningChipRule[1], /color:\s*var\(--color-amber-700\);/);
  const criticalChipRule = css.match(/\[data-surface="light"\] \[data-resource-badge="true"\]\[data-resource-tone="critical"\]\s*\{([^}]*)\}/s);
  assert.ok(criticalChipRule, 'Light critical resource chip style must exist');
  assert.match(criticalChipRule[1], /color:\s*var\(--color-rose-700\);/);
  const taskbarSource = fs.readFileSync(new URL('../src/components/Taskbar.tsx', import.meta.url), 'utf8');
  assert.ok(taskbarSource.includes('data-taskbar-dragging={isBeingDragged ? "true" : "false"}'));
  assert.ok(taskbarSource.includes('shadow-[0_0_14px_rgba(34,211,238,0.7)]'), 'Default and Gray keep the taskbar halo');
  assert.ok(taskbarSource.includes('shadow-[0_0_10px_#22d3ee]'), 'Default and Gray keep the indicator glow');
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(appSource.includes('data-resource-badge="true"'));
  assert.ok(appSource.includes('data-resource-tone={tone}'));
  assert.ok(appSource.includes('shadow-[0_0_18px_rgba(34,211,238,0.5)]'), 'Default and Gray keep the favorites halo');
});

test('Light removes remaining accent glows and softens the terminal frame shadow', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const lightStart = css.indexOf('[data-surface="light"] {');
  const lightBlock = css.slice(lightStart, css.indexOf('}', lightStart));
  assert.match(lightBlock, /--cl-accent-glow:\s*transparent;/);
  assert.match(lightBlock, /--cl-check-amber-glow:\s*transparent;/);
  assert.match(lightBlock, /--cl-terminal-shadow:\s*0 10px 22px rgb\(31 41 51 \/ 0\.12\), 0 2px 5px rgb\(31 41 51 \/ 0\.06\);/);
  assert.match(css, /--cl-terminal-shadow:\s*0 16px 34px rgba\(0, 0, 0, 0\.34\);/);
  assert.match(css, /\[data-surface="light"\] \.cl-sidebar-dot\s*\{[^}]*box-shadow:\s*none\s*!important;/);
  assert.match(css, /\[data-surface="light"\] \.cl-sidebar-indicator\s*\{[^}]*box-shadow:\s*none;/);
  assert.match(css, /\[data-surface="light"\] \[data-active-tasks-badge="true"\]\s*\{[^}]*box-shadow:\s*none;/);
  assert.match(css, /\[data-surface="light"\] \.cl-hotspot-corner\[aria-pressed="true"\],\s*\[data-surface="light"\] \.cl-hotspot-corner\[aria-pressed="true"\]\s*>\s*div\s*\{[^}]*box-shadow:\s*none;/s);
  assert.match(css, /\.cl-terminal-frame\s*\{[^}]*box-shadow:\s*var\(--cl-terminal-shadow\);/);
  const sidebarSource = fs.readFileSync(new URL('../src/components/LeftSidebar.tsx', import.meta.url), 'utf8');
  assert.ok(sidebarSource.includes('cl-sidebar-dot'));
  assert.ok(sidebarSource.includes('cl-sidebar-indicator'));
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.equal((appSource.match(/data-active-tasks-badge="true"/g) ?? []).length, 2);
  const settingsSource = fs.readFileSync(new URL('../src/components/AppSettingsPanel.tsx', import.meta.url), 'utf8');
  assert.ok(settingsSource.includes('cl-hotspot-corner'));
  assert.ok(settingsSource.includes('aria-pressed={isActive}'));
  assert.ok(settingsSource.includes('shadow-[0_0_15px_rgba(34,211,238,0.5)]'), 'Default and Gray keep the hotspot halo');
  const checkboxSource = fs.readFileSync(new URL('../src/components/Checkbox.tsx', import.meta.url), 'utf8');
  assert.ok(checkboxSource.includes('var(--cl-accent-glow)'));
  assert.ok(checkboxSource.includes('var(--cl-check-amber-glow)'));
  const terminalSource = fs.readFileSync(new URL('../src/CyberTerminal.tsx', import.meta.url), 'utf8');
  assert.ok(terminalSource.includes('cl-terminal-frame'));
  assert.equal(terminalSource.includes('shadow-2xl'), false);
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
  const leftSidebarSource = fs.readFileSync(new URL('../src/components/LeftSidebar.tsx', import.meta.url), 'utf8');
  const logoSource = fs.readFileSync(new URL('../src/components/CyberLogo.tsx', import.meta.url), 'utf8');
  const aboutSource = fs.readFileSync(new URL('../src/AboutModal.tsx', import.meta.url), 'utf8');
  const trayMenuJs = fs.readFileSync(new URL('../public/tray/tray-menu.js', import.meta.url), 'utf8');
  const trayPinHtml = fs.readFileSync(new URL('../public/tray/tray-pin-tip.html', import.meta.url), 'utf8');

  assert.ok(leftSidebarSource.includes('<BrandWordmark'));
  assert.ok(logoSource.includes('<BrandIcon'));
  assert.ok(!appSource.includes('src="icon.png"'));
  assert.ok(aboutSource.includes('<BrandIcon') && aboutSource.includes('<BrandWordmark'));
  assert.ok(trayMenuJs.includes('cyberlauncher-tray-clip') && trayMenuJs.includes('brand-wordmark__suffix'));
  assert.ok(trayPinHtml.includes('id="headIcon" class="head-icon"') && trayPinHtml.includes('cyberlauncher-pin-clip'));
  assert.ok(trayPinHtml.includes('src="../icon.png" alt="" draggable="false" class="tray-pin-anim-app-img"'));
});


test('Light surface resolves palette utilities through surface tokens instead of per-class remaps', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const lightStart = css.indexOf('[data-surface="light"] {');
  const lightEnd = css.indexOf('}', lightStart);
  const lightBlock = css.slice(lightStart, lightEnd);
  for (const token of [
    '--color-white: #1f2733;',
    '--color-black: #f7f9fc;',
    '--color-panel: #f1f4f9;',
    '--color-scrim: #334155;',
    '--color-inset: #eef1f6;',
    '--color-menu: #ffffff;',
    '--color-emerald-400: #047857;',
    '--color-amber-400: #92400e;',
    '--color-red-400: #c81e1e;',
    '--color-rose-400: #be123c;',
    '--color-blue-400: #1d4ed8;',
    '--color-sky-400: #0369a1;',
    '--color-purple-400: #7e22ce;',
    '--color-orange-400: #c2410c;',
  ]) {
    assert.ok(lightBlock.includes(token), `Light surface must define ${token}`);
  }
  for (const removedSelector of [
    '[data-surface="light"] .text-white',
    '[data-surface="light"] .text-cyan-400',
    '[data-surface="light"] .text-emerald-400',
    '[data-surface="light"] .bg-white\\/5',
    '[data-surface="light"] .border-white\\/10',
    '[data-surface="light"] .bg-black\\/30',
    '[data-surface="light"] [class~="bg-[#0f172a]"]',
  ]) {
    assert.equal(css.includes(removedSelector), false, `enumerated Light remap should be gone: ${removedSelector}`);
  }

  for (const surface of ['default', 'gray', 'light']) {
    const start = css.indexOf(`[data-surface="${surface}"] {`);
    const end = css.indexOf('}', start);
    const block = css.slice(start, end);
    for (const token of ['--color-panel:', '--color-scrim:', '--color-inset:', '--color-menu:']) {
      assert.ok(block.includes(token), `${surface} must expose ${token}`);
    }
  }
});

test('Light tint scale derives every cyan utility from the selected tint face and stays AA', () => {
  const lightBackgrounds = ['#eef1f6', '#f7f9fc', '#ffffff'];
  for (const tint of ACCENT_TINTS) {
    const face = tint.light;
    const vars = accentTintVars(tint.id, 'light');
    for (const step of ['300', '400', '500']) {
      assert.equal(vars[`--color-cyan-${step}`], face.accent, `${tint.id} light cyan-${step} must use the light accent`);
    }
    for (const step of ['50', '100', '200', '600', '700', '800', '900']) {
      assert.equal(vars[`--color-cyan-${step}`], face.accentStrong, `${tint.id} light cyan-${step} must use the light accentStrong`);
    }
    const scale = tintScaleForSurface(tint, 'light');
    assert.match(scale['950'], /^#[0-9a-f]{6}$/);
    assert.equal(accentTintVars(tint.id, 'default')['--color-cyan-400'], tint.scale['400']);
    assert.equal(accentTintVars(tint.id, 'gray')['--color-cyan-400'], tint.scale['400']);
    for (const background of lightBackgrounds) {
      assert.ok(contrastRatio(face.accent, background) >= 4.5, `${tint.id} light cyan-400 contrast on ${background}`);
      assert.ok(contrastRatio(face.accentStrong, background) >= 4.5, `${tint.id} light strong contrast on ${background}`);
    }
  }

  const lightHueAnchors = {
    ink: '#1f2733',
    emerald: '#047857',
    amber: '#92400e',
    red: '#c81e1e',
    rose: '#be123c',
    blue: '#1d4ed8',
    sky: '#0369a1',
    purple: '#7e22ce',
    orange: '#c2410c',
  };
  for (const [name, color] of Object.entries(lightHueAnchors)) {
    for (const background of lightBackgrounds) {
      assert.ok(contrastRatio(color, background) >= 4.5, `Light ${name} contrast on ${background}`);
    }
  }
});

test('renderer source uses palette tokens instead of literal hex utility classes', () => {
  const entries = fs.readdirSync(new URL('../src', import.meta.url), { recursive: true });
  const offenders = [];
  for (const entry of entries) {
    const relative = String(entry).replace(/\\/g, '/');
    if (!/\.(ts|tsx)$/.test(relative)) continue;
    if (relative === 'components/companion/cyberBotBubbleTheme.ts') continue;
    const content = fs.readFileSync(new URL(`../src/${relative}`, import.meta.url), 'utf8');
    if (/(bg|text|border|fill|ring|from|to|via)-\[#[0-9a-fA-F]{3,8}/.test(content)) offenders.push(relative);
  }
  assert.deepEqual(offenders, [], `literal hex utilities remain in: ${offenders.join(', ')}`);
});

test('Light cards brighten on hover instead of darkening with inverted white ink', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const cardHover = css.match(/\[data-surface="light"\] \[data-app-card="true"\]\[data-app-highlighted="false"\]:hover\s*\{([^}]*)\}/s);
  assert.ok(cardHover, 'Light app card hover override must exist');
  assert.match(cardHover[1], /background-color:\s*rgb\(255 255 255 \/ 0\.72\);/);
  assert.equal(cardHover[1].includes('31 41 51'), false, 'Light card hover must not use the inverted dark ink wash');
  const highlighted = css.match(/\[data-surface="light"\] \[data-app-card="true"\]\[data-app-highlighted="true"\]\s*\{([^}]*)\}/s);
  assert.ok(highlighted, 'Light highlighted app card override must exist');
  assert.match(highlighted[1], /background-color:\s*rgb\(var\(--color-accent-rgb\) \/ 0\.1\);/);
  const favoriteHover = css.match(/\[data-surface="light"\] \[data-fav-card="true"\]:not\(\[data-fav-active="true"\]\):not\(\[data-fav-dragging="true"\]\):hover\s*\{([^}]*)\}/s);
  assert.ok(favoriteHover, 'Light favorite card hover override must exist');
  assert.match(favoriteHover[1], /background-color:\s*rgb\(255 255 255 \/ 0\.72\);/);
  const favoriteActive = css.match(/\[data-surface="light"\] \[data-fav-card="true"\]\[data-fav-active="true"\]\s*\{([^}]*)\}/s);
  assert.ok(favoriteActive, 'Light active favorite card override must exist');
  assert.match(favoriteActive[1], /background-color:\s*rgb\(var\(--color-accent-rgb\) \/ 0\.12\);/);

  const appGridSource = fs.readFileSync(new URL('../src/components/AppGrid.tsx', import.meta.url), 'utf8');
  assert.ok(appGridSource.includes("data-app-highlighted={isAppHighlighted ? 'true' : 'false'}"));
  assert.ok(appGridSource.includes('hover:bg-white/[0.07]'), 'Default and Gray keep the original hover overlay');
  const appSource = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(appSource.includes('hover:bg-white/[0.07]'), 'Default and Gray favorites keep the original hover overlay');
});

test('Light terminal shell toggle keeps AA contrast and exposes a labelled exit control', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const toggle = css.match(/\[data-surface="light"\] \.cl-terminal-shell-toggle\s*\{([^}]*)\}/s);
  assert.ok(toggle, 'Light terminal shell toggle track override must exist');
  assert.match(toggle[1], /background-color:\s*#eaf0f5;/);
  assert.ok(contrastRatio('#475569', '#eaf0f5') >= 4.5, 'Light inactive shell option contrast');
  const activeOption = css.match(/\[data-surface="light"\] \.cl-terminal-shell-option\[aria-pressed="true"\]\s*\{([^}]*)\}/s);
  assert.ok(activeOption, 'Light active terminal shell option override must exist');
  assert.match(activeOption[1], /background-color:\s*#ffffff;/);
  assert.match(activeOption[1], /color:\s*#065f46;/);
  assert.ok(contrastRatio('#065f46', '#ffffff') >= 7, 'Light active shell option contrast');

  const terminalSource = fs.readFileSync(new URL('../src/CyberTerminal.tsx', import.meta.url), 'utf8');
  assert.ok(terminalSource.includes('cl-terminal-shell-toggle'));
  assert.ok(terminalSource.includes('cl-terminal-shell-option'));
  assert.ok(terminalSource.includes('data-terminal-exit="true"'));
  assert.ok(terminalSource.includes('aria-label={t(\'terminal_close\')}'));
  assert.ok(terminalSource.includes('aria-keyshortcuts="Alt+Q"'));
  assert.ok(terminalSource.includes('<LogOut'));
  assert.ok(terminalSource.includes('<span>{t(\'terminal_close\')}</span>'), 'exit button must show a visible localized label');
});

test('Light removes search and sidebar status glows while keeping crisp state cues', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-surface="light"\] \.launcher-search-scope\s*\{[^}]*box-shadow:\s*none;/);
  assert.match(css, /\[data-surface="light"\] \.cl-search-underline\s*\{[^}]*box-shadow:\s*none;/);
  assert.match(css, /\[data-surface="light"\] \.cl-status-dot\s*\{[^}]*box-shadow:\s*none\s*!important;/);
  assert.match(css, /\[data-surface="light"\] \.cl-status-badge,\s*\[data-surface="light"\] \.cl-empty-state-icon,\s*\[data-surface="light"\] \[data-pin-button="true"\]\s*\{[^}]*box-shadow:\s*none;/s);
  assert.match(css, /\[data-surface="light"\] \[data-access-row-active="true"\]\s*\{[^}]*--tw-shadow:\s*0 0 #0000;/);

  const leftSource = fs.readFileSync(new URL('../src/components/LeftSidebar.tsx', import.meta.url), 'utf8');
  assert.equal((leftSource.match(/cl-status-dot/g) ?? []).length, 2, 'both logo update dots must be marked as status dots');
  const rightSource = fs.readFileSync(new URL('../src/components/RightSidebar.tsx', import.meta.url), 'utf8');
  assert.equal((rightSource.match(/cl-status-dot/g) ?? []).length, 2, 'More and terminal status dots must be marked');
  assert.ok(rightSource.includes('cl-status-badge'));
  assert.ok(rightSource.includes('data-pin-button="true"'));
  assert.ok(rightSource.includes('cl-empty-state-icon'));
  assert.equal((rightSource.match(/data-access-row-active=/g) ?? []).length, 2, 'recent and most-used active rows must be marked');
});

test('Light sidebar dropdown menus use a soft neutral shadow without backdrop blur', () => {
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const rule = css.match(/\[data-surface="light"\] \.cl-sidebar-menu\s*\{([^}]*)\}/s);
  assert.ok(rule, 'Light sidebar menu rule must exist');
  assert.match(rule[1], /border-color:\s*rgb\(100 116 139 \/ 0\.18\);/);
  assert.match(rule[1], /box-shadow:\s*0 10px 24px rgb\(31 41 51 \/ 0\.14\), 0 2px 6px rgb\(31 41 51 \/ 0\.08\);/);
  assert.match(rule[1], /backdrop-filter:\s*none;/);
  const source = fs.readFileSync(new URL('../src/components/RightSidebar.tsx', import.meta.url), 'utf8');
  assert.equal((source.match(/cl-sidebar-menu/g) ?? []).length, 4, 'all right sidebar dropdowns and submenus must share the marker');
  assert.ok(source.includes('shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_15px_rgba(34,211,238,0.1)]'),
    'Default and Gray keep their original sidebar menu shadow');
});

test('Settings drawer skips heavy backdrop blur and idle search scans', () => {
  const panelSource = fs.readFileSync(new URL('../src/components/AppSettingsPanel.tsx', import.meta.url), 'utf8');
  assert.ok(panelSource.includes('bg-surface-3 will-change-[opacity]'));
  assert.ok(panelSource.includes('animate={{ opacity: settingsContentReady ? 1 : 0 }}'),
    'settings panel must wait for its content before fading in, so the first open never shows an empty shell');
  assert.equal(panelSource.includes('bg-surface-3/95 backdrop-blur-2xl'), false, 'settings panel must not animate a 40px backdrop blur');
  assert.equal(panelSource.includes("'bg-scrim/60 backdrop-blur-sm'"), false, 'settings overlay must not animate a backdrop blur');
  assert.ok(panelSource.includes('className="fixed inset-0 z-50 bg-scrim/60 transition-[background-color] duration-200 ease-out"'));
  assert.ok(panelSource.includes("style={isPeeking ? { backgroundColor: 'transparent' } : undefined}"));
  assert.equal(panelSource.includes('shadow-[-16px_0_48px_rgba(0,0,0,0.85)]'), false,
    'peeking must fade the scrim without casting a dark side shadow over the interface');
  assert.equal(panelSource.includes('transition-shadow duration-200'), false,
    'the settings panel must keep one stable shadow while peeking');
  assert.ok(panelSource.includes('select-none outline-none shadow-2xl"'));
  assert.equal(panelSource.includes("initial={{ x: '100%', opacity: 0.9 }}"), false,
    'settings drawer must fade in place instead of sliding with a sweeping shadow');
  assert.ok((panelSource.match(/transition=\{\{ duration: 0\.18, ease: 'easeOut' \}\}/g) ?? []).length >= 2,
    'settings overlay and panel must share the short fade tween');
  assert.equal(panelSource.includes("transition={{ type: 'spring', damping: 25, stiffness: 200 }}"), false);

  const searchSource = fs.readFileSync(new URL('../src/components/SettingsSearch.tsx', import.meta.url), 'utf8');
  const rootStart = searchSource.indexOf('const root = contentRef.current;');
  const frameStart = searchSource.indexOf('let frame = 0;', rootStart);
  const scanStart = searchSource.indexOf('searchSettingsCards(root, tabs, query)', frameStart);
  assert.ok(rootStart > 0 && frameStart > rootStart && scanStart > frameStart);
  const idleBranch = searchSource.slice(rootStart, frameStart);
  assert.ok(idleBranch.includes('if (!searching)'), 'empty queries must return before scanning settings cards');
  assert.ok(idleBranch.includes('hits.current = [];'));
  assert.ok(idleBranch.includes('clearSettingsSearch(root);'));
});

test('All modal dialogs share the Settings drawer opaque surface and plain scrim', () => {
  const modalMarkers: Record<string, string[]> = {
    'src/AboutModal.tsx': ['bg-surface-3 border border-white/10 rounded-2xl'],
    'src/CommandPalette.tsx': ['bg-surface-3 shadow-['],
    'src/App.tsx': [
      'w-full max-w-sm bg-surface-3 border border-cyan-500/20 rounded-2xl',
      'w-full max-w-sm bg-surface-3 border border-white/10 rounded-2xl',
    ],
    'src/components/AppConfirmModals.tsx': [
      'bg-surface-3 border ${borderClass} rounded-2xl',
      'bg-surface-3 border rounded-2xl',
    ],
    'src/components/AppDrawer.tsx': [
      'bg-surface-3 max-sm:hidden',
      'bg-surface-3 border-l border-cyan-500/20',
    ],
    'src/components/MissingShortcutModal.tsx': ['bg-surface-3 shadow-['],
    'src/components/OnboardingModal.tsx': ['bg-surface-3 shadow-['],
    'src/components/ShortcutsModal.tsx': ['bg-surface-3 shadow-['],
    'src/components/StoreImporterModal.tsx': ['bg-surface-3 shadow-2xl outline-none'],
    'src/components/UwpImportConfirmModal.tsx': ['bg-surface-3 border border-cyan-500/25'],
    'src/components/hud/ClockHUD.tsx': [
      'bg-surface-3 max-sm:hidden',
      'bg-surface-3 border-l border-cyan-500/20',
    ],
    'src/components/hud/StorageHUD.tsx': ['bg-surface-3 border-l border-cyan-500/20'],
    'src/components/hud/SystemHUD.tsx': ['bg-surface-3 border-l border-cyan-500/20'],
  };
  for (const [file, markers] of Object.entries(modalMarkers)) {
    const source = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.ok(source.includes('bg-scrim/60'), `${file} must use the same 60% scrim as Settings`);
    for (const marker of markers) {
      assert.ok(source.includes(marker), `${file} must use the opaque Settings surface (${marker})`);
    }
    assert.equal(/fixed inset-0[^"'`\n]*bg-scrim\/\d+[^"'`\n]*backdrop-blur/.test(source), false,
      `${file} modal scrim must not animate a backdrop blur`);
    assert.equal(/bg-surface-(?:1|4)(?:\/\d+)?[^"'`\n]*backdrop-blur/.test(source), false,
      `${file} modal panel must not render a blur`);
    for (const forbidden of ['bg-surface-1/95', 'bg-surface-4', 'from-surface-4', 'bg-surface-3/95 backdrop-blur-2xl']) {
      if (file === 'src/App.tsx' && forbidden === 'bg-surface-3/95') continue;
      assert.equal(source.includes(forbidden), false, `${file} must not keep the old ${forbidden} modal background`);
    }
  }
});

test('Requested side drawers keep wider responsive widths', () => {
  const read = (file: string) => fs.readFileSync(new URL(`../src/components/${file}`, import.meta.url), 'utf8');
  for (const file of ['hud/SystemHUD.tsx', 'hud/StorageHUD.tsx']) {
    const source = read(file);
    assert.ok(source.includes('w-full max-w-[460px]'), `${file} must grow to 460px while staying full-width on narrow screens`);
  }
  for (const [file, marker] of [
    ['AppDrawer.tsx', 'data-app-form-panel="true"'],
    ['hud/ClockHUD.tsx', 'data-clock-form-panel="true"'],
  ]) {
    const source = read(file);
    assert.ok(source.includes(marker), `${file} must expose its wider right section`);
    assert.ok(source.includes('w-full sm:w-[480px] max-w-[100vw]'), `${file} right section must grow to 480px within small screens`);
  }
});

test('Store importer uses the shared right-side slide-out drawer', () => {
  const source = fs.readFileSync(new URL('../src/components/StoreImporterModal.tsx', import.meta.url), 'utf8');
  assert.ok(source.includes("import { AnimatePresence, motion } from 'motion/react';"));
  assert.ok(source.includes('<AnimatePresence>'), 'the store importer must animate its exit like the other drawers');
  assert.ok(source.includes('data-store-importer-panel="true"'));
  assert.ok(source.includes('fixed right-0 top-0 bottom-0 z-[70] flex h-full w-full max-w-[100vw]'));
  assert.ok(source.includes('sm:w-[480px]'));
  assert.ok(source.includes("initial={{ x: '100%', opacity: 0.9 }}"));
  assert.ok(source.includes('data-cyberbot-obstacle="right"'));
  assert.equal(source.includes('max-w-xl'), false, 'the store importer must not keep the centered modal width');
  assert.equal(source.includes('items-center justify-center bg-scrim/70'), false, 'the store importer must not render as a centered dialog');
  assert.equal(source.includes('rounded-2xl border border-cyan-500/25 bg-surface-4'), false,
    'the store importer must adopt the drawer surface instead of the centered card');
  assert.equal(source.includes('justify-safe-center'), false, 'the initial store view must center its content vertically');
  assert.ok(source.includes('justify-center gap-5 overflow-y-auto p-6 text-center'));
  assert.equal(source.includes('size-20'), false, 'the store empty icon must not be wrapped in a button-like tile');
  assert.ok(source.includes('<Store data-store-empty-icon="true" className="size-14 shrink-0 text-slate-400" strokeWidth={1.5} aria-hidden="true" />'));
  assert.ok(source.includes("uwp_header_desc"));
});

test('Panels share a subtitle header and titles use normal capitalization', () => {
  const read = (file: string) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const headers: Array<[string, string]> = [
    ['src/components/AppSettingsPanel.tsx', 'settings_subtitle'],
    ['src/components/AppDrawer.tsx', 'app_add_subtitle'],
    ['src/components/AppDrawer.tsx', 'app_edit_subtitle'],
    ['src/components/hud/SystemHUD.tsx', 'hud_system_subtitle'],
    ['src/components/hud/StorageHUD.tsx', 'hud_storage_subtitle'],
    ['src/components/hud/ClockHUD.tsx', 'hud_clock_subtitle'],
    ['src/components/StoreImporterModal.tsx', 'uwp_header_desc'],
    ['src/components/AppDrawer.tsx', 'app_advanced_subtitle'],
    ['src/components/hud/ClockHUD.tsx', 'hud_clock_status_subtitle'],
    ['src/App.tsx', 'modal_add_category_subtitle'],
    ['src/App.tsx', 'edit_cat_subtitle'],
  ];
  for (const [file, key] of headers) {
    assert.ok(read(file).includes(`t('${key}')`), `${file} must render the ${key} header subtitle`);
  }

  const confirm = read('src/components/UwpImportConfirmModal.tsx');
  const confirmTitleStart = confirm.indexOf('<h2 id="store-import-confirm-title"');
  const confirmTitleTag = confirm.slice(confirmTitleStart, confirm.indexOf('>', confirmTitleStart) + 1);
  assert.ok(confirmTitleStart > 0 && !confirmTitleTag.includes('uppercase'), 'the import confirm title must not force uppercase');

  const titleKeys = [
    'settings_title', 'app_add_title', 'app_edit_title', 'app_advanced_title',
    'hud_system_title', 'hud_storage_title', 'hud_clock_title', 'hud_clock_status_title',
    'uwp_header_title', 'uwp_confirm_title', 'shortcuts_sheet_title', 'onboarding_title',
    'modal_add_category_title', 'edit_cat_title',
  ];
  for (const code of ['en', 'es', 'de', 'fr', 'it', 'pt']) {
    const catalog = JSON.parse(fs.readFileSync(new URL(`../shared/i18n/locales/${code}.json`, import.meta.url), 'utf8'));
    for (const key of titleKeys) {
      const value = catalog[key];
      assert.equal(typeof value, 'string', `${code}.${key} must exist`);
      assert.notEqual(value, value.toLocaleUpperCase(code), `${code}.${key} must use normal capitalization`);
    }
  }
});

test('Settings open work is split and the heavy app grid is memoized', () => {
  const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const grid = fs.readFileSync(new URL('../src/components/AppGrid.tsx', import.meta.url), 'utf8');
  const panel = fs.readFileSync(new URL('../src/components/AppSettingsPanel.tsx', import.meta.url), 'utf8');

  assert.ok(grid.includes('function AppGridComponent('));
  assert.ok(grid.includes('export const AppGrid = React.memo(AppGridComponent);'));
  assert.ok(app.includes('const handleContextMenu = useCallback('));
  assert.ok(app.includes('const clearKeyboardNav = useCallback'));
  assert.ok(app.includes('onClearKeyboardNav={clearKeyboardNav}'));
  assert.ok(panel.includes('const [settingsContentReady, setSettingsContentReady] = useState(false);'));
  assert.ok(panel.includes('window.requestAnimationFrame(() => setSettingsContentReady(true))'));
  assert.ok(panel.includes("data-settings-content={settingsContentReady ? 'ready' : 'pending'}"));
  assert.ok(panel.includes('const AppSettingsPanel = React.memo(AppSettingsPanelComponent);'));

  const memoizedPanels: Array<[string, string]> = [
    ['src/components/Taskbar.tsx', 'export const Taskbar = memo(TaskbarComponent);'],
    ['src/components/RightSidebar.tsx', 'export const RightSidebar = memo(RightSidebarComponent);'],
    ['src/components/AppDrawer.tsx', 'export const AppDrawer = memo(AppDrawerComponent);'],
    ['src/components/LeftSidebar.tsx', 'export const LeftSidebar = memo(LeftSidebarComponent);'],
  ];
  for (const [file, marker] of memoizedPanels) {
    assert.ok(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').includes(marker),
      `${file} must memoize its panel component`);
  }
  for (const scopeName of ['settingsPanelScope', 'taskbarScope', 'rightSidebarScope', 'appDrawerScope', 'leftSidebarScope']) {
    assert.ok(app.includes(`const ${scopeName} = useMemo(() => ({`), `${scopeName} must be memoized`);
  }
  assert.ok(app.includes('const settingsCyberBot = useMemo(() => ({'));
  assert.ok(app.includes('const getGlassStyle = useCallback('));
  assert.ok(app.includes('const handleSettingsTabKeyDown = useCallback('));
  assert.ok(app.includes('const startResizingLeft = useCallback('));
  assert.ok(app.includes('const openAddAppDrawer = useCallback('));
  const leftScopeStart = app.indexOf('const leftSidebarScope = useMemo(() => ({');
  const leftScopeEnd = app.indexOf('}), [', leftScopeStart);
  assert.ok(leftScopeStart > 0 && leftScopeEnd > leftScopeStart);
  assert.ok(app.slice(leftScopeStart, leftScopeEnd).includes('updateNoticePending,'));
  const updateNoticeSource = fs.readFileSync(new URL('../src/useUpdateNotice.ts', import.meta.url), 'utf8');
  assert.ok(updateNoticeSource.includes('return useMemo('), 'useUpdateNotice must expose a stable object');
  assert.ok(updateNoticeSource.includes('const dismiss = useCallback('));
  assert.ok(updateNoticeSource.includes('const skip = useCallback('));
  assert.ok(updateNoticeSource.includes('const download = useCallback('));
});
