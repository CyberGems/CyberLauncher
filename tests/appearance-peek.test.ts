import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window } from 'happy-dom';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
  APPEARANCE_PEEK_IDLE_MS,
  APPEARANCE_PEEK_RELEASE_MS,
  createAppearancePeek,
  sliderPeekHandlers,
} from '../src/lib/appearancePeek';

test('appearance peek keeps the backdrop clear through a slider drag past the idle window', (t) => {
  const win = new Window({ url: 'http://localhost' });
  const globals = ['window', 'document', 'HTMLElement', 'Node', 'Event'];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const key of globals) {
    Object.defineProperty(globalThis, key, {
      value: (win as unknown as Record<string, unknown>)[key],
      writable: true,
      configurable: true,
    });
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const states: boolean[] = [];
  const peek = createAppearancePeek(state => states.push(state));
  const doc = win.document as unknown as Document;
  const overlay = doc.createElement('div');
  overlay.className = 'settings-overlay';
  const slider = doc.createElement('input');
  slider.type = 'range';
  overlay.append(slider);
  doc.body.append(overlay);
  const handlers = sliderPeekHandlers(peek.trigger, peek.stop);

  try {
    handlers.onPointerDown({
      currentTarget: slider,
      pointerType: 'mouse',
      button: 0,
      pointerId: 1,
    } as unknown as PointerEvent<HTMLInputElement>);
    assert.deepEqual(states, [true]);
    peek.trigger();
    t.mock.timers.tick(APPEARANCE_PEEK_IDLE_MS + 5000);
    assert.deepEqual(states, [true], 'a pointer hold must outlast the idle window');

    win.dispatchEvent(new win.Event('pointerup'));
    t.mock.timers.tick(APPEARANCE_PEEK_RELEASE_MS - 1);
    assert.deepEqual(states, [true]);
    t.mock.timers.tick(1);
    assert.deepEqual(states, [true, false]);

    handlers.onKeyDown({
      key: 'ArrowRight',
      currentTarget: slider,
    } as unknown as KeyboardEvent<HTMLInputElement>);
    assert.deepEqual(states, [true, false, true]);
    t.mock.timers.tick(APPEARANCE_PEEK_IDLE_MS);
    assert.deepEqual(states, [true, false, true, false]);

    handlers.onPointerDown({
      currentTarget: slider,
      pointerType: 'mouse',
      button: 0,
      pointerId: 2,
    } as unknown as PointerEvent<HTMLInputElement>);
    win.dispatchEvent(new win.Event('pointercancel'));
    assert.deepEqual(states, [true, false, true, false, true, false]);
  } finally {
    peek.dispose();
    t.mock.timers.reset();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
});
