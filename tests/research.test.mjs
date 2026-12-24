import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { renderPages, searchEntries } from '../src/render.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function fixture(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-research-'));
  try {
    fs.cpSync(path.join(root, 'content'), path.join(dir, 'content'), { recursive: true });
    fs.cpSync(path.join(root, 'public'), path.join(dir, 'public'), { recursive: true });
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
function change(dir, fn) {
  const file = path.join(dir, 'content/research.json');
  const data = JSON.parse(fs.readFileSync(file));
  fn(data);
  fs.writeFileSync(file, JSON.stringify(data));
}
function checkPublicationRows(body, publications) {
  const rows = [...body.matchAll(/<article id="([^"]+)" class="publication-row publication-explained"/g)].map(
    m => m[1],
  );
  assert.deepEqual(rows.sort(), publications.map(p => p.id).sort());
}
test('research separates research lines from method and teaching interests', () => {
  const data = loadContent(root);
  const groups = ['ricerca', 'trasversale', 'approfondimenti'],
    order = data.research.areas.map(a => groups.indexOf(a.group));
  assert.ok(data.research.areas.length >= 7);
  assert.deepEqual([...new Set(order)], [0, 1, 2]);
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  const page = renderPages(data).find(x => x.file === 'ricerca.html');
  for (const area of data.research.areas) assert.ok(page.body.includes(`id="tema-${area.id}"`));
  assert.ok(page.body.includes('id="bibliografia"'));
  checkPublicationRows(page.body, data.publications);
});
test('New reviewed and pending references are added once to each bibliography', () =>
  fixture(dir => {
    const existing = loadContent(dir).publications.length;
    for (const source of ['pub-01', 'pub-12']) {
      const id = 'test-' + source,
        folder = path.join(dir, 'content/publications');
      const publication = JSON.parse(fs.readFileSync(path.join(folder, source + '.json'), 'utf8'));
      fs.writeFileSync(path.join(folder, id + '.json'), JSON.stringify({ ...publication, id }));
      for (const base of ['content/markdown', 'content/markdown/en']) {
        const md = path.join(dir, base, 'publications');
        fs.copyFileSync(path.join(md, source + '.md'), path.join(md, id + '.md'));
      }
    }
    for (const language of ['it', 'en']) {
      const data = loadContent(dir, { language });
      assert.equal(data.publications.length, existing + 2);
      checkPublicationRows(renderPages(data).find(p => p.file === 'ricerca.html').body, data.publications);
    }
  }));
test('research distinguishes quantum interest and teaching design from completed studies', () => {
  const r = loadContent(root).research;
  const q = r.areas.find(a => a.id === 'calcolo-quantistico');
  assert.equal(q.group, 'approfondimenti');
  assert.equal(q.publications.length, 0);
  const t = r.areas.find(a => a.id === 'architettura-sistemi');
  assert.equal(t.group, 'approfondimenti');
  assert.doesNotMatch(JSON.stringify(r), /curriculum|dal CV|nel CV/);
});
test('research themes and personal interests are searchable', () => {
  const entries = searchEntries(loadContent(root));
  assert.ok(entries.some(e => e.url === 'tema-calcolo-quantistico.html'));
  assert.ok(entries.some(e => e.url === 'cv.html#interessi-personali'));
});
test('research plain text cannot inject HTML', () => {
  const data = loadContent(root);
  data.research.areas[0].overview = '<script>window.evil=true</script>';
  data.research.areas[0].question = '<img src=x onerror=alert(1)>';
  const html = renderPages(data).find(x => x.file === 'tema-' + data.research.areas[0].id + '.html').body;
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>window'));
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img src=x'));
});
test('unknown publication references stop build', () =>
  fixture(dir => {
    change(dir, r => (r.areas[0].publications = ['invented-reference']));
    assert.throws(() => loadContent(dir), /Riferimento bibliografico/);
  }));
test('duplicate research IDs stop build', () =>
  fixture(dir => {
    change(dir, r => (r.areas[1].id = r.areas[0].id));
    assert.throws(() => loadContent(dir), /duplicato/);
  }));
test('unsafe research IDs stop build', () =>
  fixture(dir => {
    change(dir, r => (r.areas[0].id = '../../injected'));
    assert.throws(() => loadContent(dir));
  }));
test('oversized research Markdown stops build', () =>
  fixture(dir => {
    const file = path.join(dir, 'content/markdown/aree-ricerca/', loadContent(dir).research.areas[0].id + '.md');
    let md = fs.readFileSync(file, 'utf8');
    md = md.replace(/(## overview\n)[\s\S]*?(?=\n## |$)/, '$1' + 'x'.repeat(6001) + '\n');
    fs.writeFileSync(file, md);
    assert.throws(() => loadContent(dir), /overview/);
  }));
test('the bibliography and profile link to the supplied Scholar profile in both languages', () => {
  for (const language of ['it', 'en']) {
    const data = loadContent(root, { language });
    const pages = new Map(renderPages(data).map(page => [page.file, page.body]));
    const research = pages.get('ricerca.html'),
      profile = pages.get('cv.html');
    const url = 'https://scholar.google.com/citations?user=nXczACsAAAAJ&amp;hl=' + language;
    for (const html of [research, profile]) assert.ok(html.includes(url));
    const selected = html => [...html.matchAll(/data-publication-jump="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(selected(research), ['pub-06', 'pub-13', 'pub-11', 'pub-10', 'pub-03', 'pub-09']);
    assert.deepEqual(selected(profile), ['pub-06', 'pub-11', 'pub-03']);
    assert.ok(selected(research).every(id => research.includes('id="' + id + '"')));
    assert.ok(
      searchEntries(data).some(
        row => row.url === 'ricerca.html#bibliografia' && row.keywords.includes('Google Scholar'),
      ),
    );
  }
});
