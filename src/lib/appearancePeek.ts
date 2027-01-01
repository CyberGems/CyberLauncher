import type { KeyboardEvent, PointerEvent } from 'react';

const RANGE_PEEK_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

/** How long a click or keyboard change leaves the backdrop clear. */
export const APPEARANCE_PEEK_IDLE_MS = 1200;
/** Brief linger after pointer release so the final frame stays visible. */
export const APPEARANCE_PEEK_RELEASE_MS = 120;

export interface AppearancePeekOptions {
  holdPointer?: boolean;
}

export interface AppearancePeekController {
  trigger: (options?: AppearancePeekOptions) => void;
  stop: () => void;
  dispose: () => void;
}

/**
 * Controls the backdrop peek shown while an appearance setting is adjusted.
 * Pointer drags stay revealed until release, even past the keyboard/click idle
 * window. A new idle trigger during a pointer hold cannot end the hold early.
 */
export function createAppearancePeek(onChange: (peeking: boolean) => void): AppearancePeekController {
  let active = false;
  let holding = false;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let detachHold: (() => void) | null = null;

  const clearTimer = (): void => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  const detach = (): void => {
    if (detachHold) {
      detachHold();
      detachHold = null;
    }
  };

  const stop = (): void => {
    clearTimer();
    detach();
    holding = false;
    if (!active) return;
    active = false;
    onChange(false);
  };

  const trigger = (options: AppearancePeekOptions = {}): void => {
    if (holding) return;

    clearTimer();
    if (!active) {
      active = true;
      onChange(true);
    }

    if (options.holdPointer) {
      holding = true;
      const release = (): void => {
        detach();
        holding = false;
        clearTimer();
        idleTimer = setTimeout(() => {
          idleTimer = null;
          if (!active) return;
          active = false;
          onChange(false);
        }, APPEARANCE_PEEK_RELEASE_MS);
      };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', stop);
      window.addEventListener('blur', stop);
      detachHold = () => {
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', stop);
        window.removeEventListener('blur', stop);
      };
      return;
    }

    idleTimer = setTimeout(() => {
      idleTimer = null;
      if (!active) return;
      active = false;
      onChange(false);
    }, APPEARANCE_PEEK_IDLE_MS);
  };

  return {
    trigger,
    stop,
    dispose: stop,
  };
}

export function sliderPeekHandlers(
  trigger: (options?: AppearancePeekOptions) => void,
  stop: () => void,
) {
  return {
    onPointerDown: (e: PointerEvent<HTMLInputElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic events and older embedded engines may not support capture.
      }
      trigger({ holdPointer: true });
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (RANGE_PEEK_KEYS.has(e.key)) trigger();
    },
    onBlur: () => stop(),
  };
}
