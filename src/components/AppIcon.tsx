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
  Terminal,
  TerminalSquare,
  Wifi,
} from 'lucide-react';
import Tooltip from '../Tooltip';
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
    <Hexagon className="absolute inset-0 w-full h-full text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" strokeWidth={1.5} />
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

export const AppIcon = ({ app, className, style, strokeWidth, broken, brokenLabel, miniBadge }: {
  app: any;
  className?: string;
  style?: React.CSSProperties;
  strokeWidth?: number;
  broken?: boolean;
  brokenLabel?: string;
  miniBadge?: boolean;
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [app.iconPath]);

  let content: React.ReactNode;
  if (app.iconPath && !imgFailed) {
    content = (
      <img
        src={app.iconPath}
        alt=""
        onError={() => setImgFailed(true)}
        className={`${className} object-contain`}
        style={style}
        draggable="false"
      />
    );
  } else if (typeof app.icon === 'function') {
    const IconComponent = app.icon;
    content = <IconComponent className={className} style={style} strokeWidth={strokeWidth} />;
  } else if (typeof app.icon === 'string' && LUCIDE_ICONS[app.icon]) {
    const IconComponent = LUCIDE_ICONS[app.icon];
    content = <IconComponent className={className} style={style} strokeWidth={strokeWidth} />;
  } else {
    const builtInIconName = typeof app?.id === 'number' ? DEFAULT_APP_ICON_BY_ID[app.id] : undefined;
    if (builtInIconName && LUCIDE_ICONS[builtInIconName]) {
      const IconComponent = LUCIDE_ICONS[builtInIconName];
      content = <IconComponent className={className} style={style} strokeWidth={strokeWidth} />;
    } else {
      content = <CyberIcon className={className} style={style} />;
    }
  }

  if (!broken) return content;
  // Keep the marker inside the icon bounds so compact lists do not clip it.
  const markedIcon = (
    <span className="relative inline-flex shrink-0">
      <span className="inline-flex opacity-60">{content}</span>
      <span
        className={`absolute top-0 right-0 rounded-full bg-amber-400 border border-slate-800 ${
          miniBadge ? 'w-1.5 h-1.5' : 'w-2 h-2'
        }`}
        role="img"
        aria-label={brokenLabel}
      />
    </span>
  );

  return <Tooltip label={brokenLabel}>{markedIcon}</Tooltip>;
};
