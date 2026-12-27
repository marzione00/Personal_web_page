import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { searchEntries } from '../src/search.mjs';
import { structuredData } from '../src/seo.mjs';
import { localiseHtml, prefixResources, languageSwitch, sections } from '../src/i18n.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const it = loadContent(root),
  en = loadContent(root, { language: 'en' }),
  pi = renderPages(it),
  pe = renderPages(en);
const page = (d, f) => renderPages(d).find(p => p.file === f);
function fixture(fn) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-i18n-'));
  try {
    for (const f of ['content', 'public']) fs.cpSync(path.join(root, f), path.join(d, f), { recursive: true });
    return fn(d);
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
}
function checkLanguagePairs(dir, italianPages, englishPages, english) {
  assert.deepEqual(
    italianPages.map(p => p.file),
    englishPages.map(p => p.file),
  );
  const pages = new Map(englishPages.map(p => [p.file, p.body]));
  const missingArticles = new Set();
  for (const [entries, folder, prefix, notice] of [
    [english.posts, 'posts', 'articolo', /English translation is not yet available/],
    [english.travels, 'viaggi', 'viaggio', /diary has not yet been translated into English/],
  ]) {
    for (const entry of entries) {
      const file = prefix + '-' + entry.id + '.html';
      const translated = fs.existsSync(path.join(dir, 'content/markdown/en', folder, entry.id + '.md'));
      assert.equal(Boolean(entry.translationMissing), !translated, file);
      const body = pages.get(file);
      assert.ok(body, file);
      if (translated) {
        assert.doesNotMatch(body, notice, file);
        continue;
      }
      assert.match(body, notice, file);
      assert.ok(body.includes('href="../' + file + '" lang="it"'), file);
      if (prefix === 'articolo') missingArticles.add(file);
    }
  }
  const publicAnchors = body =>
    [...body.replace(/<svg\b[\s\S]*?<\/svg>/g, '').matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  for (const p of italianPages) {
    // Only chapter links lack a counterpart when the English page is a translation notice.
    const expected = publicAnchors(p.body).filter(id => !missingArticles.has(p.file) || !/^capitolo-\d+$/.test(id));
    assert.deepEqual(publicAnchors(pages.get(p.file)), expected, p.file);
  }
}
test('IT/EN contain corresponding paths with stable anchors and original assets', () => {
  checkLanguagePairs(root, pi, pe, en);
  // Missing translations are allowed for additions, but must not replace published editions.
  for (const id of [
    'colpire-i-nervi-del-sistema',
    'il-pessimo-rapporto-fra-l-ia-e-il-pensiero-umano',
    'la-guerra-delle-false-percezioni',
    'la-liberta-dei-rami',
    'larte-di-semplificare-la-realta',
    'lequilibrio-sul-tappetino',
    'solarwinds-e-la-vulnerabilita-degli-stati-digitali',
  ]) {
    assert.ok(
      en.posts.some(post => post.id === id && !post.translationMissing),
      id,
    );
  }
  assert.equal(it.language, 'it');
  assert.equal(en.language, 'en');
  assert.equal(it.profile.homepagePhoto.sha256, en.profile.homepagePhoto.sha256);
  assert.deepEqual(
    it.lectures.map(l => l.files),
    en.lectures.map(l => l.files),
  );
});
test('English narrative, CV records and all geometry explanations are loaded from Markdown', () => {
  assert.match(en.home.ricercaAttuale, /cybersecurity/);
  assert.match(en.profile.personalInterests, /Alessandra Martin/);
  assert.match(en.profile.personalInterests, /2026/);
  assert.match(en.profile.personalInterests, /indoor climbing/i);
  assert.equal(en.geometry.items.length, it.geometry.items.length);
  for (const g of en.geometry.items) {
    assert.ok(g.spiegazione.length > 50);
    assert.ok(g.limiti.length > 30);
    assert.ok(g.osservazione.length > 100);
    assert.notEqual(g.osservazione, it.geometry.byId[g.id].osservazione);
    assert.equal(g.sceneSha256, it.geometry.byId[g.id].sceneSha256);
  }
  assert.match(en.profile.teaching[0].title, /Information|Informatics|Mathematics/);
});
test('Italian epigraphs are complete labelled translations; English sources retain originals', () => {
  const examples = {
    platone: ['principio sovrano', 'Mind, the ruling power'],
    wheeler: ['ogni particella', 'every particle'],
    engel: ['anni più appassionati', 'most passionate years'],
  };
  for (const q of it.epigraphs) {
    const original = en.epigraphs.find(x => x.id === q.id);
    assert.ok(original);
    assert.notEqual(q.quote, original.quote);
    assert.ok(q.quote.length > 140);
    assert.ok(original.quote.length > 100);
    assert.match(q.quote, new RegExp(examples[q.id][0]));
    assert.match(original.quote, new RegExp(examples[q.id][1]));
    assert.match(q.source, /traduzione italiana/i);
    assert.ok(!q.quote.includes('[...]'));
  }
});
test('English article preserves seven source figures and nineteen bibliography entries', () => {
  const a = en.posts.find(p => p.id === 'colpire-i-nervi-del-sistema');
  const original = it.posts.find(p => p.id === a.id);
  assert.match(a.title, /Striking the Nerves/);
  assert.ok(a.body.split(/\s+/).length > 4000);
  const figures = s => [...s.matchAll(/media\/images\/colpire-nervi-fig-[^\s)]+/g)].map(m => m[0]);
  const localised = figures(a.body);
  assert.deepEqual(
    localised,
    figures(original.body).map(f => f.replace('.png', '-en.png')),
  );
  assert.equal(localised.length, 7);
  for (const figure of localised) assert.ok(fs.existsSync(path.join(root, 'public', figure)));
  for (let n = 1; n <= 19; n++) assert.ok(a.body.includes('[' + n + ']'), n);
  assert.equal(a.pdf, original.pdf);
});
test('language controls link to the same page and identify target language', () => {
  const p = page(it, 'cv.html');
  const a = languageSwitch(it, p),
    b = languageSwitch(en, p);
  assert.match(a, /href="en\/cv.html"[^>]*lang="en" hreflang="en"/);
  assert.match(b, /href="\.\.\/cv.html"/);
  assert.match(a, /aria-current="true"/);
  assert.doesNotMatch(a, /flag|bandiera/);
});
test('English resource prefixes never rewrite data-viewer-src or model identity', () => {
  const s =
    '<img src="media/images/a.jpg"><a href="media/docs/a.pdf">PDF</a><dialog data-viewer-src="assets/viewer.js" data-scene="geometry/scenes/gyroid.bin">';
  const out = prefixResources(s, 'en');
  assert.match(out, /src="\.\.\/media\/images\/a.jpg"/);
  assert.match(out, /href="\.\.\/media\/docs\/a.pdf"/);
  assert.match(out, /data-viewer-src="assets\/viewer.js"/);
  assert.doesNotMatch(out, /data-viewer-src="\.\./);
});
test('HTML localisation translates attributes and leaves script and formula/code data unchanged', () => {
  const s =
    '<button aria-label="Chiudi ricerca">Didattica</button><script>const s="Didattica";</script><pre>cos(x)+sin(y)</pre>';
  const out = localiseHtml(s, en);
  assert.match(out, />Teaching<\/button>/);
  assert.match(out, /<script>const s="Didattica";<\/script>/);
  assert.match(out, /<pre>cos\(x\)\+sin\(y\)<\/pre>/);
});
test('editing only an English Markdown file updates EN without altering IT', () =>
  fixture(d => {
    const f = path.join(d, 'content/markdown/en/homepage.md'),
      originalIT = loadContent(d).home.ricercaAttuale;
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('cybersecurity', 'cybersecurity EDITTEST'));
    assert.match(page(loadContent(d, { language: 'en' }), 'index.html').body, /EDITTEST/);
    assert.equal(loadContent(d).home.ricercaAttuale, originalIT);
  }));
test('English Markdown hostile markup is escaped, not executed', () =>
  fixture(d => {
    const f = path.join(d, 'content/markdown/en/homepage.md');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('cybersecurity', '<script>alert(77)</script>'));
    const out = page(loadContent(d, { language: 'en' }), 'index.html').body;
    assert.match(out, /&lt;script&gt;alert\(77\)&lt;\/script&gt;/);
    assert.ok(!out.includes('<script>alert(77)</script>'));
  }));
test('Italian-only articles with chapters and travel diaries link back to the original', () =>
  fixture(d => {
    for (const folder of ['posts', 'viaggi'])
      fs.rmSync(path.join(d, 'content/markdown/en', folder, 'test-new.md'), { force: true });
    fs.writeFileSync(
      path.join(d, 'content/markdown/posts/test-new.md'),
      '---\ntitle: Articolo nuovo\ndate: 2026-11-01\ncategory: Analisi\nexcerpt: Nuovo testo\ndraft: false\n---\n\n## Inizio\n\nTesto sorgente.\n\n## Fine\n\nTesto conclusivo.',
    );
    fs.writeFileSync(
      path.join(d, 'content/markdown/viaggi/test-new.md'),
      '---\ntitle: Una passeggiata\ndate: 2026-11-01\nkind: Escursione\nplace: Milano\nexcerpt: Nuovo diario\ndraft: false\n---\n\nAppunti di viaggio.',
    );
    const data = loadContent(d, { language: 'en' }),
      originals = renderPages(loadContent(d)),
      translations = renderPages(data);
    assert.ok(data.posts.find(p => p.id === 'test-new').translationMissing);
    assert.ok(data.travels.find(p => p.id === 'test-new').translationMissing);
    assert.match(originals.find(p => p.file === 'articolo-test-new.html').body, /id="capitolo-2"/);
    assert.match(translations.find(p => p.file === 'articolo-test-new.html').body, /not yet been provided/);
    checkLanguagePairs(d, originals, translations, data);
  }));
test('an English Markdown counterpart for a new post works without JavaScript edits', () =>
  fixture(d => {
    fs.writeFileSync(
      path.join(d, 'content/markdown/posts/test-new.md'),
      '---\ntitle: Articolo nuovo\ndate: 2026-11-01\ncategory: Analisi\nexcerpt: Nuovo testo\ndraft: false\n---\n\nTesto sorgente.',
    );
    fs.writeFileSync(
      path.join(d, 'content/markdown/en/posts/test-new.md'),
      '---\ntitle: New article\ncategory: Analysis\nexcerpt: New text\n---\n\nEnglish body.',
    );
    const p = page(loadContent(d, { language: 'en' }), 'articolo-test-new.html');
    assert.equal(p.title, 'New article');
    assert.match(p.body, /English body/);
    assert.doesNotMatch(p.body, /not yet been provided/);
  }));
test('unsupported languages and duplicate translation sections fail clearly', () => {
  assert.throws(() => loadContent(root, { language: 'xx' }), /Unsupported language/);
  const tmp = path.join(os.tmpdir(), 'mdc-dup-' + process.pid + '.md');
  try {
    fs.writeFileSync(tmp, '## title\nOne\n## title\nTwo');
    assert.throws(() => sections(tmp), /Duplicate/);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
});

test('the English PDF index and search use localised titles with identical destinations', () => {
  const file = 'corso-quantum-post-quantum-computing-2026-2027.html';
  const course = pe.find(p => p.file === file);
  const rows = searchEntries(en).filter(r => r.url.startsWith(file + '#argomento-'));
  assert.equal(rows.length, en.studyGuide.modules.flatMap(m => m.chapters).length);
  for (const module of en.studyGuide.modules)
    for (const chapter of module.chapters) {
      const anchor = `argomento-${module.id}-${chapter.page}`;
      assert.ok(course.body.includes('id="' + anchor + '"'));
      assert.equal(rows.find(r => r.url.endsWith('#' + anchor))?.title, chapter.titleEn);
    }
  assert.match(course.body, />Waves and interference<\/span>/);
  assert.match(course.body, /Italian and English editions of the slides have the same pages/);
  assert.doesNotMatch(course.body, />Onde e interferenza<\/span>/);
});
test('the course page says where its PDFs and its lessons open', () => {
  const file = 'corso-quantum-post-quantum-computing-2026-2027.html';
  for (const [pages, note] of [
    [pi, /I PDF si aprono in una nuova scheda, le lezioni nella finestra del sito\./],
    [pe, /PDFs open in a new tab, lessons in the window of this site\./],
  ]) {
    const { body } = pages.find(p => p.file === file);
    assert.match(body, note);
    const pdf = body.match(/<a [^>]*href="[^"]*\.pdf(?:#[^"]*)?"[^>]*>/g);
    assert.ok(pdf.length > 90);
    for (const link of pdf) assert.match(link, /target="_blank"|download/);
  }
});
test('page metadata is localised before it enters the structured data and share card', () => {
  const travel = pe.find(p => p.file === 'viaggi.html');
  const record = JSON.parse(
    structuredData(en, travel, 'https://marzione00.github.io/Personal_web_page/en/viaggi.html'),
  );
  assert.equal(record.inLanguage, 'en');
  assert.equal(record.description, 'Travel diaries, walks and photo albums.');
  assert.match(record.name, /Travel/);
  const teaching = pe.find(p => p.file === 'didattica.html');
  assert.equal(teaching.title, 'Teaching');
  assert.match(teaching.description, /Public courses/);
});

test('the bilingual essay exposes all twelve plates and five experiments in the normal blog routes', () => {
  const slug = 'il-pessimo-rapporto-fra-l-ia-e-il-pensiero-umano',
    url = 'articolo-' + slug + '.html';
  for (const [data, pages, opening, first] of [
    [it, pi, 'nove mattonelle', 'Come sale la scala dei primi'],
    [en, pe, 'Nine tiles', 'How the prime-counting staircase rises'],
  ]) {
    const entry = data.posts.find(post => post.id === slug),
      body = pages.find(p => p.file === url).body;
    assert.ok(entry && !entry.draft && !entry.translationMissing);
    assert.ok(body.includes(opening) && body.includes(first));
    assert.equal((body.match(/id="pensiero-fig-\d+"/g) || []).length, 12);
    assert.equal((body.match(/data-essay-experiment="/g) || []).length, 5);
    assert.ok(body.includes('media/docs/' + slug + '-tavole.pdf'));
    assert.ok(pages.find(p => p.file === 'blog.html').body.includes('href="' + url + '"'));
    assert.ok(searchEntries(data).some(entry => entry.url === url));
  }
});

test('the branch essay links both language editions to every chapter, plate and coastline experiment', () => {
  const slug = 'la-liberta-dei-rami',
    url = 'articolo-' + slug + '.html';
  for (const [data, pages, title, tag] of [
    [it, pi, 'La libertà dei rami', 'Frattali'],
    [en, pe, 'The Freedom of Branches', 'Fractals'],
  ]) {
    const post = data.posts.find(p => p.id === slug);
    assert.ok(post && !post.draft && !post.translationMissing);
    assert.equal(post.title, title);
    assert.ok(post.tags.includes(tag));
    const article = pages.find(p => p.file === url),
      search = searchEntries(data);
    assert.equal(article.title, title);
    assert.ok(pages.find(p => p.file === 'blog.html').body.includes('href="' + url + '"'));
    const headings = search.filter(entry => entry.url.startsWith(url + '#capitolo-'));
    const figures = search.filter(entry => entry.url.startsWith(url + '#figura-'));
    assert.equal(headings.length, 7);
    assert.deepEqual(
      figures.map(entry => entry.url),
      Array.from({ length: 16 }, (_, n) => url + '#figura-' + (n + 1)),
    );
    assert.match(headings[0].title, /Mandelbrot/);
    assert.match(figures[0].title, /Koch/);
    const coast = search.filter(entry => entry.url === url + '#misura-costa');
    assert.equal(coast.length, 1);
    assert.equal(coast[0].kind, data.language === 'en' ? 'Interactive experiment' : 'Esperimento interattivo');
    assert.ok(coast[0].keywords.includes(data.language === 'en' ? 'Divider opening' : 'Apertura del compasso'));
    const fine = article.body.match(/<polyline class="coast-fine" points="([^"]+)"/)[1].split(' ');
    const coarse = article.body.match(/<polyline class="coast-coarse" points="([^"]+)"/)[1].split(' ');
    assert.equal(fine.length, 33);
    assert.deepEqual(
      coarse,
      fine.filter((_, i) => i % 8 === 0),
    );
    assert.ok(
      article.body.includes(data.language === 'en' ? 'Schematic coastline from A to B' : 'Costa schematica da A a B'),
    );
    assert.match(article.body, /data-ruler-input/);
    for (const { url: target } of [...headings, ...figures, ...coast])
      assert.ok(article.body.includes('id="' + target.split('#')[1] + '"'));
    assert.equal((article.body.match(/data-copy-figure/g) || []).length, 17);
    assert.doesNotMatch(article.body, /<(?:iframe|object|script)\b|\s(?:style|onclick)=/i);
  }
});

test('the modelling essay links its two views, citations and reading routes in both languages', () => {
  const slug = 'larte-di-semplificare-la-realta',
    url = 'articolo-' + slug + '.html';
  for (const [data, pages, title, figureTerm] of [
    [it, pi, 'L’arte di semplificare la realtà', 'mucca sferica'],
    [en, pe, 'The Art of Simplifying Reality', 'spherical cow'],
  ]) {
    const body = pages.find(page => page.file === url).body;
    const post = data.posts.find(post => post.id === slug);
    assert.equal(post.title, title);
    assert.ok(!post.draft && !post.translationMissing);
    assert.equal((body.match(/<figure\b[^>]*id="mucca-sferica"/g) || []).length, 1);
    assert.equal((body.match(/<input\b[^>]*type="radio"[^>]*>/g) || []).length, 2);
    for (let n = 1; n <= 9; n++) {
      assert.ok(body.includes('href="' + url + '#modello-fonte-' + n + '"'));
      assert.ok(body.includes('id="modello-fonte-' + n + '"'));
    }
    assert.ok(body.includes('href="articolo-la-liberta-dei-rami.html"'));
    const search = searchEntries(data);
    const target = search.filter(item => item.url === url + '#mucca-sferica');
    assert.equal(target.length, 1);
    assert.ok(target[0].keywords.toLowerCase().includes(figureTerm));
    assert.equal(search.filter(item => item.url.startsWith(url + '#capitolo-')).length, 4);
    const blog = pages.find(page => page.file === 'blog.html').body;
    assert.ok(blog.includes('href="' + url + '"'));
    const latest = data.posts.find(item => !item.draft && item.id !== 'lequilibrio-sul-tappetino');
    assert.ok(pages.find(page => page.file === 'index.html').body.includes('href="articolo-' + latest.id + '.html"'));
  }
});
