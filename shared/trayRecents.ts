export type TrayRecentType = 'app' | 'file' | 'folder' | 'uwp';

export type TrayRecentItem = {
  name: string;
  path: string;
  type?: TrayRecentType;
  isAdmin?: boolean;
  adminSupported?: boolean;
  iconPath?: string;
};

/** Normalizes renderer or persisted recent items and drops stale elevation capability data. */
export function normalizeTrayRecentItems(input: unknown, maxItems = 10): TrayRecentItem[] {
  if (!Array.isArray(input)) return [];
  const next: TrayRecentItem[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const path = typeof item.path === 'string' ? item.path.trim() : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const iconPath = typeof item.iconPath === 'string' ? item.iconPath.trim() : '';
    const type = item.type === 'app' || item.type === 'file' || item.type === 'folder' || item.type === 'uwp'
      ? item.type
      : undefined;
    if (!path || !name) continue;
    next.push({
      name: name.slice(0, 80),
      path,
      ...(type ? { type } : {}),
      isAdmin: !!item.isAdmin,
      ...(iconPath ? { iconPath } : {}),
    });
    if (next.length >= maxItems) break;
  }
  return next;
}
