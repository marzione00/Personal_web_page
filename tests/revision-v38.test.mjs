import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { loadContent } from '../src/content.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { searchEntries } from '../src/search.mjs';
import { structuredData, rss } from '../src/seo.mjs';
const root = new URL('../', import.meta.url).pathname,
  read = f => fs.readFileSync(path.join(root, f), 'utf8'),
  data = loadContent(root),
  pages = renderPages(data),
  byFile = Object.fromEntries(pages.map(p => [p.file, p]));
const math = {};
vm.runInNewContext(read('src/math-models.js'), math);
const model = math.MDCMathModels,
  close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} != ${b}`);
test('Bloch probabilities normalise and match both poles and the equator', () => {
  for (let t = 0; t <= 180; t += 15)
    for (let p = 0; p < 360; p += 30) {
      const b = model.bloch(t, p);
      close(b.p0 + b.p1, 1);
      close(b.x * b.x + b.y * b.y + b.z * b.z, 1);
    }
  close(model.bloch(0, 0).p0, 1);
  close(model.bloch(180, 90).p1, 1);
  close(model.bloch(90, 90).y, 1);
});
test('wave superposition has constructive and destructive limits', () => {
  for (let x = 0; x < 10; x += 0.1) {
    close(model.wave(x, 1, 0).sum, 2 * Math.cos(x));
    close(model.wave(x, 1, 180).sum, 0);
    close(model.wave(x, 0, 180).sum, Math.cos(x));
  }
});
test('decision probability and threshold have independent effects', () => {
  for (let x = -2; x <= 2; x += 0.2)
    for (let y = -2; y <= 2; y += 0.2) {
      const p = model.probability(x, y);
      assert.ok(p > 0 && p < 1);
      assert.equal(model.decision(x, y, p).classification, 1);
      assert.equal(model.decision(x, y, Math.min(1, p + 0.001)).classification, 0);
    }
  close(model.probability(0, 0), 0.5);
});
test('the topics of the slides have a page in the module, and the anchors already published remain', () => {
  // The pages of the edition of November 2026, which other sites may point to.
  const published = {
    1: [13, 54, 96, 129, 169, 226, 250, 281, 304, 312, 329, 495],
    2: [
      11, 33, 45, 76, 89, 101, 113, 138, 160, 167, 180, 203, 217, 223, 229, 235, 242, 253, 264, 271, 319, 331, 345, 354,
      389, 396, 410, 424, 433, 449, 488,
    ],
    3: [3, 11, 26, 36, 47, 59, 94, 115, 119, 148, 155, 171, 177],
    4: [3, 60, 134, 147, 156, 159],
    5: [4, 15, 34, 57, 82, 115, 128, 137, 152, 169, 185, 201, 207],
    6: [4, 21, 42, 61, 78, 97, 123, 146, 175, 192, 210, 230],
    7: [10, 29, 46, 57],
  };
  for (const m of data.studyGuide.modules) {
    const number = Number(m.id.slice(-2)),
      pages = m.chapters.map(c => c.page);
    assert.deepEqual(
      pages,
      [...new Set(pages)].sort((a, b) => a - b),
    );
    assert.ok(pages[0] > 0 && pages.at(-1) <= m.pages);
    for (const page of published[number] || []) assert.ok(pages.includes(page), `${m.id}: ${page}`);
    for (const l of ['it', 'en']) assert.ok(m.goal[l].length > 50 && m.preparation[l].length > 50);
    const paths = data.studyPaths.modules.find(p => p.module === number);
    for (const a of paths?.activities || [])
      assert.ok(!('page' in a) || (a.page >= m.chapters[0].page && a.page <= m.pages));
  }
  assert.match(data.studyGuide.source.commit, /^[0-9a-f]{7,}$/);
});
test('local search covers all models, PDF chapters, research topics and multilingual aliases', () => {
  const rows = searchEntries(data);
  assert.equal(rows.filter(x => x.kind === 'Geometria').length, 28);
  assert.equal(
    rows.filter(x => x.kind === 'Argomento della dispensa').length,
    data.studyGuide.modules.flatMap(m => m.chapters).length,
  );
  assert.equal(rows.filter(x => x.kind === 'Tema di ricerca').length, data.research.areas.length);
  assert.ok(rows.some(x => /Möbius/.test(x.keywords)));
  assert.ok(rows.some(x => /XAI/.test(x.keywords)));
  const h = shellHtml({ data, page: byFile['index.html'], css: '', js: '', csp: '' });
  assert.match(h, /<div id="dialog-results"><\/div>/);
});
test('research anchors persist while detailed prose lives once in dedicated pages', () => {
  for (const a of data.research.areas) {
    assert.ok(byFile['ricerca.html'].body.includes(`id="tema-${a.id}"`));
    const detail = byFile[`tema-${a.id}.html`];
    assert.ok(detail);
    assert.equal((detail.body.match(/class="research-topic/g) || []).length, 1);
  }
  const atlas = byFile['geometrie.html'],
    h = shellHtml({ data, page: atlas, css: '', js: '', csp: '' });
  assert.equal((h.match(/data-geometry-detail-source=/g) || []).length, 28);
  assert.equal((h.match(/<template data-geometry-info=/g) || []).length, 0);
});
test('metadata uses course years, proper structured types and real article dates', () => {
  const titles = pages.filter(p => p.file.startsWith('corso-')).map(p => p.title);
  assert.equal(new Set(titles).size, titles.length);
  for (const p of pages) {
    const json = structuredData(data, p, 'https://example.org/' + p.file);
    if (!json) continue;
    const obj = JSON.parse(json);
    assert.equal(obj.url, 'https://example.org/' + p.file);
    if (p.file === 'cv.html') assert.equal(obj['@type'], 'ProfilePage');
    if (p.file.startsWith('corso-')) assert.equal(obj['@type'], 'Course');
  }
  assert.match(rss(data, 'https://example.org/'), /<pubDate>/);
});
test('missing translation fields are rejected instead of silently mixing languages', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-v38-'));
  try {
    for (const f of ['content', 'public']) fs.cpSync(path.join(root, f), path.join(tmp, f), { recursive: true });
    const f = path.join(tmp, 'content/markdown/en/geometrie/gyroid.md');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\n## lettura[\s\S]*$/, ''));
    assert.throws(() => loadContent(tmp, { language: 'en' }), /Missing English field: lettura/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
test('responsive derivatives are checked against their original and variant hashes', () => {
  const m = JSON.parse(read('content/responsive-images.json'));
  const digest = f =>
    createHash('sha256')
      .update(fs.readFileSync(path.join(root, 'public', f)))
      .digest('hex');
  assert.equal(digest(data.profile.homepagePhoto.file), m.sourceSha256);
  for (const v of m.images) assert.equal(digest(v.file), v.sha256);
});
