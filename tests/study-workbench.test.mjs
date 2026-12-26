import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { loadContent } from '../src/content.mjs';
import { studyMap } from '../src/paths.mjs';
import { studyWorkbench, moduleGoal } from '../src/study-workbench.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const course = 'quantum-post-quantum-computing-2026-2027';
for (const language of ['it', 'en'])
  test('Study plan connects the modules to available resources · ' + language, () => {
    const data = loadContent(root, { language });
    const modules = data.lectures.filter(l => l.course === course);
    const plan = studyWorkbench(data, modules);
    assert.ok(modules.length >= 7);
    assert.match(plan, language === 'it' ? /Il mio percorso/ : /My study plan/);
    assert.match(plan, /data-plan-search aria-controls="risultati-moduli"/);
    assert.match(plan, /id="risultati-moduli"[^>]+data-plan-results/);
    assert.match(plan, /esperimenti.html#waves/);
    assert.match(plan, /esperimenti.html#bloch/);
    assert.match(plan, /data-launch-id="ars-computandi-quantica"/);
    assert.doesNotMatch(studyWorkbench({ ...data, teachingApps: [] }, modules), /data-app-launch/);
    assert.equal(studyWorkbench(data, []), '');
    assert.equal(moduleGoal(data, { course: 'other' }), '');
    const maps = modules.map(l => studyMap(l, data)).join('');
    assert.equal(
      (maps.match(/data-study-destination/g) || []).length,
      data.studyGuide.modules.flatMap(m => m.chapters).length,
    );
    for (const l of modules.filter(l => data.studyGuide.modules.some(m => m.id === l.id))) {
      const row = moduleGoal(data, l);
      assert.ok(row.includes('data-plan-module="' + l.id + '"'));
      assert.match(row, /data-plan-mark/);
      assert.match(row, /data-plan-done/);
      assert.match(row, language === 'it' ? /Ripasso suggerito/ : /Suggested review/);
      const target = row.match(/href="[^"]*#(argomento-[^"]+)"/)[1];
      assert.ok(maps.includes('id="' + target + '"'));
    }
  });

const script = readFileSync(new URL('../src/study-workbench.js', import.meta.url), 'utf8');
function element(extra = {}) {
  return {
    children: [],
    listeners: {},
    fields: {},
    value: '',
    set textContent(value) {
      this.children = [];
      this.text = value;
    },
    get textContent() {
      return this.text || '';
    },
    querySelector(s) {
      return (this.fields[s] ??= element());
    },
    addEventListener(name, fn) {
      this.listeners[name] = fn;
    },
    getAttribute(name) {
      return this[name];
    },
    setAttribute(name, value) {
      this[name] = value;
    },
    append(...items) {
      this.children.push(...items);
    },
    ...extra,
  };
}
function mount(localStorage, lang = 'it') {
  const rows = ['01', '02'].map(n => element({ dataset: { planModule: 'modulo-' + n } }));
  const chapter = element({
    dataset: {
      studyTitleIt: 'Probabilità e interferenza',
      studyTitleEn: 'Probability and interference',
      studyId: 'modulo-01',
      studyPage: '96',
    },
    closest() {
      return { id: 'argomento-modulo-01-96' };
    },
    cloneNode() {
      return element({ href: this.href, dataset: { ...this.dataset } });
    },
  });
  const scope = {
    querySelectorAll(s) {
      return s === '[data-plan-module]' ? rows : [chapter];
    },
    querySelector(s) {
      return element({
        href: 'corso.html' + s.match(/#lezione-modulo-\d\d/)[0],
        text: s.match(/\d\d/)[0] + 'Physical foundations',
      });
    },
  };
  const box = element({ closest: () => scope });
  const window = element();
  let present = false;
  const document = {
    documentElement: { lang },
    querySelector: () => (present ? box : null),
    createElement: () => element(),
  };
  runInNewContext(script, { window, document, localStorage });
  present = true;
  window.listeners['mdc:content-change']();
  return { rows, chapter, get: name => box.querySelector('[data-plan-' + name + ']') };
}

test('Bookmarks and progress survive language changes without replacing the PDF resume position', () => {
  const db = new Map([['mdc-study-position', 'original']]);
  const storage = { getItem: k => db.get(k), setItem: (k, v) => db.set(k, v) };
  const first = mount(storage);
  assert.equal(first.get('next').href, 'corso.html#lezione-modulo-01');
  first.rows[0].querySelector('[data-plan-done]').checked = true;
  first.rows[0].querySelector('[data-plan-mark]').checked = true;
  first.rows[0].listeners.change();
  const { get, rows } = mount(storage, 'en');
  assert.equal(get('progress').value, 1);
  assert.equal(get('saved').children[1].href, 'corso.html#lezione-modulo-01');
  assert.equal(get('next').href, 'corso.html#lezione-modulo-02');
  assert.equal(get('saved').children[1]['aria-label'], 'Module 01 · Physical foundations');
  assert.equal(get('next')['aria-label'], 'Go to module 02 ↓ · Physical foundations');
  rows[1].querySelector('[data-plan-done]').checked = true;
  rows[1].listeners.change();
  assert.ok(get('next').hidden);
  assert.equal(db.get('mdc-study-position'), 'original');
});

test('Local topic search uses the live PDF destination, both languages and the course anchor', () => {
  const { get, chapter } = mount({});
  chapter.href = 'blob:offline#page=96';
  const search = get('search'),
    results = get('results');
  for (const q of ['PROBABILITA', 'interference probability']) {
    search.value = q;
    search.listeners.input();
    assert.equal(results.children.length, 1);
    const [jump, pdf] = results.children[0].children;
    assert.equal(jump.href, 'corso.html#argomento-modulo-01-96');
    assert.equal(pdf.href, chapter.href);
    assert.equal(pdf.dataset.studyPage, '96');
    assert.match(pdf['aria-label'], /^PDF p. 96 .*Modulo 01 · Probabilità/);
    assert.match(jump.textContent, /Probabilità/);
  }
  search.value = 'unmatched';
  search.listeners.input();
  assert.equal(get('count').textContent, 'Risultati · 0');
  assert.ok(results.hidden);
  search.value = '';
  search.listeners.input();
  assert.equal(get('count').textContent, '');
});

test('Storage denied leaves progress controls usable', () => {
  const fail = () => {
    throw Error('Storage disabled');
  };
  const { rows, get } = mount({ getItem: fail, setItem: fail });
  assert.match(get('storage').textContent, /Salvataggio non disponibile/);
  rows[0].querySelector('[data-plan-done]').checked = true;
  rows[0].listeners.change();
  assert.equal(get('progress').value, 1);
  assert.match(get('storage').textContent, /Salvataggio non disponibile/);
});
