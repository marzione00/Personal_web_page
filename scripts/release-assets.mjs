import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Keep source materials for rebuilding the site. Publish each scene and viewer
// once, under their content-derived names. The article already includes its SVGs.
const buildInputs = new Set([
  'assets/geometry-viewer.js',
  'assets/articles/equilibrio',
  'geometry/manifest.json',
  'media/images/rendered/doppio-strato.webp',
  'media/images/rendered/schwarzite-pori.webp',
  'media/images/rendered/schwarzite-pori-480.webp',
]);
export function publishSource(ref) {
  return !buildInputs.has(ref) && !ref.endsWith('.gitkeep') && !/^geometry\/scenes\/[^/]+\.bin$/.test(ref);
}
export const sceneName = g => 'scenes/' + g.id + '-' + g.sceneSha256.slice(0, 12) + '.bin';
export function publicCatalog(catalog) {
  return catalog.map(item => ({
    ...item,
    scene: sceneName(item),
    ...(item.views ? { views: item.views.map(v => ({ ...v, scene: sceneName(v) })) } : {}),
  }));
}

// Use the finished output, including generated posters. The index cannot hash itself.
export function inventory(folder) {
  const files = {},
    media = { files: 0, bytes: 0 },
    buffer = Buffer.alloc(1024 * 1024);
  for (const ref of fs.readdirSync(folder, { recursive: true }).sort()) {
    const name = ref.split(path.sep).join('/'),
      file = path.join(folder, ref);
    if (name === 'build-info.json') continue;
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) continue;
    if (!stat.isFile()) throw Error('Risorsa non regolare — ' + name);
    const hash = createHash('sha256'),
      fd = fs.openSync(file, 'r');
    try {
      let count;
      while ((count = fs.readSync(fd, buffer, 0, buffer.length, null))) hash.update(buffer.subarray(0, count));
    } finally {
      fs.closeSync(fd);
    }
    files[name] = hash.digest('hex');
    if (name.startsWith('media/')) {
      media.files++;
      media.bytes += stat.size;
    }
  }
  return { files, media };
}

// Articles can have identically numbered chapters and figures. In the one-file
// preview give each a unique DOM id and retain the original fragment for routing.
export function offlineBodies(pages) {
  const occurrences = new Map();
  for (const { body } of pages) {
    for (const [, id] of body.matchAll(/(?<![\w-])id="([^"]+)"/g)) occurrences.set(id, (occurrences.get(id) || 0) + 1);
  }
  return pages.map(({ file, body }) => {
    const local = id => (occurrences.get(id) > 1 ? file.slice(0, -5) + '--' + id : id);
    return body
      .replace(/(?<![\w-])id="([^"]+)"/g, (attr, id) =>
        local(id) === id ? attr : `id="${local(id)}" data-local-anchor="${id}"`,
      )
      .replace(
        /\b(aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g,
        (_, key, ids) => key + '="' + ids.split(' ').map(local).join(' ') + '"',
      );
  });
}
