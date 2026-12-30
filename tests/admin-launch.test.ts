import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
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
import { LANGUAGES } from '../shared/i18n/languages';

const codexTarget = 'OpenAI.Codex_2p2nqsd0c76g0!App';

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

test('admin launch strings exist in all six shipped locales as real translations', () => {
  const keys = [
    'ctx_run_as_admin',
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
