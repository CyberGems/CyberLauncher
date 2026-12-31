import { AlertTriangle, Shield, Star } from 'lucide-react';

export type AppBadgeId = 'favorite' | 'admin' | 'missing' | 'missing-uwp';

export interface AppCardBadge {
  id: AppBadgeId;
  label: string;
}

export interface AppCardBadgeLabels {
  favorite?: string;
  admin?: string;
  missing?: string;
  missingUwp?: string;
}

/** Shared outline-and-translucent-fill style for status badge icons across the app. */
export const BADGE_ICON_CLASSES = {
  favorite: 'fill-blue-500/30 text-blue-400',
  admin: 'fill-blue-500/30 text-blue-400',
  missing: 'fill-blue-500/30 text-blue-400',
} as const;

export function buildAppBadges(
  state: { isFavorite?: boolean; isAdmin?: boolean; missing?: 'normal' | 'uwp' | null },
  labels: AppCardBadgeLabels,
): AppCardBadge[] {
  const badges: AppCardBadge[] = [];
  if (state.isFavorite && labels.favorite) {
    badges.push({ id: 'favorite', label: labels.favorite });
  }
  if (state.isAdmin && labels.admin) {
    badges.push({ id: 'admin', label: labels.admin });
  }
  if (state.missing === 'uwp' && labels.missingUwp) {
    badges.push({ id: 'missing-uwp', label: labels.missingUwp });
  } else if (state.missing === 'normal' && labels.missing) {
    badges.push({ id: 'missing', label: labels.missing });
  }
  return badges;
}

export function AppBadgeIcon({ id, className }: { id: AppBadgeId; className?: string }) {
  if (id === 'favorite') {
    return <Star aria-hidden="true" className={`${className ?? ''} ${BADGE_ICON_CLASSES.favorite}`} strokeWidth={2} />;
  }
  if (id === 'admin') {
    return <Shield aria-hidden="true" className={`${className ?? ''} ${BADGE_ICON_CLASSES.admin}`} strokeWidth={2} />;
  }
  return <AlertTriangle aria-hidden="true" className={`${className ?? ''} ${BADGE_ICON_CLASSES.missing}`} strokeWidth={2} />;
}

export function appBadgeTooltipRows(badges: AppCardBadge[]) {
  return badges.map((badge) => ({
    icon: <AppBadgeIcon id={badge.id} className="h-full w-full" />,
    text: badge.label,
  }));
}

export function AppBadgeStack({
  badges,
  size = 13,
  className = 'absolute top-[8px] right-[8px]',
}: {
  badges: AppCardBadge[];
  size?: number;
  className?: string;
}) {
  if (badges.length === 0) return null;
  return (
    <span
      data-app-badge-stack="true"
      className={`pointer-events-none z-20 flex flex-col items-center gap-[4px] ${className}`}
    >
      {badges.map((badge) => (
        <span
          key={badge.id}
          role="img"
          aria-label={badge.label}
          data-app-badge={badge.id}
          className="cl-icon-shadow inline-flex shrink-0 items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]"
          style={{ width: size, height: size }}
        >
          <AppBadgeIcon id={badge.id} className="h-full w-full" />
        </span>
      ))}
    </span>
  );
}

