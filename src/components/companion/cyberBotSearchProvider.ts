import type { CyberBotSearchProvider } from '../../../shared/cyberBotSearch';

export const integratedCyberBotSearch: CyberBotSearchProvider = {
  search: (query, locale) => window.electronAPI!.searchCyberBotFiles(query, locale),
  open: path => window.electronAPI!.openCyberBotResult(path),
  showAll: query => window.electronAPI!.showAllCyberBotResults(query),
};
