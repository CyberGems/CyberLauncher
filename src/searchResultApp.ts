import type { LauncherApp } from '../shared/defaultApps';
import { normalizeSearchPathKey, searchResultAppName } from '../shared/fileSearch';

export interface SystemSearchResultItem {
  name: string;
  path: string;
  ext: string;
  type: 'app' | 'file' | 'folder';
  icon?: string;
}

export function findSearchResultShortcut<T extends { id: number; path?: string }>(
  apps: ReadonlyArray<T>,
  item: Pick<SystemSearchResultItem, 'path'>,
): T | undefined {
  const key = normalizeSearchPathKey(item.path);
  if (!key) return undefined;
  return apps.find((app) => normalizeSearchPathKey(app.path) === key);
}

export function buildShortcutFromSearchResult(
  item: SystemSearchResultItem,
  category: string,
  id = Date.now(),
): LauncherApp {
  return {
    id,
    name: searchResultAppName(item.name, item.type),
    path: item.path,
    iconPath: item.icon || '',
    category,
    color: 'text-cyan-400',
    isFav: false,
    usage: 0,
    isAdmin: false,
    shortcut: '',
  };
}
