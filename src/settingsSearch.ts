export interface SettingsSearchTab { id: string; label: string }
export interface SettingsSearchHit { tab: string; element: HTMLElement; range?: Range }

export function normalizeSettingsSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ß', 'ss');
}

export function settingsSearchWords(query: string): string[] {
  return [...new Set(normalizeSettingsSearch(query).trim().split(/\s+/).filter(Boolean))];
}

/** Return original UTF-16 offsets, including accents, surrogate pairs and expanded ß. */
export function settingsTextMatches(text: string, query: string): Array<{ start: number; end: number }> {
  let normalized = '', offset = 0;
  const starts: number[] = [], ends: number[] = [];
  for (const character of text) {
    const folded = normalizeSettingsSearch(character);
    if (!folded && /\p{M}/u.test(character) && ends.length) ends[ends.length - 1] = offset + character.length;
    for (let i = 0; i < folded.length; i++) {
      starts.push(offset); ends.push(offset + character.length);
    }
    normalized += folded;
    offset += character.length;
  }
  const found = new Map<string, { start: number; end: number }>();
  for (const word of settingsSearchWords(query)) {
    for (let index = normalized.indexOf(word); index !== -1; index = normalized.indexOf(word, index + word.length)) {
      const match = { start: starts[index], end: ends[index + word.length - 1] };
      found.set(`${match.start}:${match.end}`, match);
    }
  }
  return [...found.values()].sort((a, b) => a.start - b.start || a.end - b.end);
}

function searchable(element: Element, card: Element): boolean {
  for (let current: Element | null = element; current; current = current.parentElement) {
    if (current.matches('script, style, [aria-hidden="true"], [hidden], .hidden')) return false;
    if (current === card) break;
  }
  return true;
}

export function clearSettingsSearch(root: HTMLElement): void {
  root.querySelectorAll('[data-settings-search-hidden]').forEach(card => card.removeAttribute('data-settings-search-hidden'));
}

function settingBlocks(section: HTMLElement): HTMLElement[] {
  let container = section;
  while (container.children.length === 1) {
    const child = container.firstElementChild as HTMLElement;
    const layoutOnly = [...child.classList].some(name => name.startsWith('space-y-'));
    if (!layoutOnly || !child.children.length || [...child.children].some(node => /^H[1-6]$/.test(node.tagName))) break;
    container = child;
  }
  return Array.from(container.children) as HTMLElement[];
}

/** Read the actual translated cards, including inactive tabs mounted during a query. */
export function searchSettingsCards(root: HTMLElement, tabs: readonly SettingsSearchTab[], query: string) {
  const words = settingsSearchWords(query);
  const counts: Record<string, number> = Object.fromEntries(tabs.map(tab => [tab.id, 0]));
  const hits: SettingsSearchHit[] = [];
  for (const section of root.querySelectorAll<HTMLElement>('[data-settings-search-tab]')) {
    const tab = section.dataset.settingsSearchTab!;
    const label = tabs.find(item => item.id === tab)?.label ?? '';
    if (section.closest('[data-settings-search-skip]')) continue;
    for (const card of settingBlocks(section)) {
      if (card.closest('[data-settings-search-skip]')) {
        card.removeAttribute('data-settings-search-hidden');
        continue;
      }
      if (!searchable(card, card)) { card.removeAttribute('data-settings-search-hidden'); continue; }
      const nodes: Text[] = [];
      const walker = root.ownerDocument.createTreeWalker(card, 4);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement && searchable(node.parentElement, card) && node.textContent?.trim()) nodes.push(node as Text);
      }
      const attributes = [card, ...card.querySelectorAll('[aria-label], [placeholder]')]
        .filter(element => searchable(element, card))
        .flatMap(element => [element.getAttribute('aria-label') ?? '', element.getAttribute('placeholder') ?? '']);
      const text = normalizeSettingsSearch([label, nodes.map(node => node.textContent).join(''), ...attributes].join(' '));
      const matches = words.length > 0 && words.every(word => text.includes(word));
      card.toggleAttribute('data-settings-search-hidden', words.length > 0 && !matches);
      if (!matches) continue;
      counts[tab] = (counts[tab] ?? 0) + 1;
      let hasRange = false;
      for (const node of nodes) {
        for (const { start, end } of settingsTextMatches(node.data, query)) {
          const range = root.ownerDocument.createRange();
          range.setStart(node, start); range.setEnd(node, end);
          hits.push({ tab, element: node.parentElement!, range });
          hasRange = true;
        }
      }
      // Accessible names or a tab label may match without a visible text range.
      if (!hasRange) hits.push({ tab, element: card });
    }
  }
  return { counts, hits };
}

export function nextSettingsSearchMatch(current: number, count: number, direction: 1 | -1): number {
  return count ? (current + direction + count) % count : 0;
}
