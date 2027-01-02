import { languageInfo } from '../shared/i18n/languages';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  DESKTOP_CYBERBOT_LAYOUT,
  type DesktopCyberBotBubblePlacement,
  type DesktopCyberBotContext,
  type DesktopCyberBotDragPhase,
  type DesktopCyberBotSurface,
} from '../shared/desktopCyberBot';
import type { LaunchResult } from './launchFlow';
import type { CyberBotSearchProvider, CyberBotSearchResponse } from '../shared/cyberBotSearch';
import { translations, type TranslationKey } from './locales';
import { CyberBotPrompt, type PromptLauncherApp } from './components/companion/CyberBotPrompt';
import { DesktopCyberBotAvatar } from './components/companion/desktop/DesktopCyberBotAvatar';
import { createCyberBotIdleCycle, createCyberBotIdleExpressionPicker, getCyberBotIdleExpressionDuration } from './components/companion/cyberBotBehavior';
import { approvedCyberBotFace } from './components/companion/approved/approvedCyberBotBehavior';
import type { CyberBotEmotion } from './components/companion/companionTypes';
import { TextFieldContextMenu } from './components/TextFieldContextMenu';
import './index.css';
import './cyberbot-desktop.css';

declare global {
  interface Window {
    desktopCyberBot?: {
      getContext: () => Promise<DesktopCyberBotSurface | null>;
      resize: (height: number) => void;
      onBubblePlacement: (callback: (placement: DesktopCyberBotBubblePlacement) => void) => () => void;
      onExpanded: (callback: (expanded: boolean) => void) => () => void;
      onPresent: (callback: (present: boolean) => void) => () => void;
      onLanguage: (callback: (language: DesktopCyberBotContext['language']) => void) => () => void;
      onSurfaceTheme: (callback: (surfaceTheme: DesktopCyberBotContext['surfaceTheme']) => void) => () => void;
      onCatalog: (callback: (catalog: DesktopCyberBotContext) => void) => () => void;
      onResetSearch: (callback: () => void) => () => void;
      onActivity: (callback: () => void) => () => void;
      activity: () => void;
      avatarReady: () => void;
      toggleBubble: () => void;
      contextMenu: () => void;
      drag: (phase: DesktopCyberBotDragPhase, offset?: { x: number; y: number }) => void;
      close: () => void;
      collapseAfterLaunch: () => void;
      launch: (id: number) => Promise<LaunchResult>;
      search: (query: string, locale?: string) => Promise<CyberBotSearchResponse>;
      openResult: (path: string) => Promise<LaunchResult>;
      showAllResults: (query: string) => Promise<void>;
    };
  }
}

const api = window.desktopCyberBot!;
const desktopSearch: CyberBotSearchProvider = {
  search: (query, locale) => api.search(query, locale),
  open: path => api.openResult(path),
  showAll: query => api.showAllResults(query),
};

function useDesktopTranslation(language: DesktopCyberBotContext['language']) {
  return useCallback((key: TranslationKey, params?: Record<string, string>) => {
    let label: string = translations[language][key];
    for (const [name, value] of Object.entries(params ?? {})) {
      label = label.replace('{' + name + '}', () => value);
    }
    return label;
  }, [language]);
}

function useCloseOnEscape() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        api.close();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

function DesktopAvatarWindow({ context }: { context: Extract<DesktopCyberBotSurface, { kind: 'avatar' }> }) {
  const [expanded, setExpanded] = useState(context.expanded);
  const [present, setPresent] = useState(false);
  const [language, setLanguage] = useState(context.language);
  const [surfaceTheme, setSurfaceTheme] = useState(context.surfaceTheme);
  const [sleeping, setSleeping] = useState(false);
  const [held, setHeld] = useState(false);
  const [expression, setExpression] = useState<CyberBotEmotion>('curious');
  const [expressionPicker] = useState(() => createCyberBotIdleExpressionPicker(Math.random, Date.now, { allowTerminal: false }));
  const idle = useRef<ReturnType<typeof createCyberBotIdleCycle> | null>(null);
  const gestureRef = useRef<{ pointerId: number; x: number; y: number; grip: { x: number; y: number }; dragged: boolean } | null>(null);
  const suppressPointerClick = useRef(false);
  const t = useDesktopTranslation(language);
  const { avatarPadding, avatarSize, avatarHeight } = DESKTOP_CYBERBOT_LAYOUT;
  useCloseOnEscape();

  const wake = () => idle.current?.wake();

  useLayoutEffect(() => {
    const unsubscribe = api.onExpanded(setExpanded);
    const cycle = createCyberBotIdleCycle(state => setSleeping(state === 'sleeping'), Math.random, { restMultiplier: 3 });
    idle.current = cycle;
    cycle.pause();
    const unsubscribeActivity = api.onActivity(() => cycle.wake());
    const unsubscribePresent = api.onPresent(visible => {
      setPresent(visible);
      if (visible) {
        cycle.resume();
        cycle.wake();
      } else {
        cycle.pause();
        gestureRef.current = null;
        setHeld(false);
      }
    });
    const unsubscribeLanguage = api.onLanguage(setLanguage);
    const unsubscribeSurfaceTheme = api.onSurfaceTheme(setSurfaceTheme);
    const frame = requestAnimationFrame(() => api.avatarReady());
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      unsubscribeActivity();
      unsubscribePresent();
      unsubscribeLanguage();
      unsubscribeSurfaceTheme();
      cycle.dispose();
      idle.current = null;
    };
  }, []);

  useEffect(() => {
    if (!present || sleeping || held) return;
    const timer = window.setTimeout(() => setExpression(expressionPicker.next(expression, false)), getCyberBotIdleExpressionDuration(expression));
    return () => window.clearTimeout(timer);
  }, [present, sleeping, held, expression, expressionPicker]);

  useLayoutEffect(() => {
    document.documentElement.lang = languageInfo(language).htmlLang;
    document.documentElement.dataset.surface = surfaceTheme;
  }, [language, surfaceTheme]);

  const startGesture = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    setHeld(true);
    idle.current?.pause();
    const bounds = event.currentTarget.getBoundingClientRect();
    gestureRef.current = {
      pointerId: event.pointerId,
      x: event.screenX, y: event.screenY,
      grip: { x: event.clientX - bounds.left, y: event.clientY - bounds.top },
      dragged: false,
    };
    suppressPointerClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveGesture = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (!gesture.dragged) {
      if (Math.hypot(event.screenX - gesture.x, event.screenY - gesture.y) < 5) return;
      gesture.dragged = true;
      suppressPointerClick.current = true;
      api.drag('start', gesture.grip);
    }
    api.drag('move');
  };

  const finishGesture = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    setHeld(false);
    idle.current?.resume();
    if (gesture.dragged) api.drag(cancelled ? 'cancel' : 'end');
  };

  return (
    <button
      type="button"
      data-cyberbot-control
      aria-label={t(expanded ? 'cyberbot_desktop_collapse' : 'cyberbot_desktop_expand')}
      aria-expanded={expanded}
      className="desktop-cyberbot-avatar absolute rounded-2xl focus-visible:outline-2 focus-visible:outline-cyan-400"
      style={{ left: avatarPadding, top: avatarPadding, width: avatarSize, height: avatarHeight }}
      onPointerDown={startGesture}
      onPointerEnter={wake}
      onFocus={wake}
      onPointerMove={moveGesture}
      onPointerUp={event => finishGesture(event)}
      onPointerCancel={event => finishGesture(event, true)}
      onLostPointerCapture={event => finishGesture(event, true)}
      onContextMenu={event => { event.preventDefault(); api.contextMenu(); }}
      onClick={event => {
        if (event.detail > 0 && suppressPointerClick.current) return;
        wake();
        api.toggleBubble();
      }}
    >
      <span className="pointer-events-none block" aria-hidden="true">
        <DesktopCyberBotAvatar face={approvedCyberBotFace(sleeping ? 'sleeping' : expression)} levitationRange={5.5} />
      </span>
    </button>
  );
}

function DesktopBubbleWindow({ context }: { context: Extract<DesktopCyberBotSurface, { kind: 'bubble' }> }) {
  const [catalog, setCatalog] = useState(context.catalog);
  const [bubble, setBubble] = useState(context.placement);
  const [expanded, setExpanded] = useState(false);
  const [searchSession, setSearchSession] = useState(0);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const launchRef = useRef<AbortController | null>(null);
  const [feedback, setFeedback] = useState('');
  const [launching, setLaunching] = useState(false);
  const t = useDesktopTranslation(catalog.language);
  useCloseOnEscape();

  useLayoutEffect(() => {
    document.documentElement.lang = languageInfo(catalog.language).htmlLang;
    document.documentElement.dataset.surface = catalog.surfaceTheme;
    document.body.dataset.tooltipsEnabled = String(catalog.enableTooltips);
  }, [catalog.language, catalog.surfaceTheme, catalog.enableTooltips]);

  useLayoutEffect(() => {
    document.body.dataset.cyberbotBubble = expanded ? 'open' : 'folded';
    document.body.inert = !expanded;
    if (expanded) {
      bubbleRef.current?.querySelector('input')?.focus({ preventScroll: true });
      api.activity();
    } else {
      bubbleRef.current?.removeAttribute('data-pointer-moved');
      window.dispatchEvent(new Event('cyber-hide-tooltips'));
    }
  }, [expanded, searchSession]);

  useLayoutEffect(() => {
    const element = bubbleRef.current;
    if (!element) return;
    const unsubscribePlacement = api.onBubblePlacement(setBubble);
    const unsubscribeExpanded = api.onExpanded(setExpanded);
    const unsubscribeCatalog = api.onCatalog(setCatalog);
    const unsubscribeReset = api.onResetSearch(() => {
      launchRef.current?.abort();
      launchRef.current = null;
      setLaunching(false);
      setFeedback('');
      setSearchSession(session => session + 1);
    });
    let previousHeight = 0;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const height = Math.ceil(element.getBoundingClientRect().height);
        if (height === previousHeight) return;
        const report = () => {
          previousHeight = height;
          api.resize(height);
        };
        // On open, allow the hidden window to paint the new prompt before revealing it.
        if (previousHeight === 0) frame = requestAnimationFrame(report);
        else report();
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => {
      observer.disconnect();
      unsubscribePlacement();
      unsubscribeExpanded();
      unsubscribeCatalog();
      unsubscribeReset();
      cancelAnimationFrame(frame);
    };
  }, []);

  const launch = async (shortcut: PromptLauncherApp) => {
    if (launchRef.current) return;
    const request = new AbortController();
    launchRef.current = request;
    setLaunching(true);
    setFeedback(t('launch_starting'));
    try {
      const result = await api.launch(shortcut.id);
      if (request.signal.aborted) return;
      if (result.success) {
        api.collapseAfterLaunch();
        return;
      }
      const error = t('launch_failed_message', { name: shortcut.name });
      const detail = result.code === 'not-found' ? t('launch_missing_path_detail')
        : result.code === 'uwp-not-found' ? t('launch_missing_uwp_detail')
        : '';
      setFeedback(detail ? error + ' ' + detail : error);
    } catch (error) {
      console.error('[CYBERBOT] Could not launch shortcut:', error);
      if (!request.signal.aborted) setFeedback(t('launch_failed_message', { name: shortcut.name }));
    } finally {
      if (launchRef.current === request) {
        launchRef.current = null;
        setLaunching(false);
      }
    }
  };

  return (
    <div ref={bubbleRef} className="absolute group/desktop-bubble" data-bubble-side={bubble.side} style={{ left: bubble.left, top: bubble.top, width: bubble.width }}
      onPointerEnter={api.activity} onPointerDown={api.activity} onKeyDown={api.activity} onWheel={api.activity}
      onPointerMove={event => event.currentTarget.toggleAttribute('data-pointer-moved', true)}>
      <CyberBotPrompt
        key={searchSession}
        isOpen
        onClose={api.close}
        onFold={api.toggleBubble}
        onResultOpened={api.collapseAfterLaunch}
        t={t}
        apps={catalog.apps}
        searchProvider={desktopSearch}
        searchLocale={languageInfo(catalog.language).intlLocale}
        favoriteIds={catalog.favoriteIds}
        recentHistory={catalog.recentHistory}
        onLaunchApp={shortcut => { void launch(shortcut); }}
        desktop={{ maxHeight: bubble.maxHeight, tailLeft: bubble.tailLeft, side: bubble.side, launching, feedback }}
      />
      <TextFieldContextMenu t={t} />
    </div>
  );
}

if (api) {
  void api.getContext().then(context => {
    if (!context) return;
    document.documentElement.lang = languageInfo(context.kind === 'avatar' ? context.language : context.catalog.language).htmlLang;
    document.documentElement.dataset.surface = context.kind === 'avatar' ? context.surfaceTheme : context.catalog.surfaceTheme;
    if (context.kind === 'bubble') {
      document.body.setAttribute('data-tooltips-enabled', String(context.catalog.enableTooltips));
      document.body.dataset.cyberbotBubble = 'folded';
    }
    createRoot(document.getElementById('root')!).render(context.kind === 'avatar'
      ? <DesktopAvatarWindow context={context} />
      : <DesktopBubbleWindow context={context} />);
  }).catch(error => {
    console.error('[CYBERBOT] Could not prepare desktop view:', error);
    api.close();
  });
}
