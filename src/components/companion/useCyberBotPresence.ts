import { useEffect, useRef, useState } from 'react';
import { createCyberBotIdleCycle, type CyberBotIdleState, type CyberBotVanishStyle } from './cyberBotBehavior';

export function useCyberBotPresence(
  enabled: boolean,
  busy: boolean,
  messageId?: string,
  systemAttention = false,
  reading = false,
  options?: { allowVanish?: boolean; onIdle?: () => void },
) {
  const [idleState, setIdleState] = useState<CyberBotIdleState>('awake');
  const [vanishStyle, setVanishStyle] = useState<CyberBotVanishStyle>('phase');
  const [documentVisible, setDocumentVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const cycleRef = useRef<ReturnType<typeof createCyberBotIdleCycle> | null>(null);
  const allowVanish = options?.allowVanish ?? false;
  const onIdle = useRef(options?.onIdle);
  onIdle.current = options?.onIdle;

  useEffect(() => {
    setIdleState('awake');
    if (!enabled) return;

    let idleAttempted = false;
    const cycle = createCyberBotIdleCycle((state, style) => {
      setIdleState(state);
      setVanishStyle(style);
    }, Math.random, {
      allowVanish,
      onRestComplete() {
        // Automatic sleep cycles must not keep chatting on an unattended desktop.
        if (idleAttempted) return;
        idleAttempted = true;
        onIdle.current?.();
      },
    });
    cycleRef.current = cycle;
    const wake = () => {
      idleAttempted = false;
      cycle.wake();
    };
    const unsubscribe = window.electronAPI?.onLauncherShown?.(() => {
      setDocumentVisible(!document.hidden);
      wake();
    });
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'focus'] as const;
    const onVisibility = () => {
      setDocumentVisible(!document.hidden);
      if (!document.hidden) wake();
    };
    for (const event of events) window.addEventListener(event, wake, { passive: true, capture: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cycleRef.current = null;
      cycle.dispose();
      unsubscribe?.();
      for (const event of events) window.removeEventListener(event, wake, true);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, allowVanish]);

  useEffect(() => {
    const current = cycleRef.current;
    if (!current) return;
    current.setReading(reading);
    if (messageId || systemAttention) current.wake();
    if (busy || !documentVisible) current.pause();
    else current.resume();
  }, [busy, documentVisible, messageId, systemAttention, enabled, reading]);

  return { sleeping: idleState === 'sleeping', vanished: idleState === 'hidden', vanishStyle };
}
