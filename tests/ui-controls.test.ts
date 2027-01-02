import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import React, { act, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { CustomSelect } from '../src/components/CustomSelect';
import { Checkbox } from '../src/components/Checkbox';
import { UwpImportConfirmModal } from '../src/components/UwpImportConfirmModal';
import { AppConfirmModals } from '../src/components/AppConfirmModals';
import { CyberAnalogClock } from '../src/components/CyberAnalogClock';
import { MODAL_SHADOW_AMBER, MODAL_SHADOW_CYAN } from '../src/components/modalTheme';
import {
  CYBERBOT_BUBBLE_SURFACE,
  CYBERBOT_BUBBLE_TAIL_SURFACE,
  CYBERBOT_BUBBLE_TONES,
} from '../src/components/companion/cyberBotBubbleTheme';
import { translations } from '../src/locales';
import { useDialogFocusTrap } from '../src/components/useDialogFocusTrap';
import { useMenuKeyboard } from '../src/components/useMenuKeyboard';
import AboutModal from '../src/AboutModal';
import { MissingShortcutModal } from '../src/components/MissingShortcutModal';
import { CommandPalette } from '../src/CommandPalette';
import { CyberBotPrompt } from '../src/components/companion/CyberBotPrompt';
import { TextFieldContextMenu } from '../src/components/TextFieldContextMenu';
import { computeVirtualWindow } from '../src/virtualWindow';
import {
  RIGHT_SIDEBAR_COMPACT_BREAKPOINT,
  RIGHT_SIDEBAR_DEFAULT_WIDTH,
  RIGHT_SIDEBAR_MAX_WIDTH,
  RIGHT_SIDEBAR_MIN_WIDTH,
  clampLeftSidebarWidth,
  clampRightSidebarWidth,
  restoreRightSidebarWidth,
} from '../src/sidebarLayout';
import { AppGrid, buildAppGridRows } from '../src/components/AppGrid';
import { preloadAppIcons } from '../src/components/AppIcon';
import type { LauncherApp } from '../shared/defaultApps';
import { isValidShortcut, shortcutFromKeyEvent } from '../shared/shortcuts';

test('CustomSelect renders accessible combobox trigger without native select element', () => {
  const markup = renderToStaticMarkup(
    React.createElement(CustomSelect, {
      value: 'browsers',
      onChange: () => { },
      ariaLabel: 'Category',
      options: [
        { value: 'uncategorized', label: 'Uncategorized' },
        { value: 'browsers', label: 'Browsers' },
        { value: 'design', label: 'Design' },
      ],
    })
  );

  assert.ok(markup.includes('role="combobox"'));
  assert.ok(markup.includes('aria-haspopup="listbox"'));
  assert.ok(markup.includes('aria-expanded="false"'));
  assert.ok(markup.includes('>Browsers<'));
  assert.equal(markup.includes('<select'), false);
});

test('Checkbox renders custom cyan and amber states around accessible input', () => {
  const unchecked = renderToStaticMarkup(
    React.createElement(Checkbox, {
      checked: false,
      onChange: () => { },
      ariaLabel: 'Force close',
    })
  );
  assert.ok(unchecked.includes('type="checkbox"'));
  assert.ok(unchecked.includes('border-slate-500/70'));
  assert.ok(unchecked.includes('opacity-0 scale-75'));

  const checkedCyan = renderToStaticMarkup(
    React.createElement(Checkbox, {
      checked: true,
      onChange: () => { },
      ariaLabel: 'Skip confirmation',
    })
  );
  assert.ok(checkedCyan.includes('checked=""'));
  assert.ok(checkedCyan.includes('bg-accent-strong'));
  assert.ok(checkedCyan.includes('opacity-100 scale-100'));

  const checkedAmber = renderToStaticMarkup(
    React.createElement(Checkbox, {
      checked: true,
      tone: 'amber',
      onChange: () => { },
      ariaLabel: 'Include shortcuts on reset',
    })
  );
  assert.ok(checkedAmber.includes('bg-amber-500'));
});

test('Launcher dialogs and CyberBot review use shared select and checkbox controls', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const confirmSource = readFileSync('src/components/AppConfirmModals.tsx', 'utf8');
  const storeImportSource = readFileSync('src/components/StoreImporterModal.tsx', 'utf8');
  const reviewSource = readFileSync('src/cyberbot-review.tsx', 'utf8');

  for (const [name, source] of [
    ['src/App.tsx', appSource],
    ['src/components/AppConfirmModals.tsx', confirmSource],
    ['src/components/StoreImporterModal.tsx', storeImportSource],
    ['src/cyberbot-review.tsx', reviewSource],
  ] as const) {
    assert.equal(/<select[\s>]/.test(source), false, `${name} must not render native <select> elements`);
    assert.equal(/type="checkbox"/.test(source), false, `${name} must not render native checkbox inputs`);
  }

  assert.ok(appSource.includes('<CustomSelect'));
  assert.ok(appSource.includes('<StoreImporterModal'));
  assert.ok(storeImportSource.includes('<UwpImportConfirmModal'));
  assert.ok(appSource.includes('<AppConfirmModals'));
  assert.ok(confirmSource.includes('<Checkbox'));
  assert.ok(reviewSource.includes('<CustomSelect'));
  assert.ok(reviewSource.includes('<Checkbox'));
});

test('UwpImportConfirmModal prioritizes app icon and name over subtle action header', () => {
  const withIcon = renderToStaticMarkup(
    React.createElement(UwpImportConfirmModal, {
      app: {
        name: 'Affinity',
        aumid: 'Canva.Affinity_8a0j1tnjnt4a4!Canva.Affinity',
        icon: 'data:image/png;base64,iVBORw0KGgo=',
      },
      category: 'Design',
      onChangeCategory: () => { },
      categoryOptions: [
        { value: 'Uncategorized', label: 'Uncategorized' },
        { value: 'Design', label: 'Design' },
      ],
      onCancel: () => { },
      onConfirm: () => { },
      t: (key) => translations.en[key],
    })
  );

  assert.ok(withIcon.includes('Affinity'));
  assert.ok(withIcon.includes('src="data:image/png;base64,iVBORw0KGgo="'));
  assert.ok(withIcon.includes('text-base font-bold text-white'));
  assert.ok(withIcon.includes('text-[11px] font-cyber font-bold text-slate-400'));
  assert.equal(withIcon.includes('tracking-widest uppercase">Import app'), false,
    'the confirm dialog title must not be forced uppercase');
  assert.ok(withIcon.includes(MODAL_SHADOW_CYAN));
  assert.equal(withIcon.includes('shadow-[0_0_30px_rgba(34,211,238,0.2)]'), false);

  const withoutIcon = renderToStaticMarkup(
    React.createElement(UwpImportConfirmModal, {
      app: {
        name: 'Affinity',
        aumid: 'Canva.Affinity_8a0j1tnjnt4a4!Canva.Affinity',
        icon: '',
      },
      category: 'Design',
      onChangeCategory: () => { },
      categoryOptions: [{ value: 'Design', label: 'Design' }],
      onCancel: () => { },
      onConfirm: () => { },
      t: (key) => translations.en[key],
    })
  );
  assert.ok(withoutIcon.includes('>UWP<'));
});

test('Modals use calmed glow tokens across UWP, Power, Onboarding, CommandPalette, and MissingShortcut', () => {
  const onboardingSource = readFileSync('src/components/OnboardingModal.tsx', 'utf8');
  const missingSource = readFileSync('src/components/MissingShortcutModal.tsx', 'utf8');
  const paletteSource = readFileSync('src/CommandPalette.tsx', 'utf8');
  const confirmSource = readFileSync('src/components/AppConfirmModals.tsx', 'utf8');
  const appSource = readFileSync('src/App.tsx', 'utf8');

  assert.equal(onboardingSource.includes('0_0_25px_rgba(34,211,238,0.14)'), false);
  assert.equal(missingSource.includes('0_0_35px_rgba(245,158,11,0.14)'), false);
  assert.equal(paletteSource.includes('0_0_20px_rgba(34,211,238,0.12)'), false);
  assert.equal(confirmSource.includes('0_0_30px_rgba'), false);
  assert.equal(appSource.includes('0_0_35px_rgba(245,158,11,0.25)'), false);
  assert.equal(appSource.includes('0_0_20px_rgba(34,211,238,0.1)'), false);

  const factoryMarkup = renderToStaticMarkup(
    React.createElement(AppConfirmModals, {
      t: (key) => translations.en[key],
      getCategoryDisplayName: (cat) => cat.name,
      appToDelete: null,
      dontAskAgainOnAppDelete: false,
      onChangeDontAskAgainOnAppDelete: () => { },
      onCancelDeleteApp: () => { },
      onConfirmDeleteApp: () => { },
      categoryToDelete: null,
      onCancelDeleteCategory: () => { },
      onConfirmDeleteCategory: () => { },
      confirmResetType: null,
      onCancelReset: () => { },
      onConfirmReset: () => { },
      backupToRestore: null,
      onCancelRestoreBackup: () => { },
      onConfirmRestoreBackup: () => { },
      backupToDelete: null,
      onCancelDeleteBackup: () => { },
      onConfirmDeleteBackup: () => { },
      isFactoryResetOpen: true,
      factoryResetIncludeApps: true,
      onChangeFactoryResetIncludeApps: () => { },
      onCancelFactoryReset: () => { },
      onConfirmFactoryReset: () => { },
      powerConfirmAction: null,
      powerCountdown: 10,
      powerForceClose: false,
      onChangePowerForceClose: () => { },
      onCancelPowerAction: () => { },
      onExecutePowerAction: () => { },
    })
  );
  assert.ok(factoryMarkup.includes(MODAL_SHADOW_AMBER));
  assert.ok(factoryMarkup.includes('bg-amber-500 border-amber-400'));
});

test('CyberBot prompt, speech bubble, and desktop toast share unified Capture-1 border and glow tokens', () => {
  const promptSource = readFileSync('src/components/companion/CyberBotPrompt.tsx', 'utf8');
  const bubbleSource = readFileSync('src/components/companion/CyberSpeechBubble.tsx', 'utf8');
  const toastCss = readFileSync('src/components/companion/desktop/toast-window.css', 'utf8');

  assert.ok(CYBERBOT_BUBBLE_SURFACE.includes('bg-[#080d1a]/95'));
  assert.ok(CYBERBOT_BUBBLE_TAIL_SURFACE.includes('bg-[#080d1a]'));
  assert.ok(CYBERBOT_BUBBLE_TONES.default.frame.includes('border-cyan-500/30'));
  assert.ok(CYBERBOT_BUBBLE_TONES.default.frame.includes('shadow-[0_12px_36px_rgba(0,0,0,0.65),0_0_20px_rgba(34,211,238,0.12)]'));

  for (const src of [promptSource, bubbleSource]) {
    assert.ok(src.includes('CYBERBOT_BUBBLE_SURFACE'));
    assert.ok(src.includes('CYBERBOT_BUBBLE_TAIL_SURFACE'));
    assert.ok(src.includes('CYBERBOT_BUBBLE_TONES'));
  }

  assert.ok(toastCss.includes('rgba(8, 13, 26, 0.95)'));
  assert.ok(toastCss.includes('rgba(6, 182, 212, 0.30)'));
  assert.ok(toastCss.includes('0 12px 36px rgba(0, 0, 0, 0.65), 0 0 20px rgba(34, 211, 238, 0.12)'));
  assert.ok(toastCss.includes('background: #080d1a;'));

  for (const hardcodedLabel of ['Monitor Sistema', 'Ajustes CyberBot', 'Activar Sonido', 'Modo Silencio']) {
    assert.equal(promptSource.includes(`'${hardcodedLabel}'`), false, `Hardcoded label ${hardcodedLabel} should be localized`);
  }

  for (const lang of ['es', 'en'] as const) {
    assert.ok(translations[lang].cyberbot_prompt_action_cyberbot_settings_short);
    assert.ok(translations[lang].cyberbot_prompt_action_quiet_enable_short);
    assert.ok(translations[lang].cyberbot_prompt_action_quiet_disable_short);
  }
});

test('All Items / Todo headings and shortcut terminology stay aligned in English and Spanish', () => {
  assert.equal(translations.es.cat_all, 'Todo');
  assert.equal(translations.en.cat_all, 'All Items');
  assert.equal(translations.es.title_all_apps, 'TODO');
  assert.equal(translations.en.title_all_apps, 'ALL ITEMS');
  assert.equal(translations.es.title_apps, 'ACCESOS');
  assert.equal(translations.en.title_apps, 'SHORTCUTS');
  assert.equal(translations.es.title_most_used, 'MÁS USADOS');
  assert.equal(translations.en.title_most_used, 'MOST USED');
  assert.equal(translations.es.hud_clock_no_apps.includes('\u2014'), false);
  assert.equal(translations.en.hud_clock_no_apps.includes('\u2014'), false);

  const leftSidebarSource = readFileSync('src/components/LeftSidebar.tsx', 'utf8');
  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(leftSidebarSource.includes('const isAllCategory = cat.id === ALL_CATEGORY_ID;'));
  assert.ok(leftSidebarSource.includes('{isAllCategory ? ('));
  assert.ok(leftSidebarSource.includes("isAllCategory ? 'text-[15px]' : 'text-sm'"));
  assert.ok(appSource.includes("<LayoutGrid className=\"w-4 h-4 text-slate-400 shrink-0\" />"));
});

test('CyberAnalogClock renders sober dial with theme-aware vector icon watermark and no loud neon filters', () => {
  const fixedDate = new Date(2026, 10, 14, 15, 34, 23);
  const markup = renderToStaticMarkup(
    React.createElement(CyberAnalogClock, {
      visible: false,
      timeOverride: fixedDate,
    })
  );

  assert.equal(markup.includes('./icon-256.png'), false, 'analog clock must not load the raster icon');
  assert.equal(markup.includes('<image'), false, 'analog clock watermark must be inline SVG');
  assert.ok(markup.includes('cyber-clock-logo-clip'));
  assert.ok(markup.includes('cyber-clock-logo-fade'));
  assert.ok(markup.includes('viewBox="0 0 1164 1164"'));
  assert.ok(markup.includes('x="36"'));
  assert.ok(markup.includes('y="36"'));
  assert.ok(markup.includes('width="108"'));
  assert.ok(markup.includes('height="108"'));
  assert.equal(markup.includes('--brand-base'), false, 'clock watermark must omit the dark icon base tile');
  assert.ok(markup.includes('width="82"'));
  assert.ok(markup.includes('font-size="11"'));
  assert.ok(markup.includes('15:34:23'));
  assert.equal(markup.includes('CYBERLAUNCHER'), false);
  assert.equal(markup.includes('CYBERGEMS'), false);
  assert.equal(markup.includes('feGaussianBlur'), false);
  assert.ok(markup.includes('shadow-[0_10px_24px_rgba(0,0,0,0.36)'));
  assert.equal(markup.includes('0_12px_28px_rgba(0,0,0,0.45)'), false, 'analog clock shadow must stay subtle');
  const clockSource = readFileSync('src/components/CyberAnalogClock.tsx', 'utf8');
  assert.ok(clockSource.includes('<BrandIcon'));
  assert.ok(clockSource.includes('showBase={false}'));
});

test('Collapsible favorites, scheduler inline shortcut search, and tray pin popup wrapping are localized and intact', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const clockHudSource = readFileSync('src/components/hud/ClockHUD.tsx', 'utf8');
  const trayTipJs = readFileSync('public/tray/tray-pin-tip.js', 'utf8');
  const trayTipCss = readFileSync('public/tray/tray-pin-tip.css', 'utf8');
  const trayTipHtml = readFileSync('public/tray/tray-pin-tip.html', 'utf8');

  assert.ok(translations.es.favorites_collapse);
  assert.ok(translations.es.favorites_expand);
  assert.ok(translations.en.favorites_collapse);
  assert.ok(translations.en.favorites_expand);
  assert.ok(translations.es.hud_clock_no_matching_apps);
  assert.ok(translations.en.hud_clock_no_matching_apps);

  assert.ok(appSource.includes('cl_favorites_collapsed'));
  assert.ok(appSource.includes('aria-expanded={!isFavoritesCollapsed}'));
  assert.ok(clockHudSource.includes('setAppSearchQuery'));
  assert.ok(clockHudSource.includes("t('hud_clock_no_matching_apps')"));

  assert.ok(trayTipJs.includes("inline.className = 'overflow-inline'"));
  assert.ok(trayTipJs.includes('bodyEl.replaceChildren'));
  assert.ok(trayTipJs.includes('inline.append(glyph, document.createTextNode(t.bodyPunct))'));
  assert.ok(trayTipCss.includes('.overflow-inline'));
  assert.ok(trayTipCss.includes('white-space: nowrap'));
  assert.ok(trayTipHtml.includes('class="checkbox-shell"'));
  assert.ok(trayTipHtml.includes('class="checkbox-box"'));
  assert.ok(trayTipCss.includes('#06b6d4'));
  assert.equal(trayTipHtml.includes('onerror='), false);
  // Both actions stay on one row in every locale: no wrapping, no shrink.
  assert.ok(trayTipCss.includes('.actions {'));
  assert.ok(trayTipCss.includes('flex-wrap: nowrap'));
  assert.ok(trayTipCss.includes('white-space: nowrap'));
  assert.ok(trayTipCss.includes('flex-shrink: 0'));
  assert.ok(trayTipCss.includes('width: 380px'));
  // Dismiss is the primary action with a thumbs-up; settings is secondary with a gear.
  assert.ok(trayTipHtml.includes('id="gotItBtn" class="btn btn-primary"'));
  assert.ok(trayTipHtml.includes('id="settingsBtn" class="btn btn-secondary"'));
  assert.ok(trayTipHtml.indexOf('id="settingsBtn"') < trayTipHtml.indexOf('id="gotItBtn"'));
  const gotItMarkup = trayTipHtml.slice(trayTipHtml.indexOf('id="gotItBtn"'), trayTipHtml.indexOf('id="gotItBtnLabel"'));
  assert.ok(gotItMarkup.includes('class="btn-icon"'));
  assert.ok(gotItMarkup.includes('M7 10v12'), 'dismiss button uses a thumbs-up icon');
  assert.ok(trayTipHtml.includes('<span id="gotItBtnLabel"></span>'));
  const settingsMarkup = trayTipHtml.slice(trayTipHtml.indexOf('id="settingsBtn"'), trayTipHtml.indexOf('id="settingsBtnLabel"'));
  assert.ok(settingsMarkup.includes('class="btn-icon"'));
  assert.ok(settingsMarkup.includes('<circle cx="12" cy="12" r="3"/>'), 'settings button uses a gear icon');
  assert.equal(settingsMarkup.includes('M18 13v6'), false, 'external-link glyph must be gone');
  assert.ok(trayTipJs.includes("const gotItBtnLabel = document.getElementById('gotItBtnLabel');"));
  assert.ok(trayTipJs.includes('gotItBtnLabel.textContent = t.gotIt;'));
  assert.ok(trayTipJs.includes('settingsBtnLabel.textContent = t.openSettings;'));
});

test('Tray pin tip only offers the dismissal checkbox and persists it on automatic opens', () => {
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  const trayTipJs = readFileSync('public/tray/tray-pin-tip.js', 'utf8');

  assert.ok(mainSource.includes('function showTrayPinTip(customAnchor?: any, automatic = false)'));
  assert.ok(mainSource.includes('showTrayPinTip(undefined, true)'));
  assert.ok(mainSource.includes('trayPinTipWin.showInactive()'));
  assert.equal(mainSource.includes('trayPinTipWin.focus()'), false);
  assert.ok(mainSource.includes('if (trayPinTipAutomatic && dontShowAgain)'));
  assert.ok(mainSource.includes('function trayPinTipGeometry(anchor: any, windowW = 468, windowH = 360) {'));
  assert.ok(mainSource.includes('const cardW = 380;'));
  assert.ok(mainSource.includes('const w = Math.min(Math.max(size.width, 380), 500);'));
  assert.ok(trayTipJs.includes("const automatic = data.automatic === true;"));
  assert.ok(trayTipJs.includes("dontShowWrap.style.display = automatic ? '' : 'none';"));
  assert.ok(trayTipJs.includes('function shouldRememberDismissal()'));
  assert.ok(trayTipJs.includes('return Boolean(latestData && latestData.automatic === true && dontShowCheckbox.checked);'));
});

test('Launcher controls that remove the focus outline keep a visible focus indicator', () => {
  for (const path of ['src/App.tsx', 'src/components/RightSidebar.tsx', 'src/components/Taskbar.tsx', 'src/components/AppDrawer.tsx', 'src/components/AppConfirmModals.tsx', 'src/components/companion/CyberSpeechBubble.tsx']) {
    const source = readFileSync(path, 'utf8');
    const offenders = source.split('\n')
      .map((line, index) => ({ line, number: index + 1 }))
      .filter(({ line }) => line.includes('focus:outline-none')
        && !line.includes('focus-visible:outline')
        && !line.includes('focus:ring')
        && !line.includes('focus:bg-'))
      .map(({ number }) => number);
    assert.deepEqual(offenders, [], `${path} lines without a focus indicator: ${offenders.join(', ')}`);
  }
});

test('Titlebar and list toggles carry explicit names and pressed state', () => {
  const appSource = [
    'src/App.tsx',
    'src/components/LeftSidebar.tsx',
    'src/components/RightSidebar.tsx',
    'src/components/Taskbar.tsx',
    'src/components/AppDrawer.tsx',
  ].map((file) => readFileSync(file, 'utf8')).join('\n');

  assert.ok(appSource.includes('aria-pressed={isAlwaysOnTop}'));
  assert.ok(appSource.includes("aria-label={isAlwaysOnTop ? t('tooltip_pin_off') : t('tooltip_pin_on')}"));
  assert.ok(appSource.includes("aria-label={t('tooltip_settings')}"));
  assert.ok(appSource.includes("aria-label={t('tooltip_minimize')}"));
  assert.ok(appSource.includes("aria-label={t('tooltip_left_sidebar_collapse')}"));
  assert.ok(appSource.includes("aria-label={t('tooltip_left_sidebar_expand')}"));
  assert.ok(appSource.includes("aria-label={`${displayName} (${cat.count})`}"));
  assert.ok(appSource.includes("aria-pressed={searchScope === 'system'}"));
  assert.ok(appSource.includes("aria-pressed={searchTypeFilter === 'all'}"));
  assert.ok(appSource.includes("aria-pressed={viewMode === 'grid'}"));
  assert.ok(appSource.includes("aria-pressed={appsSortOrder === 'desc'}"));
  assert.ok(appSource.includes("aria-label={t('ctx_reset_most_used')}"));
  assert.ok(appSource.includes("aria-label={t('tooltip_browse_options')}"));
  assert.ok(appSource.includes('aria-label={app.name}'));
});

test('Favorites cards are named and operable from the keyboard', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');

  assert.ok(appSource.includes("if (e.key !== 'Enter' && e.key !== ' ') return;"));
  assert.ok(translations.en.apps_no_results_hint);
  assert.ok(translations.es.apps_no_results_hint);
  assert.ok(translations.en.apps_empty_category_hint);
  assert.ok(appSource.includes("t('apps_no_results_hint')"));
  assert.ok(appSource.includes('!searchQuery && activeCategory === ALL_CATEGORY_ID'));
});

test('Hover-only launcher actions also reveal on keyboard focus', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const offenders = appSource.split('\n')
    .filter((line) => /opacity-0 group-hover:opacity-100(?! group-focus-within| focus-within)/.test(line));
  assert.deepEqual(offenders, []);
});

test('Tooltips show on keyboard focus by default', () => {
  const tooltipSource = readFileSync('src/Tooltip.tsx', 'utf8');
  assert.ok(tooltipSource.includes('showOnFocus = true'));
});

test('Confirm dialogs expose dialog semantics labelled by their heading', () => {
  const markup = renderToStaticMarkup(
    React.createElement(AppConfirmModals, {
      t: (key) => translations.en[key],
      getCategoryDisplayName: (cat) => cat.name,
      appToDelete: { id: 1, name: 'Affinity' },
      dontAskAgainOnAppDelete: false,
      onChangeDontAskAgainOnAppDelete: () => { },
      onCancelDeleteApp: () => { },
      onConfirmDeleteApp: () => { },
      categoryToDelete: null,
      onCancelDeleteCategory: () => { },
      onConfirmDeleteCategory: () => { },
      confirmResetType: null,
      onCancelReset: () => { },
      onConfirmReset: () => { },
      backupToRestore: null,
      onCancelRestoreBackup: () => { },
      onConfirmRestoreBackup: () => { },
      backupToDelete: null,
      onCancelDeleteBackup: () => { },
      onConfirmDeleteBackup: () => { },
      isFactoryResetOpen: false,
      factoryResetIncludeApps: true,
      onChangeFactoryResetIncludeApps: () => { },
      onCancelFactoryReset: () => { },
      onConfirmFactoryReset: () => { },
      powerConfirmAction: null,
      powerCountdown: 10,
      powerForceClose: false,
      onChangePowerForceClose: () => { },
      onCancelPowerAction: () => { },
      onExecutePowerAction: () => { },
    })
  );

  assert.ok(markup.includes('role="dialog"'));
  assert.ok(markup.includes('aria-modal="true"'));
  const labelledBy = markup.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy, 'dialog must reference its heading');
  assert.ok(markup.includes(`<h2 id="${labelledBy}"`), 'referenced heading id must exist');
});

test('About and missing-shortcut dialogs expose dialog semantics', () => {
  const aboutMarkup = renderToStaticMarkup(
    React.createElement(AboutModal, {
      language: 'en',
      t: (key: string) => translations.en[key as keyof typeof translations.en] ?? key,
      onUpdateAvailable: () => { },
      onClose: () => { },
      isElectron: false,
    })
  );
  assert.ok(aboutMarkup.includes('role="dialog"'));
  assert.ok(aboutMarkup.includes('aria-labelledby="about-title"'));
  assert.ok(aboutMarkup.includes('id="about-title"'));

  const missingMarkup = renderToStaticMarkup(
    React.createElement(MissingShortcutModal, {
      isOpen: true,
      appName: 'Affinity',
      savedPath: 'C:\\Apps\\Affinity.exe',
      isRelinking: false,
      t: (key) => translations.en[key],
      onClose: () => { },
      onDelete: () => { },
      onLocate: () => { },
    })
  );
  assert.ok(missingMarkup.includes('role="dialog"'));
  assert.ok(missingMarkup.includes('aria-labelledby="missing-shortcut-title"'));
});

test('Launcher drawers and category dialogs use the shared focus trap', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const drawerSource = readFileSync('src/components/AppDrawer.tsx', 'utf8');
  const settingsSource = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
  const systemHudSource = readFileSync('src/components/hud/SystemHUD.tsx', 'utf8');
  const storageHudSource = readFileSync('src/components/hud/StorageHUD.tsx', 'utf8');
  const clockHudSource = readFileSync('src/components/hud/ClockHUD.tsx', 'utf8');
  const labelledBySource: Record<string, string> = {
    'settings-title': settingsSource,
    'app-drawer-title': drawerSource,
    'add-category-title': appSource,
    'edit-category-title': appSource,
    'system-hud-title': systemHudSource,
    'storage-hud-title': storageHudSource,
    'clock-hud-title': clockHudSource,
  };
  for (const [id, source] of Object.entries(labelledBySource)) {
    assert.ok(source.includes(`aria-labelledby="${id}"`), `${id} labelledby missing`);
    assert.ok(source.includes(`id="${id}"`), `${id} heading id missing`);
  }
  assert.ok(appSource.includes('useDialogFocusTrap(settingsPanelRef, isSettingsOpen)'));
  assert.ok(appSource.includes('useDialogFocusTrap(appDrawerPanelRef, Boolean(editingApp || isAddingApp))'));
  assert.ok(appSource.includes('useDialogFocusTrap(addCategoryPanelRef, isAddingCategory)'));
  assert.ok(appSource.includes('useDialogFocusTrap(editCategoryPanelRef, Boolean(editingCategory))'));
  assert.ok(systemHudSource.includes('useDialogFocusTrap(panelRef, isOpen)'));
  assert.ok(storageHudSource.includes('useDialogFocusTrap(panelRef, isOpen)'));
  assert.ok(clockHudSource.includes('useDialogFocusTrap(panelRef, isOpen, onClose)'));
});

test('useDialogFocusTrap focuses the panel, traps Tab, handles Escape, and restores focus', async () => {
  const win = new Window({ url: 'http://localhost' });
  const globals = ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'IS_REACT_ACT_ENVIRONMENT'];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    const value = key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (win as any)[key];
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  const doc = win.document as unknown as Document;
  const outside = doc.createElement('button');
  outside.textContent = 'Outside';
  doc.body.append(outside);
  outside.focus();

  const host = doc.createElement('div');
  doc.body.append(host);
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);
  let escapes = 0;

  function Harness() {
    const panelRef = useRef<HTMLDivElement>(null);
    useDialogFocusTrap(panelRef, true, () => { escapes += 1; });
    return React.createElement('div', { ref: panelRef, tabIndex: -1, role: 'dialog', 'aria-label': 'Test dialog' },
      React.createElement('button', { id: 'first' }, 'First'),
      React.createElement('button', { id: 'second' }, 'Second'));
  }

  const keydown = (target: Element, init: { key: string; shiftKey?: boolean }) => {
    const event = new (win as any).KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };

  try {
    await act(async () => root.render(React.createElement(Harness)));
    const panel = host.querySelector('[role="dialog"]') as HTMLElement;
    const first = host.querySelector('#first') as HTMLElement;
    const second = host.querySelector('#second') as HTMLElement;
    assert.ok(panel && first && second);
    // happy-dom has no layout; report rects so the trap treats controls as visible.
    for (const control of [first, second]) {
      (control as any).getClientRects = () => [{}];
    }

    assert.equal(doc.activeElement, panel, 'panel receives focus on open');
    second.focus();
    keydown(second, { key: 'Tab' });
    assert.equal(doc.activeElement, first, 'Tab on the last control wraps to the first');
    keydown(first, { key: 'Tab', shiftKey: true });
    assert.equal(doc.activeElement, second, 'Shift+Tab on the first control wraps to the last');
    keydown(second, { key: 'Escape' });
    assert.equal(escapes, 1, 'Escape invokes the close callback');

    await act(async () => root.unmount());
    assert.equal(doc.activeElement, outside, 'focus returns to the element that had it before open');
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    }
    win.close();
  }
});

test('useMenuKeyboard focuses items, wraps arrows, closes on Escape and restores the opener', async () => {
  const win = new Window({ url: 'http://localhost' });
  const globals = ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'IS_REACT_ACT_ENVIRONMENT'];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    const value = key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (win as any)[key];
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  const doc = win.document as unknown as Document;
  const opener = doc.createElement('button');
  opener.textContent = 'Open menu';
  doc.body.append(opener);
  opener.focus();

  const host = doc.createElement('div');
  doc.body.append(host);
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);

  function Harness() {
    const menuRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(true);
    useMenuKeyboard(menuRef, open, () => setOpen(false));
    if (!open) return React.createElement('button', { id: 'closed' }, 'Closed');
    return React.createElement('div', { ref: menuRef, role: 'menu', 'aria-label': 'Test menu' },
      React.createElement('button', { role: 'menuitem', id: 'one', type: 'button' }, 'One'),
      React.createElement('button', { role: 'menuitem', id: 'two', type: 'button' }, 'Two'),
      React.createElement('button', { role: 'menuitem', id: 'three', type: 'button', disabled: true }, 'Three'));
  }

  const keydown = async (target: Element, key: string) => {
    await act(async () => {
      target.dispatchEvent(new (win as any).KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    });
  };

  try {
    await act(async () => root.render(React.createElement(Harness)));
    const one = host.querySelector('#one') as HTMLElement;
    const two = host.querySelector('#two') as HTMLElement;
    assert.ok(one && two);
    assert.equal(doc.activeElement, one, 'first enabled item receives focus on open');
    await keydown(one, 'ArrowDown');
    assert.equal(doc.activeElement, two);
    await keydown(two, 'ArrowDown');
    assert.equal(doc.activeElement, one, 'ArrowDown wraps and skips disabled items');
    await keydown(one, 'End');
    assert.equal(doc.activeElement, two);
    await keydown(two, 'Home');
    assert.equal(doc.activeElement, one);
    await keydown(one, 'Escape');
    assert.equal(host.querySelector('[role="menu"]'), null, 'Escape closes the menu');
    assert.equal(doc.activeElement, opener, 'focus returns to the element that opened the menu');
  } finally {
    await act(async () => root.unmount());
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    }
    win.close();
  }
});

test('CommandPalette traps focus and exposes a labelled dialog', () => {
  const source = readFileSync('src/CommandPalette.tsx', 'utf8');
  assert.ok(source.includes('useDialogFocusTrap(dialogRef, isOpen, onClose)'));
  const promptSource = readFileSync('src/components/companion/CyberBotPrompt.tsx', 'utf8');
  assert.ok(promptSource.includes('useDialogFocusTrap(containerRef, isOpen)'));
  const confirmSource = readFileSync('src/components/UwpImportConfirmModal.tsx', 'utf8');
  assert.ok(confirmSource.includes('useDialogFocusTrap(panelRef, true, onCancel)'));
  const updateNotice = readFileSync('src/UpdateNotice.tsx', 'utf8');
  assert.ok(updateNotice.includes('role="region"'));
  assert.ok(updateNotice.includes('aria-live="polite"'));
});

test('Power menu, system search and terminal expose keyboard and screen reader access', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const contextMenusSource = readFileSync('src/components/AppContextMenus.tsx', 'utf8');
  const taskbarSource = readFileSync('src/components/Taskbar.tsx', 'utf8');
  const terminalSource = readFileSync('src/CyberTerminal.tsx', 'utf8');
  assert.ok(appSource.includes('useMenuKeyboard(powerMenuListRef, isPowerMenuOpen, () => setIsPowerMenuOpen(false), powerMenuButtonRef)'));
  assert.ok(taskbarSource.includes('aria-haspopup="menu"'));
  assert.ok(taskbarSource.includes('aria-expanded={isPowerMenuOpen}'));
  assert.ok(taskbarSource.includes('id="power-menu"'));
  assert.ok(contextMenusSource.includes('aria-label={t(\'ctx_menu_label\')}'));
  assert.ok(appSource.includes("role={notification?.type === 'error' ? 'alert' : 'status'}"));
  assert.ok(appSource.includes('aria-live={notification?.type === \'error\' ? \'assertive\' : \'polite\'}'));
  assert.ok(appSource.includes('systemSearchError') && appSource.includes("t('search_system_failed')"));
  assert.ok(terminalSource.includes('role="group"'));
  assert.ok(terminalSource.includes('tabIndex={0}'));
  assert.ok(terminalSource.includes("aria-label={t('terminal_input_label')}"));
});

test('CommandPalette input is a combobox linked to the active option', () => {
  const markup = renderToStaticMarkup(
    React.createElement(CommandPalette, {
      t: (key) => translations.en[key],
      isOpen: true,
      onClose: () => { },
      label: 'Commands',
      placeholder: 'Search commands',
      noResults: 'No results',
      navigateHint: 'Navigate',
      executeHint: 'Run',
      closeHint: 'Close',
      commands: [
        { id: 'open-settings', group: 'General', label: 'Settings', onSelect: () => { } },
        { id: 'open-terminal', group: 'General', label: 'Terminal', disabled: true, disabledReason: 'Unavailable', onSelect: () => { } },
      ],
    })
  );

  assert.ok(markup.includes('role="combobox"'));
  assert.ok(markup.includes('aria-controls="command-palette-listbox"'));
  assert.ok(markup.includes('aria-activedescendant="command-palette-option-0"'));
  assert.ok(markup.includes('id="command-palette-listbox"'));
  assert.ok(markup.includes('role="option"'));
  assert.ok(markup.includes('aria-selected="true"'));
  assert.ok(markup.includes('id="command-palette-option-0"'));
  assert.ok(markup.includes('tabindex="-1"'), 'options stay out of the tab order behind the combobox input');
});

test('CyberBot prompt input is a combobox linked to its listbox', () => {
  const markup = renderToStaticMarkup(
    React.createElement(CyberBotPrompt, {
      isOpen: true,
      onClose: () => { },
      t: (key) => translations.en[key],
      apps: [{ id: 1, name: 'Affinity', category: 'Design', usage: 10, path: 'C:\\Affinity.exe' }],
      favoriteIds: [1],
      onLaunchApp: () => { },
    })
  );

  assert.ok(markup.includes('role="combobox"'));
  assert.ok(markup.includes('aria-controls="cyberbot-prompt-listbox"'));
  assert.ok(markup.includes('id="cyberbot-prompt-listbox"'));
  assert.ok(markup.includes('role="listbox"'));
  if (markup.includes('cyberbot-prompt-option-')) {
    assert.ok(markup.includes('aria-activedescendant="cyberbot-prompt-option-0"'));
    assert.ok(markup.includes('id="cyberbot-prompt-option-0"'));
    assert.ok(markup.includes('aria-selected="true"'));
  }
});

test('Text field context menu receives focus and answers arrow keys', async () => {
  const win = new Window({ url: 'http://localhost' });
  const globals = ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Node', 'Event', 'IS_REACT_ACT_ENVIRONMENT'];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    const value = key === 'IS_REACT_ACT_ENVIRONMENT' ? true : (win as any)[key];
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  const doc = win.document as unknown as Document;
  const host = doc.createElement('div');
  doc.body.append(host);
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);

  function Harness() {
    return React.createElement(React.Fragment, null,
      React.createElement('input', { id: 'field', defaultValue: 'hello' }),
      React.createElement(TextFieldContextMenu, { t: (key: any) => translations.en[key] }));
  }

  const keydown = (target: Element, key: string) => {
    target.dispatchEvent(new (win as any).KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  };

  try {
    await act(async () => root.render(React.createElement(Harness)));
    const input = host.querySelector('#field') as HTMLInputElement;
    assert.ok(input);
    input.focus();
    try { input.setSelectionRange(0, 5); } catch { /* happy-dom selection is best-effort */ }

    await act(async () => {
      input.dispatchEvent(new (win as any).MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    });

    const menu = doc.querySelector('[data-text-field-context-menu]') as HTMLElement;
    assert.ok(menu, 'context menu should open for the editable field');
    const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)')];
    assert.ok(items.length >= 2, 'at least two items should be enabled for a selected field');
    assert.equal(doc.activeElement, items[0], 'first enabled item receives focus on open');

    await act(async () => { keydown(items[0], 'ArrowDown'); });
    assert.equal(doc.activeElement, items[1], 'ArrowDown moves to the next item');
    await act(async () => { keydown(items[1], 'ArrowUp'); });
    assert.equal(doc.activeElement, items[0], 'ArrowUp moves back to the previous item');
    await act(async () => { keydown(items[0], 'End'); });
    assert.equal(doc.activeElement, items.at(-1), 'End jumps to the last item');
    await act(async () => { keydown(items.at(-1)!, 'Home'); });
    assert.equal(doc.activeElement, items[0], 'Home jumps to the first item');

    await act(async () => { keydown(items[0], 'Escape'); });
    assert.equal(doc.querySelector('[data-text-field-context-menu]'), null, 'Escape closes the menu');
    assert.equal(doc.activeElement, input, 'Escape returns focus to the field');
  } finally {
    await act(async () => root.unmount());
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    }
    win.close();
  }
});

test('Reduced motion is honored globally across CSS, library animation, and the terminal cursor', () => {
  const globalReset = [
    '@media (prefers-reduced-motion: reduce)',
    'animation-duration: 0.01ms !important;',
    'animation-iteration-count: 1 !important;',
    'transition-duration: 0.01ms !important;',
  ];

  const css = readFileSync('src/index.css', 'utf8');
  for (const fragment of globalReset) assert.ok(css.includes(fragment), `index.css missing ${fragment}`);

  const toastCss = readFileSync('src/components/companion/desktop/toast-window.css', 'utf8');
  for (const fragment of globalReset) assert.ok(toastCss.includes(fragment), `toast-window.css missing ${fragment}`);

  const trayCss = readFileSync('public/tray/tray-menu.css', 'utf8');
  for (const fragment of globalReset) assert.ok(trayCss.includes(fragment), `tray-menu.css missing ${fragment}`);

  const mainSource = readFileSync('src/main.tsx', 'utf8');
  assert.ok(mainSource.includes("from 'motion/react'"));
  assert.ok(mainSource.includes("from 'framer-motion'"));
  assert.equal((mainSource.match(/reducedMotion="user"/g) ?? []).length, 2);

  const terminalSource = readFileSync('src/CyberTerminal.tsx', 'utf8');
  assert.ok(terminalSource.includes("cursorBlink: !window.matchMedia('(prefers-reduced-motion: reduce)').matches"));
  assert.equal(terminalSource.includes('cursorBlink: true,'), false);
});

test('New submenu groups shortcut creation and Store import in More and the tray', () => {
  const english = JSON.parse(readFileSync('shared/i18n/locales/en.json', 'utf8'));
  const spanish = JSON.parse(readFileSync('shared/i18n/locales/es.json', 'utf8'));
  const keys = ['more_menu_new', 'more_menu_new_shortcut', 'more_menu_import_store',
    'native_menu_new', 'native_menu_newAccess', 'native_menu_importStore'] as const;
  for (const code of ['en', 'es', 'de', 'fr', 'it', 'pt'] as const) {
    const catalog = JSON.parse(readFileSync(`shared/i18n/locales/${code}.json`, 'utf8'));
    for (const key of keys) {
      assert.equal(typeof catalog[key], 'string', `${code} missing ${key}`);
      assert.ok(catalog[key].trim().length > 0, `${code} has an empty ${key}`);
      if (code !== 'en') assert.notEqual(catalog[key], english[key], `${code} still uses English for ${key}`);
    }
  }
  assert.equal(english.more_menu_new, 'New...');
  assert.equal(english.more_menu_new_shortcut, 'New shortcut');
  assert.equal(english.more_menu_import_store, 'Import from Microsoft Store');
  assert.equal(spanish.more_menu_new, 'Nuevo...');
  assert.equal(spanish.more_menu_new_shortcut, 'Nuevo acceso');
  assert.equal(spanish.more_menu_import_store, 'Importar desde Microsoft Store');

  const sidebar = readFileSync('src/components/RightSidebar.tsx', 'utf8');
  assert.ok(sidebar.includes("const [isNewSubmenuOpen, setIsNewSubmenuOpen] = useState(false)"));
  assert.ok(sidebar.includes("t('more_menu_new')"));
  assert.ok(sidebar.includes("t('more_menu_new_shortcut')"));
  assert.ok(sidebar.includes("t('more_menu_import_store')"));
  assert.ok(sidebar.includes('openAddAppDrawer();'));
  assert.ok(sidebar.includes('openStoreImporter();'));
  assert.equal(sidebar.includes("t('uwp_header_title')"), false,
    'the standalone Store entry must move into the New submenu');

  const trayHtml = readFileSync('public/tray/tray-menu.html', 'utf8');
  const trayJs = readFileSync('public/tray/tray-menu.js', 'utf8');
  assert.ok(trayHtml.includes('id="flyoutNew"'));
  assert.ok(trayJs.includes('function renderNewFlyout()'));
  assert.ok(trayJs.includes("localAction: 'new'"));
  assert.ok(trayJs.includes("t('native_menu_new')"));
  assert.ok(trayJs.includes("t('native_menu_newAccess')"));
  assert.ok(trayJs.includes("t('native_menu_importStore')"));
  assert.ok(trayJs.includes("action: 'import-store'"));

  const nativeSource = readFileSync('shared/i18n/native.ts', 'utf8');
  assert.ok(nativeSource.includes("native_menu_new: translate(language, 'native_menu_new')"));
  assert.ok(nativeSource.includes("native_menu_newAccess: translate(language, 'native_menu_newAccess')"));
  assert.ok(nativeSource.includes("native_menu_importStore: translate(language, 'native_menu_importStore')"));

  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes("action === 'import-store'"));
  assert.ok(mainSource.includes("mainWindow?.webContents.send('open-store-importer')"));
  const preloadSource = readFileSync('electron/preload.ts', 'utf8');
  assert.ok(preloadSource.includes("ipcRenderer.on('open-store-importer'"));
  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(appSource.includes('window.electronAPI.onOpenStoreImporter(openStoreImporterDrawer)'));
});

test('Tray menu exposes the floating CyberBot as a persisted enable toggle', () => {
  for (const code of ['en', 'es', 'de', 'fr', 'it', 'pt'] as const) {
    assert.ok(translations[code].native_menu_floatingCyberBot, `${code} missing tray floating CyberBot label`);
  }
  assert.equal(translations.en.native_menu_floatingCyberBot, 'Floating CyberBot');
  assert.equal(translations.es.native_menu_floatingCyberBot, 'CyberBot flotante');

  const nativeSource = readFileSync('shared/i18n/native.ts', 'utf8');
  assert.ok(nativeSource.includes("native_menu_floatingCyberBot: translate(language, 'native_menu_floatingCyberBot')"));

  const trayJs = readFileSync('public/tray/tray-menu.js', 'utf8');
  assert.ok(trayJs.includes("action: 'set-floating-cyberbot-enabled'"));
  assert.ok(trayJs.includes("label: t('native_menu_floatingCyberBot')"));
  assert.ok(trayJs.includes("btn.setAttribute('role', 'menuitemcheckbox')"));
  assert.ok(trayJs.includes("sw.className = 'item-toggle' + (def.toggle ? ' on' : '')"));
  assert.equal(trayJs.includes("action: 'toggle-floating-cyberbot'"), false);

  const trayCss = readFileSync('public/tray/tray-menu.css', 'utf8');
  assert.ok(trayCss.includes('.item-toggle.on .item-toggle-knob'));
  assert.ok(trayCss.includes('width: 44px;'));
  assert.ok(trayCss.includes('height: 24px;'));
  assert.ok(trayCss.includes('width: 18px;'));
  assert.ok(trayCss.includes('transform: translateX(20px);'));
  assert.ok(trayCss.includes('background: #5e6672;'));
  assert.equal(trayCss.includes('text-overflow: ellipsis'), false, 'tray menu labels must wrap, never truncate');
  assert.match(trayCss, /\.item-label\s*\{[^}]*white-space:\s*normal[^}]*overflow-wrap:\s*anywhere/s);

  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes("action === 'set-floating-cyberbot-enabled'"));
  assert.ok(mainSource.includes('floatingEnabled: enabled'));
  assert.ok(mainSource.includes('registerCyberBotGlobalShortcut(currentCyberBotShortcut, enabled)'));

  // The toggle is handled before the menu closes so it stays open in place.
  const handler = mainSource.slice(mainSource.indexOf("ipcMain.on('tray-menu-action'"));
  assert.ok(handler.indexOf("action === 'set-floating-cyberbot-enabled'") < handler.indexOf('hideCustomTrayMenu();'));
  assert.ok(mainSource.includes('if (enabled) desktopCyberBot?.show();'));

  const desktopWindowSource = readFileSync('electron/desktop-cyberbot-window.ts', 'utf8');
  assert.ok(desktopWindowSource.includes('const show = () => {'));
  assert.ok(desktopWindowSource.includes('setRequested(session, true);'));
});

test('Informative secondary text keeps slate-400 contrast in Settings and the palette', () => {
  const settingsRegion = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
  assert.ok(settingsRegion.includes('settings-panel'), 'settings component must render the panel');
  assert.equal(settingsRegion.includes('text-slate-500'), false, 'Settings descriptions must not use slate-500');
  assert.equal(settingsRegion.includes('text-slate-600'), false, 'Settings descriptions must not use slate-600');
  assert.ok(settingsRegion.includes('text-slate-400'));

  const paletteSource = readFileSync('src/CommandPalette.tsx', 'utf8');
  assert.equal(paletteSource.includes('slate-500'), false, 'CommandPalette must not use slate-500');
  assert.equal(paletteSource.includes('text-slate-600'), false, 'CommandPalette disabled reasons must stay readable');
  assert.ok(paletteSource.includes('placeholder:text-slate-400'));

  const css = readFileSync('src/index.css', 'utf8');
  // The surface-theme section may use the slate-500 hex where it is AA on
  // the Light surface (and as the frozen CyberBot palette reset); the ban
  // targets the Default/base styles that paint footer and pill text.
  const surfaceStart = css.indexOf('/* Suite surface themes');
  const surfaceEnd = css.indexOf('.launcher-main {');
  assert.ok(surfaceStart > 0 && surfaceEnd > surfaceStart, 'surface section markers must exist');
  const outsideSurface = css.slice(0, surfaceStart) + css.slice(surfaceEnd);
  assert.equal(outsideSurface.includes('#64748b'), false, 'index.css must not use the slate-500 hex for footer/pill text');

  for (const path of ['src/AboutModal.tsx', 'src/CyberTerminal.tsx', 'src/UpdateNotice.tsx']) {
    assert.equal(readFileSync(path, 'utf8').includes('text-slate-500'), false, `${path} must not use slate-500`);
  }
});

test('UI text keeps an 11px floor in renderer and tray stylesheets', () => {
  const entries = readdirSync('src', { recursive: true }) as string[];
  const offenders: string[] = [];
  for (const entry of entries) {
    if (!/\.(ts|tsx)$/.test(entry)) continue;
    const content = readFileSync(`src/${entry.replace(/\\/g, '/')}`, 'utf8');
    if (/text-\[(9|10)(?:\.5)?px\]/.test(content)) offenders.push(entry);
  }
  assert.deepEqual(offenders, [], `sub-11px text utilities remain in: ${offenders.join(', ')}`);

  const tinyFontSize = /font-size:\s*(9|10)(?:\.5)?px\b/;
  for (const path of ['src/index.css', 'public/tray/tray-menu.css', 'public/tray/tray-pin-tip.css']) {
    assert.equal(tinyFontSize.test(readFileSync(path, 'utf8')), false, `${path} must not use sub-11px font sizes`);
  }
});

test('Settings tabs expose tablist/tabpanel semantics and keyboard navigation', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const settingsRegion = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');

  assert.ok(settingsRegion.includes('role="tablist" aria-orientation="vertical" aria-labelledby="settings-title"'));
  assert.ok(settingsRegion.includes('role="tab"'));
  assert.ok(settingsRegion.includes('aria-selected={active}'));
  assert.ok(settingsRegion.includes('aria-controls={`settings-panel-${id}`}'));
  assert.ok(settingsRegion.includes('tabIndex={active ? 0 : -1}'));
  assert.ok(settingsRegion.includes('onKeyDown={event => handleSettingsTabKeyDown(event, id)}'));
  assert.ok(appSource.includes('nextSettingsTab(visibleSettingsTabIds, currentTab, event.key)'));
  assert.ok(appSource.includes('document.getElementById(`settings-tab-${next}`)?.focus()'));
  assert.equal((settingsRegion.match(/role="tabpanel"/g) ?? []).length, 6);
  for (const id of ['general', 'appearance', 'system', 'cyberbot', 'backup', 'indexer']) {
    assert.ok(
      settingsRegion.includes(`<section id="settings-panel-${id}" role="tabpanel" aria-labelledby="settings-tab-${id}"`),
      `${id} panel must be labelled by its own tab`,
    );
  }
});

test('Settings sections share one wrapping header and accent-token selection states', () => {
  const settingsRegion = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');

  assert.equal(settingsRegion.includes('blue-'), false, 'Settings panel must not hardcode blue utilities');
  assert.equal(settingsRegion.includes('rgba(59,130,246'), false, 'Settings panel must not hardcode blue glow literals');
  for (const className of ['settings-preset-selected', 'settings-accent-solid', 'settings-recording-state']) {
    assert.ok(settingsRegion.includes(className), `${className} must drive the panel selection and recording states`);
  }
  assert.equal(settingsRegion.includes('settings-preset-overlay'), false,
    'selected background thumbnails must not tint the original image');
  assert.ok(settingsRegion.includes('settings-section-header'));
  assert.ok(settingsRegion.includes('settings-section-heading'));
  assert.ok(settingsRegion.includes('settings-section-desc'));
  for (const match of settingsRegion.matchAll(/<h3[^>]*className="settings-section-title"/g)) {
    const before = settingsRegion.slice(Math.max(0, (match.index ?? 0) - 320), match.index);
    assert.ok(before.includes('settings-section-heading'), `section heading must sit in settings-section-heading: ${match[0]}`);
  }

  const css = readFileSync('src/index.css', 'utf8');
  assert.match(css, /\.settings-section-header\s*\{[^}]*flex-wrap/);
  assert.match(css, /\.settings-section-header\s*\{[^}]*border-bottom/);
  assert.match(css, /\.settings-section-heading\s*\{[^}]*flex-1/);
  const sectionTitleStart = css.indexOf('.settings-section-title {');
  const sectionTitleBlock = css.slice(sectionTitleStart, css.indexOf('}', sectionTitleStart));
  assert.match(sectionTitleBlock, /font-size:\s*15px/);
  assert.match(sectionTitleBlock, /text-slate-100/);
  const sectionTitleIconStart = css.indexOf('.settings-section-title > svg {');
  assert.ok(sectionTitleIconStart > 0, 'section title icons need their own accent tile style');
  const sectionTitleIconBlock = css.slice(sectionTitleIconStart, css.indexOf('}', sectionTitleIconStart));
  assert.ok(sectionTitleIconBlock.includes('--color-accent'), 'section title icons must use accent tokens');
  assert.ok(sectionTitleIconBlock.includes('background-color'), 'section title icons must sit in a visible chip');
  for (const selector of ['.settings-preset-selected', '.settings-accent-solid', '.settings-recording-state']) {
    const start = css.indexOf(`${selector} {`);
    assert.ok(start > 0, `${selector} must be styled`);
    const block = css.slice(start, css.indexOf('}', start));
    assert.ok(block.includes('--color-accent'), `${selector} must use accent tokens`);
    assert.equal(block.includes('blue-'), false, `${selector} must not use blue utilities`);
  }
  const selectedPreset = css.slice(
    css.indexOf('.settings-preset-selected {'),
    css.indexOf('}', css.indexOf('.settings-preset-selected {')),
  );
  assert.match(selectedPreset, /box-shadow:\s*0 0 12px rgb\(var\(--color-accent-rgb\) \/ 0\.34\);/,
    'selected background thumbnails keep a softened glow outline');
  assert.equal(css.includes('.settings-preset-overlay'), false, 'selected backgrounds must not keep an overlay rule');
});

test('Settings navigation stacks into a tab bar on narrow windows', () => {
  const settingsRegion = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');

  assert.ok(settingsRegion.includes('className="flex flex-col md:flex-row flex-1 min-h-0"'));
  assert.ok(settingsRegion.includes('w-full md:w-[210px] min-w-0 border-b md:border-b-0 md:border-r'));
  assert.ok(settingsRegion.includes('flex flex-row md:flex-col flex-1 min-h-0 overflow-x-auto md:overflow-y-auto'));
  assert.ok(settingsRegion.includes('border-b-2 md:border-b-0 border-l-0 md:border-l-2 whitespace-nowrap'));
  // Very narrow windows: tighter content padding and single-column pickers.
  assert.ok(settingsRegion.includes('className="p-4 sm:p-6 custom-scrollbar flex-1 min-h-0 min-w-0'));
  assert.ok((settingsRegion.match(/grid-cols-1 min-\[420px\]:grid-cols-2/g) ?? []).length >= 2);
});

test('Settings text-card grids stack to one column on narrow windows', () => {
  const settingsRegion = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');

  assert.ok(settingsRegion.includes('grid grid-cols-1 sm:grid-cols-2 gap-4'), 'indexer stats cards must stack when narrow');
  assert.equal(settingsRegion.includes('grid grid-cols-2 gap-4'), false, 'no fixed two-column text grid may remain in Settings');
});

test('Main grid cannot overflow its container and the footer date yields on narrow windows', () => {
  const gridSource = readFileSync('src/components/AppGrid.tsx', 'utf8');
  const appSource = readFileSync('src/App.tsx', 'utf8');

  assert.ok(gridSource.includes('minmax(min(${100 * (cardScale / 100)}px, 100%), 1fr)'));
  assert.ok(gridSource.includes('minmax(min(${180 * (Math.max(cardScale, 50) / 100)}px, 100%), 1fr)'));
  assert.ok(gridSource.includes('data-grid-columns={columns}'));
  assert.ok(appSource.includes('<AppGrid'));

  const dateBlock = appSource.slice(appSource.indexOf('const dateStr'), appSource.indexOf('const dateStr') + 1400);
  assert.ok(dateBlock.includes('hidden sm:inline'), 'footer date must hide below sm instead of clipping');
});

test('virtual window keeps rendered rows bounded while preserving offsets and nearby active rows', () => {
  const rows = Array.from({ length: 200 }, (_, index) => ({
    key: `row-${index}`,
    estimatedHeight: 40,
  }));
  const gap = 4;
  const measured = new Map<string, number>([['row-0', 64]]);

  const top = computeVirtualWindow(rows, measured, gap, 0, 400, 80);
  assert.equal(top.start, 0);
  assert.ok(top.end > 0 && top.end < 40, 'top window stays far below the full row count');
  assert.equal(top.topPad, 0);
  assert.ok(top.bottomPad > 0);
  assert.equal(top.heights[0], 64, 'measured height replaces the estimate');
  assert.equal(top.totalHeight, 64 + (199 * 40) + (199 * gap));

  const middleScroll = 6000;
  const middle = computeVirtualWindow(rows, measured, gap, middleScroll, 400, 80);
  assert.ok(middle.start > 0 && middle.end < 200, 'middle window renders only visible rows');
  const renderedHeight = middle.offsets[middle.end - 1] + middle.heights[middle.end - 1] - middle.offsets[middle.start];
  assert.ok(renderedHeight < middleScroll + 900);
  assert.ok(middle.offsets[middle.start] >= middleScroll - 80);
  assert.equal(
    middle.topPad + renderedHeight + middle.bottomPad,
    middle.totalHeight,
    'padding and rendered rows reconstruct the full scroll height',
  );

  const nearby = computeVirtualWindow(rows, measured, gap, 0, 400, 0, [middle.start]);
  assert.equal(nearby.start, 0, 'far active rows do not expand the window across hundreds of rows');
  const forced = computeVirtualWindow(rows, measured, gap, 0, 400, 0, [9]);
  assert.ok(forced.end > 9, 'nearby keyboard targets are mounted for scrollIntoView');
});

test('app grid rows group list views by letter and map every app index to a row', () => {
  const apps = ['Alpha', 'Atlas', 'Bravo', 'Charlie', 'Delta'].map((name, index) => ({
    id: index + 1,
    name,
    category: 'tools',
    path: name,
    usage: 0,
  })) as LauncherApp[];
  const { rows, appIndexToRow } = buildAppGridRows(apps, 3, 'list');
  const kinds = rows.map(row => row.kind);
  assert.deepEqual(kinds, ['header', 'apps', 'header', 'apps', 'header', 'apps', 'header', 'apps']);
  assert.deepEqual(appIndexToRow, [1, 1, 3, 5, 7]);
  const grid = buildAppGridRows(apps, 2, 'grid');
  assert.equal(grid.rows.length, 3);
  assert.deepEqual(grid.appIndexToRow, [0, 0, 1, 1, 2]);
});

test('CommandPalette virtualizes large command lists and keeps option ids for the active row', () => {
  const commands = Array.from({ length: 150 }, (_, index) => ({
    id: `cmd-${index}`,
    group: index < 75 ? 'General' : 'Tools',
    label: `Command ${index}`,
    description: index % 2 === 0 ? 'Described command' : undefined,
    onSelect: () => { },
  }));
  const markup = renderToStaticMarkup(
    React.createElement(CommandPalette, {
      t: (key) => translations.en[key],
      isOpen: true,
      onClose: () => { },
      label: 'Commands',
      placeholder: 'Search commands',
      noResults: 'No results',
      navigateHint: 'Navigate',
      executeHint: 'Run',
      closeHint: 'Close',
      commands,
    })
  );
  const renderedOptions = markup.match(/role="option"/g) ?? [];
  assert.ok(renderedOptions.length > 0 && renderedOptions.length < 40, `expected a bounded window, got ${renderedOptions.length}`);
  assert.ok(markup.includes('id="command-palette-option-0"'));
  assert.ok(!markup.includes('id="command-palette-option-149"'));
  assert.ok(markup.includes('aria-activedescendant="command-palette-option-0"'));
  assert.match(markup, /padding-bottom:\s*\d{3,}px/);
});


test('AppIcon preload warms each unique icon URL once and skips unsupported sources', () => {
  const imageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  const constructed: string[] = [];
  let decodeCalls = 0;
  class FakeImage {
    decoding = '';
    src = '';
    constructor() {
      const originalSrc = this.src;
      Object.defineProperty(this, 'src', {
        configurable: true,
        get: () => originalSrc,
        set: (value: string) => {
          constructed.push(value);
        },
      });
    }
    decode() {
      decodeCalls += 1;
      return Promise.resolve();
    }
  }
  Object.defineProperty(globalThis, 'Image', { value: FakeImage, configurable: true, writable: true });
  try {
    const apps = [
      { iconPath: 'local-resource:///C:/icons/unique-a.png?t=1' },
      { iconPath: 'local-resource:///C:/icons/unique-b.png?t=2' },
      { iconPath: 'local-resource:///C:/icons/unique-a.png?t=1' },
      { iconPath: 'https://example.com/remote.png' },
      { iconPath: '' },
    ];
    preloadAppIcons(apps);
    preloadAppIcons(apps);
    assert.deepEqual(constructed, [
      'local-resource:///C:/icons/unique-a.png?t=1',
      'local-resource:///C:/icons/unique-b.png?t=2',
    ]);
    assert.equal(decodeCalls, 2);
    const appSource = readFileSync('src/App.tsx', 'utf8');
    assert.ok(appSource.includes('preloadAppIcons(apps)'));
  } finally {
    if (imageDescriptor) Object.defineProperty(globalThis, 'Image', imageDescriptor);
    else delete (globalThis as any).Image;
  }
});

test('Tooltip, terminal, controls and clock use surface-aware component tokens', () => {
  const css = readFileSync('src/index.css', 'utf8');
  for (const token of [
    '--cl-tooltip-bg', '--cl-tooltip-border', '--cl-tooltip-text', '--cl-tooltip-shadow',
    '--cl-switch-off', '--cl-switch-thumb', '--cl-switch-thumb-on', '--cl-control-bg', '--cl-check-amber-glow', '--cl-terminal-shadow', '--cl-term-bg', '--cl-term-fg', '--cl-term-cursor-accent',
  ]) {
    assert.ok(css.includes(`${token}:`), `missing ${token}`);
  }
  const grayStart = css.indexOf('[data-surface="gray"] {');
  const lightStart = css.indexOf('[data-surface="light"] {');
  assert.ok(grayStart > 0 && lightStart > grayStart);
  const grayBlock = css.slice(grayStart, css.indexOf('}', grayStart));
  const lightBlock = css.slice(lightStart, css.indexOf('}', lightStart));
  assert.ok(grayBlock.includes('--cl-tooltip-bg:'));
  assert.ok(grayBlock.includes('--cl-term-bg:'));
  assert.ok(lightBlock.includes('--cl-tooltip-bg:'));
  assert.ok(lightBlock.includes('--cl-term-bg:'));
  assert.ok(lightBlock.includes('--cl-term-fg:'));

  const tooltipSource = readFileSync('src/Tooltip.tsx', 'utf8');
  assert.ok(tooltipSource.includes('var(--cl-tooltip-bg)'));
  assert.ok(tooltipSource.includes('var(--cl-tooltip-text)'));
  assert.equal(tooltipSource.includes('rgba(10, 15, 24, 0.98)'), false);

  const terminalSource = readFileSync('src/CyberTerminal.tsx', 'utf8');
  assert.ok(terminalSource.includes('readTerminalTheme'));
  assert.ok(terminalSource.includes('--cl-term-bg'));
  assert.ok(terminalSource.includes("attributeFilter: ['data-surface', 'style']"));
  assert.ok(terminalSource.includes('cl-terminal-frame'));
  assert.equal(terminalSource.includes('shadow-2xl'), false, 'terminal frame must use the shared reduced shadow token');

  const checkboxSource = readFileSync('src/components/Checkbox.tsx', 'utf8');
  assert.equal(checkboxSource.includes('#140d02'), false);
  assert.equal(checkboxSource.includes('#051018'), false);
  assert.ok(checkboxSource.includes('var(--cl-control-bg)'));
  const toggleSource = readFileSync('src/components/ToggleSwitch.tsx', 'utf8');
  assert.equal(toggleSource.includes('#5e6672'), false);
  assert.equal(toggleSource.includes('#12161e'), false);

  const clockSource = readFileSync('src/components/CyberAnalogClock.tsx', 'utf8');
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(clockSource), false, 'clock artwork must use theme variables');
  assert.ok(clockSource.includes('var(--color-surface-4)'));
  assert.ok(clockSource.includes('useNow('));
});

test('Semantic surface tokens back the migrated launcher surfaces', () => {
  const css = readFileSync('src/index.css', 'utf8');
  assert.ok(css.includes('--color-surface-0: #0a0f18;'));
  assert.ok(css.includes('--color-surface-1: #0d131f;'));
  assert.ok(css.includes('--color-surface-2: #0a101d;'));
  assert.ok(css.includes('--color-surface-3: #080d1a;'));
  assert.ok(css.includes('background-color: var(--color-surface-0);'));

  const textMenuSource = readFileSync('src/components/TextFieldContextMenu.tsx', 'utf8');
  assert.ok(textMenuSource.includes('bg-surface-1/95'));
  assert.equal(textMenuSource.includes('bg-[#0d131f]'), false);

  const selectSource = readFileSync('src/components/CustomSelect.tsx', 'utf8');
  assert.ok(selectSource.includes('bg-surface-2/95'));
  assert.ok(selectSource.includes('bg-surface-3/80'));
  assert.ok(selectSource.includes('bg-surface-5'));
  assert.equal(selectSource.includes('bg-[#0a101d]'), false);
  assert.equal(selectSource.includes('bg-[#080d1a]'), false);
  assert.equal(selectSource.includes('bg-[#0b1324]'), false);
  assert.ok(css.includes('--color-surface-5: #0b1324;'));
  assert.ok(css.includes('color-mix(in srgb, var(--color-surface-2) 96%, transparent)'));

  const toggleSource = readFileSync('src/components/ToggleSwitch.tsx', 'utf8');
  assert.ok(toggleSource.includes('bg-accent-strong'));
  assert.equal(toggleSource.includes('bg-[#06b6d4]'), false);
});

test('Rails collapse on narrow viewports without touching the saved preference', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');

  assert.ok(appSource.includes("window.matchMedia('(max-width: 1149px)')"));
  assert.ok(appSource.includes("window.matchMedia('(max-width: 899px)')"));
  assert.ok(appSource.includes('const isLeftSidebarRailCollapsed = leftSidebarCollapsed || isVeryNarrowViewport;'));
  assert.ok(appSource.includes('const isRightSidebarRailCollapsed = rightSidebarCollapsed || isNarrowViewport;'));
  // The persisted preference still drives localStorage and config saves untouched.
  assert.ok(appSource.includes("localStorage.setItem('leftSidebarCollapsed', leftSidebarCollapsed.toString())"));
  assert.ok(appSource.includes("localStorage.setItem('rightSidebarCollapsed', rightSidebarCollapsed.toString())"));
  // Rendered rails use the effective state.
  const leftSidebarSource = readFileSync('src/components/LeftSidebar.tsx', 'utf8');
  const rightSidebarSource = readFileSync('src/components/RightSidebar.tsx', 'utf8');
  assert.ok(leftSidebarSource.includes('isLeftSidebarRailCollapsed'));
  assert.ok(rightSidebarSource.includes('isRightSidebarRailCollapsed'));
  assert.ok(leftSidebarSource.includes('width: isLeftSidebarRailCollapsed ? LEFT_SIDEBAR_RAIL_WIDTH'));
  assert.ok(appSource.includes('<LeftSidebar scope={leftSidebarScope} />'));
  assert.ok(appSource.includes('<RightSidebar scope={rightSidebarScope} />'));
});

test('Right sidebar minimum width keeps titlebar controls on a single row', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const sidebarSource = readFileSync('src/components/RightSidebar.tsx', 'utf8');
  assert.equal(RIGHT_SIDEBAR_MIN_WIDTH, 220);
  assert.equal(RIGHT_SIDEBAR_COMPACT_BREAKPOINT, 280);
  assert.equal(RIGHT_SIDEBAR_DEFAULT_WIDTH, RIGHT_SIDEBAR_COMPACT_BREAKPOINT);
  assert.ok(RIGHT_SIDEBAR_MAX_WIDTH > RIGHT_SIDEBAR_MIN_WIDTH);
  assert.equal(clampRightSidebarWidth(200), RIGHT_SIDEBAR_MIN_WIDTH);
  assert.equal(clampRightSidebarWidth(240), 240);
  assert.equal(clampRightSidebarWidth(RIGHT_SIDEBAR_MIN_WIDTH - 1), RIGHT_SIDEBAR_MIN_WIDTH);
  assert.equal(clampRightSidebarWidth(900), RIGHT_SIDEBAR_MAX_WIDTH);
  assert.equal(clampRightSidebarWidth(Number.NaN), RIGHT_SIDEBAR_DEFAULT_WIDTH);
  assert.equal(clampLeftSidebarWidth(120), 200);
  assert.equal(clampLeftSidebarWidth(900), 500);
  assert.equal(restoreRightSidebarWidth(336), RIGHT_SIDEBAR_DEFAULT_WIDTH);
  assert.equal(restoreRightSidebarWidth(420), 420);

  assert.ok(sidebarSource.includes("const rightTitlebarButtonClass = isRightSidebarRailCollapsed ? 'w-7 h-7' : 'w-6 h-6';"));
  const rightAsideStart = sidebarSource.indexOf('<aside');
  const rightAsideTag = sidebarSource.slice(rightAsideStart, sidebarSource.indexOf('>', rightAsideStart));
  assert.equal(rightAsideTag.includes('shadow-'), false, 'right sidebar must stay border-only like the left sidebar');
  assert.ok(sidebarSource.includes('launcher-right-sidebar'));
  assert.ok(sidebarSource.includes('px-1 items-center justify-end'));
  assert.ok(sidebarSource.includes('minWidth: isRightSidebarRailCollapsed ? undefined : RIGHT_SIDEBAR_MIN_WIDTH'));
  assert.ok(sidebarSource.includes("flex-nowrap justify-end items-center gap-x-0.5"));
  assert.ok(sidebarSource.includes("flex-nowrap justify-end gap-x-0.5"));
  assert.ok(sidebarSource.includes('RIGHT_SIDEBAR_COMPACT_BREAKPOINT'));
  assert.ok(sidebarSource.includes('const isCompactTitlebar = !isRightSidebarRailCollapsed && measuredWidth < RIGHT_SIDEBAR_COMPACT_BREAKPOINT;'));
  assert.ok(sidebarSource.includes("t('tooltip_more_tools')"));
  assert.ok(sidebarSource.includes('aria-haspopup="menu"'));
  assert.equal(appSource.includes('Math.max(240, Math.min(600'), false);
  assert.ok(appSource.includes('Math.max(RIGHT_SIDEBAR_MIN_WIDTH, Math.min(RIGHT_SIDEBAR_MAX_WIDTH'));
  assert.ok(appSource.includes('const width = restoreRightSidebarWidth(config.rightSidebarWidth);'));
  assert.ok(appSource.includes("localStorage.setItem('rightSidebarWidth', width.toString())"));
});

test('Active category highlight uses the current accent tint tokens', () => {
  const appSource = readFileSync('src/components/LeftSidebar.tsx', 'utf8');
  const start = appSource.indexOf('const isCatActive = activeCategory === cat.id;');
  assert.ok(start >= 0, 'category render block not found');
  const end = appSource.indexOf('if (hotkey) {', start);
  assert.ok(end > start, 'category render block end not found');
  const categoryBlock = appSource.slice(start, end);
  assert.ok(categoryBlock.includes('bg-accent/35'));
  assert.ok(categoryBlock.includes('bg-accent/30'));
  assert.ok(categoryBlock.includes('bg-accent/25'));
  assert.ok(categoryBlock.includes('bg-accent/20'));
  assert.ok(categoryBlock.includes('shadow-[inset_2px_0_0_0_var(--color-accent)'));
  assert.ok(categoryBlock.includes('ring-accent/70'));
  assert.ok(categoryBlock.includes('text-accent'));
  assert.ok(categoryBlock.includes('bg-accent shadow-[0_0_6px_var(--color-accent)]'));
  assert.equal(categoryBlock.includes('bg-blue-500/'), false);
  assert.equal(categoryBlock.includes('border-blue-'), false);
  assert.equal(categoryBlock.includes('text-blue-'), false);
  assert.equal(categoryBlock.includes('text-cyan-300'), false);
});

test('Right rail lists keep a readable minimum height instead of crushing', () => {
  const appSource = readFileSync('src/components/RightSidebar.tsx', 'utf8');

  assert.ok(appSource.includes('flex-1 min-h-0 px-2 pb-2 flex flex-col overflow-y-auto custom-scrollbar'));
  assert.ok(appSource.includes('flex-1 min-h-[280px] flex flex-col group/mostused'));
  assert.ok(appSource.includes('flex-1 min-h-[280px] flex flex-col group/recents'));
  assert.ok(appSource.includes('flex-1 min-h-[26px]" aria-hidden'));
  assert.ok(appSource.includes('w-full flex-1 min-h-[26px] flex items-center justify-between'));
});

test('shortcut recording cancels on Escape and requires a modifier plus a key', () => {
  assert.deepEqual(shortcutFromKeyEvent({ key: 'Escape', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), { status: 'cancel' });
  assert.deepEqual(shortcutFromKeyEvent({ key: 'Control', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), { status: 'incomplete' });
  assert.deepEqual(shortcutFromKeyEvent({ key: 'a', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), { status: 'invalid' });
  assert.deepEqual(shortcutFromKeyEvent({ key: 'a', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), { status: 'complete', shortcut: 'Ctrl+A' });
  assert.deepEqual(shortcutFromKeyEvent({ key: 'ArrowUp', ctrlKey: true, altKey: false, shiftKey: true, metaKey: false }), { status: 'complete', shortcut: 'Ctrl+Shift+Up' });
  assert.deepEqual(shortcutFromKeyEvent({ key: ' ', code: 'Space', ctrlKey: false, altKey: true, shiftKey: false, metaKey: false }), { status: 'complete', shortcut: 'Alt+Space' });
  assert.equal(isValidShortcut('Alt+Shift+L'), true);
  assert.equal(isValidShortcut('Ctrl+A'), true);
  assert.equal(isValidShortcut('Ctrl+Shift'), false);
  assert.equal(isValidShortcut('A'), false);
  assert.equal(isValidShortcut(''), false);
  assert.equal(isValidShortcut('Ctrl++'), false);
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const drawerSource = readFileSync('src/components/AppDrawer.tsx', 'utf8');
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok((appSource + drawerSource).includes('shortcutFromKeyEvent(e)'));
  assert.ok(mainSource.includes('const success = registerGlobalShortcut(shortcut)'));
  assert.ok(mainSource.includes('const success = registerCyberBotGlobalShortcut(shortcut, enabled)'));
});

test('Search fields share the suite highlight pattern and clear actions keep focus', () => {
  const css = readFileSync('src/index.css', 'utf8');
  assert.ok(css.includes('.cl-search-field {'));
  assert.ok(css.includes('.cl-search-field:hover {'));
  assert.ok(css.includes('.cl-search-field:focus-within {'));
  assert.match(css, /\.cl-search-field:focus-within \.cl-search-underline\s*\{[\s\S]*?opacity:\s*1;[\s\S]*?scaleX\(1\)/);
  assert.match(css, /\.cl-search-field input\s*\{[\s\S]*?outline:\s*none;[\s\S]*?caret-color:\s*var\(--cl-search-accent\)/);
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));

  const surfaces: Array<[string, number]> = [
    ['src/App.tsx', 1],
    ['src/components/hud/ClockHUD.tsx', 1],
    ['src/components/SettingsSearch.tsx', 1],
    ['src/CommandPalette.tsx', 1],
    ['src/components/ShortcutsModal.tsx', 1],
    ['src/components/StoreImporterModal.tsx', 1],
    ['src/components/companion/CyberBotPrompt.tsx', 1],
  ];
  for (const [file, minimum] of surfaces) {
    const source = readFileSync(file, 'utf8');
    const fields = source.match(/cl-search-field/g) ?? [];
    assert.ok(fields.length >= minimum, `${file} should use the shared search field`);
    assert.ok(source.includes('cl-search-underline'), `${file} should include the search underline`);
  }

  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(appSource.includes("data-search-accent={searchScope === 'system' ? 'emerald' : undefined}"));
  assert.ok(readFileSync('src/components/companion/CyberBotPrompt.tsx', 'utf8').includes('data-search-accent="cyan"'));
  for (const file of ['src/App.tsx', 'src/components/hud/ClockHUD.tsx', 'src/components/SettingsSearch.tsx', 'src/CommandPalette.tsx', 'src/components/ShortcutsModal.tsx', 'src/components/companion/CyberBotPrompt.tsx']) {
    assert.ok(readFileSync(file, 'utf8').includes('preventDefault()'), `${file} clear actions should keep focus in the field`);
  }
});



test('AppGrid virtualizes large collections, scrolls to the end and mounts keyboard targets', async () => {
  const win = new Window({ url: 'http://localhost' });
  const globals = ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT'];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    let value;
    if (key === 'IS_REACT_ACT_ENVIRONMENT') value = true;
    else if (key === 'requestAnimationFrame') value = (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0);
    else if (key === 'cancelAnimationFrame') value = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
    else value = (win as any)[key];
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  }
  const doc = win.document as unknown as Document;
  const scrollEl = doc.createElement('div');
  doc.body.append(scrollEl);
  const host = doc.createElement('div');
  doc.body.append(host);
  const proto = (win as any).HTMLElement.prototype;
  Object.defineProperty(proto, 'clientWidth', { configurable: true, get() { return 1000; } });
  Object.defineProperty(proto, 'clientHeight', { configurable: true, get() { return 400; } });
  proto.getBoundingClientRect = function () {
    if (this === scrollEl) return { x: 0, y: 0, top: 0, left: 0, right: 1000, bottom: 400, width: 1000, height: 400, toJSON() {} };
    if (this.hasAttribute?.('data-grid-columns')) return { x: 0, y: 0, top: -scrollEl.scrollTop, left: 0, right: 1000, bottom: -scrollEl.scrollTop, width: 1000, height: 0, toJSON() {} };
    if (this.hasAttribute?.('data-grid-row-measure')) return { x: 0, y: 0, top: 0, left: 0, right: 1000, bottom: 102, width: 1000, height: 102, toJSON() {} };
    return { x: 0, y: 0, top: 0, left: 0, right: 1000, bottom: 0, width: 1000, height: 0, toJSON() {} };
  };
  proto.scrollIntoView = function () {};
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(host);
  const apps = Array.from({ length: 240 }, (_, index) => ({
    id: index + 1,
    name: 'App ' + String(index + 1).padStart(3, '0'),
    category: 'tools',
    path: 'C:\\App' + index + '.exe',
    usage: 0,
    color: 'text-cyan-400',
  })) as LauncherApp[];
  const scrollRootRef = { current: scrollEl as unknown as HTMLDivElement };
  const gridRef = { current: null as HTMLDivElement | null };
  const props = {
    apps,
    viewMode: 'grid' as const,
    iconOnly: false,
    cardScale: 100,
    scopeKey: 'all',
    t: (key: keyof typeof translations.en) => translations.en[key] ?? key,
    getAppCategoryLabel: () => 'Tools',
    getAppCategoryColor: () => '#38bdf8',
    favoriteIds: [] as number[],
    brokenAppIds: new Map<number, 'uwp' | 'normal'>(),
    launchingAppIds: new Set<number>(),
    newlyAddedAppId: null as number | null,
    keyboardNav: null as { section: 'favorites' | 'apps'; index: number } | null,
    contextMenuAppId: null as number | null,
    gridRef,
    scrollRootRef,
    onLaunchApp: () => { },
    onContextMenu: () => { },
    onClearKeyboardNav: () => { },
  };
  try {
    await act(async () => { root.render(React.createElement(AppGrid, props as any)); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
    assert.ok(gridRef.current, 'grid container should mount');
    const columns = Number(gridRef.current!.dataset.gridColumns);
    assert.ok(columns > 1, 'columns should be measured from the container width');
    const initialCards = host.querySelectorAll('[data-app-card="true"]');
    assert.ok(initialCards.length > 0 && initialCards.length < 140, 'initial window must be bounded, got ' + initialCards.length);
    assert.equal(host.querySelector('[data-app-id="240"]'), null, 'far bottom app must not render yet');

    await act(async () => {
      scrollEl.scrollTop = 100000;
      scrollEl.dispatchEvent(new (win as any).Event('scroll'));
      await new Promise(resolve => setTimeout(resolve, 60));
    });
    assert.ok(host.querySelector('[data-app-id="240"]'), 'last app renders after scrolling to the end');
    assert.ok(host.querySelectorAll('[data-app-card="true"]').length < 140, 'window stays bounded after scrolling');

    await act(async () => {
      root.render(React.createElement(AppGrid, { ...props, keyboardNav: { section: 'apps', index: 120 } } as any));
      await new Promise(resolve => setTimeout(resolve, 40));
    });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 40)); });
    assert.ok(host.querySelector('[data-app-id="121"]'), 'keyboard navigation mounts its target row');
    assert.ok(scrollEl.scrollTop > 0, 'keyboard navigation moves the scroll viewport');

    await act(async () => {
      scrollEl.scrollTop = 0;
      root.render(React.createElement(AppGrid, {
        ...props,
        iconOnly: true,
        favoriteIds: apps.map(app => app.id),
      } as any));
      await new Promise(resolve => setTimeout(resolve, 40));
    });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 40)); });
    const iconOnlyColumns = Number(gridRef.current!.dataset.gridColumns);
    assert.ok(iconOnlyColumns > columns, 'icon-only grid fits more compact cards per row');
    const iconOnlyCards = host.querySelectorAll('[data-app-card="true"]');
    assert.ok(iconOnlyCards.length > 0, 'icon-only grid renders cards');
    assert.equal(host.querySelector('h4'), null, 'icon-only grid hides app names');
    assert.equal(host.querySelector('p'), null, 'icon-only grid hides category labels');
    assert.equal(host.querySelector('[data-app-badge-stack]'), null, 'icon-only grid hides badges');
    assert.ok(iconOnlyCards[0].getAttribute('aria-label')?.startsWith('App '), 'icon-only cards keep an accessible name');

    await act(async () => {
      root.render(React.createElement(AppGrid, {
        ...props,
        viewMode: 'list',
        iconOnly: true,
        favoriteIds: apps.map(app => app.id),
      } as any));
      await new Promise(resolve => setTimeout(resolve, 40));
    });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 40)); });
    const listIconCards = host.querySelectorAll('[data-app-card="true"]');
    assert.ok(listIconCards.length > 0, 'icon-only list renders cards');
    assert.equal(host.querySelector('h4'), null, 'icon-only list hides app names');
    assert.equal(host.querySelector('p'), null, 'icon-only list hides category labels');
    assert.equal(host.querySelector('[data-app-badge-stack]'), null, 'icon-only list hides badges');
    assert.ok(listIconCards[0].getAttribute('aria-label')?.startsWith('App '), 'icon-only list cards keep an accessible name');
  } finally {
    await act(async () => root.unmount());
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as any)[key];
    }
    win.close();
  }
});

test('All Apps toolbar puts add actions first and offers a persisted icon-only view', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const settingsSource = readFileSync('src/components/AppSettingsPanel.tsx', 'utf8');
  const gridSource = readFileSync('src/components/AppGrid.tsx', 'utf8');
  const gridIndex = appSource.indexOf('<AppGrid');
  const toolbarStart = appSource.lastIndexOf('<div className="flex items-center gap-2">', gridIndex);
  assert.ok(toolbarStart >= 0 && toolbarStart < gridIndex, 'All Apps toolbar should use the grouped layout');
  const toolbar = appSource.slice(toolbarStart, gridIndex);
  const addAccess = toolbar.indexOf("t('tooltip_add_app')");
  const storeImport = toolbar.indexOf("t('uwp_import_tooltip')");
  const viewGrid = toolbar.indexOf("t('tooltip_view_grid')");
  const viewList = toolbar.indexOf("t('tooltip_view_list')");
  const iconOnly = toolbar.indexOf("t('view_mode_icons')");
  assert.ok(addAccess >= 0 && addAccess < storeImport, 'Add shortcut comes before Store import');
  assert.ok(storeImport < viewGrid && viewGrid < viewList && viewList < iconOnly,
    'add-access group comes first, then view/sort controls and the icon-only toggle');

  assert.ok(appSource.includes("localStorage.getItem('app_launcher_icon_only')"));
  assert.ok(appSource.includes("localStorage.setItem('app_launcher_icon_only', String(iconOnly))"));
  assert.ok(appSource.includes("e.code === 'KeyI'"));
  assert.ok(appSource.includes('setIconOnly(prev => !prev)'));
  assert.ok(appSource.includes('aria-pressed={iconOnly}'));
  assert.ok(appSource.includes('aria-keyshortcuts="Control+I"'));
  assert.ok(appSource.includes('iconOnly={iconOnly}'));
  assert.ok(appSource.includes('getAppCategoryColor={getAppCategoryColor}'));
  assert.ok(settingsSource.includes("t('view_mode_icons')"));
  assert.ok(settingsSource.includes('checked={iconOnly}'));
  assert.ok(settingsSource.includes('setIconOnly(!iconOnly)'));
  assert.ok(gridSource.includes('AppTooltipLabel'), 'icon-only cards reveal their details in the shared tooltip');
  for (const locale of ['en', 'es', 'de', 'fr', 'it', 'pt'] as const) {
    assert.ok(translations[locale].view_mode_icons, `${locale} view label`);
    assert.ok(translations[locale].view_mode_icons_tooltip, `${locale} view description`);
    assert.ok(translations[locale].shortcuts_sheet_toggle_icons, `${locale} shortcut label`);
  }
});

test('Central shortcut hover stays compositor-friendly during cursor sweeps', () => {
  const gridSource = readFileSync('src/components/AppGrid.tsx', 'utf8');
  const appSource = readFileSync('src/App.tsx', 'utf8');

  assert.equal(gridSource.includes('backdrop-blur-xl'), false, 'grid cards must not run a backdrop filter per hover frame');
  assert.ok(gridSource.includes("willChange: 'transform'"), 'grid cards need their own compositor layer');
  assert.equal(gridSource.includes('transition-[transform,border-color,background-color,box-shadow]'), false,
    'grid hover transitions must not animate box-shadow');
  assert.equal(appSource.includes('bg-black/40 backdrop-blur-md'), false,
    'favorite cards must not run a backdrop filter per hover frame');
  assert.ok(appSource.includes('[will-change:transform]'), 'favorite cards need their own compositor layer');
  assert.ok(appSource.includes('if (!moveFrame) moveFrame = window.requestAnimationFrame(applyMove);'),
    'scrollbar auto-hide mousemove work must be coalesced per animation frame');
});
