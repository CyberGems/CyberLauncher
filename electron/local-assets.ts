import fs from 'node:fs';
import path from 'node:path';

/** Image types the local-resource protocol and get-image-data may serve. */
export const LOCAL_IMAGE_MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

export const MAX_LOCAL_IMAGE_BYTES = 20 * 1024 * 1024;

const isWindows = process.platform === 'win32';

export function imageMimeTypeForPath(filePath: string): string | null {
  if (typeof filePath !== 'string' || !filePath) return null;
  return LOCAL_IMAGE_MIME_TYPES[path.extname(filePath).toLowerCase()] ?? null;
}

function canonicalPath(target: string): string | null {
  try {
    return fs.realpathSync.native(target);
  } catch {
    return null;
  }
}

function comparable(value: string): string {
  return isWindows ? value.toLowerCase() : value;
}

/** True only when the canonical file path lives under one of the canonical roots. */
export function isPathWithinRoots(filePath: string, roots: string[]): boolean {
  const resolved = canonicalPath(filePath);
  if (!resolved) return false;
  const normalizedFile = comparable(resolved);
  return roots.some((root) => {
    if (typeof root !== 'string' || !root) return false;
    const resolvedRoot = canonicalPath(root) ?? path.resolve(root);
    const normalizedRoot = comparable(resolvedRoot);
    const prefix = normalizedRoot.endsWith(path.sep) ? normalizedRoot : `${normalizedRoot}${path.sep}`;
    return normalizedFile === normalizedRoot || normalizedFile.startsWith(prefix);
  });
}

/**
 * Resolves an untrusted path to a regular image file inside the allowlisted roots.
 * Returns null for missing files, directories, symlinks escaping the roots and
 * non-image extensions.
 */
export function resolveAllowedImagePath(filePath: unknown, roots: string[]): string | null {
  if (typeof filePath !== 'string' || !filePath.trim()) return null;
  const resolved = canonicalPath(filePath);
  if (!resolved) return null;
  if (!imageMimeTypeForPath(resolved)) return null;
  try {
    if (!fs.statSync(resolved).isFile()) return null;
  } catch {
    return null;
  }
  return isPathWithinRoots(resolved, roots) ? resolved : null;
}

/**
 * Icon-cache files are versioned by URL (`?t=` on refresh) and hold extracted
 * app icons. Let Chromium keep them decoded across category switches instead
 * of re-reading disk on every remount; other local assets stay revalidated.
 */
export function localResourceCacheControl(filePath: string, iconCacheRoot: string): string {
  return isPathWithinRoots(filePath, [iconCacheRoot])
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';
}
