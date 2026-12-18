import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), ' +
  'textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Shared dialog focus management (pattern ported from StoreImporterModal):
 * focuses the panel when it opens, traps Tab inside it while active, and
 * restores the previously focused element on close. Panels should carry
 * tabIndex={-1} so they can receive the initial focus; when one does not,
 * the attribute is set here so focus() still lands on the panel.
 *
 * Capture and restore deliberately run in different phases:
 * - Capture runs in a layout effect, before any passive effect, including
 *   child autofocus effects (for example the settings search field
 *   focusing itself on mount). It therefore still sees the element that
 *   opened the dialog; capturing in a passive effect could already see an
 *   element inside the dialog, which is gone by close time and would
 *   leave focus on <body> instead of restoring it.
 * - Restore runs in a passive cleanup, after exit-animation handling.
 *   Panels mounted through AnimatePresence briefly refocus the exiting
 *   panel while the exit starts; restoring in a layout cleanup would run
 *   first and lose that race, then the unmount would drop focus to <body>.
 */
export function useDialogFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onEscape?: () => void,
  restoreTargetRef?: RefObject<HTMLElement | null>,
): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!active) return;
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');

    if (!dialog.contains(document.activeElement)) {
      const activeElement = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      // Menus and palettes unmount their focused item while the dialog mounts,
      // so callers can name a persistent opener (for example the More menu
      // button) to keep focus restoration working.
      const explicitTarget = restoreTargetRef?.current;
      previousFocusRef.current = explicitTarget instanceof HTMLElement
        && explicitTarget.isConnected
        && !dialog.contains(explicitTarget)
        ? explicitTarget
        : activeElement;
      dialog.focus();
    }
  }, [active, ref, restoreTargetRef]);

  useEffect(() => {
    if (!active) return;
    return () => {
      const previousFocus = previousFocusRef.current;
      previousFocusRef.current = null;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [active, ref]);

  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const dialog = ref.current;
      if (!dialog || event.defaultPrevented) return;
      if (event.key === 'Escape' && onEscape) {
        event.preventDefault();
        onEscape();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]
        .filter((control) =>
          !control.closest('[inert]')
          && (control.tagName === 'SUMMARY' || !control.closest('details:not([open])'))
          && control.getClientRects().length > 0);
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || !last) return;
      const activeElement = document.activeElement;
      const focusOutsideControls = !controls.some((control) => control === activeElement);
      if (focusOutsideControls || (event.shiftKey ? activeElement === first : activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [active, ref, onEscape]);
}
