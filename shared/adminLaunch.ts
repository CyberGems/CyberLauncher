const ADMIN_LAUNCH_EXTENSIONS = new Set([
  '.exe', '.com', '.bat', '.cmd', '.ps1', '.msi', '.lnk', '.appref-ms',
]);

const PACKAGED_APP_TARGET_RE = /^[\w.-]+_[a-z0-9]{13}![\w.-]+$/i;

function unwrapTarget(target: unknown): string {
  if (typeof target !== 'string') return '';
  return target.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1').trim();
}

export function isPackagedAppTarget(target: unknown): boolean {
  const normalized = unwrapTarget(target);
  return !!normalized && PACKAGED_APP_TARGET_RE.test(normalized);
}

export function hasAdminLaunchExtension(target: unknown): boolean {
  const normalized = unwrapTarget(target);
  if (!normalized) return false;
  // URI protocols and shell targets are handled by Windows, not elevated directly.
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalized) && !/^[a-zA-Z]:/.test(normalized)) return false;
  const fileName = normalized.split(/[\\/]/).pop()?.toLowerCase() || '';
  const dot = fileName.lastIndexOf('.');
  if (dot <= 0 || dot === fileName.length - 1) return false;
  return ADMIN_LAUNCH_EXTENSIONS.has(fileName.slice(dot));
}

/**
 * Whether a launch target can be run through the elevated launch path.
 * Packaged apps only qualify when Windows reports their elevation-capable package.
 */
export function isAdminLaunchTargetSupported(
  target: unknown,
  packagedSupport?: Readonly<Record<string, boolean>>,
): boolean {
  const normalized = unwrapTarget(target);
  if (!normalized) return false;
  if (hasAdminLaunchExtension(normalized)) return true;
  if (isPackagedAppTarget(normalized)) return packagedSupport?.[normalized] === true;
  return false;
}
