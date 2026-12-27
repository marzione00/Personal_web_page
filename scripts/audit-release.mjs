import { profileModels, profileImage } from '../src/profile-models.mjs';
import { inventory, publicCatalog, sceneName } from './release-assets.mjs';
/** Build artifact budgets and component/layer ownership checks. */
import { auditPublicMedia } from './audit-public-media.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url).pathname,
  dist = path.join(root, 'dist'),
  read = f => fs.readFileSync(path.join(root, f), 'utf8');
const assets = fs.readdirSync(path.join(dist, 'assets'));
const bundles = assets.filter(f => /^site-.*\.(js|css)$/.test(f));
const report = {
  version: JSON.parse(fs.readFileSync(path.join(root, 'content/site.json'))).version,
  budgets: [],
  checks: [],
};
for (const file of ['index.html', 'en/index.html', ...bundles.map(f => 'assets/' + f)]) {
  const b = fs.readFileSync(path.join(dist, file)),
    gzip = gzipSync(b).length,
    limit = file.endsWith('.html') ? 12500 : file.endsWith('.css') ? 27000 : 43000;
  assert.ok(gzip <= limit, `${file}: ${gzip} > ${limit}`);
  report.budgets.push({ file, bytes: b.length, gzip, limit });
}
for (const file of [
  'articolo-lequilibrio-sul-tappetino.html',
  'en/articolo-lequilibrio-sul-tappetino.html',
  'articolo-il-pessimo-rapporto-fra-l-ia-e-il-pensiero-umano.html',
  'en/articolo-il-pessimo-rapporto-fra-l-ia-e-il-pensiero-umano.html',
  'articolo-la-liberta-dei-rami.html',
  'en/articolo-la-liberta-dei-rami.html',
  'articolo-larte-di-semplificare-la-realta.html',
  'en/articolo-larte-di-semplificare-la-realta.html',
]) {
  const bytes = fs.statSync(path.join(dist, file)).size,
    limit = 2050000;
  assert.ok(bytes <= limit, `${file}: ${bytes} > ${limit} (margine per la navigazione entro 2 MiB)`);
  report.budgets.push({ file, bytes, limit });
}
const build = read('scripts/build.mjs');
const inputs = fs
  .readdirSync(path.join(root, 'src'), { recursive: true })
  .map(f => f.split(path.sep).join('/'))
  .filter(f => /\.(?:js|css)$/.test(f));
for (const file of inputs)
  assert.equal(build.split("'" + file + "'").length - 1, 1, 'Missing or duplicate bundle registration — ' + file);
assert.equal(bundles.length, 2, 'Unexpected shared runtime or stylesheet');
for (const kind of ['js', 'css']) assert.equal(bundles.filter(file => file.endsWith('.' + kind)).length, 1);
for (const f of ['site.css', 'visual.css', 'ambient.css', 'identity.css', 'paths.css'])
  assert.doesNotMatch(
    read('src/' + f),
    /\.(header-inner|header-tools|language-switch|menu-button)\s*\{/,
    'Header ownership ' + f,
  );
const css = fs
  .readdirSync(path.join(root, 'src'))
  .filter(x => x.endsWith('.css'))
  .map(f => read('src/' + f))
  .join('\n');
for (const m of css.matchAll(/z-index\s*:\s*(-?\d+)/g)) assert.ok(Number(m[1]) <= 1, 'Unbounded layer: ' + m[0]);
assert.doesNotMatch(css, /\.home-context(?:-grid|-row)?\{/);
const home = read('dist/index.html');
assert.equal((home.match(/data-app-launch-dialog/g) || []).length, 1);
assert.equal((home.match(/id="search-dialog"/g) || []).length, 1);
assert.equal((home.match(/id="cyber-dialog"/g) || []).length, 1);
const htmlPages = fs.readdirSync(dist, { recursive: true }).filter(f => f.endsWith('.html'));
for (const file of htmlPages) {
  const html = fs.readFileSync(path.join(dist, file), 'utf8');
  for (const id of [
    'geometry-dialog',
    'mesh-dialog',
    'cyber-dialog',
    'search-dialog',
    'travel-lightbox',
    'effects-dialog',
  ])
    assert.equal(html.split('id="' + id + '"').length - 1, 1, 'Dialog ownership: ' + file + '/' + id);
}
const info = JSON.parse(read('dist/build-info.json')),
  studies = info.meshStudies;
assert.equal(info.version, report.version);
assert.equal(info.version, JSON.parse(read('package.json')).version);
const actual = inventory(dist);
assert.deepEqual(actual.files, info.files, 'Files changed or left behind after build');
// Publish the two generated dotfiles, never other hidden content.
const dotfiles = Object.keys(actual.files).filter(file => file.split('/').some(part => part.startsWith('.')));
assert.deepEqual(dotfiles.sort(), ['.nojekyll', '.well-known/security.txt']);
assert.equal(read('dist/.nojekyll'), '');
assert.match(read('dist/.well-known/security.txt'), /^Contact: mailto:/);
assert.deepEqual(actual.media, info.media, 'Inconsistent media totals');
const originals = JSON.parse(read('docs/MATERIALI_MANIFEST.json'));
const aliases = new Map(originals.compatibilityCopies.map(r => [r.path, r.sha256]));
const digests = new Map();
for (const [file, sha] of Object.entries(actual.files)) {
  if (aliases.has(file)) continue;
  assert.ok(!digests.has(sha), 'Unexpected duplicate — ' + file + ' / ' + digests.get(sha));
  digests.set(sha, file);
}
for (const [file, sha] of aliases) {
  assert.equal(actual.files[file], sha, 'Invalid relative PDF destination — ' + file);
  assert.ok(digests.get(sha)?.endsWith('.pdf'), 'Missing canonical PDF for ' + file);
}
const referenced = new Set();
// The former edition of the slides stays at its published addresses, although the pages link to the site of the lectures.
const former = originals.files.map(r => 'media/docs/quantum-2026-2027/' + r.filename);
for (const file of former) assert.ok(actual.files[file], 'Missing published PDF — ' + file);
// Compatibility paths are referenced from within those documents.
const unlinkedPdfs = new Set(
  Object.keys(actual.files).filter(file => /\.pdf$/i.test(file) && !aliases.has(file) && !former.includes(file)),
);
for (const file of htmlPages) {
  const html = read('dist/' + file);
  for (const [, href] of html.matchAll(/<a\b[^>]*\shref="([^"?#]+\.pdf)(?:[?#][^"]*)?"/gi)) {
    if (!/^(?:[a-z]+:|\/)/i.test(href))
      unlinkedPdfs.delete(path.posix.join(path.posix.dirname(file.replaceAll(path.sep, '/')), href));
  }
  const ids = new Set(Array.from(html.matchAll(/(?<![\w-])id="([^"]+)"/g), m => m[1]));
  for (const [, refs] of html.matchAll(/\s(?:aria-controls|aria-describedby|aria-labelledby|for)="([^"]+)"/g)) {
    for (const id of refs.split(/\s+/)) assert.ok(ids.has(id), 'Unknown ID in ' + file + ' — ' + id);
  }
  let level = 0;
  for (const [, h] of html.match(/<main\b[\s\S]*?<\/main>/)[0].matchAll(/<h([1-6])\b/g)) {
    assert.ok(+h <= level + 1, 'Heading order — ' + file + ' h' + level + ' to h' + h);
    level = +h;
  }
  for (const [, src, sha] of html.matchAll(/data-scene="([^"]+)" data-scene-sha256="([^"]+)"/g)) {
    assert.equal(actual.files[src], sha, 'Invalid scene — ' + file + ' / ' + src);
    referenced.add(src);
  }
}
assert.deepEqual([...unlinkedPdfs], [], 'PDF senza collegamenti nelle pagine pubblicate');
assert.equal(new Set(studies).size, 13);
const posters = fs.readdirSync(path.join(dist, 'media/images/maglie'));
assert.deepEqual(posters.sort(), [...studies, 'profili'].map(id => id + '.png').sort());
const rendered = profileModels.filter(m => m.chapter);
assert.deepEqual(
  info.profileModels,
  profileModels.map(m => m.id),
);
assert.equal(new Set(info.profileModels).size, profileModels.length);
assert.deepEqual(
  Object.keys(actual.files)
    .filter(p => p.startsWith('media/images/profilo/'))
    .sort(),
  rendered.map(profileImage).sort(),
);
const runtime = name => {
  const paths = assets.filter(f => f.startsWith(name + '-') && f.endsWith('.js'));
  assert.match(paths[0] || '', new RegExp('^' + name + '-[a-f0-9]{12}[.]js$'));
  assert.equal(paths.length, 1, 'Missing or duplicate ' + name);
  return read('dist/assets/' + paths[0]);
};
assert.ok(runtime('mesh-export').includes('function meshFileBlob('));
assert.ok(!runtime('mesh-viewer').includes('function meshFileBlob('));
assert.ok(runtime('profile-models').includes('window.MDCProfileMeshes ='));
assert.doesNotMatch(css, /\.asana-support|\.support-(?:body|mat|points|names)\b/);
for (const file of htmlPages) {
  const html = read('dist/' + file);
  const models = [...html.matchAll(/data-profile-mesh="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(models.sort(), file.endsWith('cv.html') ? rendered.map(m => m.id).sort() : [], file);
  assert.equal(html.split('class="profile-portrait"').length - 1, /^(en\/)?(index|cv)\.html$/.test(file) ? 1 : 0, file);
  assert.ok(!html.includes('asana-support'), file);
}
report.checks.push('Single shared exporter, original home and profile portrait, profile catalogue and renders');
for (const prefix of ['', 'en/']) {
  const page = read('dist/' + prefix + 'geometrie.html');
  for (const id of studies) assert.equal(page.split('data-mesh-open="' + id + '"').length, 2, prefix + id);
}
const catalog = JSON.parse(read('public/geometry/manifest.json')),
  sceneIds = new Set(catalog.flatMap(g => [g.id, ...(g.views || []).map(v => v.id)]));
const scenes = catalog.flatMap(g => [g, ...(g.views || [])]);
const names = [...new Set(scenes.map(g => 'geometry/' + sceneName(g)))].sort();
assert.deepEqual(JSON.parse(read('dist/geometry/manifest.json')), publicCatalog(catalog));
assert.deepEqual(
  Object.keys(actual.files)
    .filter(f => f.startsWith('geometry/scenes/'))
    .sort(),
  names,
);
assert.deepEqual([...referenced].sort(), names, 'Unused or missing 3D scenes');
assert.equal(catalog.length, 28);
assert.equal(sceneIds.size, 32);
assert.ok(
  !Object.keys(actual.files).some(f => f.startsWith('assets/articles/equilibrio/')),
  'Inline figures should only be published inside their article',
);
report.checks.push(
  `${inputs.length} runtime and CSS inputs registered once`,
  'All published PDFs linked from HTML or required by original documents',
  `${digests.size} distinct files and ${aliases.size} required PDF compatibility paths`,
  'media inventory, HTML labels, heading order, scene references and hashes',
  'one header owner',
  'bounded layers with native modal top layer',
  'obsolete home selectors removed',
  `single geometry, mesh, cyber and search dialog in all ${htmlPages.length} pages`,
  '28 catalog entries and 32 versioned scene URLs',
);
const scanned = auditPublicMedia(dist);
report.checks.push(
  `Retired player absent from public paths and ${scanned} text files, media-src disabled in all HTML and _headers`,
);
console.log(JSON.stringify(report, null, 2));
