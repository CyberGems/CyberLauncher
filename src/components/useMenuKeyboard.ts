import { useEffect, useRef, type RefObject } from 'react';

const ITEM_SELECTOR = '[role="menuitem"]:not(:disabled):not([aria-disabled="true"])';

/**
 * Focus and arrow-key navigation for popup menus rendered with role="menu".
 * It moves focus to the first item when the menu opens, wraps ArrowUp/Down
 * and Home/End across enabled items, closes on Escape/Tab, and restores focus
 * to the element that opened it unless an item moved focus somewhere else.
 */
export function useMenuKeyboard(
  menuRef: RefObject<HTMLElement | null>,
  active: boolean,
  onClose?: () => void,
  restoreFocusRef?: RefObject<HTMLElement | null>,
  focusOnOpen = true,
): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;
    const menu = menuRef.current;
    if (!menu) return;
    const explicitRestore = restoreFocusRef?.current ?? null;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (focused && !menu.contains(focused)) previousFocusRef.current = focused;
    if (focusOnOpen && !menu.contains(document.activeElement)) {
      menu.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus();
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const items = [...menu.querySelectorAll<HTMLElement>(ITEM_SELECTOR)];
      if (!items.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const current = items.indexOf(document.activeElement as HTMLElement);
        const next = current < 0
          ? (delta > 0 ? 0 : items.length - 1)
          : (current + delta + items.length) % items.length;
        items[next]?.focus();
        return;
      }
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
        return;
      }
      if (event.key === 'Escape' && onCloseRef.current) {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key === 'Tab') onCloseRef.current?.();
    };
    menu.addEventListener('keydown', handleKeyDown);
    return () => {
      menu.removeEventListener('keydown', handleKeyDown);
      const target = explicitRestore ?? previousFocusRef.current;
      previousFocusRef.current = null;
      if (!(target instanceof HTMLElement) || !target.isConnected) return;
      const activeElement = document.activeElement;
      const focusStillInMenu = !activeElement || activeElement === document.body || menu.contains(activeElement);
      if (focusStillInMenu && !menu.contains(target)) target.focus({ preventScroll: true });
    };
  }, [active, menuRef, restoreFocusRef, focusOnOpen]);
}
