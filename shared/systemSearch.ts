export type SystemSearchTypeFilter = 'all' | 'apps' | 'folders' | 'files';
export type SystemSearchSortOrder = 'asc' | 'desc';
export type SystemSearchFileType = 'app' | 'file' | 'folder';

export interface IndexedSystemFile {
  name: string;
  path: string;
  ext: string;
  type: SystemSearchFileType;
}

export interface SystemSearchResultItem extends IndexedSystemFile {
  icon?: string;
}

export interface SystemSearchCounts {
  all: number;
  apps: number;
  folders: number;
  files: number;
}

export interface SystemSearchOptions {
  typeFilter?: SystemSearchTypeFilter;
  sortOrder?: SystemSearchSortOrder;
  offset?: number;
  limit?: number;
  locale?: string;
}

export interface NormalizedSystemSearchOptions {
  typeFilter: SystemSearchTypeFilter;
  sortOrder: SystemSearchSortOrder;
  offset: number;
  limit: number;
  locale?: string;
}

export interface SystemSearchResponse {
  results: SystemSearchResultItem[];
  counts: SystemSearchCounts;
  total: number;
  offset: number;
  hasMore: boolean;
}

export const SYSTEM_SEARCH_PAGE_SIZE = 60;
export const MAX_SYSTEM_SEARCH_PAGE_SIZE = 200;
const SYSTEM_SEARCH_TYPE_FILTERS: readonly SystemSearchTypeFilter[] = ['all', 'apps', 'folders', 'files'];

export function emptySystemSearchCounts(): SystemSearchCounts {
  return { all: 0, apps: 0, folders: 0, files: 0 };
}

export function emptySystemSearchResponse(): SystemSearchResponse {
  return {
    results: [],
    counts: emptySystemSearchCounts(),
    total: 0,
    offset: 0,
    hasMore: false,
  };
}

export function normalizeSystemSearchTypeFilter(value: unknown): SystemSearchTypeFilter {
  return typeof value === 'string' && (SYSTEM_SEARCH_TYPE_FILTERS as readonly string[]).includes(value)
    ? value as SystemSearchTypeFilter
    : 'all';
}

export function normalizeSystemSearchSortOrder(value: unknown): SystemSearchSortOrder {
  return value === 'desc' ? 'desc' : 'asc';
}

function normalizeSearchLocale(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 35) return undefined;
  try {
    Intl.getCanonicalLocales(trimmed);
    return trimmed;
  } catch {
    return undefined;
  }
}

export function normalizeSystemSearchOptions(value: unknown): NormalizedSystemSearchOptions {
  const raw = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const rawOffset = typeof raw.offset === 'number' && Number.isFinite(raw.offset) ? Math.floor(raw.offset) : 0;
  const rawLimit = typeof raw.limit === 'number' && Number.isFinite(raw.limit) ? Math.floor(raw.limit) : SYSTEM_SEARCH_PAGE_SIZE;
  return {
    typeFilter: normalizeSystemSearchTypeFilter(raw.typeFilter),
    sortOrder: normalizeSystemSearchSortOrder(raw.sortOrder),
    offset: Math.max(0, rawOffset),
    limit: Math.max(1, Math.min(MAX_SYSTEM_SEARCH_PAGE_SIZE, rawLimit)),
    locale: normalizeSearchLocale(raw.locale),
  };
}

export function matchesSystemSearchFilter(type: SystemSearchFileType, filter: SystemSearchTypeFilter): boolean {
  if (filter === 'apps') return type === 'app';
  if (filter === 'folders') return type === 'folder';
  if (filter === 'files') return type === 'file';
  return true;
}
