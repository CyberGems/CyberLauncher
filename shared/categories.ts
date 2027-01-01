import { DEFAULT_LANGUAGE, LANGUAGE_CODES, type LanguageCode } from './i18n/languages';
import { translations, type TranslationKey } from './i18n/catalogs';
import legacyNames from './i18n/legacy-stock-names.json';

export type CategoryLang = LanguageCode;

function categoryNames(id: string): Record<CategoryLang, string> {
  return Object.fromEntries(LANGUAGE_CODES.map((code) => [code, translations[code][`cat_${id}` as TranslationKey]])) as Record<CategoryLang, string>;
}

export interface CategoryRecord {
  id: string;
  name: string;
  color: string;
  nameCustomized?: boolean;
}

/** Remember an explicit rename even if it matches another stock translation. */
export function updateCategoryName(cat: CategoryRecord, name: string, color: string): CategoryRecord {
  const trimmedName = name.trim();
  if (!trimmedName || cat.id === ALL_CATEGORY_ID || cat.id === UNCATEGORIZED_ID) return cat;
  return { ...cat, name: trimmedName, color, ...(trimmedName !== cat.name ? { nameCustomized: true } : {}) };
}

interface PresetCategoryMeta {
  id: string;
  color: string;
  names: Record<CategoryLang, string>;
  aliases?: readonly string[];
}

export const ALL_CATEGORY_ID = 'all';
export const UNCATEGORIZED_ID = 'uncategorized';
export const UNCATEGORIZED_COLOR = '#71717a';

export const SYSTEM_CATEGORY_PRESETS: readonly PresetCategoryMeta[] = [
  { id: ALL_CATEGORY_ID, color: '#a1a1aa', names: categoryNames(ALL_CATEGORY_ID), aliases: legacyNames.categories[ALL_CATEGORY_ID] },
  { id: UNCATEGORIZED_ID, color: UNCATEGORIZED_COLOR, names: categoryNames(UNCATEGORIZED_ID), aliases: legacyNames.categories[UNCATEGORIZED_ID] },
];

/** Five core starter categories for clean installations and onboarding. */
export const BASIC_CATEGORY_PRESETS: readonly PresetCategoryMeta[] = [
  { id: 'browsers', color: '#f97316', names: categoryNames('browsers'), aliases: legacyNames.categories['browsers'] },
  { id: 'design', color: '#ef4444', names: categoryNames('design'), aliases: legacyNames.categories['design'] },
  { id: 'dev', color: '#38bdf8', names: categoryNames('dev'), aliases: legacyNames.categories['dev'] },
  { id: 'office', color: '#a78bfa', names: categoryNames('office'), aliases: legacyNames.categories['office'] },
  { id: 'utils', color: '#60a5fa', names: categoryNames('utils'), aliases: legacyNames.categories['utils'] },
];

/** Legacy default presets kept so existing configs keep their localization and matching. */
export const LEGACY_CATEGORY_PRESETS: readonly PresetCategoryMeta[] = [
  { id: 'ai', color: '#34d399', names: categoryNames('ai'), aliases: legacyNames.categories['ai'] },
  { id: 'comm', color: '#6366f1', names: categoryNames('comm'), aliases: legacyNames.categories['comm'] },
  { id: 'ent', color: '#22c55e', names: categoryNames('ent'), aliases: legacyNames.categories['ent'] },
  { id: 'gaming', color: '#d4d4d8', names: categoryNames('gaming'), aliases: legacyNames.categories['gaming'] },
];

export const ALL_KNOWN_CATEGORY_PRESETS: readonly PresetCategoryMeta[] = [
  ...SYSTEM_CATEGORY_PRESETS,
  ...BASIC_CATEGORY_PRESETS,
  ...LEGACY_CATEGORY_PRESETS,
];

const PRESET_BY_ID = new Map<string, PresetCategoryMeta>(
  ALL_KNOWN_CATEGORY_PRESETS.map((preset) => [preset.id, preset])
);

const STOCK_NAME_TO_ID = new Map<string, string>();
for (const preset of ALL_KNOWN_CATEGORY_PRESETS) {
  for (const name of Object.values(preset.names)) STOCK_NAME_TO_ID.set(name.toLowerCase(), preset.id);
  for (const alias of preset.aliases ?? []) {
    STOCK_NAME_TO_ID.set(alias.toLowerCase(), preset.id);
  }
}

export function getPresetCategoryName(id: string, lang: CategoryLang = DEFAULT_LANGUAGE): string {
  const preset = PRESET_BY_ID.get(id);
  return preset ? preset.names[lang] : id;
}

export function getDefaultCategories(lang: CategoryLang = DEFAULT_LANGUAGE): CategoryRecord[] {
  return [...SYSTEM_CATEGORY_PRESETS, ...BASIC_CATEGORY_PRESETS].map((preset) => ({
    id: preset.id,
    name: preset.names[lang],
    color: preset.color,
  }));
}

export function ensureUncategorizedCategory(
  cats: CategoryRecord[],
  lang: CategoryLang = DEFAULT_LANGUAGE
): CategoryRecord[] {
  if (cats.some((c) => c.id === UNCATEGORIZED_ID)) return cats;
  const allIdx = cats.findIndex((c) => c.id === ALL_CATEGORY_ID);
  const insertAt = allIdx >= 0 ? allIdx + 1 : 0;
  return [
    ...cats.slice(0, insertAt),
    {
      id: UNCATEGORIZED_ID,
      name: getPresetCategoryName(UNCATEGORIZED_ID, lang),
      color: UNCATEGORIZED_COLOR,
    },
    ...cats.slice(insertAt),
  ];
}

export function resolveStockCategoryId(rawName: string): string | null {
  const normalized = (rawName || '').trim().toLowerCase();
  if (!normalized) return null;
  return STOCK_NAME_TO_ID.get(normalized) ?? null;
}

export function isStockCategoryName(catId: string, catName: string, nameCustomized = false): boolean {
  if (nameCustomized === true && catId !== ALL_CATEGORY_ID && catId !== UNCATEGORIZED_ID) return false;
  const preset = PRESET_BY_ID.get(catId);
  if (!preset) return false;
  const normalized = (catName || '').trim().toLowerCase();
  if (!normalized) return true;
  if (Object.values(preset.names).some((name) => normalized === name.toLowerCase())) return true;
  return (preset.aliases ?? []).some((alias) => alias.toLowerCase() === normalized);
}

export function resolveCategoryDisplayName(
  cat: Pick<CategoryRecord, 'id' | 'name' | 'nameCustomized'>,
  t: (key: any) => string,
  categories?: readonly CategoryRecord[]
): string {
  if (
    isStockCategoryName(cat.id, cat.name, cat.nameCustomized)
  ) {
    const translationKey = `cat_${cat.id}`;
    const translated = t(translationKey);
    if (translated && translated !== translationKey
      && !categories?.some((other) => other.id !== cat.id && other.id !== ALL_CATEGORY_ID && other.name === translated)) return translated;
  }
  return cat.name;
}

export function doesAppMatchCategory(
  appCategory: string,
  cat: Pick<CategoryRecord, 'id' | 'name' | 'nameCustomized'>,
  categories?: readonly CategoryRecord[]
): boolean {
  if (cat.id === ALL_CATEGORY_ID) return true;
  if (appCategory === cat.name) return true;
  // Exact custom ownership wins over a coincidentally identical stock alias.
  if (categories?.some((other) => other.id !== ALL_CATEGORY_ID && other.id !== cat.id && other.name === appCategory)) return false;
  if (isStockCategoryName(cat.id, cat.name, cat.nameCustomized)) {
    return resolveStockCategoryId(appCategory) === cat.id;
  }
  return false;
}

export function resolveAppCategoryDisplayName(
  rawCategoryName: string,
  categories: CategoryRecord[],
  t: (key: any) => string
): string {
  const matched = categories.find((c) => c.id !== ALL_CATEGORY_ID && c.name === rawCategoryName) ?? categories.find(
    (c) => c.id !== ALL_CATEGORY_ID && doesAppMatchCategory(rawCategoryName, c, categories)
  );
  if (matched) {
    return resolveCategoryDisplayName(matched, t, categories);
  }
  // Without a real category owner an alias may be user-authored orphan data.
  return rawCategoryName;
}

/** Resolves the color swatch for an app's stored category name. */
export function resolveAppCategoryColor(
  rawCategoryName: string,
  categories: readonly CategoryRecord[]
): string {
  const matched = categories.find((c) => c.id !== ALL_CATEGORY_ID && c.name === rawCategoryName) ?? categories.find(
    (c) => c.id !== ALL_CATEGORY_ID && doesAppMatchCategory(rawCategoryName, c, categories)
  );
  if (matched?.color) return matched.color;
  const uncategorized = categories.find((c) => c.id === UNCATEGORIZED_ID);
  return uncategorized?.color || UNCATEGORIZED_COLOR;
}

export function resolveCategoryStorageValue(
  rawCategoryName: string,
  categories: CategoryRecord[],
  fallbackLang: CategoryLang = DEFAULT_LANGUAGE
): string {
  const matched = categories.find((c) => c.id !== ALL_CATEGORY_ID && c.name === rawCategoryName) ?? categories.find(
    (c) => c.id !== ALL_CATEGORY_ID && doesAppMatchCategory(rawCategoryName, c, categories)
  );
  if (matched) return matched.name;
  const uncategorized = categories.find((c) => c.id === UNCATEGORIZED_ID);
  return uncategorized ? uncategorized.name : getPresetCategoryName(UNCATEGORIZED_ID, fallbackLang);
}

/**
 * Updates stock (non-user-renamed) categories and their app references to a target language.
 * Useful when onboarding finalizes language selection or when normalizing starter setup.
 */
export function localizeDefaultCategories<T extends { category: string }>(
  categories: CategoryRecord[],
  apps: T[],
  lang: CategoryLang
): { categories: CategoryRecord[]; apps: T[] } {
  const nextCategories = categories.map((cat) => {
    if (isStockCategoryName(cat.id, cat.name, cat.nameCustomized)) {
      const name = getPresetCategoryName(cat.id, lang);
      if (categories.some((other) => other.id !== cat.id && other.id !== ALL_CATEGORY_ID && other.name === name)) return cat;
      return cat.name === name ? cat : { ...cat, name };
    }
    return cat;
  });

  const nextApps = apps.map((app) => {
    const owner = categories.find((cat) => cat.id !== ALL_CATEGORY_ID && cat.name === app.category)
      ?? categories.find((cat) => cat.id !== ALL_CATEGORY_ID && doesAppMatchCategory(app.category, cat, categories));
    if (!owner || !isStockCategoryName(owner.id, owner.name, owner.nameCustomized)) return app;
    // Keep category and references together when a translated name would collide.
    const localizedName = nextCategories.find((cat) => cat.id === owner.id)!.name;
    return app.category === localizedName ? app : { ...app, category: localizedName };
  });

  return { categories: nextCategories, apps: nextApps };
}
