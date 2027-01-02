import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { runInNewContext } from 'node:vm';
import {
  hasAdminLaunchExtension,
  isAdminLaunchTargetSupported,
  isPackagedAppTarget,
} from '../shared/adminLaunch';
import {
  PACKAGED_APP_INFO_SCRIPT,
  parsePackagedAppInfoOutput,
  resolvePackagedAppInfos,
} from '../electron/packaged-app';
import { AppIcon } from '../src/components/AppIcon';
import { AppBadgeStack, AppTooltipLabel, BADGE_ICON_CLASSES, appBadgeTooltipRows, buildAppBadges } from '../src/components/AppBadges';
import { normalizeTrayRecentItems } from '../shared/trayRecents';
import { LANGUAGES } from '../shared/i18n/languages';
import { trayMenuLabels } from '../shared/i18n/native';

const codexTarget = 'OpenAI.Codex_2p2nqsd0c76g0!App';

function readScopeSource(source: string, name: string): string {
  const start = source.indexOf(`const ${name} = useMemo(() => ({`);
  assert.ok(start >= 0, `${name} must be memoized with useMemo`);
  const end = source.indexOf('}), [', start);
  assert.ok(end > start, `${name} memoized scope must expose its dependency array`);
  return source.slice(start, end);
}

test('admin launch helpers classify executable paths and packaged app targets precisely', () => {
  assert.equal(isPackagedAppTarget(codexTarget), true);
  assert.equal(isPackagedAppTarget(` "${codexTarget}" `), true);
  assert.equal(isPackagedAppTarget('C:\\Program Files\\App\\app.exe'), false);
  assert.equal(isPackagedAppTarget('https://example.com'), false);
  assert.equal(isPackagedAppTarget('OpenAI.Codex!App'), false);
  assert.equal(isPackagedAppTarget(''), false);
  assert.equal(isPackagedAppTarget(null), false);

  for (const target of [
    'C:\\Apps\\Tool.exe',
    '"C:\\Apps\\Tool.EXE"',
    'C:/Apps/batch.bat',
    'C:\\Apps\\run.cmd',
    'C:\\Apps\\script.ps1',
    'C:\\Apps\\setup.msi',
    'C:\\Apps\\Tool.lnk',
    'C:\\Apps\\Tool.appref-ms',
    'tool.com',
  ]) {
    assert.equal(hasAdminLaunchExtension(target), true, target);
  }
  for (const target of [
    'C:\\Apps',
    'C:\\Apps\\readme.txt',
    'https://example.com/tool.exe',
    'ms-settings:about',
    'C:\\Apps\\.env',
    '',
    null,
  ]) {
    assert.equal(hasAdminLaunchExtension(target), false, String(target));
  }

  assert.equal(isAdminLaunchTargetSupported('C:\\Apps\\Tool.exe'), true);
  assert.equal(isAdminLaunchTargetSupported(codexTarget), false);
  assert.equal(isAdminLaunchTargetSupported(codexTarget, { [codexTarget]: false }), false);
  assert.equal(isAdminLaunchTargetSupported(codexTarget, { [codexTarget]: true }), true);
  assert.equal(isAdminLaunchTargetSupported('C:\\Apps', { [codexTarget]: true }), false);
  assert.equal(isAdminLaunchTargetSupported('ms-settings:about'), false);
});

test('packaged app resolver script inspects full-trust and allowElevation manifest capabilities', () => {
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('Get-AppxPackageManifest'));
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('allowElevation'));
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('Windows.FullTrustApplication'));
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('CYBERLAUNCH_AUMIDS'));
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('ConvertFrom-Json'));
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('executablePath'));
  assert.ok(PACKAGED_APP_INFO_SCRIPT.includes('fullTrust'));
});

test('packaged app metadata parsing keeps only well-formed resolved entries', () => {
  assert.deepEqual(parsePackagedAppInfoOutput(''), {});
  assert.deepEqual(parsePackagedAppInfoOutput('{}'), {});
  assert.deepEqual(parsePackagedAppInfoOutput('not json'), {});
  assert.deepEqual(parsePackagedAppInfoOutput('[]'), {});

  const parsed = parsePackagedAppInfoOutput(JSON.stringify({
    [codexTarget]: {
      executablePath: 'C:\\Program Files\\WindowsApps\\OpenAI.Codex\\app\\ChatGPT.exe',
      fullTrust: true,
      allowElevation: false,
    },
    'Vendor.App_abcdefghijklm!App': {
      executablePath: '  C:\\Apps\\elevated.exe  ',
      fullTrust: true,
      allowElevation: true,
    },
    'Vendor.Bad_abcdefghijklm!App': {
      executablePath: '',
      fullTrust: true,
      allowElevation: true,
    },
    'Vendor.Array_abcdefghijklm!App': [],
  }));
  assert.deepEqual(parsed, {
    [codexTarget]: {
      executablePath: 'C:\\Program Files\\WindowsApps\\OpenAI.Codex\\app\\ChatGPT.exe',
      fullTrust: true,
      allowElevation: false,
    },
    'Vendor.App_abcdefghijklm!App': {
      executablePath: 'C:\\Apps\\elevated.exe',
      fullTrust: true,
      allowElevation: true,
    },
  });
  assert.equal(parsed['Vendor.Array_abcdefghijklm!App'], undefined);
});

test('packaged app resolver skips work when there are no valid packaged targets', async () => {
  assert.deepEqual(await resolvePackagedAppInfos([]), {});
  assert.deepEqual(await resolvePackagedAppInfos(['C:\\Apps\\Tool.exe', 'https://example.com']), {});
});

test('main process elevates applicable targets and reports unsupported packaged apps honestly', () => {
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes("from './packaged-app'"));
  assert.ok(mainSource.includes("handleMain('get-admin-launch-support'"));
  assert.ok(mainSource.includes('function runElevatedStartProcess('));
  assert.ok(mainSource.includes('Start-Process -FilePath $env:CYBERLAUNCH_TARGET -Verb RunAs'));
  assert.ok(mainSource.includes("CYBERLAUNCH_PSHOST: windowsPowerShellPath()"));
  assert.ok(mainSource.includes('info?.fullTrust && info.allowElevation && info.executablePath'));
  assert.ok(mainSource.includes('if (adminRequested && !isDirectory && hasAdminLaunchExtension(targetPath))'));
  assert.ok(mainSource.includes('adminRequested ? { ...result, adminUnsupported: true } : result'));
  assert.ok(mainSource.includes('adminUnsupported: result.adminUnsupported'));
  assert.ok(mainSource.includes('adminUnsupported: res.adminUnsupported'));
  assert.ok(mainSource.includes("handleMain('launch-app'"));

  const preloadSource = readFileSync('electron/preload.ts', 'utf8');
  assert.ok(preloadSource.includes('platform: process.platform'));
  assert.ok(preloadSource.includes('getAdminLaunchSupport:'));
  assert.ok(preloadSource.includes('adminUnsupported?: boolean'));

  const apiSource = readFileSync('src/electron-api.d.ts', 'utf8');
  assert.ok(apiSource.includes('platform: string;'));
  assert.ok(apiSource.includes('getAdminLaunchSupport:'));
  assert.ok(apiSource.includes('adminUnsupported?: boolean'));
});

test('renderer offers Run as administrator only for supported targets and warns on fallback launches', () => {
  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(appSource.includes("from '../shared/adminLaunch'"));
  assert.ok(appSource.includes('getAdminLaunchSupport(packagedAdminTargetsKey.split'));
  assert.ok(appSource.includes('const canAdminTarget = useCallback('));
  assert.ok(appSource.includes('const canRunAsAdmin = canAdminTarget(item.path);'));
  assert.ok(appSource.includes('notifyAdminUnsupported'));
  assert.ok(appSource.includes("t('launch_admin_unsupported_title'"));
  assert.ok(appSource.includes("t('launch_admin_unsupported_detail'"));
  assert.ok(appSource.includes('const savedIsAdmin = adminTargetSupported ? editForm.isAdmin : false;'));
  assert.ok(appSource.includes('const systemMenuActionCount = systemContextMenu && canAdminTarget(systemContextMenu.item?.path) ? 7 : 6;'));
  assert.ok(appSource.includes('if (!app.isAdmin) return app;'));
  assert.ok(appSource.includes('isAdminLaunchTargetSupported(target, adminSupportByPath)'));
  assert.ok(appSource.includes('return { ...app, isAdmin: false };'));

  const menusSource = readFileSync('src/components/AppContextMenus.tsx', 'utf8');
  assert.ok(menusSource.includes("t('ctx_run_as_admin')"));
  assert.ok(menusSource.includes('canAdminTarget((contextMenu.app as any).path)'));
  assert.ok(menusSource.includes('handleLaunchApp(targetApp, undefined, true)'));
  assert.ok(menusSource.includes('canAdminTarget(contextMenu.recentItem.path)'));
  assert.ok(menusSource.includes('handleLaunchExternalItem(recentItem, true)'));
  assert.ok(menusSource.includes('canAdminTarget(systemContextMenu.item.path)'));
  assert.ok(menusSource.includes('handleLaunchExternalItem(item, true)'));
  assert.ok(menusSource.includes('data-system-menu-index={6}'));

  const drawerSource = readFileSync('src/components/AppDrawer.tsx', 'utf8');
  assert.ok(drawerSource.includes('disabled={!adminTargetSupported}'));
  assert.ok(drawerSource.includes("t('app_admin_unsupported_desc')"));
  assert.ok(drawerSource.includes('checked={adminTargetSupported && editForm.isAdmin}'));
});

test('AppIcon renders an accessible elevation shield only for admin shortcuts', () => {
  const elevated = renderToStaticMarkup(
    React.createElement(AppIcon, {
      app: { icon: 'Terminal', isAdmin: true },
      adminLabel: 'Runs as administrator',
    }),
  );
  assert.ok(elevated.includes('data-admin-badge="true"'));
  assert.ok(elevated.includes('role="img"'));
  assert.ok(elevated.includes('aria-label="Runs as administrator"'));
  assert.match(elevated, /class="[^"]*text-slate-400/);
  assert.equal(/fill-(blue|amber|slate)/.test(elevated), false, 'admin shield must be outline-only');
  assert.ok(elevated.includes('fill="none"'));
  assert.match(elevated, /stroke-width="2"/);
  assert.ok(elevated.includes('pointer-events-none'));

  const broken = renderToStaticMarkup(
    React.createElement(AppIcon, {
      app: { icon: 'Terminal' },
      broken: true,
      brokenLabel: 'Destination not found',
    }),
  );
  assert.match(broken, /class="[^"]*bg-transparent[^"]*border-slate-400/);
  assert.equal(/bg-(blue|amber)-500/.test(broken), false, 'broken marker must be a neutral outline ring');

  const ordinary = renderToStaticMarkup(
    React.createElement(AppIcon, {
      app: { icon: 'Terminal', isAdmin: false },
      adminLabel: 'Runs as administrator',
    }),
  );
  assert.equal(ordinary.includes('data-admin-badge'), false);

  const unlabeled = renderToStaticMarkup(
    React.createElement(AppIcon, {
      app: { icon: 'Terminal', isAdmin: true },
    }),
  );
  assert.ok(unlabeled.includes('data-admin-badge="true"'));
  assert.ok(unlabeled.includes('aria-hidden="true"'));
});

test('cards stack badges vertically with icons and details, and compact icons keep the admin label', () => {
  const labels = {
    favorite: 'In favorites',
    admin: 'Runs as administrator',
    missing: 'Destination not found',
    missingUwp: 'Microsoft Store app not found',
  };
  assert.deepEqual(
    buildAppBadges({ isFavorite: true, isAdmin: true, missing: null }, labels).map((badge) => badge.id),
    ['favorite', 'admin'],
  );
  assert.deepEqual(
    buildAppBadges({ isAdmin: true }, labels).map((badge) => badge.id),
    ['admin'],
  );
  assert.deepEqual(
    buildAppBadges({ isFavorite: true, missing: 'normal' }, labels).map((badge) => badge.id),
    ['favorite', 'missing'],
  );
  assert.deepEqual(buildAppBadges({}, labels), []);

  const twoBadges = renderToStaticMarkup(
    React.createElement(AppBadgeStack, {
      badges: buildAppBadges({ isFavorite: true, isAdmin: true }, labels),
    }),
  );
  assert.ok(twoBadges.includes('data-app-badge-stack="true"'));
  assert.ok(twoBadges.includes('flex-col'));
  assert.ok(twoBadges.includes('top-[8px]'));
  assert.ok(twoBadges.indexOf('data-app-badge="favorite"') < twoBadges.indexOf('data-app-badge="admin"'));
  assert.ok(twoBadges.includes('aria-label="In favorites"'));
  assert.ok(twoBadges.includes('aria-label="Runs as administrator"'));
  assert.equal((twoBadges.match(/text-slate-400/g) ?? []).length, 2, 'favorite and admin badges must share the neutral outline');
  assert.equal(/fill-(blue|amber|slate)|text-(blue|amber)/.test(twoBadges), false, 'card badges must be outline-only and neutral');
  assert.equal((twoBadges.match(/fill="none"/g) ?? []).length >= 2, true, 'card badge icons must render without fill');
  assert.equal((twoBadges.match(/stroke-width="2"/g) ?? []).length, 2);
  assert.equal(twoBadges.includes('text-amber-100'), false, 'admin badge must not use the solid white stroke');

  const missingBadge = renderToStaticMarkup(
    React.createElement(AppBadgeStack, { badges: buildAppBadges({ missing: 'normal' }, labels) }),
  );
  assert.match(missingBadge, /class="[^"]*text-slate-400/);
  assert.equal(/fill-(blue|amber|slate)|text-(blue|amber)/.test(missingBadge), false, 'missing badge must be neutral and outline-only');
  assert.ok(missingBadge.includes('stroke-width="2"'));
  assert.deepEqual(BADGE_ICON_CLASSES, {
    favorite: 'text-slate-400',
    admin: 'text-slate-400',
    missing: 'text-slate-400',
  });

  const singleAdmin = renderToStaticMarkup(
    React.createElement(AppBadgeStack, { badges: buildAppBadges({ isAdmin: true }, labels) }),
  );
  assert.ok(singleAdmin.includes('data-app-badge="admin"'));
  assert.equal(singleAdmin.includes('data-app-badge="favorite"'), false);

  const gridSource = readFileSync('src/components/AppGrid.tsx', 'utf8');
  const appSource = readFileSync('src/App.tsx', 'utf8');
  assert.ok(gridSource.includes('buildAppBadges({'));
  assert.ok(gridSource.includes('<AppBadgeStack'));
  assert.ok(gridSource.includes('rows={badgeRows}'));
  assert.ok(gridSource.includes('showAdminBadge={false}'));
  assert.ok(gridSource.includes('showBrokenBadge={false}'));
  assert.equal(appSource.includes('<AppBadgeStack badges={favBadges}'), false, 'favorites cards must omit badge icons');
  assert.ok(appSource.includes('rows={favBadgeRows}'), 'favorites tooltip must keep badge details');

  const favHeaderStart = appSource.indexOf('group/favhdr inline-flex');
  const favHeaderEnd = appSource.indexOf('</button>', favHeaderStart);
  assert.ok(favHeaderStart >= 0 && favHeaderEnd > favHeaderStart, 'favorites header not found');
  const favHeader = appSource.slice(favHeaderStart, favHeaderEnd);
  assert.equal(/fill-/.test(favHeader), false, 'favorites header star must be outline-only');
  assert.ok(favHeader.includes('text-slate-400'), 'favorites header star must stay neutral');

  assert.ok(readFileSync('src/components/AppIcon.tsx', 'utf8').includes('BADGE_ICON_CLASSES.admin'));
  assert.ok(appSource.includes('BADGE_ICON_CLASSES.admin'));
  const contextSource = readFileSync('src/components/AppContextMenus.tsx', 'utf8');
  assert.equal((contextSource.match(/BADGE_ICON_CLASSES\.admin/g) ?? []).length, 3);
  const contextStars = contextSource.match(/<Star\b[\s\S]*?\/>/g) ?? [];
  assert.equal(contextStars.length, 3, 'expected three favorite stars in context menus');
  for (const star of contextStars) {
    assert.ok(star.includes('BADGE_ICON_CLASSES.favorite'), `context-menu star must reuse the shared favorite style: ${star}`);
    assert.equal(/fill-|text-(?:yellow|slate|blue|amber)/.test(star), false,
      `context-menu star must stay neutral and outline-only: ${star}`);
  }
  for (const file of ['src/components/AppDrawer.tsx', 'src/components/UwpImportConfirmModal.tsx']) {
    const source = readFileSync(file, 'utf8');
    const stars = source.match(/<Star\b[\s\S]*?\/>/g) ?? [];
    assert.equal(stars.length, 1, `${file} should keep one favorite star`);
    assert.ok(stars[0].includes('BADGE_ICON_CLASSES.favorite'), `${file} star must reuse the shared favorite style`);
    assert.equal(/fill-|text-(?:yellow|slate|blue|amber)/.test(stars[0]), false,
      `${file} star must stay neutral and outline-only`);
  }
  const appStars = appSource.match(/<Star\b[\s\S]*?\/>/g) ?? [];
  assert.equal(appStars.length, 2, 'expected the favorites header and command palette stars');
  for (const star of appStars) {
    assert.equal(/fill-|text-(?:yellow|blue|amber)/.test(star), false,
      `favorite stars in App.tsx must stay neutral and outline-only: ${star}`);
  }
  const viewFavStart = appSource.indexOf("id: 'view-favorites'");
  assert.ok(viewFavStart >= 0, 'command palette favorites entry not found');
  assert.ok(appSource.slice(viewFavStart, appSource.indexOf('},', viewFavStart)).includes('BADGE_ICON_CLASSES.favorite'),
    'command palette favorites star must reuse the shared favorite style');
  for (const file of [
    'src/components/MissingShortcutModal.tsx',
    'src/components/AppConfirmModals.tsx',
    'src/components/companion/CyberSpeechBubble.tsx',
  ]) {
    assert.ok(readFileSync(file, 'utf8').includes('BADGE_ICON_CLASSES.missing'), `${file} must reuse the shared alert icon style`);
  }

  const compact = ['src/App.tsx', 'src/components/Taskbar.tsx', 'src/components/RightSidebar.tsx']
    .flatMap((file) => (readFileSync(file, 'utf8').match(/<AppIcon\b[\s\S]*?\/>/g) ?? []));
  assert.ok(compact.length >= 5, `expected compact icon call sites, found ${compact.length}`);
  for (const tag of compact) {
    if (tag.includes('showAdminBadge={false}')) continue;
    assert.ok(tag.includes("adminLabel={t('app_admin_badge')}"), `compact AppIcon missing adminLabel: ${tag}`);
  }
});

test('tray recent normalization drops stale admin capabilities on load and save', () => {
  const normalized = normalizeTrayRecentItems([
    { name: 'Elevated Tool', path: 'C:\Tools\elevated.exe', type: 'app', isAdmin: true, adminSupported: true },
    { name: 'Plain Folder', path: 'C:\Windows', type: 'folder', adminSupported: true },
    { name: 'Bad', path: '' },
  ]);
  assert.deepEqual(normalized, [
    { name: 'Elevated Tool', path: 'C:\Tools\elevated.exe', type: 'app', isAdmin: true },
    { name: 'Plain Folder', path: 'C:\Windows', type: 'folder', isAdmin: false },
  ]);
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes("from '../shared/trayRecents'"));
  assert.ok(mainSource.includes('return resolveTrayRecentTypes(normalizeTrayRecentItems(data));'));
  assert.ok(mainSource.includes('const next = resolveTrayRecentTypes(normalizeTrayRecentItems(items));'));
  assert.ok(mainSource.includes('fs.statSync(item.path).isDirectory()'));
  assert.ok(mainSource.includes('type: payload.type'));
  assert.ok(mainSource.includes('const recents = await setTrayRecents(Array.isArray(items) ? items : []);'));
});

test('tray recents resolve elevation support and expose an admin action only for supported rows', async () => {
  const mainSource = readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes('resolveAdminLaunchSupport(next.map(item => item.path))'));
  assert.ok(mainSource.includes('adminSupported: support[item.path] === true'));
  assert.ok(mainSource.includes('lastTrayRecentsRequestKey'));
  assert.ok(mainSource.includes('trayRecentsRevision'));
  assert.ok(mainSource.includes("action === 'launch-recent-admin'"));
  assert.ok(mainSource.includes('const wantsAdmin = action === \'launch-recent-admin\' ? true : payload.isAdmin;'));

  const trayJs = readFileSync('public/tray/tray-menu.js', 'utf8');
  assert.ok(trayJs.includes('shield: '));
  assert.ok(trayJs.includes('function makeRecentAdminButton(recent)'));
  assert.ok(trayJs.includes('function makeRecentRow(recent, def)'));
  assert.ok(trayJs.includes('if (recent && recent.isAdmin && recent.adminSupported) row.appendChild(makeRecentAdminButton(recent));'));
  assert.ok(trayJs.includes("api.action('launch-recent-admin', recent)"));
  assert.ok(trayJs.includes("t('app_admin_title')"));
  assert.ok(mainSource.includes('if (!recent?.isAdmin || !recent.adminSupported) return;'));

  const trayCss = readFileSync('public/tray/tray-menu.css', 'utf8');
  for (const fragment of ['.item-row', '.item-admin-action', '.item-admin-ico', '--admin-shield-fill', 'html[data-surface="light"]']) {
    assert.ok(trayCss.includes(fragment), `tray-menu.css missing ${fragment}`);
  }
  assert.equal((trayCss.match(/--admin-shield-fill:\s*none;/g) ?? []).length, 2, 'tray shield must have no fill in every surface');
  assert.match(trayCss, /--admin-shield-stroke:\s*#94a3b8/);
  assert.match(trayCss, /--admin-shield-stroke:\s*#475569/);
  assert.match(trayCss, /\[data-tooltip\]::after\s*\{[^}]*width:\s*max-content;/s, 'tooltips must size to their text');
  assert.match(trayCss, /\.item-admin-action\[data-tooltip\]::after\s*\{[^}]*left:\s*auto;[^}]*right:\s*0;[^}]*transform:\s*none;/s,
    'admin tooltips must grow leftwards inside the card');

  const window = new Window({ url: 'https://cyberlauncher.test/tray/tray-menu.html' }) as any;
  const { document } = window;
  document.body.innerHTML = `
    <div id="root" class="shell">
      <div id="stage" class="stage is-offscreen" data-flyout-side="left" data-vertical-align="bottom">
        <div id="card" class="card" role="menu">
          <div id="head" class="head"></div>
          <div class="divider" id="headDivider"></div>
          <div id="group" class="group"></div>
          <div class="divider" id="exitDivider"></div>
          <div id="exitGroup" class="group group-bottom"></div>
        </div>
        <div id="flyoutSlot" class="flyout-slot">
          <div id="flyoutRecents" class="card flyout" role="menu" aria-hidden="true"></div>
          <div id="flyoutHelp" class="card flyout" role="menu" aria-hidden="true"></div>
          <div id="flyoutSuite" class="card flyout" role="menu" aria-hidden="true"></div>
        </div>
      </div>
    </div>`;
  let onState: (state: any) => void = () => { throw new Error('onState was not subscribed'); };
  const actions: Array<{ action: string; payload: any }> = [];
  const api = {
    onData(callback: typeof onState) { onState = callback; },
    onState(callback: typeof onState) { onState = callback; },
    onShow() {},
    onReset() {},
    ready() {},
    hide() {},
    action(action: string, payload: any) { actions.push({ action, payload }); },
  };
  window.trayMenu = api;
  runInNewContext(readFileSync('public/tray/tray-menu.js', 'utf8'), {
    document,
    window,
    console: { log() {} },
    requestAnimationFrame: (callback: () => void) => { callback(); return 1; },
    cancelAnimationFrame() {},
    setTimeout,
    clearTimeout,
  });

  const labels = trayMenuLabels('en');
  onState({
    lang: 'en',
    htmlLang: 'en',
    windowTitle: 'CyberLauncher',
    labels,
    recents: [
      { name: 'Elevated Tool', path: 'C:\\Tools\\elevated.exe', isAdmin: true, adminSupported: true, iconPath: '' },
      { name: 'Plain Folder', path: 'C:\\Windows', isAdmin: false, adminSupported: false, iconPath: '' },
      { name: 'Standard Tool', path: 'C:\\Tools\\standard.exe', isAdmin: false, adminSupported: true, iconPath: '' },
    ],
    suiteApps: [],
    version: 'test',
    edge: 'bottom',
    tailOffset: 10,
    refresh: true,
    surfaceTheme: 'default',
    showTrayRecents: true,
    showSuiteRecommendations: false,
  });

  const rows = [...document.querySelectorAll('#group .item-row')];
  assert.equal(rows.length, 3);
  const adminButtons = rows.map((row: any) => row.querySelector('.item-admin-action'));
  assert.ok(adminButtons[0], 'configured admin recent must render the admin action');
  assert.equal(adminButtons[1], null, 'unsupported recent must not render the admin action');
  assert.equal(adminButtons[2], null, 'supported executable without configured elevation must not render the admin action');
  assert.equal(adminButtons[0].getAttribute('aria-label'), labels.app_admin_title);
  assert.equal(adminButtons[0].getAttribute('data-tooltip'), labels.app_admin_title);
  assert.ok(adminButtons[0].querySelector('.item-admin-ico svg'));
  adminButtons[0].click();
  assert.deepEqual(actions.map((entry) => entry.action), ['launch-recent-admin']);
  assert.equal(actions[0].payload.name, 'Elevated Tool');
  await window.happyDOM.close();
});

test('tray main card shows three recent shortcuts and offers the full list for the rest', async () => {
  const trayJs = readFileSync('public/tray/tray-menu.js', 'utf8');
  assert.ok(trayJs.includes('const MAIN_RECENTS_LIMIT = 3;'));

  const window = new Window({ url: 'https://cyberlauncher.test/tray/tray-menu.html' }) as any;
  const { document } = window;
  document.body.innerHTML = `
    <div id="root" class="shell">
      <div id="stage" class="stage is-offscreen" data-flyout-side="left" data-vertical-align="bottom">
        <div id="card" class="card" role="menu">
          <div id="head" class="head"></div>
          <div class="divider" id="headDivider"></div>
          <div id="group" class="group"></div>
          <div class="divider" id="exitDivider"></div>
          <div id="exitGroup" class="group group-bottom"></div>
        </div>
        <div id="flyoutSlot" class="flyout-slot">
          <div id="flyoutRecents" class="card flyout" role="menu" aria-hidden="true"></div>
          <div id="flyoutHelp" class="card flyout" role="menu" aria-hidden="true"></div>
          <div id="flyoutNew" class="card flyout" role="menu" aria-hidden="true"></div>
          <div id="flyoutSuite" class="card flyout" role="menu" aria-hidden="true"></div>
        </div>
      </div>
    </div>`;
  let onState: (state: any) => void = () => { throw new Error('onState was not subscribed'); };
  const api = {
    onData(callback: typeof onState) { onState = callback; },
    onState(callback: typeof onState) { onState = callback; },
    onShow() {},
    onReset() {},
    ready() {},
    hide() {},
    action() {},
  };
  window.trayMenu = api;
  runInNewContext(trayJs, {
    document,
    window,
    console: { log() {} },
    requestAnimationFrame: (callback: () => void) => { callback(); return 1; },
    cancelAnimationFrame() {},
    setTimeout,
    clearTimeout,
  });

  const labels = trayMenuLabels('en');
  onState({
    lang: 'en',
    htmlLang: 'en',
    windowTitle: 'CyberLauncher',
    labels,
    recents: [
      { name: 'Recent A', path: 'C:\Tools\a.exe', type: 'app', iconPath: '' },
      { name: 'Recent B', path: 'C:\Users\Demo\Downloads', type: 'folder', iconPath: '' },
      { name: 'Recent C', path: 'C:\Tools\c.exe', type: 'app', iconPath: '' },
      { name: 'Recent D', path: 'C:\Tools\d.exe', type: 'app', iconPath: '' },
    ],
    suiteApps: [],
    version: 'test',
    edge: 'bottom',
    tailOffset: 10,
    refresh: true,
    surfaceTheme: 'default',
    showTrayRecents: true,
    showSuiteRecommendations: false,
  });

  const rows = [...document.querySelectorAll('#group .item-row')];
  assert.deepEqual(rows.map((row: any) => row.querySelector('.item-label')?.textContent), ['Recent A', 'Recent B', 'Recent C']);
  assert.ok(rows[0].querySelector('.item-ico svg circle'), 'regular shortcuts without an icon keep the clock glyph');
  assert.ok(
    rows[1].querySelector('.item-ico svg path')?.getAttribute('d')?.includes('M4 20h16'),
    'folder recents must render the folder glyph instead of a clock',
  );
  const viewAll = document.querySelector('#group [data-flyout-trigger="recents"]');
  assert.ok(viewAll, 'a fourth recent must expose the full recents flyout');
  assert.equal(viewAll.querySelector('.item-label')?.textContent, 'View all recent (4)');
  const flyoutRows = [...document.querySelectorAll('#flyoutRecents .item-row')];
  assert.equal(flyoutRows.length, 4);
  assert.ok(
    flyoutRows[1].querySelector('.item-ico svg path')?.getAttribute('d')?.includes('M4 20h16'),
    'the recents flyout must also render the folder glyph for folder entries',
  );
  await window.happyDOM.close();
});

test('admin launch strings exist in all six shipped locales as real translations', () => {
  const keys = [
    'ctx_run_as_admin',
    'app_admin_title',
    'app_admin_badge',
    'app_admin_desc',
    'app_admin_unsupported_desc',
    'launch_admin_unsupported_title',
    'launch_admin_unsupported_detail',
  ] as const;
  const english = JSON.parse(readFileSync('shared/i18n/locales/en.json', 'utf8'));
  for (const { code } of LANGUAGES) {
    const catalog = JSON.parse(readFileSync(`shared/i18n/locales/${code}.json`, 'utf8'));
    for (const key of keys) {
      assert.equal(typeof catalog[key], 'string', `${code} missing ${key}`);
      assert.ok(catalog[key].trim().length > 0, `${code} has an empty ${key}`);
      if (code !== 'en') assert.notEqual(catalog[key], english[key], `${code} still uses English for ${key}`);
    }
  }
});

test('AppBadges ids and labels are valid markup, and tooltip rows mirror the stack', () => {
  const labels = {
    favorite: 'In favorites',
    admin: 'Runs as administrator',
    missing: 'Destination not found',
    missingUwp: 'Microsoft Store app not found',
  };
  const badges = buildAppBadges({ isFavorite: true, isAdmin: true, missing: 'uwp' }, labels);
  assert.deepEqual(badges, [
    { id: 'favorite', label: 'In favorites' },
    { id: 'admin', label: 'Runs as administrator' },
    { id: 'missing-uwp', label: 'Microsoft Store app not found' },
  ]);
  const markup = renderToStaticMarkup(
    React.createElement('div', null, ...appBadgeTooltipRows(badges).map((row, index) => React.createElement('span', { key: index }, row.text))),
  );
  assert.ok(markup.includes('In favorites'));
  assert.ok(markup.includes('Runs as administrator'));
  assert.ok(markup.includes('Microsoft Store app not found'));
});

test('Taskbar icons omit status badge overlays and expose badge details in their tooltip', () => {
  const source = readFileSync('src/components/Taskbar.tsx', 'utf8');
  const icons = source.match(/<AppIcon\b[\s\S]*?\/>/g) ?? [];
  assert.ok(icons.length >= 1, 'expected a taskbar AppIcon call site');
  for (const tag of icons) {
    assert.ok(tag.includes('showAdminBadge={false}'), `taskbar icon must hide the admin overlay: ${tag}`);
    assert.ok(tag.includes('showBrokenBadge={false}'), `taskbar icon must hide the broken overlay: ${tag}`);
  }
  assert.equal(source.includes('data-app-badge-stack'), false, 'taskbar icons must not render badge stacks');
  assert.ok(source.includes('buildAppBadges('));
  assert.ok(source.includes('favoriteIds.includes(app.id)'));
  assert.ok(source.includes('isAdmin: !!app.isAdmin'));
  assert.ok(source.includes('appBadgeTooltipRows(taskbarBadges)'));
  assert.ok(source.includes('rows={taskbarBadgeRows}'));
  assert.ok(source.includes('getAppCategoryLabel(app.category)'), 'taskbar tooltips must show the category like favorites');
});

test('Right sidebar rows omit icon badge overlays and expose enriched tooltips', () => {
  const source = readFileSync('src/components/RightSidebar.tsx', 'utf8');
  const icons = source.match(/<AppIcon\b[\s\S]*?\/>/g) ?? [];
  assert.ok(icons.length >= 3, 'expected right sidebar AppIcon call sites');
  for (const tag of icons) {
    assert.ok(tag.includes('showAdminBadge={false}'), `right sidebar icon must hide the admin overlay: ${tag}`);
    assert.ok(tag.includes('showBrokenBadge={false}'), `right sidebar icon must hide the broken overlay: ${tag}`);
  }
  assert.ok(source.includes('const buildAccessBadges'));
  assert.ok(source.includes('appBadgeTooltipRows(buildAccessBadges(app))'));
  assert.ok(source.includes('appBadgeTooltipRows(buildAccessBadges(appInfo))'));
  assert.ok(source.includes('rows={mostUsedBadgeRows}'));
  assert.ok(source.includes('rows={recentBadgeRows}'));
  assert.ok(source.includes('getAppCategoryLabel(app.category)'));
  assert.ok(source.includes('getAppCategoryLabel(appInfo.category)'));
  const appSource = readFileSync('src/App.tsx', 'utf8');
  const scope = readScopeSource(appSource, 'rightSidebarScope');
  assert.ok(scope.includes('favoriteIds,'));
  assert.ok(scope.includes('getAppCategoryLabel,'));
});

test('Enriched tooltips show a category-colored LED next to the category label', () => {
  const markup = renderToStaticMarkup(
    React.createElement(AppTooltipLabel, {
      name: 'E2E Seeded Notepad',
      category: 'Uncategorized',
      categoryColor: '#71717a',
    }),
  );
  assert.ok(markup.includes('E2E Seeded Notepad'));
  assert.ok(markup.includes('Uncategorized'));
  assert.ok(markup.includes('data-tooltip-category-led="true"'));
  assert.ok(markup.includes('background-color:#71717a'));
  assert.ok(markup.includes('cl-sidebar-dot'), 'the tooltip LED must reuse the Light-safe category dot class');

  const taskbar = readFileSync('src/components/Taskbar.tsx', 'utf8');
  const sidebar = readFileSync('src/components/RightSidebar.tsx', 'utf8');
  const app = readFileSync('src/App.tsx', 'utf8');
  for (const [name, source] of [['Taskbar', taskbar], ['RightSidebar', sidebar], ['App', app]] as const) {
    assert.ok(source.includes('<AppTooltipLabel'), `${name} must render the shared enriched tooltip label`);
  }
  assert.ok(taskbar.includes('getAppCategoryColor(app.category)'));
  assert.ok(sidebar.includes('getAppCategoryColor(app.category)'));
  assert.ok(sidebar.includes('getAppCategoryColor(appInfo.category)'));
  assert.ok(app.includes('const getAppCategoryColor = useCallback'));
  const taskbarScope = readScopeSource(app, 'taskbarScope');
  assert.ok(taskbarScope.includes('getAppCategoryColor,'));
  const rightScope = readScopeSource(app, 'rightSidebarScope');
  assert.ok(rightScope.includes('getAppCategoryColor,'));
});
