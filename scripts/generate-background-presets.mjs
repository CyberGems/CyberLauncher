/**
 * Generates the Light variants of the packaged background presets (suite
 * pattern, cf. CyberTray scripts/generate-background-presets.mjs).
 *
 * The dark presets ship as photos, so the Light files are graded from
 * them deterministically with sharp (lifted shadows, raised brightness,
 * reduced saturation) instead of fading the raster at runtime. Rerunning
 * this script reproduces the same Light files (JPEG encoding may vary
 * slightly across sharp versions). It also writes the 480x270 settings
 * thumbnails for the Light set. The dark originals are never touched.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const PRESETS = [
  { file: 'bg_waves.jpg', light: 'bg_waves_light.jpg' },
  { file: 'bg_default.jpg', light: 'bg_default_light.jpg' },
  { file: 'bg_bubbles.png', light: 'bg_bubbles_light.png' },
];

const graded = (input) => sharp(input).modulate({ brightness: 1.45, saturation: 0.5 }).linear(0.62, 108);

for (const { file, light } of PRESETS) {
  const source = path.join(root, 'public', file);
  const target = path.join(root, 'public', light);
  const pipeline = graded(source);
  const encoded = light.endsWith('.png') ? pipeline.png() : pipeline.jpeg({ quality: 90 });
  await encoded.toFile(target);
  const meta = await sharp(target).metadata();
  console.log(`Wrote public/${light} (${meta.width}x${meta.height})`);

  const thumbTarget = path.join(root, 'public', 'thumbs', light);
  const thumb = graded(source).resize(480, 270, { fit: 'cover' });
  await (light.endsWith('.png') ? thumb.png() : thumb.jpeg({ quality: 88 })).toFile(thumbTarget);
  console.log(`Wrote public/thumbs/${light} (480x270)`);
}
