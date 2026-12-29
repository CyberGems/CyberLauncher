import { Bot, HardDrive, Keyboard, Palette, Search, Settings, type LucideIcon } from 'lucide-react';
import type { TranslationKey } from './locales';

export interface SettingsTabDefinition {
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: LucideIcon;
}

export const SETTINGS_TABS = {
  general: { labelKey: 'tab_general', descriptionKey: 'tab_general_desc', icon: Keyboard },
  appearance: { labelKey: 'tab_appearance', descriptionKey: 'tab_appearance_desc', icon: Palette },
  system: { labelKey: 'tab_system', descriptionKey: 'tab_system_desc', icon: Settings },
  cyberbot: { labelKey: 'tab_cyberbot', descriptionKey: 'tab_cyberbot_desc', icon: Bot },
  backup: { labelKey: 'tab_backup', descriptionKey: 'tab_backup_desc', icon: HardDrive },
  indexer: { labelKey: 'tab_indexer', descriptionKey: 'tab_indexer_desc', icon: Search },
} as const satisfies Record<string, SettingsTabDefinition>;

export type SettingsTab = keyof typeof SETTINGS_TABS;
export const SETTINGS_TAB_IDS = Object.keys(SETTINGS_TABS) as SettingsTab[];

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
