// A 20% lower speed takes 25% longer over the same distance.
export const CYBERBOT_TRAVEL_DURATION_MS = 360 / 0.8;
export const CYBERBOT_RELEASE_MS = 220;

type Placement = { left: number; top: number; settingsVisible: boolean; hidden: boolean };

export function cyberBotTeleportFrames(from: Placement, to: Placement): Keyframe[] | null {
  if (from.settingsVisible === to.settingsVisible || from.hidden || to.hidden) return null;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.hypot(dx, dy) < 1) return null;
  const origin = `${dx}px ${dy}px`;
  const destination = '0px 0px';
  const glow = 'brightness(1.45) drop-shadow(0 0 5px var(--color-accent))';
  const scan = 'repeating-linear-gradient(transparent 0 1px, black 1px 4px)';
  // Only switch coordinates while invisible. Keep Motion's drag transform independent.
  return [
    { offset: 0, translate: origin, opacity: 1, filter: 'none', maskImage: 'none' },
    { offset: 0.2, translate: origin, opacity: 0.9, filter: glow, maskImage: scan },
    { offset: 0.4, translate: origin, opacity: 0, filter: glow, maskImage: scan },
    { offset: 0.5, translate: destination, opacity: 0, filter: glow, maskImage: scan },
    { offset: 0.72, translate: destination, opacity: 0.85, filter: glow, maskImage: scan },
    { offset: 1, translate: destination, opacity: 1, filter: 'none', maskImage: 'none' },
  ];
}
export function cyberBotMotionTilt(horizontalDelta: number): number {
  return Math.max(-14, Math.min(14, horizontalDelta * 1.4));
}
