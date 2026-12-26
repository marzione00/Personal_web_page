import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { loadLabPanels, labPanelsPage, labTopics } from '../src/lab-panels.mjs';
import { moduleSites, renderTeachingApps } from '../src/teaching-apps.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { searchEntries } from '../src/search.mjs';
import { flat } from './flat.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const count = (html, pattern) => (html.match(pattern) || []).length;
const anchors = html => [...html.matchAll(/<a[^>]+data-app-launch[^>]+>/g)].map(m => m[0]);

for (const language of ['it', 'en']) {
  const data = loadContent(root, { language }),
    html = labPanelsPage(data),
    active = data.teachingApps.filter(app => app.enabled);

  test(language + ' · every active laboratory has one panel under the theme that lists it', () => {
    const topics = labTopics(data);
    assert.deepEqual(topics.flatMap(t => t.apps.map(a => a.id)).sort(), active.map(a => a.id).sort());
    assert.equal(count(html, /class="lab-topic"/g), topics.length);
    for (const { theme, apps } of topics) {
      const section = html.split(`class="lab-topic" data-hue="${theme.id}"`)[1].split('</section>')[0];
      assert.ok(section.includes(theme.name));
      for (const app of apps) {
        const panel = data.labPanels.find(p => p.app === app.id),
          markup = section.split(`id="mission-${app.id}"`)[1].split('</article>')[0];
        assert.ok(markup.includes(`data-object-mesh="oggetto-${panel.object}"`), app.id);
        assert.ok(markup.includes(panel.question[language].replace(/'/g, '&#39;')), app.id);
        assert.equal(count(markup, /data-lab-model=/g), panel.model ? 1 : 0);
        assert.equal(anchors(markup).length, panel.routes.length + 1);
      }
    }
    // The shelf shows each of them with its picture, and GAIA beside them.
    const shelf = html.split('class="lab-shelf"')[1].split('</ul>')[0];
    for (const app of active) assert.ok(shelf.includes(`href="#mission-${app.id}"`), app.id);
    assert.match(shelf, />GAIA</);
    assert.doesNotMatch(html, /<canvas|<script|<iframe|style=|onclick=/);
  });

  test(language + ' · every entry stays inside its laboratory and in the language of the page', () => {
    for (const link of anchors(html)) {
      const href = link.match(/href="([^"]+)"/)[1],
        app = active.find(a => a.id === link.match(/data-launch-id="([^"]+)"/)[1]);
      assert.ok(href.startsWith(app.url), href);
      assert.doesNotMatch(link, /target=/);
      assert.equal(/\/en\//.test(href), language === 'en' && app.interfaceLanguage === 'it-en', href);
    }
  });

  test(language + ' · the page has one title, one launch dialog and a single entry in the search', () => {
    const pages = renderPages(data),
      page = pages.find(p => p.file === 'laboratori.html');
    const whole = shellHtml({ data, page, css: '', js: '', csp: '' });
    assert.equal(page.section, 'didattica.html');
    // One name for the collection, everywhere and in both languages.
    assert.equal(page.title, 'Artes');
    for (const p of pages) assert.doesNotMatch(p.body, />\s*(Laboratori|Laboratories)\s*</i, p.file);
    assert.match(whole, />Artes<\/a>/);
    for (const app of active) assert.ok(page.description.includes(app.title));
    assert.equal(count(whole, /data-app-launch-dialog/g), 1);
    assert.equal(count(whole, /<h1[ >]/g), 1);
    const home = pages.find(p => p.file === 'index.html').body;
    assert.match(home, /href="laboratori.html"/);
    for (const app of active) assert.ok(home.includes(app.title));
    const rows = searchEntries(data);
    assert.equal(rows.filter(r => r.url === 'laboratori.html').length, 1);
    for (const app of active)
      assert.equal(rows.filter(r => r.url === 'didattica.html#laboratorio-' + app.id).length, 1);
  });
}

test('published addresses of the first three laboratories keep working', () => {
  const html = labPanelsPage(loadContent(root));
  for (const id of ['quantum-lab', 'geostat-lab', 'sistemi-lab']) assert.ok(html.includes(`id="mission-${id}"`));
  // Ars Computandi Quantica has taken the place of Quantum Lab: the old anchor is inside its panel and its card.
  assert.match(
    html,
    /<div class="lab-panel-copy"><span id="mission-quantum-lab"><\/span>\s*<h3 id="mission-title-ars-computandi-quantica">/,
  );
  const cards = renderTeachingApps(loadContent(root));
  assert.match(cards, /id="laboratorio-ars-computandi-quantica"><span id="laboratorio-quantum-lab"><\/span>/);
});

test('a laboratory without a panel or without a theme stops the build', () => {
  const data = loadContent(root);
  assert.throws(() => labTopics({ ...data, labPanels: data.labPanels.slice(1) }), /manca il pannello/);
  const items = data.themes.items.map(theme => ({ ...theme, labs: [] }));
  assert.throws(() => labTopics({ ...data, themes: { ...data.themes, items } }), /un solo tema/);
});

test('the catalogue rejects foreign destinations, unknown models and missing translations', () => {
  const source = fs.readFileSync(path.join(root, 'content/lab-panels.json'), 'utf8'),
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'panels-'));
  fs.mkdirSync(path.join(folder, 'content'));
  try {
    for (const change of [
      d => (d.panels[1].app = d.panels[0].app),
      d => (d.panels[0].object = 'inesistente'),
      d => (d.panels[0].model = 'inesistente'),
      d => (d.panels[0].extra = true),
      d => delete d.panels[0].question.en,
      d => delete d.panels[0].routes[0].title.en,
      d => (d.panels[0].routes = []),
      d => (d.panels[0].routes[1].target = d.panels[0].routes[0].target),
      ...['https://example.com', '//example.com', '../altro.html', 'javascript:alert(1)', ''].map(
        value => d => (d.panels[0].routes[0].target = value),
      ),
    ]) {
      const data = JSON.parse(source);
      change(data);
      fs.writeFileSync(path.join(folder, 'content/lab-panels.json'), JSON.stringify(data));
      assert.throws(() => loadLabPanels(folder), /Pannelli dei laboratori:/);
    }
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('panel styles take their colours from the page and the theme', () => {
  for (const file of ['lab-panels.css', 'lab-models.css']) assert.doesNotMatch(flat(file), /:[^;{}]*#[0-9a-f]{3,8}\b/i);
});

test('the window of the modules may show every module of the menu and nothing else', () => {
  const data = loadContent(root),
    sites = moduleSites(data),
    nav = shellHtml({ data, page: renderPages(data)[0], css: '', js: '', csp: '' }).match(
      /<nav class="nav"[\s\S]*?<\/nav>/,
    )[0],
    entries = [...nav.matchAll(/<a href="(https:[^"]+)"([^>]*)>/g)];
  assert.ok(entries.length >= data.teachingApps.filter(app => app.enabled).length);
  for (const [, href, attributes] of entries) {
    assert.match(attributes, /data-launch-id="[a-z0-9-]+"/, href);
    assert.ok(
      sites.some(site => href.startsWith(site)),
      href,
    );
  }
  for (const site of sites) {
    assert.match(site, /^https:\/\/[^/]+\/[^/]+\/$/, site);
    assert.ok(!data.site.siteUrl?.startsWith(site) && !site.includes('Personal_web_page'), site);
  }
});
test('the class that hides a label from view exists in the style sheets', () => {
  const css = fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.css'));
  assert.ok(css.some(f => /^\.visually-hidden \{/m.test(fs.readFileSync(path.join(root, 'src', f), 'utf8'))));
});
