import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  imageMimeTypeForPath,
  isPathWithinRoots,
  localResourceCacheControl,
  resolveAllowedImagePath,
} from '../electron/local-assets';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cyberlauncher-local-assets-'));
  const allowed = path.join(root, 'allowed');
  const outside = path.join(root, 'outside');
  fs.mkdirSync(allowed);
  fs.mkdirSync(outside);
  const image = path.join(allowed, 'photo.png');
  const config = path.join(allowed, 'config.json');
  const secret = path.join(outside, 'secret.png');
  const outsideJson = path.join(outside, 'config.json');
  fs.writeFileSync(image, 'png');
  fs.writeFileSync(config, '{}');
  fs.writeFileSync(secret, 'png');
  fs.writeFileSync(outsideJson, '{}');
  return { root, allowed, outside, image, config, secret, outsideJson };
}

test('resolveAllowedImagePath accepts regular images inside a root', () => {
  const { allowed, image } = fixture();
  assert.equal(resolveAllowedImagePath(image, [allowed]), fs.realpathSync.native(image));
  if (process.platform === 'win32') {
    assert.equal(resolveAllowedImagePath(image.toUpperCase(), [allowed.toUpperCase()]), fs.realpathSync.native(image));
  }
  assert.equal(imageMimeTypeForPath(image), 'image/png');
});

test('resolveAllowedImagePath rejects paths outside the roots, non-images, directories and bad input', () => {
  const { allowed, outside, image, config, secret, outsideJson } = fixture();
  assert.equal(resolveAllowedImagePath(secret, [allowed]), null);
  assert.equal(resolveAllowedImagePath(outsideJson, [allowed]), null);
  assert.equal(resolveAllowedImagePath(config, [allowed]), null);
  assert.equal(resolveAllowedImagePath(allowed, [allowed]), null);
  assert.equal(resolveAllowedImagePath(path.join(allowed, 'missing.png'), [allowed]), null);
  assert.equal(resolveAllowedImagePath(null, [allowed]), null);
  assert.equal(resolveAllowedImagePath({}, [allowed]), null);
  assert.equal(resolveAllowedImagePath(image, []), null);
  assert.equal(resolveAllowedImagePath(image, [outside]), null);
  assert.equal(isPathWithinRoots(image, [allowed]), true);
  assert.equal(isPathWithinRoots(secret, [allowed]), false);
});

test('resolveAllowedImagePath rejects a symlink that escapes the allowed root', (t) => {
  const { root, allowed } = fixture();
  const link = path.join(allowed, 'link.png');
  const target = path.join(root, 'outside', 'secret.png');
  try {
    fs.symlinkSync(target, link, 'file');
  } catch {
    t.skip('symlink creation is unavailable in this environment');
    return;
  }
  assert.equal(resolveAllowedImagePath(link, [allowed]), null);
});

test('localResourceCacheControl keeps icon-cache responses immutable and revalidates other assets', () => {
  const { allowed, image } = fixture();
  const iconCache = path.join(allowed, 'icon-cache');
  fs.mkdirSync(iconCache);
  const cachedIcon = path.join(iconCache, 'abc.png');
  fs.writeFileSync(cachedIcon, 'png');
  assert.equal(localResourceCacheControl(cachedIcon, iconCache), 'public, max-age=31536000, immutable');
  assert.equal(localResourceCacheControl(image, iconCache), 'no-cache');
  const mainSource = fs.readFileSync('electron/main.ts', 'utf8');
  assert.ok(mainSource.includes('localResourceCacheControl(resolved, getIconCacheDir())'));
  assert.equal(mainSource.includes("'Cache-Control': 'no-cache'"), false);
});
