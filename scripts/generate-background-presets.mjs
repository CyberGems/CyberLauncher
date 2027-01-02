/**
 * Regenerates the 480x270 settings thumbnails for the bespoke Light preset
 * wallpapers (public/bg_*_light.{jpg,png}).
 *
 * The Light presets are authored natively as bright 1920x1080 artworks rather
 * than brightness-filtered copies of the dark originals, so this script never
 * overwrites the full-size Light or dark wallpapers.
 */
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const LIGHT_PRESETS = [
  'bg_waves_light.jpg',
  'bg_default_light.jpg',
  'bg_bubbles_light.png',
];

for (const light of LIGHT_PRESETS) {
  const source = path.join(root, 'public', light);
  const thumbTarget = path.join(root, 'public', 'thumbs', light);
  const thumb = sharp(source).resize(480, 270, { fit: 'cover' });
  await (light.endsWith('.png') ? thumb.png({ compressionLevel: 9 }) : thumb.jpeg({ quality: 88 })).toFile(thumbTarget);
  console.log(`Wrote public/thumbs/${light} (480x270)`);
}
