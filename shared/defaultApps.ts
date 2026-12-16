import { DEFAULT_LANGUAGE, LANGUAGE_CODES } from './i18n/languages';
import { translations } from './i18n/catalogs';
import legacyNames from './i18n/legacy-stock-names.json';
import { getPresetCategoryName, type CategoryLang } from './categories';

export type LauncherApp = {
  id: number;
  name: string;
  category: string;
  color: string;
  usage: number;
  icon?: any;
  iconPath?: string;
  path?: string;
  isFav?: boolean;
  isAdmin?: boolean;
  shortcut?: string;
};

export const DEFAULT_TASKBAR_APP_IDS = [1004, 1003, 1006, 1008, 1001];
export const DEFAULT_FAVORITE_APP_IDS = [1004, 1003, 1006, 1008, 1001];

/**
 * Builds the default Windows starter shortcuts in the requested language.
 */
export const getDefaultWindowsApps = (lang: CategoryLang = DEFAULT_LANGUAGE): LauncherApp[] => {
  const catUtils = getPresetCategoryName('utils', lang);
  const catDesign = getPresetCategoryName('design', lang);
  const catDev = getPresetCategoryName('dev', lang);
  const catOffice = getPresetCategoryName('office', lang);
  return [
    {
      id: 1001,
      name: translations[lang]['starter_app_1001'],
      path: 'calc.exe',
      category: catUtils,
      icon: 'Calculator',
      color: 'text-amber-400',
      usage: 0,
      isFav: true,
    },
    {
      id: 1002,
      name: translations[lang]['starter_app_1002'],
      path: 'mspaint.exe',
      category: catDesign,
      icon: 'Palette',
      color: 'text-pink-400',
      usage: 0,
      isFav: false,
    },
    {
      id: 1003,
      name: translations[lang]['starter_app_1003'],
      path: 'ms-settings:',
      category: catUtils,
      icon: 'Settings',
      color: 'text-indigo-400',
      usage: 0,
      isFav: true,
    },
    {
      id: 1004,
      name: translations[lang]['starter_app_1004'],
      path: 'explorer.exe',
      category: catUtils,
      icon: 'Folder',
      color: 'text-yellow-400',
      usage: 0,
      isFav: true,
    },
    {
      id: 1005,
      name: translations[lang]['starter_app_1005'],
      path: 'ms-settings:about',
      category: catUtils,
      icon: 'Cpu',
      color: 'text-teal-400',
      usage: 0,
      isFav: false,
    },
    {
      id: 1006,
      name: translations[lang]['starter_app_1006'],
      path: 'taskmgr.exe',
      category: catUtils,
      icon: 'Activity',
      color: 'text-emerald-400',
      usage: 0,
      isFav: true,
    },
    {
      id: 1007,
      name: translations[lang]['starter_app_1007'],
      path: 'ms-settings:appsfeatures',
      category: catUtils,
      icon: 'Package',
      color: 'text-purple-400',
      usage: 0,
      isFav: false,
    },
    {
      id: 1008,
      name: translations[lang]['starter_app_1008'],
      path: 'powershell.exe',
      isAdmin: true,
      category: catDev,
      icon: 'Terminal',
      color: 'text-cyan-400',
      usage: 0,
      isFav: true,
    },
    {
      id: 1009,
      name: translations[lang]['starter_app_1009'],
      path: 'cmd.exe',
      isAdmin: true,
      category: catDev,
      icon: 'TerminalSquare',
      color: 'text-sky-400',
      usage: 0,
      isFav: false,
    },
    {
      id: 1010,
      name: translations[lang]['starter_app_1010'],
      path: 'ms-settings:network',
      category: catUtils,
      icon: 'Wifi',
      color: 'text-teal-400',
      usage: 0,
      isFav: false,
    },
    {
      id: 1011,
      name: translations[lang]['starter_app_1011'],
      path: 'notepad.exe',
      category: catOffice,
      icon: 'FileText',
      color: 'text-blue-400',
      usage: 0,
      isFav: false,
    },
  ];
};

/**
 * Updates untouched stock starter app names (IDs 1001..1011) to the target language,
 * leaving custom or user-renamed apps intact.
 */
export function localizeStockAppNames<T extends { id: number; name: string }>(
  appsList: T[],
  lang: CategoryLang
): T[] {
  const targetById = new Map(getDefaultWindowsApps(lang).map((app) => [app.id, app]));
  const knownById = new Map<number, Set<string>>();
  for (const code of LANGUAGE_CODES) {
    for (const app of getDefaultWindowsApps(code)) {
      const names = knownById.get(app.id) ?? new Set<string>();
      names.add(app.name);
      for (const name of legacyNames.apps[String(app.id) as keyof typeof legacyNames.apps] ?? []) names.add(name);
      knownById.set(app.id, names);
    }
  }
  return appsList.map((app) => {
    const target = targetById.get(app.id);
    if (!target || !knownById.get(app.id)?.has(app.name)) return app;
    const path = (app as T & { path?: string }).path;
    if (typeof path === 'string' && path.toLowerCase() !== target.path?.toLowerCase()) return app;
    return app.name === target.name ? app : { ...app, name: target.name };
  });
}

/**
 * Re-resolves launch-history names for entries that still point at a known app.
 * History stores the name at launch time, so a language switch would otherwise
 * leave Recents, the tray and CyberBot showing the previous language.
 */
export function localizeLaunchHistoryNames<T extends { name: string; path?: string }>(
  historyList: T[],
  appsList: Array<{ name: string; path?: string }>
): T[] {
  const normalize = (value?: string) => (value || '').trim().toLowerCase().replace(/\\/g, '/');
  const namesByPath = new Map<string, string>();
  for (const app of appsList) {
    const path = normalize(app.path);
    if (path) namesByPath.set(path, app.name);
  }
  return historyList.map((item) => {
    const name = namesByPath.get(normalize(item.path));
    return name && name !== item.name ? { ...item, name } : item;
  });
}
