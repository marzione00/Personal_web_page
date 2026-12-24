/** Site icon drawn from the header mark: outlined square, corner notch and monospaced M.
 *  Rendered at build time from these coordinates; no image file enters the repository. */
import { png } from './mesh-posters.mjs';

const background = [0x0c, 0x0b, 0x09],
  ink = [0x73, 0xce, 0x95]; // --bg and --theme in site.css
// Measures on a 32-unit grid, so the smallest icon falls on whole pixels.
const unit = 1 / 32,
  inset = 4 * unit,
  outline = 2 * unit,
  notch = 6 * unit,
  stroke = 3 * unit;
const left = 9.5 * unit,
  right = 22.5 * unit,
  top = 9 * unit,
  bottom = 23 * unit,
  valley = 18.5 * unit;
export const iconSizes = [32, 180, 192];

// Distance from the diagonal that joins a shoulder of the M to its valley.
function diagonal(x, y, shoulder) {
  const dx = 0.5 - shoulder,
    dy = valley - top;
  return Math.abs((x - shoulder) * dy - (y - top) * dx) / Math.hypot(dx, dy);
}

function inked(x, y) {
  const corner = 1 - inset;
  if (Math.abs(x - corner) < notch / 2 && Math.abs(y - corner) < notch / 2) return false;
  if (Math.abs(Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)) - (0.5 - inset)) < outline / 2) return true;
  if (y < top || y > bottom) return false;
  if (Math.abs(x - left) < stroke / 2 || Math.abs(x - right) < stroke / 2) return true;
  if (x < left || x > right) return false;
  return diagonal(x, y, x < 0.5 ? left : right) < stroke / 2;
}

export function siteIcon(size) {
  if (!iconSizes.includes(size)) throw Error('Dimensione icona non prevista: ' + size);
  const samples = size < 64 ? 8 : 4,
    pixels = Buffer.alloc(4 * size * size);
  const linear = v => (v / 255) ** 2.2,
    encoded = v => Math.round(255 * v ** (1 / 2.2));
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++) {
      let hits = 0;
      for (let j = 0; j < samples; j++)
        for (let i = 0; i < samples; i++) {
          if (inked((column + (i + 0.5) / samples) / size, (row + (j + 0.5) / samples) / size)) hits++;
        }
      const coverage = hits / (samples * samples),
        offset = 4 * (row * size + column);
      for (let c = 0; c < 3; c++)
        pixels[offset + c] = encoded(linear(background[c]) + (linear(ink[c]) - linear(background[c])) * coverage);
      pixels[offset + 3] = 255;
    }
  return png(size, size, pixels);
}
