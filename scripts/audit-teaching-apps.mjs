/** Check what a visitor reaches from Teaching, the laboratories page and the search index. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compactCss, compactJs } from './compact.mjs';
import { loadContent } from '../src/content.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { labTopics } from '../src/lab-panels.mjs';
import { escapeHtml } from '../src/safety.mjs';
import { searchEntries } from '../src/search.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(root, process.argv[2] || 'dist');
const built = fs.existsSync(output);
if (process.argv[2]) assert.ok(built, 'Cartella di build assente: ' + output);
const read = file => fs.readFileSync(file, 'utf8');
const occurrences = (s, fragment) => s.split(fragment).length - 1;
assert.doesNotMatch(read(path.join(root, 'src/app.js')), /data-app-launch-overlay/);
assert.doesNotMatch(read(path.join(root, 'src/site.css')), /\.linked-apps-section\s*\{/);
// The menu names every laboratory in every page: here only the body of the page counts.
const links = html => [...html.slice(html.indexOf('<main')).matchAll(/<a\b[^>]*>/g)].map(m => m[0]);

function verifyPages(data, teaching, hub) {
  const teachingLinks = links(teaching),
    hubLinks = links(hub);
  const search = searchEntries(data);
  for (const html of [teaching, hub]) {
    assert.equal(occurrences(html, 'data-app-launch-dialog'), 1, 'Il terminale di ingresso deve essere unico.');
    assert.doesNotMatch(html, /<iframe\b|data-app-launch-overlay|data-launch-sequence|nuovo-laboratorio/);
  }
  assert.equal(occurrences(teaching, 'id="tm-apps-title"'), 1);
  // Every active laboratory stands under one theme; labTopics refuses missing or repeated ones.
  assert.equal(occurrences(hub, 'class="lab-topic"'), labTopics(data).length);
  for (const app of data.teachingApps.filter(a => a.enabled)) {
    const card = 'laboratorio-' + app.id,
      mission = 'mission-' + app.id;
    assert.equal(occurrences(teaching, 'id="' + card + '"'), 1);
    assert.equal(search.filter(row => row.url === 'didattica.html#' + card && row.title === app.title).length, 1);
    const panel = data.labPanels.find(p => p.app === app.id);
    assert.equal(occurrences(hub, 'id="' + mission + '"'), 1);
    assert.ok(hub.split('id="' + mission + '"')[1].includes('data-object-mesh="oggetto-' + panel.object + '"'));
    if (panel.model) assert.equal(occurrences(hub, 'data-lab-model="' + panel.model + '"'), 1);
    const launch = app.launch === 'terminal' ? ' data-launch-id="' + app.id + '"' : '';
    const entry = 'href="' + app.url + '"';
    for (const anchors of [teachingLinks, hubLinks]) {
      const matches = anchors.filter(a => a.includes(entry) && (!launch || a.includes(launch)));
      assert.equal(matches.length, 1, 'Ingresso non univoco: ' + app.title);
      assert.doesNotMatch(matches[0], /\btarget=/);
    }
    for (const route of panel.routes) {
      const target = typeof route.target === 'string' ? route.target : route.target[data.language];
      const href = 'href="' + escapeHtml(new URL(target, app.url).href) + '"';
      assert.equal(
        hubLinks.filter(a => a.includes(href) && (!launch || a.includes(launch))).length,
        1,
        'Percorso mancante: ' + href,
      );
    }
  }
}

function verifyBundle(html, documentPath, pattern, source) {
  const match = html.match(pattern);
  assert.ok(match, 'Bundle condiviso mancante: ' + documentPath);
  const bundle = read(path.resolve(path.dirname(documentPath), match[1]));
  // The build compacts every source: compare what it writes.
  const compact = source.endsWith('.css') ? compactCss : compactJs;
  const component = compact(read(path.join(root, 'src', source))).trim();
  assert.equal(occurrences(bundle, component), 1, 'Registrazione nel bundle: ' + source);
}

for (const language of ['it', 'en']) {
  const data = loadContent(root, { language });
  const pages = renderPages(data);
  const names = ['didattica.html', 'laboratori.html'];
  const markup = names.map(name => {
    const page = pages.find(row => row.file === name);
    assert.ok(page, 'Pagina mancante: ' + name);
    return shellHtml({ data, page, css: '', js: '', csp: '' });
  });
  verifyPages(data, ...markup);
  if (built) {
    const files = names.map(name => path.join(output, language === 'it' ? '' : 'en', name));
    const rendered = files.map(read);
    verifyPages(data, ...rendered);
    verifyBundle(rendered[1], files[1], /<script\b[^>]*src="([^"]*\/site-[^"]+)"/, 'teaching-app-launch.js');
    verifyBundle(
      rendered[1],
      files[1],
      /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]*\/site-[^"]+)"/,
      'teaching-apps.css',
    );
  }
  console.log('OK ' + language + ' · didattica, percorsi, ricerca e terminale' + (built ? ' · bundle verificati' : ''));
}
const cv = path.join(root, 'public/media/docs/CV_Marzio_De_Corato.pdf');
if (fs.existsSync(cv))
  assert.ok(!fs.readFileSync(cv).includes(Buffer.from('CV placeholder')), 'CV provvisorio presente');
