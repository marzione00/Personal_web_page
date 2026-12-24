(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const key = 'mdc-study-plan:quantum-2026-2027';
  const norm = s =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const bound = new WeakSet();
  let memory = {},
    temporary = false;
  function read() {
    if (temporary) return memory;
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch {
      temporary = true;
      return memory;
    }
    try {
      return JSON.parse(raw) || {};
    } catch {
      return memory;
    }
  }
  function init() {
    const box = document.querySelector('[data-study-workbench]');
    if (!box || bound.has(box)) return;
    bound.add(box);
    const scope = box.closest('[data-view]') || box.closest('main');
    const get = selector => box.querySelector(selector);
    const modules = Array.from(scope.querySelectorAll('[data-plan-module]'), row => ({
      id: row.dataset.planModule,
      row,
      mark: row.querySelector('[data-plan-mark]'),
      done: row.querySelector('[data-plan-done]'),
    }));
    const linkFor = id => scope.querySelector('.module-index a[href$="#lezione-' + id + '"]');
    function moduleLink(link, id, label) {
      const target = linkFor(id);
      link.href = target.getAttribute('href');
      link.textContent = label;
      // The index puts the module number in a separate span before its title.
      const title = target.textContent.trim().replace(/^\d{2}\s*/, '');
      if (title) link.setAttribute('aria-label', label + ' · ' + title);
    }
    const progress = get('[data-plan-progress]'),
      saved = get('[data-plan-saved]'),
      next = get('[data-plan-next]');
    function paint() {
      const count = modules.filter(m => m.done.checked).length;
      progress.value = count;
      get('[data-plan-status]').textContent =
        (en ? 'Completed modules' : 'Moduli completati') + ' · ' + count + ' / ' + modules.length;
      const pending = modules.find(m => !m.done.checked);
      next.hidden = !pending;
      if (pending) {
        moduleLink(next, pending.id, (en ? 'Go to module ' : 'Vai al modulo ') + pending.id.slice(-2) + ' ↓');
      }
      saved.textContent = '';
      const marks = modules.filter(m => m.mark.checked);
      saved.hidden = !marks.length;
      if (marks.length) saved.append(en ? 'Bookmarks' : 'Segnalibri');
      for (const m of marks) {
        const a = document.createElement('a');
        a.className = 'text-link';
        moduleLink(a, m.id, (en ? 'Module ' : 'Modulo ') + m.id.slice(-2));
        saved.append(a);
      }
      if (temporary)
        get('[data-plan-storage]').textContent = en
          ? 'Storage is unavailable. Progress lasts until you reload this page.'
          : 'Salvataggio non disponibile. I progressi restano fino al ricaricamento della pagina.';
    }
    function save() {
      memory = Object.fromEntries(modules.map(m => [m.id, { mark: m.mark.checked, done: m.done.checked }]));
      if (!temporary)
        try {
          localStorage.setItem(key, JSON.stringify(memory));
        } catch {
          temporary = true;
        }
      paint();
    }
    const state = read();
    for (const { id, row, mark, done } of modules) {
      mark.checked = state[id]?.mark === true;
      done.checked = state[id]?.done === true;
      row.addEventListener('change', save);
      row.hidden = false;
    }
    // Reuse the live chapter links, including offline Blob URLs and resume metadata.
    const input = get('[data-plan-search]'),
      results = get('[data-plan-results]');
    const topics = Array.from(scope.querySelectorAll('.study-map [data-study-destination]'), a => {
      const d = a.dataset;
      return { a, text: norm(d.studyTitleIt + ' ' + d.studyTitleEn) };
    });
    function search() {
      const query = norm(input.value),
        words = query.split(' ');
      const hits = query ? topics.filter(t => words.every(w => t.text.includes(w))) : [];
      results.textContent = '';
      results.hidden = !hits.length;
      get('[data-plan-count]').textContent = query ? (en ? 'Matches' : 'Risultati') + ' · ' + hits.length : '';
      for (const { a } of hits) {
        const d = a.dataset,
          row = document.createElement('li'),
          jump = document.createElement('a');
        const href = linkFor(d.studyId).getAttribute('href').split('#')[0];
        jump.href = href + '#' + a.closest('li').id;
        jump.textContent = d.studyId.slice(-2) + ' · ' + (en ? d.studyTitleEn : d.studyTitleIt);
        const pdf = a.cloneNode(false);
        pdf.textContent = 'PDF p. ' + d.studyPage + ' ↗';
        pdf.setAttribute('aria-label', pdf.textContent + ' · ' + (en ? 'Module ' : 'Modulo ') + jump.textContent);
        row.append(jump, pdf);
        results.append(row);
      }
    }
    input.addEventListener('input', search);
    get('[data-plan-tools]').hidden = false;
    paint();
    if (input.value) search();
  }
  init();
  window.addEventListener('mdc:content-change', init);
})();
