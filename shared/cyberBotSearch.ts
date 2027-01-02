import type { SystemSearchResponse } from './systemSearch';

export type CyberBotIndexState = 'ready' | 'indexing' | 'offline' | 'disabled';

export interface CyberBotSearchResponse extends SystemSearchResponse {
  indexState: CyberBotIndexState;
}

export interface CyberBotSearchProvider {
  search: (query: string, locale?: string) => Promise<CyberBotSearchResponse>;
  open: (path: string) => Promise<{ success: boolean }>;
  showAll: (query: string) => Promise<void>;
}

export const CYBERBOT_SEARCH_PREVIEW_SIZE = 6;
