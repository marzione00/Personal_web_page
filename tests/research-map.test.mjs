import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { publicationDate, publicationHighlights } from '../src/publications.mjs';
import { loadContent } from '../src/content.mjs';
import { publicationData, citationFiles, citationButtons, researchMap } from '../src/research-map.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
for (const language of ['it', 'en']) {
  const data = loadContent(root, { language });
  const record = id => data.publications.find(w => w.id === id);
  test(language + ' · publication map reflects documented subjects, named contributors and methods', () => {
    const works = publicationData(data),
      html = researchMap(data);
    assert.equal(works.length, data.publications.length);
    assert.equal((html.match(/data-rm-record=/g) || []).length, works.length);
    for (const area of data.research.areas) {
      assert.deepEqual(
        works
          .filter(w => w.areas.includes(area.id))
          .map(w => w.id)
          .sort(),
        [...area.publications].sort(),
      );
      assert.equal(html.includes('value="' + area.id + '"'), !!area.publications.length);
    }
    for (const w of works) {
      assert.ok(!w.authorsInCommon.includes('M. De Corato'));
      assert.ok(!w.authorsInCommon.includes('et al.'));
      assert.ok(html.includes('href="ricerca.html#' + w.id + '"'));
      assert.ok(html.includes('data-rm-year="' + w.year + '"'));
    }
    for (const id of ['pub-03', 'pub-10', 'pub-11']) {
      assert.ok(
        works.find(w => w.id === id).topics.includes(language === 'it' ? 'Modelli grafici' : 'Graphical models'),
      );
    }
    const date = language === 'it' ? 'ANNPR 2026 · Atti 2027' : 'ANNPR 2026 · Proceedings 2027';
    assert.equal(publicationDate(record('pub-09'), data), date);
    assert.equal(publicationDate(record('pub-03'), data), record('pub-03').year);
    assert.ok(html.includes(date));
    assert.ok(publicationHighlights(data).includes(date));
    assert.match(html, /<h3 data-rm-title>[^<]+<\/h3>/);
    assert.match(html, /aria-labelledby="rm-year-label"/);
    assert.ok(html.includes(language === 'it' ? 'Anno bibliografico' : 'Bibliographic year'));
    assert.match(html, /<details data-rm-index>/);
    assert.doesNotMatch(html, /<script| on\w+=| style=/i);
  });
  test(language + ' · Giorgio Benedek is named in full in both the profile and every citation', () => {
    const fullName = 'Giorgio Benedek';
    const works = data.publications.filter(work => work.authors.includes(fullName));
    assert.ok(works.length >= 6);
    for (const entry of works) {
      const { bib, ris } = citationFiles(entry, data);
      assert.ok(bib.includes(fullName));
      assert.ok(ris.includes('AU  - ' + fullName + '\r\n'));
    }
    for (const text of [data.profile.biography, researchMap(data), ...works.map(w => w.authors)]) {
      assert.ok(text.includes(fullName));
      assert.doesNotMatch(text.replaceAll(fullName, ''), /\bBenedek\b/i);
      assert.ok(!text.includes('Giorgio ' + fullName));
    }
  });
  test(language + ' · citations preserve original titles, dates, roles and bibliographic identifiers', () => {
    for (const work of data.publications) {
      const { bib, ris } = citationFiles(work);
      assert.ok(ris.includes('TI  - ' + work.title + '\r\n'));
      assert.ok(ris.endsWith('ER  - \r\n'));
      assert.ok(bib.includes('year = {' + work.year + '}'));
      assert.ok(!bib.includes('undefined'));
      assert.equal((citationButtons(work, data).match(/data-citation-file=/g) || []).length, 2);
    }
    const annpr = citationFiles(record('pub-09'));
    assert.match(annpr.bib, /@inproceedings\{pub-09,/);
    assert.ok(annpr.bib.includes('doi = {10.1007/978-3-032-39028-8_8}'));
    assert.ok(annpr.bib.includes('pages = {89--101}'));
    assert.match(annpr.ris, /PY  - 2027/);
    assert.match(annpr.ris, /N1  - .*2026/);
    const book = citationFiles(record('pub-01'));
    assert.ok(book.bib.includes('editor = {Bruschi, D. and Ferrara, A. and De Corato, M. and Castano, S.}'));
    assert.match(book.ris, /ED  - De Corato, M\./);
    assert.doesNotMatch(book.ris, /AU  -/);
    assert.match(citationFiles(record('pub-04')).bib, /and others\}/);
    assert.match(
      citationFiles(record('pub-04'), data).ris,
      language === 'it' ? /N1  - .*abbreviato nella fonte/ : /N1  - .*abbreviated in the source/,
    );
    assert.doesNotMatch(citationFiles(record('pub-12')).ris, /DO  -/);
    assert.match(citationFiles(record('pub-08')).ris, /N1  - .*2012/);
  });
}

test('map and downloads quote untrusted content, reject unsafe links and prevent RIS line injection', () => {
  const data = loadContent(root);
  const title = '"><script>1</script>\r\nAU  - fake';
  const work = { ...data.publications[0], title, plainTitle: title, href: 'javascript:alert(1)' };
  const html = researchMap({ ...data, publications: [work] }) + citationButtons(work, data);
  assert.doesNotMatch(html, /<script>|javascript:/i);
  const { bib, ris } = citationFiles(work);
  assert.doesNotMatch(ris, /\nAU  - fake|UR  -/);
  assert.doesNotMatch(bib, /url =/);
});

test('the map draws its links and gives every work the colour of its theme', () => {
  const css = fs.readFileSync(root + 'src/research-map.css', 'utf8'),
    script = fs.readFileSync(root + 'src/research-map.js', 'utf8'),
    data = loadContent(root);
  for (const kind of new Set(script.match(/rm-(?:authors|topics|strong|plate)/g)))
    assert.match(css, new RegExp('\\.' + kind + '\\b[^}]*\\{[^}]*(?:stroke|fill):'), kind);
  assert.match(css, /\.rm-topics \{\s*stroke-dasharray/);
  for (const { id, hue } of publicationData(data))
    assert.ok(data.themes.items.find(t => t.id === hue).publications.includes(id), id);
});
