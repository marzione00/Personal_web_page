/* Shared local index, loaded only on request. The complete search page works without this enhancement. */
(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const norm = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  // Match word prefixes so "corsi" does not find "percorsi". Keep editorial order on ties.
  function index(r) {
    const title = norm(r.title),
      tags = title + ' ' + norm(r.keywords);
    return { r, title, tags, full: tags + ' ' + norm(r.context) + ' ' + norm(r.kind) };
  }
  function rank(rows, q) {
    if (!q) return rows;
    const tokens = q.split(' '),
      has = s => tokens.every(w => (' ' + s).includes(' ' + w));
    return rows
      .filter(x => has(x.full))
      .map(x => ({
        r: x.r,
        score: x.title === q ? 100 : x.title.startsWith(q) ? 70 : has(x.title) ? 50 : has(x.tags) ? 30 : 10,
      }))
      .sort((a, b) => b.score - a.score);
  }
  const total = n => n + ' ' + (en ? (n === 1 ? 'result' : 'results') : n === 1 ? 'risultato' : 'risultati');
  // Use the server-rendered links on cerca.html, including in the offline edition.
  const bound = new WeakSet();
  function pageSearch() {
    const panel = document.querySelector('[data-target="search-results"]'),
      list = document.getElementById('search-results');
    if (!panel || !list || bound.has(panel)) return;
    bound.add(panel);
    const field = panel.querySelector('input'),
      empty = list.querySelector('[data-empty]');
    const rows = Array.from(list.querySelectorAll('[data-item]'), a =>
      index({
        a,
        title: a.dataset.searchTitle,
        keywords: a.dataset.searchKeywords,
        context: a.querySelector('p')?.textContent,
        kind: a.querySelector('.meta').textContent,
      }),
    );
    function update() {
      const matches = rank(rows, norm(field.value));
      list.textContent = '';
      list.append(...matches.map(x => x.r.a), empty);
      empty.hidden = matches.length > 0;
      panel.querySelector('[data-count]').textContent = total(matches.length);
    }
    field.addEventListener('input', update);
    panel.querySelector('[data-reset]').addEventListener('click', () => {
      field.value = '';
      update();
      field.focus();
    });
    update();
  }
  pageSearch();
  window.addEventListener('mdc:content-change', pageSearch);
  const dialog = document.getElementById('search-dialog'),
    input = document.getElementById('dialog-search'),
    list = document.getElementById('dialog-results'),
    count = dialog?.querySelector('[data-search-count]');
  if (!dialog || !input || !list) return;
  let rows = null,
    pending = null;
  // On the not-found page the fallback link starts from the site root; the results follow it.
  const folder = (dialog.querySelector('.search-fallback a')?.getAttribute('href') || '').replace(/[^/]*$/, '');
  function render() {
    if (!rows) return;
    const q = norm(input.value),
      matches = rank(rows, q);
    list.textContent = '';
    const shown = matches.slice(0, q ? 80 : 12);
    for (const { r } of shown) {
      const a = document.createElement('a'),
        wrap = document.createElement('div'),
        kind = document.createElement('span'),
        title = document.createElement('strong'),
        p = document.createElement('p');
      a.className = 'search-row';
      a.href = folder + r.url;
      kind.className = 'meta';
      kind.textContent = r.kind;
      title.textContent = r.title;
      p.textContent = r.context;
      wrap.append(kind, title);
      if (r.context) wrap.append(p);
      a.append(wrap);
      list.append(a);
    }
    count.textContent = q
      ? `${total(matches.length)}${matches.length > 80 ? (en ? ' · first 80 shown' : ' · primi 80 mostrati') : ''}`
      : en
        ? 'Explore or type a term'
        : 'Esplora oppure scrivi un termine';
    if (!matches.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = en ? 'No results. Try another term.' : 'Nessun risultato. Prova un altro termine.';
      list.append(p);
    }
  }
  async function load() {
    if (rows) {
      render();
      return;
    }
    if (pending) return pending;
    count.textContent = en ? 'Loading search…' : 'Caricamento della ricerca…';
    pending = (async () => {
      try {
        let result = window.MDCSearchIndexes?.[en ? 'en' : 'it'];
        if (!result) {
          const src = dialog.dataset.searchIndex;
          if (!/^assets\/search-(?:it|en)-[a-f0-9]{12}\.json$/.test(src || '')) throw Error('Index path');
          const response = await fetch((document.body.dataset.resourceBase || '') + src, {
            credentials: 'omit',
            redirect: 'error',
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) throw Error('Index response');
          const text = await response.text();
          if (text.length > 600000) throw Error('Index size');
          result = JSON.parse(text);
        }
        if (!Array.isArray(result) || result.length > 1500) throw Error('Index entries');
        rows = result
          .filter(
            r =>
              /^[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/.test(r.url) &&
              ['title', 'kind'].every(k => typeof r[k] === 'string') &&
              String(r.context || '').length < 6000,
          )
          .map(index);
        render();
      } catch {
        count.textContent = en
          ? 'Search could not load. Open the complete search page.'
          : 'Caricamento non riuscito. Apri la pagina di ricerca completa.';
      } finally {
        pending = null;
      }
    })();
    return pending;
  }
  input.addEventListener('input', () => (rows ? render() : load()));
  new MutationObserver(() => {
    if (dialog.open) load();
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
})();
