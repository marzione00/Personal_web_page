import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { renderPages } from '../src/render.mjs';
import { inventory, offlineBodies, publicCatalog, publishSource } from '../scripts/release-assets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('The release catalog points only to versioned scenes and leaves all source records intact', () => {
  const source = JSON.parse(fs.readFileSync(path.join(root, 'public/geometry/manifest.json')));
  const saved = structuredClone(source),
    catalog = publicCatalog(source);
  assert.deepEqual(source, saved);
  const scenes = catalog.flatMap(item => [item, ...(item.views || [])]);
  assert.equal(new Set(scenes.map(item => item.scene)).size, 32);
  for (const item of scenes) {
    assert.equal(item.scene, 'scenes/' + item.id + '-' + item.sceneSha256.slice(0, 12) + '.bin');
    assert.equal(publishSource('geometry/scenes/' + item.id + '.bin'), false);
  }
  for (const ref of ['assets/articles/equilibrio', 'geometry/manifest.json', 'assets/geometry-viewer.js'])
    assert.equal(publishSource(ref), false);
  for (const ref of ['media/docs/CV_Marzio_De_Corato.pdf', 'assets/articles', 'assets/articles/other'])
    assert.equal(publishSource(ref), true);
});

test('Release inventory includes generated media and detects a replacement even at equal size', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-inventory-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'media', 'images'), { recursive: true });
  const img = path.join(dir, 'media', 'images', 'poster.png');
  fs.writeFileSync(img, 'abc');
  fs.writeFileSync(path.join(dir, 'index.html'), 'test');
  fs.writeFileSync(path.join(dir, 'build-info.json'), '{}');
  const before = inventory(dir);
  assert.deepEqual(before.media, { files: 1, bytes: 3 });
  assert.deepEqual(Object.keys(before.files), ['index.html', 'media/images/poster.png']);
  fs.writeFileSync(img, 'xyz');
  const after = inventory(dir);
  assert.notEqual(after.files['media/images/poster.png'], before.files['media/images/poster.png']);
  assert.equal(after.files['index.html'], before.files['index.html']);
});

test('Offline anchors remain local and accessible even with shared names and compound labels', () => {
  const body =
    '<label for="field" id="label">Title</label><input id="field" aria-labelledby="label extra" aria-describedby="label" data-id="label"><button aria-controls="field"></button>';
  const [first, second] = offlineBodies([
    { file: 'a.html', body: body + '<p id="extra"></p>' },
    { file: 'b.html', body: body.replace('label extra', 'label') },
  ]);
  assert.match(first, /for="a--field" id="a--label" data-local-anchor="label"/);
  assert.match(first, /aria-labelledby="a--label extra" aria-describedby="a--label" data-id="label"/);
  assert.match(second, /aria-controls="b--field"/);
  assert.doesNotMatch(second, /a--/);
});

for (const language of ['it', 'en'])
  test('Unique IDs in the combined offline edition — ' + language, () => {
    const pages = renderPages(loadContent(root, { language })),
      bodies = offlineBodies(pages);
    const ids = bodies.flatMap(body => Array.from(body.matchAll(/(?<![\w-])id="([^"]+)"/g), m => m[1]));
    assert.equal(new Set(ids).size, ids.length);
    bodies.forEach((body, i) => {
      const local = new Set(Array.from(body.matchAll(/\bdata-local-anchor="([^"]+)"/g), m => m[1]));
      for (const [, id] of pages[i].body.matchAll(/(?<![\w-])id="([^"]+)"/g)) {
        assert.ok(local.has(id) || body.includes('id="' + id + '"'), pages[i].file + '#' + id);
      }
    });
  });
