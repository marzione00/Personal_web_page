import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { flat } from './flat.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  read = p => fs.readFileSync(path.join(root, p), 'utf8');
test('Topological Manifolds is the public brand in both languages', () => {
  for (const language of ['it', 'en']) {
    const d = loadContent(root, { language });
    assert.equal(d.site.name, 'Topological Manifolds');
    for (const p of renderPages(d)) {
      const h = shellHtml({ data: d, page: p, css: '', js: '', csp: "default-src 'none'" });
      assert.match(h, /<span class="brand-word">Topological Manifolds<\/span>/);
      assert.doesNotMatch(h, /MDC_LAB|MDC LAB|MDC<span>_<\/span>LAB/);
    }
  }
});
test('name and license have corresponding editable Markdown in IT/EN', () => {
  for (const language of ['it', 'en']) {
    const d = loadContent(root, { language }),
      pages = renderPages(d);
    for (const id of ['manifold', 'licenza']) {
      assert.ok(fs.existsSync(path.join(root, 'content/markdown', language === 'en' ? 'en' : '', id + '.md')));
      assert.ok(pages.some(p => p.file === id + '.html'));
    }
  }
});
test('mathematical examples distinguish dimension, boundary and non-manifolds', () => {
  const it = loadContent(root),
    en = loadContent(root, { language: 'en' });
  assert.match(it.identity.manifold.testo, /bidimensionali/);
  assert.match(it.identity.manifold.mobius, /con bordo/);
  assert.match(it.identity.manifold.nota, /non sono tutti varietà/);
  assert.match(en.identity.manifold.mobius, /half-plane/);
});
test('the licence preserves third-party documents, quotes and software scope', () => {
  for (const language of ['it', 'en']) {
    const d = loadContent(root, { language }),
      h = renderPages(d).find(p => p.file === 'licenza.html').body;
    assert.match(h, /CC BY-NC-ND 4\.0/);
    assert.match(h, /creativecommons\.org\/licenses\/by-nc-nd\/4\.0/);
    assert.match(h, /PDF/);
    assert.match(h, /software/);
    assert.doesNotMatch(h, /Local Coordinates|Descending Fields/);
  }
});
test('rain texture has bright leading heads with trailing characters above, positive downward translation', () => {
  const s = flat('matrix-rain.js');
  assert.match(s, /y=textureHeight-\(row\+1\)\*gap/);
  assert.match(s, /s\.t=\(s\.t\+s\.speed\*dt\*intensity\(\)\.speed\)/);
  assert.match(s, /speed:rand\(speed\*\.65,speed\*1\.3\)/);
  assert.match(s, /get direction\(\)\{return 'down';\}/);
});
test('UI sound uses rounded sine accents with soft attacks and bounded card-entry accents', () => {
  const s = flat('sound.js');
  assert.match(s, /osc\.type=overtone\.type='sine'/);
  assert.match(s, /voices\.size>=3/);
  assert.match(s, /now-lastChirp<360/);
  assert.match(s, /now-lastPage<700/);
  assert.doesNotMatch(s, /type='square'|type='triangle'|createBufferSource\(/);
  // Every sound is quiet, and none begins with a click.
  const levels = [...s.matchAll(/level:(\.\d+)/g)].map(m => Number(m[1]));
  assert.ok(levels.length > 8 && levels.every(level => level <= 0.13));
  assert.ok([...s.matchAll(/attack[:=](\.\d+)/g)].every(m => Number(m[1]) >= 0.018));
});
test('both languages expose only the optional interface sounds', () => {
  for (const language of ['it', 'en']) {
    const data = loadContent(root, { language }),
      page = renderPages(data)[0];
    const h = shellHtml({ data, page, css: '', js: '', csp: '' });
    assert.match(h, /data-sound-toggle aria-pressed="false"/);
    assert.match(h, /data-sound-volume/);
    assert.match(h, language === 'en' ? /Appearance and sound effects/ : /Aspetto ed effetti sonori/);
    assert.doesNotMatch(
      h,
      /<audio|data-track-|data-music-|musica\.html|colonna sonora|soundtrack|Descending Fields|Local Coordinates/i,
    );
  }
});
test('new examples are three distinct local images with dimensions, no photo mutations', () => {
  const data = loadContent(root),
    h = renderPages(data).find(p => p.file === 'manifold.html').body;
  assert.equal((h.match(/class="manifold-example"/g) || []).length, 3);
  for (const id of ['sphere', 'torus', 'mobius']) {
    assert.match(h, new RegExp('manifold-' + id + '\\.webp'));
    assert.ok(fs.statSync(path.join(root, 'public/media/images/manifold-' + id + '.webp')).size < 160000);
  }
});
