import { useEffect, useMemo, useState } from 'react';
import { normalizeSystemSearchQuery } from '../../../shared/fileSearch';
import type { CyberBotSearchProvider, CyberBotSearchResponse } from '../../../shared/cyberBotSearch';

/** The same request lifecycle drives the embedded prompt and the desktop bubble. */
export function useCyberBotSearch(query: string, locale: string | undefined, active: boolean, provider?: CyberBotSearchProvider) {
  const normalized = normalizeSystemSearchQuery(query);
  const key = active && provider && normalized ? `${normalized}|${locale ?? ''}` : '';
  const [retry, setRetry] = useState(0);
  const request = useMemo(() => ({ key, provider, retry }), [key, provider, retry]);
  const [snapshot, setSnapshot] = useState<{ request: object; response?: CyberBotSearchResponse; failed?: boolean }>();

  useEffect(() => {
    if (!key || !provider) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    const search = async () => {
      try {
        const response = await provider.search(normalized, locale);
        if (!current) return;
        setSnapshot({ request, response });
        if (response.indexState !== 'ready') timer = setTimeout(() => void search(), 1500);
      } catch (error) {
        console.error('[CYBERBOT] System search failed:', error);
        if (current) setSnapshot({ request, failed: true });
      }
    };
    timer = setTimeout(() => void search(), normalized.length <= 1 ? 280 : 120);
    return () => {
      current = false;
      clearTimeout(timer);
      void provider.search('').catch(error => console.error('[CYBERBOT] Could not cancel search:', error));
    };
  }, [key, normalized, locale, provider, request]);

  const current = key && snapshot?.request === request ? snapshot : undefined;
  return {
    response: current?.response,
    pending: !!key && !current,
    failed: !!current?.failed,
    retry: () => setRetry(value => value + 1),
  };
}
