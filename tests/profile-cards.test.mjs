import test from 'node:test';
import assert from 'node:assert/strict';
import { profileModels } from '../src/profile-models.mjs';
import { loadContent } from '../src/content.mjs';
import { localiseData } from '../src/i18n.mjs';
import { profileChapters, profilePage } from '../src/profile.mjs';
const root = new URL('../', import.meta.url).pathname;

test('reordering translated chapters preserves anchors and their media associations', () => {
  const it = loadContent(root),
    en = localiseData(root, loadContent(root), 'en');
  for (const key of ['biography', 'personalInterests']) {
    assert.deepEqual(
      profileChapters(it.profile[key]).map(x => x.id),
      profileChapters(en.profile[key]).map(x => x.id),
    );
  }
  const chapters = it.profile.biography.split(/(?=^### )/m).filter(x => x.trim());
  it.profile.biography = chapters.reverse().join('');
  const html = profilePage(it);
  assert.match(html, /<section[^>]*id="appigli-equilibri"[\s\S]*?data-mesh-open="cresta"/);
  assert.equal((html.match(/id="didattica"/g) || []).length, 1);
  for (const name of ['Giada Merli', 'Alessandra Martin', 'Camilla Vigorelli']) {
    const vinyasa = html.split('id="percorso-vinyasa"')[1].split('</section>')[0];
    assert.ok(vinyasa.includes(name));
    assert.ok(vinyasa.includes('studio'));
  }
});
test('each card has a unique anchor and an accessible title in both languages', () => {
  for (const language of ['it', 'en']) {
    const data = localiseData(root, loadContent(root), language),
      html = profilePage(data);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(ids.length, new Set(ids).size);
    for (const m of html.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.includes(m[1]));
    const chapters = [data.profile.biography, data.profile.personalInterests].flatMap(x => x.match(/^### /gm));
    assert.equal((html.match(/class="profile-card /g) || []).length, chapters.length);
    // The former chapter on interpretability keeps its published address inside the statistics card.
    assert.match(
      html,
      /<section[^>]*id="statistica"[^>]*>\s*<div class="profile-heading"><span class="profile-former" id="interpretabilita"><\/span>/,
    );
    assert.doesNotMatch(html, /\{#[a-z-]+\}/);
    assert.match(html, /<p lang="grc">ποταμῷ/);
    const narrative = html.split('id="percorso-scientifico"')[1].split('id="pubblicazioni"')[0];
    assert.doesNotMatch(narrative, /profile-card-links|ricerca\.html#pub-/);
    assert.doesNotMatch(data.profile.biography, /https?:|Nano Letters|Applied Stochastic|\]\(/);
  }
});
test('quoted user text is escaped and duplicate chapter anchors are disambiguated', () => {
  const data = loadContent(root);
  data.profile.personalInterests =
    '### One {#example}\n\n> <script>alert(1)</script>\n> & second line\n\n### Two {#example}\n\nAnother paragraph.';
  const html = profilePage(data);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>alert'));
  assert.equal((html.match(/id="example"/g) || []).length, 1);
  assert.equal((html.match(/id="example-2"/g) || []).length, 1);
});

test('the systems chapter shows the motherboard and links to the same 3D model in both languages', () => {
  for (const language of ['it', 'en']) {
    const html = profilePage(localiseData(root, loadContent(root), language));
    const card = html.split('id="sicurezza-sistemi"')[1].split('</section>')[0];
    assert.match(card, /data-profile-mesh="profilo-calcolatore"/);
    assert.match(card, /media\/images\/profilo\/calcolatore\.png/);
    assert.ok(card.includes(language === 'it' ? 'Architettura di un calcolatore' : 'Computer architecture'));
    assert.doesNotMatch(html, /profilo-tracce|profilo\/tracce\.png/);
  }
});

test('the Vinyasa feature retains its photo and all three poses in reading order', () => {
  for (const language of ['it', 'en']) {
    const html = profilePage(loadContent(root, { language }));
    const card = html.split('id="percorso-vinyasa"')[1].split('</section>')[0];
    const sheets = [...card.matchAll(/class="asana-figure" data-hue="corpo" href="https:[^"]+#asana-([a-z-]+)"/g)].map(
      m => m[1],
    );
    assert.deepEqual(sheets, ['chaturanga-dandasana', 'urdhva-mukha-svanasana', 'adho-mukha-svanasana']);
    assert.equal(card.split('yoga-pratica-studio.jpg').length - 1, 1);
    assert.ok(card.indexOf('vinyasa-sequence') < card.indexOf('Giada Merli'));
    const drawn = profileModels.filter(m => m.chapter).map(m => m.id);
    assert.deepEqual([...html.matchAll(/data-profile-mesh="([^"]+)"/g)].map(m => m[1]).sort(), drawn.sort());
    assert.ok(html.includes('href="cv.html#percorso-vinyasa"'));
  }
});
