import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { meshCatalog } from '../src/mesh-studies.mjs';
import { renderPages } from '../src/render.mjs';
import { searchEntries } from '../src/search.mjs';
import { objectGroups } from '../src/object-studies.mjs';
import { objectIds } from '../src/objects/index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const placements = {
  index: ['basalto'],
  cv: ['cresta'],
  risorse: ['dune'],
  viaggi: ['arco'],
  blog: ['frangente'],
  ricerca: ['costa'],
  didattica: ['elicoide'],
  manifold: ['trifoglio'],
  esperimenti: ['interferenza', 'vortice'],
  contatti: ['membrana'],
};
for (const language of ['it', 'en']) {
  const data = loadContent(root, { language });
  const pages = new Map(renderPages(data).map(p => [p.file, p.body]));
  const atlas = pages.get('geometrie.html');
  const ids = html => [...html.matchAll(/data-mesh-open="([a-z]+)"/g)].map(m => m[1]);

  test(language + ' · full mesh catalogue across the atlas and related pages', () => {
    assert.equal(meshCatalog.length, 13);
    assert.deepEqual(
      ids(atlas),
      meshCatalog.map(m => m.id),
    );
    for (const id of Object.values(placements).flat()) assert.ok(ids(atlas).includes(id), id);
    assert.equal((atlas.match(/class="mesh-group"/g) || []).length, 3 + objectGroups.length);
    assert.equal((atlas.match(/data-geometry="/g) || []).length, 28);
    for (const [section, expected] of Object.entries(placements)) {
      const page = pages.get(section + '.html');
      assert.deepEqual(ids(page), expected);
      for (const id of expected) assert.ok(page.includes('href="geometrie.html#maglia-' + id + '"'));
    }
    assert.doesNotMatch(pages.get('index.html'), /data-geometry=|carbon-collection|portal-art/);
    assert.ok(pages.get('index.html').includes('href="geometrie.html"'));
    assert.ok(pages.get('esperimenti.html').includes('data-mesh-open="vortice"'));
  });
  test(language + ' · all mesh studies have a localized fallback, a permalink and a search result', () => {
    assert.ok(atlas.includes('data-atlas-filter'));
    assert.equal((atlas.match(/data-model-family="/g) || []).length, 29 + meshCatalog.length + objectIds.length);
    assert.equal((atlas.match(/class="mesh-equation"/g) || []).length, meshCatalog.length + objectIds.length);
    assert.equal((atlas.match(/<math xmlns=/g) || []).length >= meshCatalog.length + objectIds.length, true);
    const results = searchEntries(data).filter(x => x.url.startsWith('geometrie.html#maglia-'));
    assert.equal(results.length, 13);
    for (const m of meshCatalog) {
      const url = 'geometrie.html#maglia-' + m.id;
      const entry = results.find(x => x.url === url);
      assert.equal(entry.title, m[language].name);
      assert.equal(entry.context, m[language].description);
      assert.ok(atlas.includes('id="maglia-' + m.id + '"'));
      assert.ok(atlas.includes('href="media/images/maglie/' + m.id + '.png"'));
      assert.ok(atlas.includes(m[language].name));
      assert.ok(atlas.includes('href="' + m.href + '"'));
      assert.ok(atlas.includes(m[language].related));
      const [route, anchor] = m.href.split('#');
      assert.ok(pages.has(route), route);
      if (anchor) assert.ok(pages.get(route).includes('id="' + anchor + '"'), m.href);
      assert.ok(atlas.includes(m[language].description));
    }
  });
}

test('atlas links and filter families match the underlying course and lattice studies', () => {
  for (const language of ['it', 'en']) {
    const data = loadContent(root, { language });
    const get = id => meshCatalog.find(m => m.id === id);
    const course = data.courses.find(c => 'corso-' + c.id + '.html' === get('cresta').href);
    assert.equal(get('cresta')[language].related, course.title);
    const linked = id => data.geometry.byId[get(id).href.split('#')[1]].titolo.toLowerCase();
    for (const id of ['membrana', 'costa']) {
      assert.ok(get(id)[language].related.toLowerCase().includes(linked(id)));
    }
    const atlas = renderPages(data).find(page => page.file === 'geometrie.html').body;
    for (const id of [
      'schwarzite-neck',
      'vibrational-mode',
      'fullerene-cage',
      'carbon-nanoribbon',
      'twisted-nanoribbon',
      'bilayer-nanoflake',
    ]) {
      assert.match(atlas, new RegExp('id="' + id + '"[^>]*data-model-family="[^"]*material'));
    }
  }
});
