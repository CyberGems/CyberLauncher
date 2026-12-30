export const MAX_SYSTEM_SEARCH_QUERY_LENGTH = 200;

/** Normalize file-search queries the same way in the renderer and main process. */
export function normalizeSystemSearchQuery(query: unknown): string {
  return typeof query === 'string'
    ? query.trim().slice(0, MAX_SYSTEM_SEARCH_QUERY_LENGTH).toLowerCase()
    : '';
}

/** Base name for matching/sorting; dotfiles such as ".codex" stay intact. */
export function fileSearchBaseName(name: string): string {
  if (name.startsWith('.') && name.indexOf('.', 1) === -1) return name;
  return name.replace(/\.[^.]+$/, '') || name;
}

/** Shortcut name derived from a search result without mangling dotfiles or folders. */
export function searchResultAppName(name: string, type: 'app' | 'file' | 'folder'): string {
  return type === 'folder' ? name : fileSearchBaseName(name);
}

/** Case-insensitive path key for shortcut duplicate checks and index deduplication. */
export function normalizeSearchPathKey(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
    : '';
}
