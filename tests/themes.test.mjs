import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { loadContent } from '../src/content.mjs';
import { mainNav, renderPages, shellHtml } from '../src/render.mjs';
import { benchArte, themeModules, themeEntry, themeHue } from '../src/themes.mjs';
import { themeIds } from '../src/theme-index.mjs';
import { objectIds } from '../src/objects/index.mjs';
import { ambientContext } from '../src/experience.mjs';
import { flat } from './flat.mjs';

const root = new URL('../', import.meta.url).pathname,
  read = f => fs.readFileSync(root + f, 'utf8');
const outline = {};
for (const language of ['it', 'en']) {
  const data = loadContent(root, { language }),
    pages = new Map(renderPages(data).map(p => [p.file, p.body])),
    home = pages.get('index.html');
  const all = themeIds.map(id => pages.get(id + '.html')).join('\n');

  test(language + ' · six themes open from the home, the header and their own page', () => {
    assert.deepEqual(
      [...home.matchAll(/class="door-link" href="([^"]+)"/g)].map(m => m[1]),
      themeIds.map(id => id + '.html'),
    );
    for (const id of themeIds) {
      const html = shellHtml({
        data,
        page: { file: id + '.html', title: id, description: id, body: pages.get(id + '.html') },
        css: '',
        js: '',
        csp: "default-src 'none'",
      });
      const nav = html.match(/<nav class="nav"[\s\S]*?<\/nav>/)[0];
      // The sections, the themes and, under each theme, its active laboratories and the links it adds.
      const modules = data.themes.items.flatMap(theme => themeModules(theme, data));
      assert.equal((nav.match(/<a /g) || []).length, themeIds.length + mainNav.length + modules.length);
      for (const app of data.teachingApps.filter(app => app.enabled))
        assert.ok(
          nav.includes(`href="${app.url}"`) && nav.replace(/<\/?span>/g, '').includes(`>${app.title}</a>`),
          app.id,
        );
      assert.deepEqual(
        [...nav.matchAll(/href="([^"]+)"[^>]* aria-current="page"/g)].map(m => m[1]),
        [id + '.html'],
      );
      assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
      assert.match(html, new RegExp(`<body [^>]*data-hue="${id}"`));
    }
  });
  test(language + ' · every object has one place, with its picture, explanation, formula and tools', () => {
    assert.deepEqual([...all.matchAll(/data-bench-object="([^"]+)"/g)].map(m => m[1]).sort(), [...objectIds].sort());
    for (const id of themeIds) {
      const body = pages.get(id + '.html'),
        objects = [...body.matchAll(/<article class="bench-object( is-current)?"[\s\S]*?<\/article>/g)];
      assert.deepEqual(
        objects.map(m => Boolean(m[1])),
        objects.map((_, i) => !i),
      );
      for (const [html] of objects)
        for (const part of [
          '<img src="media/images/oggetti/',
          'data-object-mesh="',
          '<math ',
          'class="text-link"',
          'data-bench-spin',
          'data-bench-next',
        ])
          assert.ok(html.includes(part), id + ' ' + part);
      assert.equal((body.match(/role="tab"/g) || []).length, 3);
      assert.equal((body.match(/data-bench-panel/g) || []).length, 3);
    }
  });
  test(language + ' · no course, laboratory, publication, topic or essay is left out of the themes', () => {
    const wanted = [
      ...data.courses.map(x => `corso-${x.id}.html`),
      ...data.teachingApps.filter(x => x.enabled).map(x => x.url),
      ...data.teachingFeatures.map(x => x.url),
      ...data.publications.map(x => 'ricerca.html#' + x.id),
      ...data.research.areas.map(x => `tema-${x.id}.html`),
      ...data.posts.map(x => `articolo-${x.id}.html`),
    ];
    for (const href of wanted) assert.ok(all.includes(`href="${href}"`), href);
  });
  test(language + ' · courses, essays and topics lead back to their theme', () => {
    for (const [file, theme] of [
      ['articolo-lequilibrio-sul-tappetino.html', 'corpo'],
      ['tema-cybersecurity.html', 'sistemi'],
      ['corso-matematica-i-informatica-2025-26.html', 'terra'],
    ])
      assert.match(pages.get(file), new RegExp(`<nav class="theme-return"[\\s\\S]*href="${theme}\\.html"`));
    assert.ok(!pages.get('cv.html').includes('theme-return'));
    assert.deepEqual(
      [
        'articolo-solarwinds-e-la-vulnerabilita-degli-stati-digitali.html',
        'tema-fisica-nanostrutture.html',
        'terra.html',
        'ricerca.html',
      ].map(file => themeHue(file, data)),
      ['sistemi', 'quanti', 'terra', ''],
    );
  });
  test(language + ' · every module of the Artes opens the path of its theme, with its own pages and readings', () => {
    for (const theme of data.themes.items) {
      const path = pages.get(theme.file).split('data-bench-panel>')[1],
        cards = [...path.matchAll(/<section class="bench-arte">[\s\S]*?<\/section>/g)].map(m => m[0]),
        modules = themeModules(theme, data);
      assert.ok(path.indexOf('bench-arte') < path.indexOf('bench-rows'), theme.id);
      assert.equal(cards.length, modules.length, theme.id);
      for (const { title, href } of modules) {
        const card = cards.find(html => html.includes(`<strong>${title}</strong>`));
        assert.ok(card?.includes(`class="bench-arte-head" href="${href}"`), title);
        assert.match(card, /<ul class="bench-modules"><li><a href="https:/, title);
      }
      for (const step of theme.path)
        for (const id of step.objects || []) assert.ok(theme.objects.includes(id), `${theme.id}: ${id}`);
      const everything = pages.get(theme.file).split('data-bench-panel>')[3];
      for (const id of theme.labs)
        for (const { title } of data.labPanels.find(x => x.app === id).routes)
          assert.ok(everything.includes(`>${title[language].replaceAll('&', '&amp;')}</a>`), title[language]);
    }
  });
  test(language + ' · unknown references stop the build', () => {
    assert.throws(() => benchArte({ arte: 'sistemi-lab', modules: ['#/m/99'] }, data), /Riferimento sconosciuto/);
    assert.throws(() => benchArte({ arte: 'nome' }, data), /non ha sottotitolo/);
    for (const ref of ['oggetto:nessuno', 'pub:pub-99', 'atlante:nessuno', 'niente', 'altro:cosa'])
      assert.throws(() => themeEntry(ref, data), /Riferimento sconosciuto/);
  });
  outline[language] = themeIds.map(id => [...pages.get(id + '.html').matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
}
test('both languages share the same anchors in every theme', () => assert.deepEqual(outline.it, outline.en));
test('each theme gives the cascade its own formulas and family', () => {
  const seen = new Set();
  for (const theme of loadContent(root).themes.items) {
    assert.equal(ambientContext(theme.file), theme.context);
    seen.add(theme.context);
    assert.ok(flat('matrix-rain.js').includes(theme.context + ':['), theme.context);
  }
  assert.ok(seen.size >= 6);
});
test('typefaces are local, licensed, complete and declared once', () => {
  const css = flat('fonts.css'),
    folder = root + 'public/assets/fonts/',
    files = fs.readdirSync(folder);
  const used = [...css.matchAll(/url\("fonts\/([^"]+)"\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(used)].sort(), files.filter(f => f.endsWith('.woff2')).sort());
  for (const family of ['chakra-petch', 'ibm-plex', 'source-sans-3', 'iosevka'])
    assert.match(read(`public/assets/fonts/licenza-${family}.txt`), /^(?:©|Copyright)[\s\S]*SIL OPEN FONT LICENSE/i);
  assert.equal(
    new Set(
      files.map(f =>
        createHash('sha256')
          .update(fs.readFileSync(folder + f))
          .digest('hex'),
      ),
    ).size,
    files.length,
  );
  // Weight ranges that overlap only in part would hide the other files of the family.
  const ranges = [...css.matchAll(/font-family:"([^"]+)";font-weight:(\d+) (\d+);font-style:(\w+)/g)].map(m => [
    m[1] + m[4],
    +m[2],
    +m[3],
  ]);
  for (const [family, a, b] of ranges)
    for (const [other, c, d] of ranges) if (family === other) assert.ok((a === c && b === d) || b < c || d < a, family);
  assert.doesNotMatch(css, /https?:/);
});
