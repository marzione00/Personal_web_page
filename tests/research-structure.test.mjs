import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { loadContent } from '../src/content.mjs';
import { renderPages } from '../src/render.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = loadContent(root),
  html = Object.fromEntries(renderPages(content).map(x => [x.file, x.body]));
test('Research groups scientific lines by evidence and activity', () => {
  const a = content.research.areas;
  assert.equal(a.filter(x => x.group === 'ricerca').length >= 4, true);
  assert.equal(a.filter(x => x.group === 'trasversale').length, 1);
  assert.equal(a.filter(x => x.group === 'approfondimenti').length >= 2, true);
  assert.match(html['ricerca.html'], /Linee di ricerca documentate/);
  assert.match(html['ricerca.html'], /Questione trasversale/);
  assert.match(html['ricerca.html'], /Interessi di studio e didattica/);
  assert.equal((html['ricerca.html'].match(/id="tema-/g) || []).length, a.length);
});
test('outdated didactics notice is gone and PDF modules remain', () => {
  assert.doesNotMatch(html['didattica.html'], /Non sono ancora stati caricati file di lezioni/);
  assert.equal(
    (html['corso-quantum-post-quantum-computing-2026-2027.html'].match(/aria-label="Apri PDF:/g) || []).length,
    content.lectures.filter(l => l.course === 'quantum-post-quantum-computing-2026-2027').length,
  );
});
test('CV presents the biography openly with a geometry and body introduction', () => {
  assert.match(html['cv.html'], /Fisica computazionale · Dati · Geometria e corpo/);
  assert.ok(html['cv.html'].includes('<p>' + content.profile.intro + '</p>'));
  assert.doesNotMatch(html['cv.html'], /class="bio-full"/);
  assert.match(html['cv.html'], /<h3 id="titolo-fisica-geometria">Fisica, geometria e gusto estetico<\/h3>/);
  assert.match(html['cv.html'], /<h3 id="titolo-statistica">Statistica e analisi dei dati<\/h3>/);
  assert.match(content.profile.personalInterests, /deidentificazione/);
});
test('selected editorial boilerplate is absent from public fields', () => {
  const p = content.profile,
    r = content.research;
  const fields = [
    p.intro,
    p.biography,
    p.personalInterests,
    r.introduction,
    r.connections,
    ...r.areas.flatMap(a => [a.summary, a.question, a.overview, a.approach]),
    ...content.publications.flatMap(x => [x.plainTitle, x.plainSummary, x.explanation].filter(Boolean)),
  ].join(' ');
  assert.doesNotMatch(
    fields,
    /in questa prospettiva|a questi temi si aggiungono|costituisce un interesse|non solo|non soltanto|nel panorama|in questo contesto|trova spazio/i,
  );
});
test('no stale presentation copy and no old release number in current data', () => {
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).version,
    content.site.version.split('.').length === 2 ? content.site.version + '.0' : content.site.version,
  );
  assert.doesNotMatch(html['didattica.html'], /I titoli delle schede e dei file sono stati uniformati/);
  assert.doesNotMatch(html['ricerca.html'], /A questi ambiti si accompagna/);
});
