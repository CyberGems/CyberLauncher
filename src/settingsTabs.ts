export function getVisibleSettingsTabs<T extends string>(
  tabs: readonly T[],
  activeTab: T,
  searching: boolean,
  matchCounts: Record<string, number>,
): T[] {
  return tabs.filter(tab => !searching || tab === activeTab || (matchCounts[tab] ?? 0) > 0);
}

export function nextSettingsTab<T extends string>(tabs: readonly T[], currentTab: T, key: string): T | null {
  if (!tabs.length) return null;
  if (key === 'Home') return tabs[0];
  if (key === 'End') return tabs[tabs.length - 1];
  const step = key === 'ArrowRight' || key === 'ArrowDown' ? 1
    : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
  if (!step) return null;
  const currentIndex = tabs.indexOf(currentTab);
  if (currentIndex < 0) return tabs[step > 0 ? 0 : tabs.length - 1];
  return tabs[(currentIndex + step + tabs.length) % tabs.length];
}
