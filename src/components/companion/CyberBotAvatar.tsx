import type { CyberBotReturnGesture } from './cyberBotReturn';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCyberBotReducedMotion } from './useCyberBotReducedMotion';
import type { CyberBotEmotion } from './companionTypes';
import { CyberBotReviewContext } from './approved/CyberBotReviewContext';
import ApprovedCyberBotAvatar from './approved/ApprovedCyberBotAvatar';
import { approvedCyberBotFace, approvedMarqueeTiming, nextApprovedMarquee } from './approved/approvedCyberBotBehavior';
import { getCyberBotIdleExpressionDuration, getCyberBotMarqueeHoldDuration, getCyberBotIdleMarqueeMessages, createCyberBotIdleExpressionPicker } from './cyberBotBehavior';

interface CyberBotAvatarProps {
  emotion?: CyberBotEmotion;
  isHovered?: boolean;
  isDragging?: boolean;
  isTraveling?: boolean;
  dragTilt?: number;
  away?: boolean;
  canLand?: boolean;
  onMarqueeReadingChange?: (reading: boolean) => void;
  isSpeaking?: boolean;
  marqueeStatusMessages?: readonly string[];
  returnGesture?: CyberBotReturnGesture;
  size?: number;
  className?: string;
}
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

export const CyberBotAvatar: React.FC<CyberBotAvatarProps> = ({
  emotion = 'idle', isHovered = false, isDragging = false, isTraveling = false, dragTilt = 0, away = false, canLand = false,
  isSpeaking = false, returnGesture, marqueeStatusMessages, onMarqueeReadingChange, size = 80, className = '',
}) => {
  const review = React.useContext(CyberBotReviewContext);
  const reducedMotion = useCyberBotReducedMotion();
  const catalogKey = JSON.stringify(marqueeStatusMessages);
  const messages = useMemo(() => getCyberBotIdleMarqueeMessages(APP_VERSION,
    catalogKey ? JSON.parse(catalogKey) : undefined), [catalogKey]);
  const [idleExpression, setIdleExpression] = useState<CyberBotEmotion>('launcher');
  const [marqueeMessage, setMarqueeMessage] = useState(() => nextApprovedMarquee(null, messages));
  const [marqueeRun, setMarqueeRun] = useState(0);
  const [measuredMarquee, setMeasuredMarquee] = useState({ message: '', durationMs: 0 });
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const expressionPicker = useRef<ReturnType<typeof createCyberBotIdleExpressionPicker> | null>(null);
  if (!expressionPicker.current) expressionPicker.current = createCyberBotIdleExpressionPicker();
  const [dragFace, setDragFace] = useState<'curious' | 'flight'>('flight');
  useEffect(() => {
    if (isDragging) {
      setDragFace(Math.random() < 0.5 ? 'curious' : 'flight');
    }
  }, [isDragging]);

  useEffect(() => {
    if (review || emotion !== 'idle' || isHovered || isDragging || isTraveling || away || !visible) return;
    const duration = idleExpression === 'marquee'
      ? getCyberBotMarqueeHoldDuration(
        measuredMarquee.message === marqueeMessage ? measuredMarquee.durationMs : approvedMarqueeTiming(marqueeMessage).durationMs)
      : getCyberBotIdleExpressionDuration(idleExpression);
    const timer = window.setTimeout(() => {
      const next = expressionPicker.current!.next(idleExpression);
      if (next === 'marquee') {
        setMarqueeMessage(previous => nextApprovedMarquee(previous, messages));
      }
      setIdleExpression(next);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [review, emotion, isHovered, isDragging, isTraveling, away, visible, idleExpression, marqueeMessage, measuredMarquee, messages, marqueeRun]);

  useEffect(() => {
    setMarqueeMessage(previous => nextApprovedMarquee(previous, messages));
  }, [messages]);

  // Reset the idle deadline together with the SVG timeline after tray return.
  useEffect(() => {
    const restartMarquee = () => {
      if (document.hidden) return;
      setVisible(true);
      setMarqueeRun(run => run + 1);
    };
    const onVisibility = () => { setVisible(!document.hidden); restartMarquee(); };
    const unsubscribe = window.electronAPI?.onLauncherShown?.(restartMarquee);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', restartMarquee);
    return () => {
      unsubscribe?.();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', restartMarquee);
    };
  }, []);

  const face = isDragging ? dragFace : approvedCyberBotFace(emotion === 'idle' ? idleExpression : emotion);
  useEffect(() => {
    if (review || face !== 'marquee' || away) {
      onMarqueeReadingChange?.(false);
      return;
    }
    onMarqueeReadingChange?.(true);
    const duration = measuredMarquee.message === marqueeMessage
      ? measuredMarquee.durationMs : approvedMarqueeTiming(marqueeMessage).durationMs;
    const timer = window.setTimeout(() => onMarqueeReadingChange?.(false), duration);
    return () => { window.clearTimeout(timer); onMarqueeReadingChange?.(false); };
  }, [review, face, away, marqueeMessage, marqueeRun, measuredMarquee, onMarqueeReadingChange]);

  const returnGestureId = returnGesture?.id;
  useEffect(() => {
    if (returnGestureId == null || review) return;
    setIdleExpression('launcher');
    expressionPicker.current?.postponeMarquee();
  }, [returnGestureId, review]);

  useEffect(() => {
    if (review || idleExpression !== 'marquee') return;
    // A screen interrupted by speech, sleep, departure or dragging is not a new pass.
    if (emotion !== 'idle' || away || isDragging || isTraveling) setIdleExpression('launcher');
  }, [review, idleExpression, emotion, away, isDragging, isTraveling]);

  const speaking = isSpeaking && emotion !== 'sleeping' && !reducedMotion;
  return <ApprovedCyberBotAvatar
    face={face} speaking={speaking} returnGesture={review ? undefined : returnGesture} motion={!reducedMotion}
    {...review} marqueeMode={canLand && (!review || review.marqueeMode === 'screen') ? 'screen' : 'paused'} isHovered={isHovered} isDragging={isDragging} isTraveling={isTraveling} dragTilt={dragTilt} away={away}
    marqueeMessage={review ? undefined : marqueeMessage} marqueeRun={marqueeRun}
    onMarqueeDuration={(message, durationMs) => setMeasuredMarquee(previous =>
      previous.message === message && previous.durationMs === durationMs ? previous : { message, durationMs })}
    marqueeStatusMessages={marqueeStatusMessages} size={size} className={className} />;
};
