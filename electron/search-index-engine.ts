import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileSearchBaseName, normalizeSearchPathKey, normalizeSystemSearchQuery } from '../shared/fileSearch';
import type { IndexerSettings } from '../shared/indexerSettings';
import {
  emptySystemSearchCounts,
  emptySystemSearchResponse,
  matchesSystemSearchFilter,
  normalizeSystemSearchOptions,
  type IndexedSystemFile,
  type SystemSearchOptions,
  type SystemSearchResponse,
} from '../shared/systemSearch';

export const MAX_INDEX_ENTRIES = 200_000;

interface IndexedFileInternal extends IndexedSystemFile {
  base: string;
  nameLower: string;
  baseLower: string;
}

interface RankedEntry {
  item: IndexedFileInternal;
  typeRank: number;
}

function typeRankFor(item: IndexedSystemFile): number {
  if (item.type === 'app') {
    if (item.ext === '.lnk') return 0;
    if (item.ext === '.exe') return 1;
    return 2;
  }
  if (item.type === 'folder') return 3;
  return 4;
}

function isStartMenuPath(target: string): boolean {
  return /start menu/i.test(target);
}

function isUserHomePath(target: string): boolean {
  try {
    return path.resolve(target).toLowerCase() === path.resolve(os.homedir()).toLowerCase();
  } catch {
    return false;
  }
}

function createCollator(locale?: string): Intl.Collator {
  const options: Intl.CollatorOptions = { numeric: true, sensitivity: 'base' };
  if (locale) {
    try {
      return new Intl.Collator(locale, options);
    } catch {
      // Invalid locales fall back to the runtime default below.
    }
  }
  return new Intl.Collator(undefined, options);
}

async function crawlDirectory(
  dirPath: string,
  maxDepth: number,
  currentDepth: number,
  opts: { includeHiddenFolders?: boolean; indexHiddenContent?: boolean } | undefined,
  output: IndexedFileInternal[],
  seenPaths: Set<string>,
  seenDirs: Map<string, number>,
  isCancelled: () => boolean,
) {
  if (currentDepth > maxDepth || isCancelled() || output.length >= MAX_INDEX_ENTRIES) return;
  const dirKey = normalizeSearchPathKey(dirPath);
  const remainingDepth = maxDepth - currentDepth;
  if (seenDirs.has(dirKey) && seenDirs.get(dirKey)! >= remainingDepth) return;
  seenDirs.set(dirKey, Math.max(seenDirs.get(dirKey) ?? -1, remainingDepth));
  try {
    if (!fs.existsSync(dirPath)) return;
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    const pushEntry = (entry: Omit<IndexedFileInternal, 'base' | 'nameLower' | 'baseLower'>): boolean => {
      if (output.length >= MAX_INDEX_ENTRIES) return false;
      const pathKey = normalizeSearchPathKey(entry.path);
      if (seenPaths.has(pathKey)) return true;
      seenPaths.add(pathKey);
      const base = fileSearchBaseName(entry.name);
      output.push({
        ...entry,
        base,
        nameLower: entry.name.toLowerCase(),
        baseLower: base.toLowerCase(),
      });
      return true;
    };

    for (const entry of entries) {
      if (isCancelled() || output.length >= MAX_INDEX_ENTRIES) return;
      const fullPath = path.join(dirPath, entry.name);
      const ext = path.extname(entry.name).toLowerCase();

      if (entry.isDirectory()) {
        const isHidden = entry.name.startsWith('.') || entry.name.startsWith('$');
        if (entry.name === 'node_modules') continue;
        if (isHidden && !opts?.includeHiddenFolders) continue;

        if (!pushEntry({
          name: entry.name,
          path: fullPath,
          ext: '',
          type: 'folder',
        })) return;

        const shouldRecurse = opts?.indexHiddenContent || !isHidden;
        if (shouldRecurse) {
          await crawlDirectory(fullPath, maxDepth, currentDepth + 1, opts, output, seenPaths, seenDirs, isCancelled);
        }
      } else {
        const type = (ext === '.exe' || ext === '.lnk' || ext === '.cmd' || ext === '.bat' || ext === '.ps1') ? 'app' : 'file';
        if (!pushEntry({
          name: entry.name,
          path: fullPath,
          ext,
          type,
        })) return;
      }
    }
  } catch {
    // Ignore permission and transient read errors while indexing.
  }
}

export class SystemSearchIndex {
  private entries: IndexedFileInternal[] = [];

  get size(): number {
    return this.entries.length;
  }

  clear(): void {
    this.entries = [];
  }

  async build(
    settings: Pick<IndexerSettings, 'enabled' | 'paths' | 'maxDepth' | 'includeHiddenFolders' | 'indexHiddenContent'>,
    isCancelled: () => boolean = () => false,
  ): Promise<{ totalFiles: number; cancelled: boolean }> {
    if (!settings.enabled) {
      this.clear();
      return { totalFiles: 0, cancelled: false };
    }
    if (isCancelled()) return { totalFiles: this.entries.length, cancelled: true };

    const collected: IndexedFileInternal[] = [];
    // Overlapping roots (home + Desktop, Start Menu + Programs) must not
    // produce duplicate rows or repeatedly crawl the same folders.
    const seenPaths = new Set<string>();
    const seenDirs = new Map<string, number>();
    const targets = Array.isArray(settings.paths) ? settings.paths : [];
    const maxDepth = settings.maxDepth !== undefined ? settings.maxDepth : 2;
    const crawlOpts = {
      includeHiddenFolders: settings.includeHiddenFolders,
      indexHiddenContent: settings.indexHiddenContent,
    };

    for (const target of targets) {
      if (isCancelled()) return { totalFiles: this.entries.length, cancelled: true };
      if (!fs.existsSync(target)) continue;
      // Home only indexes immediate children (finds ~/.codex without crawling AppData).
      const targetDepth = isStartMenuPath(target)
        ? Math.max(maxDepth, 4)
        : isUserHomePath(target)
          ? 1
          : maxDepth;
      await crawlDirectory(target, targetDepth, 0, crawlOpts, collected, seenPaths, seenDirs, isCancelled);
    }

    if (isCancelled()) return { totalFiles: this.entries.length, cancelled: true };
    this.entries = collected;
    return { totalFiles: collected.length, cancelled: false };
  }

  search(query: unknown, rawOptions?: SystemSearchOptions): SystemSearchResponse {
    const normalizedQuery = normalizeSystemSearchQuery(query);
    const options = normalizeSystemSearchOptions(rawOptions);
    if (!normalizedQuery) return emptySystemSearchResponse();

    const shortQuery = normalizedQuery.length <= 1;
    const counts = emptySystemSearchCounts();
    const matches: RankedEntry[] = [];

    for (const item of this.entries) {
      let score = 99;
      if (item.baseLower === normalizedQuery || item.nameLower === normalizedQuery) score = 0;
      else if (item.baseLower.startsWith(normalizedQuery) || item.nameLower.startsWith(normalizedQuery)) score = 1;
      else if (!shortQuery && (item.baseLower.includes(normalizedQuery) || item.nameLower.includes(normalizedQuery))) score = 2;
      if (score >= 99) continue;

      counts.all++;
      if (item.type === 'app') counts.apps++;
      else if (item.type === 'folder') counts.folders++;
      else counts.files++;
      matches.push({ item, typeRank: typeRankFor(item) });
    }

    const collator = createCollator(options.locale);
    const direction = options.sortOrder === 'desc' ? -1 : 1;
    matches.sort((a, b) => {
      const byBase = collator.compare(a.item.base, b.item.base);
      if (byBase !== 0) return byBase * direction;
      if (a.typeRank !== b.typeRank) return (a.typeRank - b.typeRank) * direction;
      return collator.compare(a.item.path, b.item.path) * direction;
    });

    const filtered = options.typeFilter === 'all'
      ? matches
      : matches.filter((entry) => matchesSystemSearchFilter(entry.item.type, options.typeFilter));
    const total = filtered.length;
    const offset = Math.min(options.offset, total);
    const page = filtered
      .slice(offset, offset + options.limit)
      .map(({ item }): IndexedSystemFile => ({
        name: item.name,
        path: item.path,
        ext: item.ext,
        type: item.type,
      }));

    return {
      results: page.slice(),
      counts,
      total,
      offset,
      hasMore: offset + page.length < total,
    };
  }
}
