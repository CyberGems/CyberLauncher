import { normalizeSearchPathKey, normalizeSystemSearchQuery } from '../shared/fileSearch';
import { emptySystemSearchResponse, type SystemSearchOptions, type SystemSearchResponse, type SystemSearchResultItem } from '../shared/systemSearch';
import type { CyberBotIndexState, CyberBotSearchResponse } from '../shared/cyberBotSearch';
import type { LaunchResult } from '../src/launchFlow';

interface CyberBotSearchDependencies {
  search: (query: string, options: SystemSearchOptions, isCurrent: () => boolean) => Promise<SystemSearchResponse>;
  indexState: () => CyberBotIndexState;
  open: (item: SystemSearchResultItem) => Promise<LaunchResult>;
}

/** One instance per consumer: cancellation and launch grants never cross surfaces. */
export class CyberBotSearchSession {
  private generation = 0;
  private query = '';
  private results = new Map<string, SystemSearchResultItem>();
  private opening = false;

  constructor(private readonly dependencies: CyberBotSearchDependencies) {}

  cancel(): void {
    this.generation++;
    this.query = '';
    this.results.clear();
  }

  async search(query: unknown, locale?: string): Promise<CyberBotSearchResponse> {
    const normalized = normalizeSystemSearchQuery(query);
    const generation = ++this.generation;
    if (normalized !== this.query) this.results.clear();
    this.query = normalized;
    const indexState = this.dependencies.indexState();
    if (!normalized || indexState === 'disabled' || indexState === 'offline') {
      this.results.clear();
      return { ...emptySystemSearchResponse(), indexState };
    }
    const isCurrent = () => generation === this.generation;
    // Fetch a little more than the preview so saved shortcuts can be deduplicated.
    const response = await this.dependencies.search(normalized, { limit: 30, locale }, isCurrent);
    if (!isCurrent()) return { ...emptySystemSearchResponse(), indexState: this.dependencies.indexState() };
    this.results = new Map(response.results.map(item => [normalizeSearchPathKey(item.path), item]));
    return { ...response, indexState: this.dependencies.indexState() };
  }

  async open(rawPath: unknown): Promise<LaunchResult> {
    const item = typeof rawPath === 'string' ? this.results.get(normalizeSearchPathKey(rawPath)) : undefined;
    if (!item || this.opening || this.dependencies.indexState() === 'disabled') return { success: false, code: 'not-found' };
    this.opening = true;
    try {
      return await this.dependencies.open(item);
    } finally {
      this.opening = false;
    }
  }
}
