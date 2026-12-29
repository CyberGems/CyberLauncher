import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test, type TestContext } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EnterKeyBadge, EscKeyBadge } from '../src/KeyBadge';
import { useGitHubStar } from '../src/useGitHubStar';
import registry from '../shared/i18n/languages.json';
import { translations } from '../shared/i18n/catalogs';
import type { TranslationKey } from '../shared/i18n/catalogs';
import { translate } from '../shared/i18n/translate';
import { translations as facadeTranslations } from '../src/locales';
import { trayMenuLabels } from '../shared/i18n/native';
import {
  DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_CODES, isLanguageCode,
  languageInfo, normalizeLanguage, resolveLanguage,
} from '../shared/i18n/languages';
import { auditLocalization, formatFailureSummary } from '../scripts/check-i18n.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const guard = path.join(root, 'scripts/check-i18n.mjs');

test('Italian floating CyberBot terminology agrees across settings, search, tips and native tray', () => {
  const keys = (Object.keys(translations.en) as Array<keyof typeof translations.en>)
    .filter(key => /\bfloating\b/i.test(translations.en[key]));
  assert.ok(keys.length >= 14, 'The complete floating feature family must be inspected');
  for (const key of keys) {
    assert.match(translations.it[key], /flottante/i, key);
    assert.doesNotMatch(translations.it[key], /\bmobile\b/i, key);
  }
  assert.equal(translations.it.cyberbot_floating_title, 'CyberBot flottante');
  assert.ok(translations.it.general_cyberbot_shortcut_desc.includes('ricerca flottante'));
  assert.ok(translations.it.general_cyberbot_shortcut_desc.includes('Alt+Shift+B'));
  const tray = trayMenuLabels('it');
  assert.equal(tray.native_menu_floatingCyberBotOpen, 'Apri CyberBot flottante');
  assert.equal(tray.native_menu_floatingCyberBotHide, 'Nascondi CyberBot flottante');
});
const referenceCode = registry.defaultLanguage;
const otherCode = registry.languages.find(({ code }) => code !== referenceCode)!.code;

function fixture(t: TestContext) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-i18n-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const sub of ['src', 'shared/i18n/locales', 'electron']) fs.mkdirSync(path.join(dir, sub), { recursive: true });
  const writeJson = (rel: string, value: unknown) => fs.writeFileSync(path.join(dir, rel), JSON.stringify(value));
  const writeCatalog = (code: string, value: unknown) => writeJson(`shared/i18n/locales/${code}.json`, value);
  writeJson('shared/i18n/languages.json', registry);
  for (const { code } of registry.languages) writeCatalog(code, { welcome: 'Welcome {name}', goodbye: 'Goodbye' });
  writeJson('shared/i18n/identical-values.json', Object.fromEntries(registry.languages.filter(l => l.code !== referenceCode).map(({ code }) => [code, { welcome: { value: 'Welcome {name}', reason: 'Intentional fixture value' }, goodbye: { value: 'Goodbye', reason: 'Intentional fixture value' } }])));
  fs.writeFileSync(path.join(dir, 'src/screen.tsx'), "const screen = <p>{t('welcome', { name: 'Alex' })}{t('goodbye')}</p>;");
  return { dir, writeJson, writeCatalog, audit: () => auditLocalization(dir) };
}

test('facade and shared loader expose exactly the registered catalogs and reference keys', () => {
  assert.equal(facadeTranslations, translations);
  assert.deepEqual(Object.keys(translations).sort(), [...LANGUAGE_CODES].sort());
  assert.equal(DEFAULT_LANGUAGE, registry.defaultLanguage);
  for (const entry of LANGUAGES) {
    const onDisk = JSON.parse(fs.readFileSync(path.join(root, `shared/i18n/locales/${entry.code}.json`), 'utf8'));
    assert.deepEqual(translations[entry.code], onDisk);
    assert.deepEqual(Object.keys(onDisk).sort(), Object.keys(translations[DEFAULT_LANGUAGE]).sort());
  }
  assert.equal(auditLocalization(root).problems.length, 0);
});

test('shared metadata and resolution accept regional tags without accepting invalid stored codes', () => {
  for (const entry of LANGUAGES) {
    assert.equal(isLanguageCode(entry.code), true);
    assert.equal(isLanguageCode(entry.intlLocale), false);
    assert.equal(normalizeLanguage(entry.intlLocale.toUpperCase().replaceAll('-', '_')), entry.code);
    assert.equal(normalizeLanguage(` ${entry.htmlLang} `), entry.code);
    assert.equal(resolveLanguage(entry.code, DEFAULT_LANGUAGE), entry.code);
    assert.equal(languageInfo(entry.code), entry);
  }
  for (const invalid of [undefined, null, 12, {}, '', 'not a locale', '../../en', 'xx-XX']) {
    assert.equal(isLanguageCode(invalid), false);
    assert.equal(normalizeLanguage(invalid), undefined);
    assert.equal(resolveLanguage(invalid), DEFAULT_LANGUAGE);
    assert.equal(resolveLanguage(invalid, otherCode), otherCode);
    assert.equal(languageInfo(invalid).code, DEFAULT_LANGUAGE);
  }
});

test('guard checks TSX, JS and Electron sources, counts dynamic calls and rejects unresolved ones', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'electron/menu.js'), 't(`goodbye`); t(computed); // t("not_a_key")');
  const result = f.audit();
  assert.equal(result.sourceFiles, 2);
  assert.equal(result.referencedKeys, 2);
  assert.equal(result.dynamicCalls, 1);
  assert.equal(result.unresolvedDynamicCalls, 1);
  assert.ok(result.problems.some(({ category, detail }) =>
    category === 'Unresolved dynamic translation key' && detail.includes('t(computed)')));
});

test('guard rejects catalog keys that no source references', (t) => {
  const f = fixture(t);
  for (const { code } of registry.languages) {
    f.writeCatalog(code, { welcome: 'Welcome {name}', goodbye: 'Goodbye', unused: `Unused ${code}` });
  }
  const unused = f.audit().problems.filter(({ category }) => category === 'Unused catalog key');
  assert.deepEqual(unused.map(({ detail }) => detail), [`${referenceCode}.unused`]);
});

test('guard accepts dynamic templates backed by a finite source family and rejects unknown prefixes', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'src/power.ts'), "type PowerConfirmAction = 'shutdown' | 'sleep';");
  fs.writeFileSync(path.join(f.dir, 'src/dynamic.tsx'),
    'const good = t(`power_action_${action}`); const bad = t(`unknown_${value}`);');
  const result = f.audit();
  const unresolved = result.problems.filter(({ category }) => category === 'Unresolved dynamic translation key');
  assert.equal(unresolved.length, 1);
  assert.match(unresolved[0].detail, /unknown_/);
  assert.ok(result.problems.some(({ category, detail }) =>
    category === 'Missing referenced key' && detail.endsWith('.power_action_shutdown')));
});

test('translate falls back per key to English then the key and interpolates every placeholder once', () => {
  assert.equal(translate('en', 'header_memory_usage', { percent: 42 }), '42% of RAM in use');
  assert.equal(translate('xx', 'header_disk_usage', { drive: 'C', percent: 50 }), 'Drive C · 50% in use');
  assert.equal(translate('es', 'not_a_real_key' as TranslationKey), 'not_a_real_key');
  assert.equal(translate('es', 'header_memory_usage', { percent: '{percent}' }), '{percent}% de RAM en uso');
  const original = translations.es.header_memory_usage;
  try {
    delete (translations.es as Record<string, string>).header_memory_usage;
    assert.equal(translate('es', 'header_memory_usage', { percent: 5 }), '5% of RAM in use');
  } finally {
    (translations.es as Record<string, string>).header_memory_usage = original;
  }
});

const brokenCatalogCases = [
  { name: 'missing key', category: 'Missing key', catalog: { welcome: 'Welcome {name}' } },
  { name: 'orphaned key', category: 'Orphaned key', catalog: { welcome: 'Welcome {name}', goodbye: 'Goodbye', extra: 'Extra' } },
  { name: 'blank value', category: 'Empty value', catalog: { welcome: ' \n ', goodbye: 'Goodbye' } },
  { name: 'changed placeholder', category: 'Placeholder mismatch', catalog: { welcome: 'Welcome {user}', goodbye: 'Goodbye' } },
  { name: 'missing placeholder', category: 'Placeholder mismatch', catalog: { welcome: 'Welcome', goodbye: 'Goodbye' } },
  { name: 'empty catalog', category: 'Empty catalog', catalog: {} },
  { name: 'nested value', category: 'Invalid catalog', catalog: { welcome: { name: 'Welcome' }, goodbye: 'Goodbye' } },
  { name: 'nonobject catalog', category: 'Invalid catalog', catalog: [] },
];
for (const entry of brokenCatalogCases) {
  test(`guard rejects ${entry.name} in an isolated catalog`, (t) => {
    const f = fixture(t);
    f.writeCatalog(otherCode, entry.catalog);
    assert.ok(f.audit().problems.some(({ category }) => category === entry.category));
  });
}

test('guard rejects unreadable/malformed JSON and an empty reference catalog', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, `shared/i18n/locales/${otherCode}.json`), '{');
  f.writeCatalog(referenceCode, {});
  const categories = f.audit().problems.map(({ category }) => category);
  assert.ok(categories.includes('Unreadable JSON'));
  assert.ok(categories.includes('Empty reference'));
});

test('guard rejects unknown static keys even when every catalog agrees', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'electron/native.ts'), "t('missing_in_all_locales');");
  const result = f.audit();
  assert.equal(result.problems.filter(({ category }) => category === 'Missing referenced key').length, registry.languages.length);
});

test('guard rejects a source scan with no static matches or no source files', (t) => {
  const f = fixture(t);
  const source = path.join(f.dir, 'src/screen.tsx');
  fs.writeFileSync(source, 't(dynamicKey);');
  assert.ok(f.audit().problems.some(({ category }) => category === 'Empty key scan'));
  fs.unlinkSync(source);
  assert.ok(f.audit().problems.some(({ category }) => category === 'Empty source scan'));
});

test('guard rejects missing source roots and syntactically invalid sources', (t) => {
  const f = fixture(t);
  fs.rmdirSync(path.join(f.dir, 'electron'));
  fs.writeFileSync(path.join(f.dir, 'src/screen.tsx'), "const = ; t('welcome');");
  const result = f.audit();
  assert.ok(result.problems.some(({ category }) => category === 'Unreadable sources'));
  assert.ok(result.problems.some(({ category }) => category === 'Invalid source'));
});

const invalidRegistries = [
  null,
  { ...registry, languages: [] },
  { ...registry, defaultLanguage: 'not-registered' },
  { ...registry, languages: [...registry.languages, registry.languages[0]] },
  { ...registry, languages: [{ ...registry.languages[0], code: '../unsafe' }] },
  { ...registry, languages: [{ ...registry.languages[0], nativeName: '' }] },
  { ...registry, languages: [{ ...registry.languages[0], nsisLanguage: '' }] },
  { ...registry, languages: [{ ...registry.languages[0], htmlLang: 'not a locale' }] },
  { ...registry, languages: [{ ...registry.languages[0], intlLocale: 'xx-XX' }] },
];
for (const [index, invalid] of invalidRegistries.entries()) {
  test(`guard rejects invalid registry fixture ${index + 1}`, (t) => {
    const f = fixture(t);
    f.writeJson('shared/i18n/languages.json', invalid);
    assert.ok(f.audit().problems.some(({ category }) => category === 'Invalid registry'));
  });
}

test('guard rejects unregistered catalog files', (t) => {
  const f = fixture(t);
  f.writeCatalog('unregistered', { welcome: 'Hello' });
  assert.ok(f.audit().problems.some(({ category }) => category === 'Unregistered catalog'));
});

test('CLI returns nonzero for broken fixtures and prints the suite failure summary last', (t) => {
  const f = fixture(t);
  const valid = spawnSync(process.execPath, [guard, '--root', f.dir], { encoding: 'utf8' });
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /2 keys per catalog/);
  f.writeCatalog(otherCode, { welcome: '', goodbye: 'Goodbye' });
  const invalid = spawnSync(process.execPath, [guard, '--root', f.dir], { encoding: 'utf8' });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Localization: 3 problem\(s\) found:\n {2}Empty value +1\n {2}Placeholder mismatch +1\n {2}Unreviewed identical value +1\s*$/);
  const missingRoot = spawnSync(process.execPath, [guard, '--root', path.join(f.dir, 'absent')], { encoding: 'utf8' });
  assert.equal(missingRoot.status, 1);
  assert.match(missingRoot.stderr, /Empty source scan/);
});

test('failure summary sorts categories by frequency and pads them to suite width', () => {
  assert.equal(formatFailureSummary([
    { category: 'Missing key', detail: 'one' },
    { category: 'Empty value', detail: 'two' },
    { category: 'Missing key', detail: 'three' },
  ]), `Localization: 3 problem(s) found:\n  ${'Missing key'.padEnd(32)} 2\n  ${'Empty value'.padEnd(32)} 1`);
});

const inlineCases = [
  '<button>Save</button>',
  '<input aria-label="Search" />',
  '<input placeholder={"Search"} />',
  '<img alt={ok ? "Preview" : "Icon preview"} />',
  '<button title={`Open ${name}`}/>',
  '<span>{ok ? "Ready" : "Waiting"}</span>',
  '<span>{t("goodbye") || "Goodbye"}</span>',
  'const caption = "Save"; const ui = <button>{caption}</button>;',
  'const copy = { save: "Save" }; const ui = <button>{copy.save}</button>;',
  'const options = [{ label: "Spanish", value: "es" }];',
  'const notice = { message: `Failed to open ${name}` };',
  'function View({ label = "Save" }) { return <button>{label}</button>; }',
  '<CustomSelect ariaLabel="Choose language" />',
  '<span aria-description="Download progress" />',
  '<span aria-valuetext="Half complete" />',
];
for (const [index, code] of inlineCases.entries()) {
  test(`renderer guard rejects untranslated UI fixture ${index + 1}`, (t) => {
    const f = fixture(t);
    fs.writeFileSync(path.join(f.dir, 'src/inline.tsx'), code);
    assert.ok(f.audit().problems.some(({ category }) => category === 'Untranslated renderer text'), code);
  });
}

test('matching a catalog value does not exempt untranslated literal UI', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'src/inline.tsx'), '<span>Goodbye</span>');
  assert.ok(f.audit().problems.some(({ category }) => category === 'Untranslated renderer text'));
});

test('renderer guard accepts translated UI, catalog attributes, brands, units, shortcuts and CSS', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'src/translated.tsx'), `
    const view = <><span>{t('goodbye')}</span><input aria-label={t('welcome')}/>
      <span>CyberLauncher</span><kbd>Ctrl+1</kbd><span>20 GB</span><span>&gt;_</span>
      <style>{\`body { color: cyan; }\`}</style></>;
  `);
  assert.deepEqual(f.audit().problems, []);
});

test('conditional keys, reviewed tables and direct catalog access fail when missing in every language', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'src/tables.tsx'), `
    const actionKeys = { save: 'missing_table_key' };
    const SETTINGS_TABS = { general: { labelKey: 'missing_tab_key', descriptionKey: 'goodbye' } };
    const phrase = { titleKey: 'missing_title_key' };
    t(ok ? 'goodbye' : 'missing_conditional_key');
    translations[language].missing_direct_key;
    const caption = translations[language][ok ? 'goodbye' : 'missing_indexed_key'];
  `);
  const missing = f.audit().problems.filter(({ category }) => category === 'Missing referenced key');
  for (const key of ['missing_table_key', 'missing_tab_key', 'missing_title_key',
    'missing_conditional_key', 'missing_direct_key', 'missing_indexed_key']) {
    assert.ok(missing.some(({ detail }) => detail.endsWith(`.${key}`)), key);
  }
});

test('finite category, power and starter families are derived from source IDs, not surviving catalogs', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'shared/categories.ts'), `
    const ALL_CATEGORY_ID = 'all';
    const SYSTEM_CATEGORY_PRESETS = [{ id: ALL_CATEGORY_ID }, { id: 'custom' }];
  `);
  fs.writeFileSync(path.join(f.dir, 'src/power.ts'), "type PowerConfirmAction = 'shutdown' | 'sleep';");
  fs.writeFileSync(path.join(f.dir, 'shared/defaultApps.ts'), "const apps = [{ id: 1001, name: 'Factory app' }];");
  const missing = f.audit().problems.filter(({ category }) => category === 'Missing referenced key');
  for (const key of ['cat_all', 'cat_custom', 'power_action_shutdown', 'power_action_sleep', 'starter_app_1001']) {
    assert.ok(missing.some(({ detail }) => detail.endsWith(`.${key}`)), key);
  }
});

test('reviewed key tables cannot disguise an empty t() scan', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'src/screen.tsx'), "const actionKeys = { save: 'goodbye' }; t(actionKeys.save);");
  assert.ok(f.audit().problems.some(({ category }) => category === 'Empty key scan'));
});

test('phrase decks and named variants are checked even without a literal t() consumer', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'src/cyberBotPhrases.ts'), `
    const cyberBotPhrases = { greeting: [{ key: 'missing_phrase', emotion: 'happy' }] };
    function counted() { return 'cyberbot_missing_one'; }
    const namedPhrases = { goodbye: 'missing_named_phrase' };
  `);
  const missing = f.audit().problems.filter(({ category }) => category === 'Missing referenced key');
  for (const key of ['missing_phrase', 'cyberbot_missing_one', 'missing_named_phrase']) {
    assert.ok(missing.some(({ detail }) => detail.endsWith(`.${key}`)), key);
  }
});

test('keyboard badges and the GitHub action consume translated accessible labels', () => {
  function StarLabel({ code }: { code: typeof DEFAULT_LANGUAGE }) {
    const { starLabel } = useGitHubStar(async () => 'opened', (key) => translations[code][key]);
    return React.createElement('button', null, starLabel);
  }
  for (const code of LANGUAGE_CODES) {
    const catalog = translations[code];
    const enter = renderToStaticMarkup(React.createElement(EnterKeyBadge, { label: catalog.key_enter }));
    const escape = renderToStaticMarkup(React.createElement(EscKeyBadge, { label: catalog.key_escape }));
    assert.ok(enter.includes(`aria-label="${catalog.key_enter}"`));
    assert.ok(escape.includes(`aria-label="${catalog.key_escape}"`));
    const star = renderToStaticMarkup(React.createElement(StarLabel, { code }));
    assert.ok(star.includes(catalog.github_star_idle));
  }
});

test('native catalog references, public surfaces and generated HTML participate in the CLI audit', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.dir, 'electron/menu.ts'), "const labels = { title: nativeText('missing_native') }; const html = `<button>${escape(label)}Untranslated</button>`;");
  let result = f.audit();
  assert.ok(result.problems.some(p => p.category === 'Missing referenced key' && p.detail.includes('missing_native')));
  assert.ok(result.problems.some(p => p.category === 'Untranslated native/HTML text'));
  fs.writeFileSync(path.join(f.dir, 'electron/menu.ts'), "const labels = { title: translate(language, 'welcome') }; const html = `<button>${escape(label)}</button>`;");
  fs.mkdirSync(path.join(f.dir, 'public/tray'), { recursive: true });
  fs.writeFileSync(path.join(f.dir, 'public/tray/menu.js'), "button.textContent = 'Untranslated';");
  fs.writeFileSync(path.join(f.dir, 'public/tray/menu.html'), '<button aria-label="Untranslated"></button>');
  result = f.audit();
  assert.ok(result.problems.some(p => p.detail.includes('menu.js') && p.category === 'Untranslated native/HTML text'));
  assert.ok(result.problems.some(p => p.detail.includes('menu.html') && p.category === 'Untranslated native/HTML text'));
  fs.writeFileSync(path.join(f.dir, 'public/tray/menu.js'), 'button.textContent = data.label;');
  fs.writeFileSync(path.join(f.dir, 'public/tray/menu.html'), '<button></button>');
  assert.deepEqual(f.audit().problems, []);
});
