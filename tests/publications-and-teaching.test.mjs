import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { renderPages } from '../src/render.mjs';
import { structuredData } from '../src/seo.mjs';
import { validateMediaBuffer } from '../src/media.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const course = 'quantum-post-quantum-computing-2026-2027';
const digest = b => createHash('sha256').update(b).digest('hex');
function fixture(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-v06-'));
  try {
    for (const f of ['content', 'public']) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
function edit(dir, rel, fn) {
  const f = path.join(dir, rel),
    v = JSON.parse(fs.readFileSync(f));
  fn(v);
  fs.writeFileSync(f, JSON.stringify(v));
}
test('Biography presents both ongoing contract teaching roles', () => {
  const p = loadContent(root).profile;
  assert.match(p.biography, /Insegno Informatica come docente a contratto/);
  assert.match(p.biography, /Università Cattolica/);
  assert.match(p.biography, /2026\/2027/);
  assert.match(p.biography, /epistemologic/);
});
test('Personal reflection distinguishes experience from scientific validation', () => {
  const p = loadContent(root).profile.personalInterests;
  assert.match(p, /ripetizione della sequenza/);
  assert.match(p, /deidentificazione/);
  assert.match(p, /procedure condivisibili e riscontri indipendenti/);
  assert.doesNotMatch(p, /dimostrato che lo yoga|cura l’ansia|guarisce/);
});
test('Quantum modules have consecutive order and the requested course', () => {
  const d = loadContent(root),
    ls = d.lectures.filter(x => x.course === course).sort((a, b) => a.order - b.order);
  assert.deepEqual(
    ls.map(x => x.order),
    ls.map((_, i) => i + 1),
  );
  assert.equal(
    ls.slice(0, 7).reduce((n, l) => n + l.pages, 0),
    1950,
  );
  assert.ok(ls.every(l => l.files.length === 1 && !l.draft));
});
test('Original and renamed PDFs share the recorded checksum', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'docs/MATERIALI_MANIFEST.json')));
  assert.equal(m.files.length, 7);
  for (const x of m.files) {
    const b = fs.readFileSync(path.join(root, 'public/media/docs/quantum-2026-2027', x.filename));
    assert.equal(b.length, x.bytes);
    assert.equal(digest(b), x.sha256);
    assert.equal(x.sha256, x.renamedFileSha256);
    assert.match(x.filename, /^UniMI_Quantum_PostQuantum_2026-2027_M0[1-7]_[a-z-]+\.pdf$/);
  }
});
test('Compatibility copies preserve original PDF bytes', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'docs/MATERIALI_MANIFEST.json')));
  for (const x of m.compatibilityCopies)
    assert.equal(digest(fs.readFileSync(path.join(root, 'public', x.path))), x.sha256);
});
test('Course provides an open button and a download filename for every module', () => {
  const data = loadContent(root),
    total = data.lectures.filter(l => l.course === course).length,
    html = renderPages(data).find(x => x.file === 'corso-' + course + '.html').body;
  assert.ok(total >= 7);
  assert.equal((html.match(/aria-label="Apri PDF:/g) || []).length, total);
  assert.equal((html.match(/aria-label="Scarica PDF:/g) || []).length, total);
  assert.equal((html.match(/class="lesson quantum-module"/g) || []).length, total);
  assert.match(html, /Giovanni Degli Antoni/);
  assert.match(html, /Danilo Bruschi/);
});
test('Only explicitly licensed modules acquire the license metadata', () => {
  const ls = loadContent(root).lectures.sort((a, b) => a.order - b.order);
  for (const l of ls) assert.equal(Boolean(l.license), l.order <= 4);
});
test('The original CV references remain intact and all reviewed publications cite their source', () => {
  const entries = loadContent(root).publications;
  const byId = new Map(entries.map(p => [p.id, p]));
  for (let n = 1; n <= 17; n++) {
    const id = 'pub-' + String(n).padStart(2, '0');
    assert.ok(byId.has(id), id);
    if (id !== 'pub-12') assert.equal(byId.get(id).readingStatus, 'reviewed', id);
  }
  for (const entry of entries) {
    assert.ok(['reviewed', 'pending'].includes(entry.readingStatus), entry.id);
    assert.ok(entry.readingUrl.startsWith('https://'), entry.id);
    if (entry.readingStatus === 'reviewed') {
      assert.ok(entry.plainSummary.length > 80 && entry.explanation.length > 100, entry.id);
    }
  }
});
test('Publication explanations are escaped as plain text', () => {
  const d = loadContent(root),
    pub = d.publications.find(p => p.readingStatus === 'reviewed');
  pub.plainSummary = '<img src=x onerror=alert(1)>';
  pub.explanation = '<script>alert(1)</script>';
  const h = renderPages(d).find(p => p.file === 'ricerca.html').body;
  assert.ok(h.includes('&lt;img'));
  assert.ok(h.includes('&lt;script&gt;'));
  assert.ok(!h.includes('<script>alert'));
});
test('Unsafe publication source URLs are rejected', () =>
  fixture(dir => {
    edit(dir, 'content/publications/pub-01.json', p => (p.readingUrl = 'javascript:alert(1)'));
    assert.throws(() => loadContent(dir));
  }));
test('Invalid publication reading status is rejected', () =>
  fixture(dir => {
    edit(dir, 'content/publications/pub-01.json', p => (p.readingStatus = 'invented'));
    assert.throws(() => loadContent(dir));
  }));
test('Invalid module page count is rejected', () =>
  fixture(dir => {
    edit(dir, 'content/lectures/quantum-2026-2027-modulo-01.json', p => (p.pages = -1));
    assert.throws(() => loadContent(dir));
  }));
test('Research links must reference an existing course', () =>
  fixture(dir => {
    edit(dir, 'content/research.json', p => (p.areas[0].courseLink = 'unknown-course'));
    assert.throws(() => loadContent(dir));
  }));
test('PDF false-positive exception is bound to the exact reviewed bytes', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'docs/MATERIALI_MANIFEST.json'))).files[0];
  const b = fs.readFileSync(path.join(root, 'public/media/docs/quantum-2026-2027', m.filename));
  assert.ok(validateMediaBuffer(m.filename, b));
  assert.throws(() => validateMediaBuffer(m.filename, Buffer.concat([b, Buffer.from('\n')])), /indicatori attivi/);
});
test('No arbitrary PDF active code is admitted by the reviewed exception', () => {
  assert.throws(
    () =>
      validateMediaBuffer(
        'attack.pdf',
        Buffer.from('%PDF-1.7\n1 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj\n%%EOF'),
      ),
    /indicatori attivi/,
  );
});

test('Yoga paragraph links emotion, embodied movement and geometry without old wording', () => {
  const p = loadContent(root).profile.personalInterests;
  assert.match(p, /[Aa]ttenzione alle emozioni/);
  assert.match(p, /Negli asana ritrovo la geometria nella sua realizzazione materiale/);
  assert.doesNotMatch(p, /L’Ashtanga rappresenta anche un’occasione/);
});

for (const language of ['it', 'en']) {
  const data = loadContent(root, { language });
  const pages = renderPages(data);
  const index = pages.find(p => p.file === 'didattica.html').body;
  const courseFile = 'corso-matematica-i-informatica-2026-27.html';
  test(language + ' — GAIA identifies the Uni.ON programme and links both foundations', () => {
    const card = index.split('id="gaia"')[1].split('</section>')[0];
    const programme = card.split('class="feature-programme">')[1].split('</p>')[0];
    assert.ok(card.includes('Uni.ON – Accendi il tuo futuro'));
    assert.ok(card.includes('Danilo Liuzzi'));
    assert.match(programme, /Uni\.ON, (?:un programma promosso e finanziato da|a programme promoted and funded by)/);
    assert.deepEqual(
      [...programme.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener noreferrer">([^<]+)<\/a>/g)].map(
        ([, url, name]) => [new URL(url).hostname, name],
      ),
      [
        ['fondazionedonginorigoldi.it', 'Fondazione Don Gino Rigoldi'],
        ['www.unicreditfoundation.org', 'UniCredit Foundation'],
      ],
    );
  });
  test(language + ' — resources and the course filter use the same teaching destinations', () => {
    const resources = pages.find(p => p.file === 'risorse.html').body;
    const links = resources.split('class="resource-links">')[1].split('</div>')[0];
    const destinations = [...links.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(destinations, ['corso-' + course + '.html', ...data.teachingFeatures.map(f => f.url)]);
    assert.doesNotMatch(resources, /class="teaching-feature"/);
    const geology = data.teachingFeatures.find(f => f.courseId);
    const card = index
      .match(/<article class="course-card"[^]*?<\/article>/g)
      .find(s => s.includes('href="' + geology.url + '"'));
    const keywords = card.match(/data-search-keywords="([^"]+)"/)[1];
    for (const name of [geology.short, 'Geologia e R', 'Geology and R', 'GeoStat Lab', 'RStudio'])
      assert.ok(keywords.includes(name), name);
    assert.doesNotMatch(index, /notebooks below/);
  });
  test(language + ' — only the 2026/27 computing course contains the geology materials', () => {
    const owners = pages.filter(p => p.body.includes('media/images/didattica/geologia.png'));
    assert.deepEqual(
      owners.map(p => p.file),
      [courseFile],
    );
    assert.match(
      owners[0].body,
      /class="section module-library"[^>]*>[^]*?<section class="teaching-feature" id="geologia-r"/,
    );
    assert.doesNotMatch(owners[0].body, /class="empty"/);
    assert.ok(index.includes('href="' + courseFile + '#geologia-r"'));
    assert.doesNotMatch(index, /Geology_INFO_Lectures\/tree|href="didattica.html#geologia-r"/);
    assert.match(index, /class="teaching-feature" id="gaia"/);
    assert.equal(index.split('data-materials="yes"').length - 1, 2);
  });
  test(language + ' — courses for Milan use the full name and omit provider attribution', () => {
    const wording =
      language === 'en' ? 'Course for the University of Milan' : 'Corso per l’Università degli Studi di Milano';
    for (const c of data.courses) {
      const page = pages.find(p => p.file === 'corso-' + c.id + '.html');
      const schema = JSON.parse(structuredData(data, page, 'https://example.org/' + page.file));
      if (c.universityShort === 'UniMI') {
        assert.ok(page.description.includes(wording));
        assert.ok(page.body.includes(wording));
        assert.equal(schema.provider, undefined);
        assert.ok(
          index
            .split('<article class="course-card"')
            .some(
              part =>
                part.split('</article>')[0].includes('href="' + page.file + '"') &&
                part.split('</article>')[0].includes(wording),
            ),
        );
      } else assert.equal(schema.provider.name, c.university);
    }
  });
}
