import React, { useEffect, useState } from 'react';
import {
  Activity,
  Calculator,
  Cpu,
  FileText,
  Folder,
  Hexagon,
  Package,
  Palette,
  Settings,
  Shield,
  Terminal,
  TerminalSquare,
  Wifi,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import { BADGE_ICON_CLASSES } from './AppBadges';
import { DEFAULT_LANGUAGE } from '../../shared/i18n/languages';
import { getDefaultWindowsApps, type LauncherApp } from '../../shared/defaultApps';

const DEFAULT_APP_ICON_BY_ID: Record<number, string> = Object.fromEntries(
  getDefaultWindowsApps(DEFAULT_LANGUAGE)
    .filter((app): app is LauncherApp & { icon: string } => typeof app.icon === 'string' && app.icon.length > 0)
    .map(app => [app.id, app.icon])
);

const LUCIDE_ICONS: Record<string, React.FC<any>> = {
  Calculator,
  Palette,
  Settings,
  Folder,
  Cpu,
  Activity,
  Package,
  Terminal,
  TerminalSquare,
  Wifi,
  FileText,
};

const CyberIcon = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <div className={`relative ${className} flex items-center justify-center p-0.5`} style={style}>
    <Hexagon className="cl-icon-shadow absolute inset-0 w-full h-full text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" strokeWidth={1.5} />
    <div className="relative z-10 flex items-center justify-center">
      <span className="text-cyan-400 font-cyber font-bold text-[14px] leading-none -mt-0.5">&gt;_</span>
    </div>
  </div>
);

const preloadedAppIcons = new Map<string, HTMLImageElement>();

/** Warm the renderer image cache once per icon URL so remounted cards paint instantly. */
export function preloadAppIcons(apps: ReadonlyArray<{ iconPath?: unknown }>): void {
  if (typeof Image === 'undefined') return;
  for (const app of apps) {
    const iconPath = typeof app?.iconPath === 'string' ? app.iconPath.trim() : '';
    if (!iconPath || (!iconPath.startsWith('local-resource://') && !iconPath.startsWith('data:image/'))) continue;
    if (preloadedAppIcons.has(iconPath)) continue;
    const image = new Image();
    image.decoding = 'async';
    image.src = iconPath;
    preloadedAppIcons.set(iconPath, image);
    if (typeof image.decode === 'function') {
      void image.decode().catch(() => {});
    }
  }
}

export const AppIcon = ({ app, className, style, strokeWidth, broken, brokenLabel, miniBadge, adminLabel, showAdminBadge = true, showBrokenBadge = true }: {
  app: any;
  className?: string;
  style?: React.CSSProperties;
  strokeWidth?: number;
  broken?: boolean;
  brokenLabel?: string;
  miniBadge?: boolean;
  adminLabel?: string;
  showAdminBadge?: boolean;
  showBrokenBadge?: boolean;
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [app.iconPath]);

  const iconClassName = `${className ? `${className} ` : ''}cl-icon-shadow`;
  let content: React.ReactNode;
  if (app.iconPath && !imgFailed) {
    content = (
      <img
        src={app.iconPath}
        alt=""
        onError={() => setImgFailed(true)}
        className={`${iconClassName} object-contain`}
        style={style}
        draggable="false"
      />
    );
  } else if (typeof app.icon === 'function') {
    const IconComponent = app.icon;
    content = <IconComponent className={iconClassName} style={style} strokeWidth={strokeWidth} />;
  } else if (typeof app.icon === 'string' && LUCIDE_ICONS[app.icon]) {
    const IconComponent = LUCIDE_ICONS[app.icon];
    content = <IconComponent className={iconClassName} style={style} strokeWidth={strokeWidth} />;
  } else {
    const builtInIconName = typeof app?.id === 'number' ? DEFAULT_APP_ICON_BY_ID[app.id] : undefined;
    if (builtInIconName && LUCIDE_ICONS[builtInIconName]) {
      const IconComponent = LUCIDE_ICONS[builtInIconName];
      content = <IconComponent className={iconClassName} style={style} strokeWidth={strokeWidth} />;
    } else {
      content = <CyberIcon className={iconClassName} style={style} />;
    }
  }

  const runAsAdmin = !!app?.isAdmin && showAdminBadge;
  const drawBrokenBadge = !!broken && showBrokenBadge;
  if (!broken && !runAsAdmin) return content;
  // Keep the markers inside the icon bounds so compact lists do not clip them.
  // Cards place favorites, admin and missing markers in one shared vertical
  // stack; compact contexts reuse the icon overlay to avoid extra chrome.
  const markedIcon = (
    <span className="relative inline-flex shrink-0">
      <span className={`inline-flex ${broken ? 'opacity-60' : ''}`}>{content}</span>
      {runAsAdmin && (
        <Shield
          role={adminLabel ? 'img' : undefined}
          aria-label={adminLabel}
          aria-hidden={adminLabel ? undefined : true}
          data-admin-badge="true"
          className={`cl-icon-shadow pointer-events-none absolute -bottom-[4%] -right-[4%] z-20 aspect-square h-[44%] max-h-[13px] max-w-[13px] min-h-[7px] min-w-[7px] w-[44%] ${BADGE_ICON_CLASSES.admin} drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]`}
          strokeWidth={2}
        />
      )}
      {drawBrokenBadge && (
        <span
          className={`absolute top-0 right-0 rounded-full bg-transparent border border-slate-400 ${
            miniBadge ? 'w-1.5 h-1.5' : 'w-2 h-2'
          }`}
          role="img"
          aria-label={brokenLabel}
        />
      )}
    </span>
  );

  return drawBrokenBadge ? <Tooltip label={brokenLabel}>{markedIcon}</Tooltip> : markedIcon;
};
