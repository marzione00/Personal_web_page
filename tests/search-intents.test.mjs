import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { roleFigures } from '../src/body-figures.mjs';
import { loadContent } from '../src/content.mjs';
import { searchEntries } from '../src/search.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtime = readFileSync(new URL('../src/search.js', import.meta.url), 'utf8');

// Exercise the browser code with the same embedded index as the offline preview.
function search(language, entries, fallback = 'cerca.html') {
  const input = {
    addEventListener(type, listener) {
      this[type] = listener;
    },
  };
  const links = [];
  const elements = {
    'dialog-search': input,
    'search-dialog': {
      querySelector: selector => (selector === '.search-fallback a' ? { getAttribute: () => fallback } : {}),
    },
    'dialog-results': {
      set textContent(text) {
        links.length = 0;
      },
      append(node) {
        if (node.href) links.push(node.href);
      },
    },
  };
  const document = {
    documentElement: { lang: language },
    querySelector: () => null,
    getElementById: id => elements[id],
    createElement: () => ({ append() {} }),
  };
  const window = { MDCSearchIndexes: { [language]: entries }, addEventListener() {} };
  vm.runInNewContext(runtime, {
    document,
    window,
    MutationObserver: class {
      observe() {}
    },
  });
  return query => {
    input.value = query;
    input.input();
    return links.slice();
  };
}

for (const language of ['it', 'en']) {
  const data = loadContent(root, { language });
  const find = search(language, searchEntries(data));
  test(language + ' — author, CV and contact queries lead to the relevant section', () => {
    for (const name of ['CV', 'curriculum vitae', 'résumé', 'Marzio De Corato', '  DE  CORATO  marzio  '])
      assert.equal(find(name)[0], 'cv.html', name);
    for (const word of [
      'e-mail',
      'email',
      'email Marzio De Corato',
      'posta elettronica',
      'contact',
      'contatti',
      'LinkedIn',
    ])
      assert.equal(find(word)[0], 'contatti.html', word);
    assert.equal(find('pubblicazioni')[0], 'ricerca.html#bibliografia');
    assert.equal(find('publications')[0], 'ricerca.html#bibliografia');
  });
  test(language + ' — the home labels and profile illustrations lead to their own chapters', () => {
    const chapters = roleFigures.map(role => role.chapter);
    const labels = data.home.soprattitolo.split('·').map(s => s.trim());
    for (const [i, label] of labels.entries()) assert.equal(find(label)[0], 'cv.html#' + chapters[i], label);
    for (const [query, id] of [
      ['arrampicata', 'appigli-equilibri'],
      ['climbing', 'appigli-equilibri'],
      ['padmasana', 'geometria-vissuta'],
      ['pranayama', 'pranayama'],
      ['Utthita Trikonasana', 'disciplina-ashtanga'],
    ])
      assert.equal(find(query)[0], 'cv.html#' + id, query);
    for (const query of ['scheda madre', 'motherboard', 'calcolatore', 'computer architecture'])
      assert.ok(find(query).includes('cv.html#sicurezza-sistemi'), query);
    assert.equal(find('P688')[0], 'geometrie.html#schwarzite-neck');
    assert.ok(find('P688').includes('cv.html#fisica-geometria'));
  });
  test(
    language + ' — all three poses share one result, and Vinyasa leads to the profile, including unaccented queries',
    () => {
      const target = 'cv.html#percorso-vinyasa';
      assert.equal(find('Vinyasa')[0], target);
      assert.deepEqual(find(language === 'it' ? 'mitologia' : 'mythology').slice(0, 2), [
        'corpo.html',
        'didattica.html#laboratorio-ars-fabulandi',
      ]);
      for (const query of [
        'Chaturaṅga Daṇḍāsana',
        'Chaturanga Dandasana',
        'PLANCIA BASSA',
        'low plank',
        'Ūrdhva Mukha Śvānāsana',
        'Urdhva mukha svanasana',
        'cane a faccia in su',
        'upward-facing dog',
        'Adho Mukha Śvānāsana',
        'adho mukha svanasana',
        'cane a faccia in giu',
        'downward dog',
      ]) {
        const matches = find(query);
        assert.equal(matches[0], target, query);
        assert.equal(matches.filter(url => url === target).length, 1, query);
      }
    },
  );
  test(language + ' — the atlas and its Daisyworld experiment share one teaching entry', () => {
    for (const query of [
      'GAIA',
      'Beyond Knowledge',
      'Daisyworld',
      'atlante scientifico',
      'science atlas',
      'Uni.ON',
      'Union',
      'Accendi il tuo futuro',
      'Fondazione Don Gino Rigoldi',
      'UniCredit Foundation',
      'Danilo Liuzzi',
    ]) {
      const matches = find(query);
      // The 3D object is named after the model, so its exact title comes first and the experiment follows.
      assert.equal(matches[query === 'Daisyworld' ? 1 : 0], 'didattica.html#gaia', query);
      assert.equal(matches.filter(url => url === 'didattica.html#gaia').length, 1);
    }
    assert.equal(find('Daisyworld')[0], 'geometrie.html#oggetto-daisyworld');
  });
  test(language + ' — Earth science notebooks and the rainfall project lead to the same entry', () => {
    assert.equal(find('GeoStat Lab')[0], 'didattica.html#laboratorio-geostat-lab');
    for (const query of [
      'Geology_INFO_Lectures',
      'Geologia e R',
      'Geology and R',
      'RStudio',
      'pioggia',
      'rainfall',
      'geologia R',
      'remote sensing',
    ]) {
      const matches = find(query);
      assert.equal(matches[0], 'corso-matematica-i-informatica-2026-27.html#geologia-r', query);
      assert.equal(matches.filter(url => url === 'corso-matematica-i-informatica-2026-27.html#geologia-r').length, 1);
    }
  });
  test(language + ' — course queries find the teaching index and course records without matching percorsi', () => {
    for (const term of ['corsi', 'courses', 'insegnamenti']) {
      const matches = find(term);
      assert.equal(matches[0], 'didattica.html');
      for (const course of data.courses) assert.ok(matches.includes('corso-' + course.id + '.html'));
      assert.ok(!matches.some(href => href.startsWith('geometrie.html#')), term);
    }
    assert.ok(find('corsi UniMI').some(href => href.startsWith('corso-')));
    if (language === 'it') assert.ok(find('percorsi').includes('geometrie.html#program-flow'));
  });
  test(language + ' — bibliographic search distinguishes conference year and proceedings', () => {
    const entry = searchEntries(data).find(x => x.url === 'ricerca.html#pub-09');
    assert.ok(entry.kind.includes(language === 'it' ? 'ANNPR 2026 · Atti 2027' : 'ANNPR 2026 · Proceedings 2027'));
    for (const query of [
      'ANNPR 2026',
      'Monzani',
      '10.1007/978-3-032-39028-8_8',
      'https://doi.org/10.1007/978-3-032-39028-8_8',
    ])
      assert.equal(find(query)[0], entry.url, query);
    assert.equal(find('ISBN 979-12-5510-345-5')[0], 'ricerca.html#pub-01');
  });
  test(language + ' — preserve scientific terms, deep links, accent folding and title priority', () => {
    assert.equal(find('ransomware')[0], 'ricerca.html#pub-03');
    assert.ok(find('LaSalle').some(href => href.includes('tappetino.html#capitolo-')));
    assert.ok(find('MOBIUS').includes('geometrie.html#mobius'));
    assert.ok(find('Bloch').includes('geometrie.html#bloch-sphere'));
    assert.deepEqual(find('impossibilezzzxxyy'), []);
    assert.equal(find('')[0], 'index.html');
  });
  test(language + ' — on the not-found page the results start from the site root, like its fallback link', () => {
    const folder = '/Personal_web_page/' + (language === 'en' ? 'en/' : '');
    const lost = search(language, searchEntries(data), folder + 'cerca.html');
    assert.equal(lost('CV')[0], folder + 'cv.html');
    assert.equal(lost('MOBIUS').includes(folder + 'geometrie.html#mobius'), true);
  });
}
