import { translations } from '../../locales';
import { DEFAULT_LANGUAGE } from '../../../shared/i18n/languages';
import { CYBERBOT_TRAVEL_DURATION_MS, cyberBotMotionTilt, cyberBotTeleportFrames } from './cyberBotMotion';
import type { CyberBotFarewellState } from './cyberBotFarewell';
import { useCyberBotReducedMotion } from './useCyberBotReducedMotion';
import type { CyberBotReturnGesture } from './cyberBotReturn';
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence, useMotionValue } from 'motion/react';
import { CyberBotAvatar } from './CyberBotAvatar';
import { CyberSpeechBubble } from './CyberSpeechBubble';
import type { CyberBotPosition, CyberBotMessage, CyberBotEmotion, CyberBotChatterLevel, CyberBotQuietHoursConfig } from './companionTypes';
import { createCyberBotHoverAssist } from './cyberBotBehavior';
import { isInQuietHours } from './useCyberBot';
import { useCyberBotPresence } from './useCyberBotPresence';
import { useCyberBotContextPresence } from './useCyberBotContextPresence';
import { useCyberBotLayout } from './useCyberBotLayout';
import { CyberBotReviewContext } from './approved/CyberBotReviewContext';
import type { CyberBotReaction } from './cyberBotPhrases';

interface CyberBotProps {
  enabled: boolean;
  farewell?: CyberBotFarewellState;
  onDismissFarewell?: () => void;
  onFarewellUnavailable?: () => void;
  activeMessage: CyberBotMessage | null;
  onDismissMessage: () => void;
  onClickBot?: () => void;
  onReaction?: (topic: CyberBotReaction) => void;
  onAvatarContextMenu?: React.MouseEventHandler<HTMLButtonElement>;
  position?: CyberBotPosition;
  dodgeEnabled?: boolean;
  hoverAssistEnabled?: boolean;
  chatterLevel?: CyberBotChatterLevel;
  quietHours?: CyberBotQuietHoursConfig;
  dragBoundsRef: React.RefObject<HTMLDivElement | null>;
  interactLabel: string;
  closeLabel: string;
  hoverAssistText: (count: number) => string;
  marqueeStatusMessages?: readonly string[];
  returnGesture?: CyberBotReturnGesture;
  priorityEmotion?: CyberBotEmotion;
  systemAttention?: boolean;
  contextOpen?: boolean;
  isPromptOpen?: boolean;
  renderPrompt?: (align: 'left' | 'right') => React.ReactNode;
  onContextParkedChange?: (parked: boolean) => void;
  onSpeechVisibilityChange?: (visible: boolean) => void;
}

export const CyberBot: React.FC<CyberBotProps> = ({
  enabled,
  farewell,
  onDismissFarewell,
  onFarewellUnavailable,
  activeMessage,
  onDismissMessage,
  onClickBot,
  onReaction,
  onAvatarContextMenu,
  position = 'bottom-right',
  dodgeEnabled = false,
  hoverAssistEnabled = true,
  chatterLevel = 'full',
  quietHours,
  dragBoundsRef,
  interactLabel,
  closeLabel,
  hoverAssistText,
  marqueeStatusMessages,
  returnGesture,
  priorityEmotion,
  systemAttention = false,
  contextOpen = false,
  isPromptOpen = false,
  renderPrompt,
  onContextParkedChange,
  onSpeechVisibilityChange,
}) => {
  const reducedMotion = useCyberBotReducedMotion();
  const reviewingDesign = React.useContext(CyberBotReviewContext) !== null;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLElement>(null);
  const [currentPos, setCurrentPos] = useState<CyberBotPosition>(position);
  const [manualOffset, setManualOffset] = useState({ x: 0, y: 0 });
  const [temporaryEmotion, setTemporaryEmotion] = useState<CyberBotEmotion | null>(null);
  const [isDodgeCooldown, setIsDodgeCooldown] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragTilt, setDragTilt] = useState(0);
  const [travelTilt, setTravelTilt] = useState(0);
  const [marqueeReading, setMarqueeReading] = useState(false);
  const [speechWriting, setSpeechWriting] = useState({ key: '', typing: false });
  const onTypingChange = React.useCallback((key: string, typing: boolean) => {
    setSpeechWriting(previous => previous.key === key && previous.typing === typing ? previous : { key, typing });
  }, []);
  const [layoutReady, setLayoutReady] = useState(false);
  const [hoverCountdown, setHoverCountdown] = useState<number | null>(null);
  const dodgeTimerRef = useRef<number | null>(null);
  const dodgeExecutionTimerRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const dragEndTimerRef = useRef<number | null>(null);
  const dragCommitFrameRef = useRef<number | null>(null);
  const dropped = useRef(false);
  const moveForHoverRef = useRef<() => void>(() => {});
  const hoverAssistRef = useRef<ReturnType<typeof createCyberBotHoverAssist> | null>(null);
  const hoverMessage: CyberBotMessage | null = hoverCountdown === null ? null : {
    id: 'bot_hover_assist',
    text: hoverAssistText(hoverCountdown),
    emotion: 'curious',
    timestamp: 0,
    priority: 'low',
  };
  const farewellActive = !enabled && !!(farewell?.message || farewell?.departing);
  const visualEnabled = enabled || farewellActive;
  const displayedMessage = farewellActive ? farewell?.message || null : activeMessage || hoverMessage;
  const wideSpeech = !!(displayedMessage?.detail || (displayedMessage?.action && displayedMessage.tertiaryAction));
  const placement = useCyberBotLayout({ enabled: visualEnabled, position: currentPos, offset: manualOffset,
    messageId: displayedMessage?.id, wideSpeech, isPromptOpen, bubbleRef });
  const contextChatterAllowed = chatterLevel === 'full' && (!quietHours?.enabled || !isInQuietHours(quietHours.from, quietHours.to));
  const contextAttention = (systemAttention && contextChatterAllowed) || isDragging || isPromptOpen || (!!displayedMessage && displayedMessage.priority !== 'low');
  const contextAway = useCyberBotContextPresence(enabled && !reviewingDesign, contextOpen, !!displayedMessage || isDragging || isPromptOpen, contextAttention);
  const reaction = useRef(onReaction);
  reaction.current = enabled && !reviewingDesign && !contextAway && !systemAttention && !isPromptOpen
    && !displayedMessage && !placement.hidden && !isDragging ? onReaction : undefined;
  useEffect(() => {
    if (isDragging || !dropped.current) return;
    dropped.current = false;
    if (contextOpen || placement.hasObstacles || placement.top < 160) return;
    const timer = window.setTimeout(() => reaction.current?.('drag_release'), 250);
    return () => window.clearTimeout(timer);
  }, [isDragging, contextOpen, placement.hasObstacles, placement.top]);
  useEffect(() => { onContextParkedChange?.(contextAway); }, [contextAway, onContextParkedChange]);
  const { sleeping, vanished } = useCyberBotPresence(
    enabled,
    reviewingDesign || contextOpen || contextAway || isPromptOpen || !!displayedMessage || systemAttention || isHovered || isDragging || travelTilt !== 0 || placement.hasObstacles || placement.hidden,
    activeMessage?.id,
    systemAttention,
    marqueeReading,
    { onIdle: () => reaction.current?.('idle') },
  );
  const idleAway = farewellActive ? !!farewell?.departing : (contextAway && !contextAttention) || (vanished && !displayedMessage && !isPromptOpen && !systemAttention);
  const avatarRef = useRef<HTMLDivElement>(null);
  const { left, top, settingsVisible, hidden } = placement;
  const previousPlacement = useRef({ left, top, settingsVisible, hidden });
  useLayoutEffect(() => {
    const previous = previousPlacement.current;
    previousPlacement.current = { left, top, settingsVisible, hidden };
    const control = controlRef.current;
    const avatar = avatarRef.current;
    if (!control || !avatar || !enabled || !layoutReady || isDragging || idleAway || reducedMotion) return;
    const frames = cyberBotTeleportFrames(previous, previousPlacement.current);
    if (!frames) return;
    for (const animation of control.getAnimations()) {
      if (animation instanceof CSSTransition && ['left', 'top'].includes(animation.transitionProperty)) animation.cancel();
    }
    const effect = avatar.animate(frames, 400);
    if (settingsVisible) reaction.current?.('teleport');
    const speech = bubbleRef.current?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.65 }, { opacity: 1 }], 400);
    return () => { effect.cancel(); speech?.cancel(); };
  }, [left, top, settingsVisible, hidden, enabled, layoutReady, isDragging, idleAway, reducedMotion]);
  const canHoverAssist = enabled && !reviewingDesign && !contextOpen && !contextAway && !isPromptOpen && hoverAssistEnabled && !dodgeEnabled && chatterLevel === 'full'
    && (!quietHours?.enabled || !isInQuietHours(quietHours.from, quietHours.to));

  moveForHoverRef.current = () => {
    if (!canHoverAssist || activeMessage || placement.hasObstacles || placement.hidden || isDraggingRef.current) return;
    const nextPos: CyberBotPosition = currentPos === 'bottom-right' ? 'bottom-left' : 'bottom-right';
    setTemporaryEmotion('focused');
    setManualOffset({ x: 0, y: 0 });
    setCurrentPos(nextPos);
    // The assistance is temporary; it must not overwrite the user's saved corner.
    dodgeTimerRef.current = window.setTimeout(() => setTemporaryEmotion(null), 700);
  };

  useEffect(() => {
    hoverAssistRef.current = createCyberBotHoverAssist(setHoverCountdown, () => moveForHoverRef.current());
    return () => {
      hoverAssistRef.current?.dispose();
      hoverAssistRef.current = null;
    };
  }, []);

  useEffect(() => {
    x.set(0);
    y.set(0);
    setCurrentPos(position);
    setManualOffset({ x: 0, y: 0 });
  }, [position, x, y]);

  const hasDisplayedMessage = !!displayedMessage;
  useEffect(() => {
    // An idle disappearance can reverse immediately, so it must not reroute
    // system speech away from CyberBot as an actually obstructed layout would.
    onSpeechVisibilityChange?.(enabled && !placement.hidden && ((!hasDisplayedMessage && !isPromptOpen) || placement.bubbleVisible));
  }, [enabled, placement.hidden, placement.bubbleVisible, hasDisplayedMessage, isPromptOpen, onSpeechVisibilityChange]);

  useEffect(() => {
    if (placement.hidden || layoutReady) return;
    const frame = window.requestAnimationFrame(() => setLayoutReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, [placement.hidden, layoutReady]);

  useEffect(() => {
    if (!placement.hasObstacles) return;
    if (dodgeExecutionTimerRef.current) window.clearTimeout(dodgeExecutionTimerRef.current);
    hoverAssistRef.current?.leave();
    setTemporaryEmotion(null);
  }, [placement.hasObstacles]);

  useEffect(() => {
    if (!enabled || !canHoverAssist || placement.hidden || activeMessage || isDragging) {
      hoverAssistRef.current?.leave();
    }
  }, [enabled, canHoverAssist, placement.hidden, activeMessage, isDragging]);

  // The layout only allocates speech space once a message exists. Check after it measures.
  const farewellMessageId = farewell?.message?.id;
  useEffect(() => {
    if (!farewellActive || !farewellMessageId) return;
    const frame = window.requestAnimationFrame(() => {
      const bubble = bubbleRef.current;
      if (!bubble || getComputedStyle(bubble).visibility !== 'visible') onFarewellUnavailable?.();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [farewellActive, farewellMessageId, placement.hidden, placement.bubbleVisible, onFarewellUnavailable]);

  useEffect(() => {
    if (!enabled || reducedMotion || isDragging || placement.hidden || idleAway) setTravelTilt(0);
  }, [enabled, reducedMotion, isDragging, placement.hidden, idleAway]);

  // Listen on the DOM node: transitionrun/cancel are not forwarded by every React/Motion version.
  useLayoutEffect(() => {
    const node = controlRef.current;
    if (!node) return;
    const onRun = (event: TransitionEvent) => {
      if (event.target !== node || event.propertyName !== 'left'
        || !enabled || isDragging || reducedMotion || placement.hidden || idleAway || !layoutReady) return;
      setTravelTilt(cyberBotMotionTilt(placement.left - node.getBoundingClientRect().left));
    };
    const onFinish = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === 'left') setTravelTilt(0);
    };
    node.addEventListener('transitionrun', onRun);
    node.addEventListener('transitionend', onFinish);
    node.addEventListener('transitioncancel', onFinish);
    return () => {
      node.removeEventListener('transitionrun', onRun);
      node.removeEventListener('transitionend', onFinish);
      node.removeEventListener('transitioncancel', onFinish);
    };
  }, [visualEnabled, enabled, isDragging, reducedMotion, placement.hidden, placement.left, idleAway, layoutReady]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (dodgeTimerRef.current) window.clearTimeout(dodgeTimerRef.current);
      if (dodgeExecutionTimerRef.current) window.clearTimeout(dodgeExecutionTimerRef.current);
      if (dragEndTimerRef.current) window.clearTimeout(dragEndTimerRef.current);
      if (dragCommitFrameRef.current) window.cancelAnimationFrame(dragCommitFrameRef.current);
    };
  }, []);

  // A contextual priority can intentionally own the face, such as Terminal mode or prompt open.
  const currentEmotion: CyberBotEmotion =
    farewellActive ? 'launcher' : priorityEmotion || (isPromptOpen ? 'curious' : displayedMessage?.emotion || temporaryEmotion || (sleeping ? 'sleeping' : 'idle'));

  // Handle evasive dodge when mouse approaches (if dodgeEnabled is true)
  const handleMouseEnter = () => {
    if (contextOpen || contextAway || isPromptOpen || !dodgeEnabled || placement.hasObstacles || isDodgeCooldown || isDraggingRef.current) return;

    // Show surprised/scared reaction first
    setTemporaryEmotion('scared');

    // Friendly reaction delay (280ms) before physically leaping:
    // Allows deliberate clicks, prevents accidental frantic jumping, and feels organic
    dodgeExecutionTimerRef.current = window.setTimeout(() => {
      setIsDodgeCooldown(true);

      const nextPos: CyberBotPosition =
        currentPos === 'bottom-right' ? 'bottom-left' : 'bottom-right';

      x.set(0);
      y.set(0);
      setManualOffset({ x: 0, y: 0 });
      setCurrentPos(nextPos);

      // Reset emotion after dodge finishes
      dodgeTimerRef.current = window.setTimeout(() => {
        setTemporaryEmotion(null);
        setIsDodgeCooldown(false);
      }, 700);
    }, 280);
  };

  const handlePointerDown = () => {
    // If the user actively clicks or grabs the bot, cancel the dodge leap!
    hoverAssistRef.current?.cancel();
    setTemporaryEmotion(null);
    if (dodgeExecutionTimerRef.current) {
      window.clearTimeout(dodgeExecutionTimerRef.current);
      dodgeExecutionTimerRef.current = null;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDraggingRef.current) return;

    // Let the selected phrase choose the expression.
    setTemporaryEmotion(null);
    onClickBot?.();
  };

  if (!visualEnabled) return null;

  return (
    <motion.aside
      ref={controlRef}
      aria-label={translations[DEFAULT_LANGUAGE].cyberbot_brand}
      aria-hidden={placement.hidden || idleAway || undefined}
      data-cyberbot-control
      data-cyberbot-farewell={farewellActive ? farewell?.departing ? 'departing' : 'speaking' : undefined}
      data-cyberbot-context-parked={contextAway}
      drag={enabled}
      // Numeric bounds avoid Motion's ref-resize handler retaining a second offset
      // after the layout hook has already repositioned the companion.
      dragConstraints={{
        left: 12 - placement.left,
        top: 12 - placement.top,
        right: (dragBoundsRef.current?.clientWidth ?? placement.left + 106) - placement.left - 106,
        bottom: (dragBoundsRef.current?.clientHeight ?? placement.top + 106) - placement.top - 106,
      }}
      dragMomentum={false}
      dragElastic={false}
      style={{
        x,
        y,
        left: placement.left,
        top: placement.top,
        visibility: placement.hidden ? 'hidden' : 'visible',
        transition: isDragging || reducedMotion || placement.hidden || !layoutReady
          ? 'none'
          : `left ${CYBERBOT_TRAVEL_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), top ${CYBERBOT_TRAVEL_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
      onDragStart={() => {
        dropped.current = false;
        setTravelTilt(0);
        isDraggingRef.current = true;
        setIsDragging(true);
        setIsDodgeCooldown(true);
        setTemporaryEmotion(null);
        hoverAssistRef.current?.cancel();
        if (dodgeTimerRef.current) window.clearTimeout(dodgeTimerRef.current);
        if (dragEndTimerRef.current) window.clearTimeout(dragEndTimerRef.current);
        if (dragCommitFrameRef.current) window.cancelAnimationFrame(dragCommitFrameRef.current);
        if (dodgeExecutionTimerRef.current) {
          window.clearTimeout(dodgeExecutionTimerRef.current);
          dodgeExecutionTimerRef.current = null;
        }
      }}
      onDrag={(_event, info) => {
        // Motion also reports stationary frames; keep the last posture until the pointer moves.
        if (info.delta.x === 0 && info.delta.y === 0) return;
        // Follow this movement, not the distance from the grab point or averaged velocity.
        setDragTilt(cyberBotMotionTilt(info.delta.x));
      }}
      onDragEnd={(_event, info) => {
        const dist = Math.hypot(info.offset.x, info.offset.y);
        const finishDrag = () => {
          dragEndTimerRef.current = window.setTimeout(() => {
            isDraggingRef.current = false;
            setDragTilt(0);
            setIsDragging(false);
          }, dist > 5 ? 120 : 0);
        };
        if (!placement.hasObstacles) {
          dropped.current = dist > 5;
          const droppedLeft = placement.left + x.get();
          const droppedTop = placement.top + y.get();
          // Let Motion finish its pointer-up bookkeeping before changing the
          // anchor, then clear the drag transform in the same frame.
          dragCommitFrameRef.current = window.requestAnimationFrame(() => {
            dragCommitFrameRef.current = null;
            flushSync(() => {
              setManualOffset({
                x: manualOffset.x + droppedLeft - placement.anchorLeft,
                y: manualOffset.y + droppedTop - placement.anchorTop,
              });
            });
            x.jump(0);
            y.jump(0);
            // Motion writes transforms on its next frame. Commit both coordinates together.
            if (controlRef.current) controlRef.current.style.transform = 'none';
            finishDrag();
          });
        } else {
          x.set(0);
          y.set(0);
          finishDrag();
        }
        // Re-entering the hitbox at drop time must not turn a deliberate drag into a dodge.
        dodgeTimerRef.current = window.setTimeout(() => setIsDodgeCooldown(false), 700);
      }}
      className="fixed z-[180] w-[94px] h-[94px] pointer-events-none select-none"
    >
      {/* Speech Bubble Area (Anchored directly above CyberBot without shifting layout) */}
      <div
        ref={bubbleRef}
        data-no-hide
        aria-hidden={!placement.bubbleVisible || idleAway || undefined}
        style={{
          width: placement.bubbleWidth,
          visibility: placement.bubbleVisible && !placement.hidden && !idleAway ? 'visible' : 'hidden',
        }}
        className={`absolute bottom-full mb-3 pointer-events-none flex flex-col ${
          placement.align === 'left' ? 'left-0 items-start' : 'right-0 items-end'
        }`}
      >
        <AnimatePresence mode="wait">
          {isPromptOpen && renderPrompt ? (
            <motion.div
              key="cyberbot-prompt"
              initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.94 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
              className="w-full pointer-events-auto"
            >
              {renderPrompt(placement.align)}
            </motion.div>
          ) : displayedMessage ? (
            <CyberSpeechBubble
              key={displayedMessage.id}
              message={displayedMessage}
              wide={wideSpeech}
              onClose={farewellActive ? onDismissFarewell || (() => {}) : activeMessage ? onDismissMessage : () => hoverAssistRef.current?.cancel()}
              position={placement.align === 'left' ? 'bottom-left' : 'bottom-right'}
              closeLabel={closeLabel}
              onTypingChange={onTypingChange}
            />
          ) : null}
        </AnimatePresence>
      </div>

      {/* Interactive Avatar Area with Dodge Hitbox and Drag */}
      <div
        ref={avatarRef}
        className="relative w-[94px] h-[94px]"
        style={{ pointerEvents: idleAway || !enabled ? 'none' : 'auto' }}
      >
        <button
          type="button"
          disabled={idleAway || !enabled}
          aria-label={interactLabel}
          onMouseEnter={() => {
            setIsHovered(true);
            handleMouseEnter();
            if (canHoverAssist && !placement.hasObstacles && !placement.hidden && !activeMessage
              && !isDodgeCooldown && !isDraggingRef.current) {
              hoverAssistRef.current?.enter();
            }
          }}
          onMouseLeave={() => {
            setIsHovered(false);
            hoverAssistRef.current?.leave();
            if (dodgeExecutionTimerRef.current) {
              window.clearTimeout(dodgeExecutionTimerRef.current);
              dodgeExecutionTimerRef.current = null;
            }
            if (!isDodgeCooldown) {
              setTemporaryEmotion(null);
            }
          }}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
          onContextMenu={onAvatarContextMenu}
          className="pointer-events-auto w-[94px] h-[94px] flex items-center justify-center rounded-full cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <CyberBotAvatar
            emotion={currentEmotion}
            returnGesture={reviewingDesign ? undefined : returnGesture}
            isHovered={isHovered}
            isDragging={isDragging}
            isTraveling={travelTilt !== 0}
            dragTilt={isDragging ? dragTilt : travelTilt}
            away={idleAway}
            canLand={placement.canLand && !isDragging}
            onMarqueeReadingChange={setMarqueeReading}
            marqueeStatusMessages={marqueeStatusMessages}
            isSpeaking={!!displayedMessage && speechWriting.key === displayedMessage.id && speechWriting.typing
              && placement.bubbleVisible && !placement.hidden}
            size={80}
          />
        </button>
      </div>
    </motion.aside>
  );
};
