import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadContent } from '../src/content.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { loadTeachingApps } from '../src/teaching-apps.mjs';
import { shareMetadata, ambientContext } from '../src/experience.mjs';
import { flat } from './flat.mjs';
const root = new URL('../', import.meta.url).pathname;
const dataset = (language = 'it') => {
  const d = loadContent(root, { language });
  d.teachingApps = loadTeachingApps(root, language);
  return d;
};
test('the homepage opens with the six themes, then the sections, recent research and writing', () => {
  const d = dataset(),
    h = renderPages(d)[0].body;
  const indexes = ['class="doors"', 'home-across', 'home-research', 'home-latest-post'].map(c => h.indexOf(c));
  assert.ok(indexes.every(i => i >= 0));
  assert.deepEqual(
    [...indexes].sort((a, b) => a - b),
    indexes,
  );
  assert.equal((h.match(/href="articolo-lequilibrio-sul-tappetino.html"/g) || []).length, 1);
  // Every active laboratory is in the row of its theme.
  for (const app of d.teachingApps.filter(app => app.enabled))
    assert.ok(h.includes(`<a href="${app.url}">${app.title}</a>`), app.id);
});
test('every quantum module has real activity URLs and offers both editions of its slides in both languages', () => {
  for (const language of ['it', 'en']) {
    const d = dataset(language),
      h = renderPages(d).find(p => p.file === 'corso-quantum-post-quantum-computing-2026-2027.html').body;
    assert.equal((h.match(/class="study-bridge"/g) || []).length, d.studyPaths.modules.length);
    for (const m of d.studyPaths.modules)
      for (const a of m.activities)
        assert.ok(
          h.includes(
            language === 'en'
              ? `https://marzione00.github.io/Ars_Computandi_Quantica/en/lab.html?module=${m.module}&amp;lesson=${a.lesson}"`
              : `https://marzione00.github.io/Ars_Computandi_Quantica/lab.html?modulo=${m.module}&amp;lezione=${a.lesson}"`,
          ),
        );
    const slides = d.teachingApps.find(app => app.id === 'lectiones').url + 'Slide/Modulo_';
    for (const { order } of d.lectures.filter(l => l.course === 'quantum-post-quantum-computing-2026-2027')) {
      const name = String(order).padStart(2, '0');
      for (const edition of ['', '_en'])
        assert.ok(
          h.includes(
            `class="button${(edition === '_en') === (language === 'en') ? ' primary' : ''}" href="${slides}${name}/Modulo_${name}${edition}.pdf"`,
          ),
        );
      assert.ok(h.includes(`href="${d.teachingApps.find(app => app.id === 'lectiones').url}#modulo/${order}"`));
    }
    assert.equal((h.match(/class="course-note"/g) || []).length, 1);
    assert.ok(
      h.includes(
        language === 'en'
          ? 'The Italian and English editions of the slides have the same pages'
          : 'Le due edizioni delle slide, italiana e inglese, hanno le stesse pagine',
      ),
    );
  }
});
test('reviewed publications expose existing summaries and retain full references in native disclosures', () => {
  for (const language of ['it', 'en']) {
    const d = dataset(language),
      h = renderPages(d).find(p => p.file === 'ricerca.html').body;
    const rows = new Map(
      [
        ...h.matchAll(
          /<article id="([^"]+)" class="publication-row publication-explained"[^>]*>([\s\S]*?)<\/article>/g,
        ),
      ].map(m => [m[1], m[2]]),
    );
    assert.equal(rows.size, d.publications.length);
    for (const { id, readingStatus } of d.publications) {
      const row = rows.get(id),
        reviewed = readingStatus === 'reviewed';
      assert.ok(row, id);
      assert.equal((row.match(/class="publication-contribution"/g) || []).length, reviewed ? 1 : 0, id);
      assert.equal((row.match(/<details class="publication-bibliographic"/g) || []).length, reviewed ? 1 : 0, id);
      assert.equal((row.match(/class="publication-pending"/g) || []).length, reviewed ? 0 : 1, id);
    }
  }
});
test('share metadata resolves exact same assets from root and English nested URLs', () => {
  for (const language of ['it', 'en']) {
    const d = dataset(language),
      pages = renderPages(d);
    for (const p of pages) {
      const canonical =
        'https://marzione00.github.io/Personal_web_page/' +
        (language === 'en' ? 'en/' : '') +
        (p.file === 'index.html' ? '' : p.file);
      const h = shareMetadata(d, p, canonical),
        url = h.match(/property="og:image" content="([^"]+)"/)[1];
      assert.ok(url.startsWith('https://marzione00.github.io/Personal_web_page/media/images/share/'));
      assert.ok(fs.existsSync(path.join(root, 'public', new URL(url).pathname.split('/Personal_web_page/')[1])));
      assert.match(h, /summary_large_image/);
    }
  }
});
test('shared bundles retain integrity and correct resource prefixes without inline duplication', () => {
  for (const language of ['it', 'en']) {
    const d = dataset(language),
      p = renderPages(d)[0],
      assets = {
        css: { src: 'assets/site-123.css', integrity: 'sha256-test' },
        js: { src: 'assets/site-456.js', integrity: 'sha256-test' },
      };
    const h = shellHtml({ data: d, page: p, css: 'CSS_PROBE', js: 'JS_PROBE', csp: "default-src 'none'", assets });
    assert.doesNotMatch(h, /CSS_PROBE|JS_PROBE|<style>/);
    assert.ok(h.includes(`src="${language === 'en' ? '../' : ''}assets/site-456.js"`));
    assert.match(h, /crossorigin="anonymous" defer/);
  }
});
test('header positioning has one owner and content never takes the modal top layer', () => {
  for (const file of ['site.css', 'visual.css', 'ambient.css', 'identity.css'])
    assert.doesNotMatch(
      fs.readFileSync(path.join(root, 'src', file), 'utf8'),
      /\.(?:header-inner|header-tools|language-switch|menu-button)\s*\{/,
    );
  const h = flat('header.css');
  assert.match(h, /--layer-header:3/);
  assert.match(h, /--layer-content:1/);
  assert.doesNotMatch(h, /position:absolute;top:9px/);
  assert.equal(ambientContext('corso-quantum-post-quantum-computing-2026-2027.html'), 'quantum');
  assert.equal(ambientContext('geometrie.html'), 'geometry');
});
