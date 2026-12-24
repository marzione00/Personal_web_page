import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { loadContent } from '../src/content.mjs';
import { renderPages } from '../src/render.mjs';
import { flat } from './flat.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const digest = x => createHash('sha256').update(x).digest('hex');
const data = loadContent(root),
  pages = renderPages(data);
test('home and profile share one uncropped original portrait and its localized caption', () => {
  for (const language of ['it', 'en']) {
    const data = loadContent(root, { language });
    const localized = renderPages(data);
    for (const file of ['index.html', 'cv.html']) {
      const html = localized.find(p => p.file === file).body;
      assert.equal((html.match(/class="profile-portrait"/g) || []).length, 1);
      const portrait = html.split('<figure class="profile-portrait">')[1].split('</figure>')[0];
      assert.ok(portrait.includes('src="media/images/homepage-portrait.jpg"'));
      assert.ok(portrait.includes('width="1274" height="2048"'));
      assert.ok(portrait.includes('<figcaption>' + data.profile.homepagePhoto.caption + '</figcaption>'));
      assert.ok(portrait.includes(language === 'en' ? 'Seated half-lotus' : 'Torsione seduta'));
    }
  }
});
test('all original photographs match approved file hashes', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'content/photo-manifest.json')));
  assert.equal(manifest.length, 7);
  for (const m of manifest) {
    const b = fs.readFileSync(path.join(root, 'public', m.path));
    assert.equal(digest(b), m.sha256);
    assert.equal(b.length, m.bytes);
    assert.equal(m.transformation, 'none');
  }
  assert.equal(manifest[0].sha256, 'c848f8613827ad1a38443e61ccfe4ca9ef78ea9a93111055c239ac389a763e55');
});
test('photo presentation contains no filters or clipping', () => {
  const css = flat('visual.css');
  assert.match(css, /\.profile-portrait img\{[^}]*height:auto/);
  assert.match(css, /\.profile-portrait img\{[^}]*object-fit:contain/);
  assert.match(css, /\.profile-portrait img\{[^}]*filter:none/);
  assert.doesNotMatch(css, /\.profile-portrait img\{[^}]*object-fit:cover/);
});
test('heterogeneous geometry assets are complete and not repeated under different names', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/geometry/manifest.json')));
  assert.equal(manifest.length, 28);
  assert.equal(new Set(manifest.map(g => g.sha256)).size, 28);
  for (const g of manifest) {
    assert.equal(digest(fs.readFileSync(path.join(root, 'public/geometry', g.file))), g.sha256);
    assert.equal(g.labels, false);
  }
  for (const id of ['gyroid', 'schwarz-p', 'schwarz-d', 'julia', 'sierpinski', 'helicoid', 'torus'])
    assert.ok(manifest.some(g => g.id === id));
});
test('SVGs contain shapes only, without captions, remote resources or scripts', () => {
  for (const f of fs.readdirSync(path.join(root, 'public/geometry')).filter(f => f.endsWith('.svg'))) {
    const svg = fs.readFileSync(path.join(root, 'public/geometry', f), 'utf8');
    assert.doesNotMatch(svg, /<(?:text|script|image|use|foreignObject)\b|\son\w+=|href=|style=/i);
    assert.match(svg, /viewBox="0 0 640 640"/);
  }
});
test('old decorative labels and photo placeholders are absent in rendered public pages', () => {
  const publicText = pages.map(p => p.body).join('\n');
  assert.doesNotMatch(
    publicText,
    /motivo geometrico|figure geometriche|FIG\. 01|STRUTTURE \/ CONNESSIONI|MDC \/ 001|TRAME \/ GEOMETRIE|VISUALIZZAZIONE ASTRATTA|FOTOGRAFIA<br>DA INSERIRE|__MDC_IN_ATTESA_SOURCE__/i,
  );
  assert.doesNotMatch(publicText, /Fonte curriculum:|Fonte CV:/);
});
test('distinct mathematical geometry reaches real pages, not only source functions', () => {
  const text = pages.map(p => p.body).join('\n');
  for (const id of ['gyroid', 'schwarz-p', 'schwarz-d', 'julia', 'sierpinski', 'helicoid', 'torus'])
    assert.ok(text.includes(`data-geometry="${id}"`));
  for (const file of ['ricerca.html', 'cv.html', 'geometrie.html'])
    assert.ok(pages.find(p => p.file === file).body.includes('data-mesh-open='), file);
  for (const [file, decoration] of [
    ['didattica.html', 'sierpinski'],
    ['blog.html', 'julia'],
    ['risorse.html', 'menger'],
  ])
    assert.ok(!pages.find(p => p.file === file).body.includes(`data-geometry="${decoration}"`), file);
});
