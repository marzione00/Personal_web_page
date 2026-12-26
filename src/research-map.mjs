import { escapeHtml as e, safeExternal } from './safety.mjs';
import { publicationDate } from './publications.mjs';

// The bibliography can be edited in either language. Parse only the patterns it
// actually uses, preserving truncated lists and the distinction between roles.
function contributors(value) {
  const editor = /\s+\((?:a cura di|eds?\.)\)$/i;
  const names = value.replace(editor, '').split(/,\s*| (?:e|and) (?=[A-Z]\.)/);
  return {
    editors: editor.test(value),
    partial: names.includes('et al.'),
    names: names.filter(n => n && n !== 'et al.'),
  };
}
function surnameFirst(name) {
  return name.replace(/^((?:[A-Z]\. )+)(.+)$/u, (_, initials, family) => family + ', ' + initials.trim());
}
const kind = {
  Libri: ['book', 'BOOK'],
  Books: ['book', 'BOOK'],
  Articoli: ['article', 'JOUR'],
  Articles: ['article', 'JOUR'],
  Conferenze: ['inproceedings', 'CONF'],
  'Conference contributions': ['inproceedings', 'CONF'],
  Capitoli: ['incollection', 'CHAP'],
  'Book chapters': ['incollection', 'CHAP'],
};
function tex(text) {
  const special = { '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
  return String(text)
    .replace(/[\\{}%$#&_~^]/g, c => special[c] || '\\' + c)
    .replace(/–/g, '--');
}

export function citationFiles(work, data) {
  const { editors, partial, names } = contributors(work.authors);
  const [type, risType] = kind[work.category] || ['misc', 'GEN'];
  const singleLine = s =>
    String(s)
      .replace(/[\r\n\u0000]+/g, ' ')
      .trim();
  const people = names.map(surnameFirst).map(singleLine);
  const fields = [],
    ris = ['TY  - ' + risType];
  function field(key, tag, value, protect = false) {
    if (!value) return;
    const clean = singleLine(value);
    const valueBib = key === 'doi' || key === 'url' ? clean.replaceAll('{', '%7B').replaceAll('}', '%7D') : tex(clean);
    if (key) fields.push('  ' + key + ' = {' + (protect ? '{' : '') + valueBib + (protect ? '}' : '') + '}');
    if (tag) ris.push(tag + '  - ' + clean);
  }
  field(editors ? 'editor' : 'author', null, people.concat(partial ? ['others'] : []).join(' and '));
  people.forEach(person => field(null, editors ? 'ED' : 'AU', person));
  field('title', 'TI', work.title, true);
  field('year', 'PY', work.year);
  const notes = [];
  if (partial) {
    const italian = data
      ? data.language === 'it'
      : ['Articoli', 'Capitoli', 'Libri', 'Conferenze'].includes(work.category);
    notes.push(
      italian
        ? 'Elenco dei contributori abbreviato nella fonte (et al.).'
        : 'Contributor list abbreviated in the source (et al.).',
    );
  }
  if (work.bibliographicNote && work.id !== 'pub-12') notes.push(work.bibliographicNote);
  if (type === 'article') {
    const m = work.where.match(/^(.+?) (\d+)\(([^)]+)\), (.+)$/);
    field('journal', 'JO', m ? m[1] : work.where);
    if (m) {
      field('volume', 'VL', m[2]);
      field('number', 'IS', m[3]);
      pages(m[4]);
    }
  } else if (type === 'book') {
    const [publisher, isbn] = work.where.split(' · ISBN ');
    field('publisher', 'PB', publisher);
    field('isbn', 'SN', isbn);
  } else {
    const [volume, rest = ''] = work.where.split(' · ');
    field('booktitle', 'T2', volume);
    const publisher = rest.split(',')[0];
    field('publisher', 'PB', publisher);
    const range = rest.match(/pp\. (\d+[–-]\d+)/);
    if (range) pages(range[1]);
  }
  function pages(range) {
    const [first, last] = range.split(/[–-]/);
    field('pages', null, range);
    field(null, 'SP', first);
    field(null, 'EP', last);
  }
  const url = work.href && safeExternal(work.href);
  if (url) {
    if (url.startsWith('https://doi.org/')) field('doi', 'DO', url.slice(16));
    field('url', 'UR', url);
  }
  field('note', 'N1', notes.join(' '));
  const key = work.id.replace(/[^\w-]/g, '');
  return {
    bib: '@' + type + '{' + key + ',\n' + fields.join(',\n') + '\n}\n',
    ris: ris.join('\r\n') + '\r\nER  - \r\n',
  };
}

export function citationButtons(work, data) {
  const records = citationFiles(work, data),
    en = data.language === 'en';
  return `<span class="citation-files" hidden>${['bib', 'ris']
    .map(ext => {
      const label = ext === 'bib' ? 'BibTeX' : 'RIS';
      return `<button type="button" class="text-link" data-citation-file="${e(work.id)}.${ext}" data-citation-content="${e(JSON.stringify(records[ext]))}" aria-label="${en ? 'Download' : 'Scarica'} ${label} · ${e(work.title)}">${label} ↓</button>`;
    })
    .join('')}</span>`;
}

export function publicationData(data) {
  const en = data.language === 'en';
  // Connect explicit research areas and terms actually used in titles or
  // reviewed explanations. Never complete an abbreviated author list.
  const terms = [
    [/nanoribbon/i, en ? 'Nanoribbons' : 'Nanonastri'],
    [/topolog/i, en ? 'Topology' : 'Topologia'],
    [/graphene|graphenic/i, en ? 'Graphene' : 'Grafene'],
    [/explainable|interpretability/i, en ? 'Interpretability' : 'Interpretabilità'],
    [/enti locali/i, en ? 'Local government' : 'Enti locali'],
    [/carbon surfaces|schwarzit/i, en ? 'Curved carbon structures' : 'Strutture curve di carbonio'],
  ];
  return data.publications.map(work => {
    const areas = data.research.areas.filter(a => a.publications.includes(work.id));
    const { names } = contributors(work.authors);
    const topics = [
      ...areas.map(a => a.shortTitle),
      ...terms.filter(([pattern]) => pattern.test(work.title)).map(([, label]) => label),
    ];
    if (work.readingStatus === 'reviewed') {
      if (/graphical models|modelli grafici/i.test(work.explanation))
        topics.push(en ? 'Graphical models' : 'Modelli grafici');
      if (/random forest/i.test(work.explanation)) topics.push('Random Forest');
    }
    return {
      id: work.id,
      hue: data.themes.items.find(t => t.publications.includes(work.id))?.id || '',
      title: work.plainTitle || work.title,
      year: String(work.year),
      category: work.category,
      authors: work.authors,
      authorsInCommon: names.filter(name => name !== 'M. De Corato'),
      areas: areas.map(a => a.id),
      topics: [...new Set(topics)],
      date: publicationDate(work, data),
    };
  });
}

export function researchMap(data) {
  const en = data.language === 'en',
    tr = (it, eng) => (en ? eng : it);
  const works = publicationData(data);
  if (!works.length) return '';
  const years = [...new Set(works.map(w => w.year))].sort();
  const areas = data.research.areas.filter(a => works.some(w => w.areas.includes(a.id)));
  return `<section class="research-map" id="mappa-ricerca" data-research-map aria-labelledby="rm-title">
      <header>
        <div><span class="label">${years[0]} — ${years.at(-1)} · ${works.length} ${tr('lavori', 'works')}</span>
          <h2 id="rm-title">${tr('Mappa delle pubblicazioni', 'Publication map')}</h2>
        </div>
        <a class="text-link" href="ricerca.html#bibliografia">${tr('Bibliografia', 'Bibliography')} ↓</a></header>
      <div data-rm-graph hidden>
        <div class="rm-controls">
          <label>${tr('Tema', 'Topic')}<select data-rm-topic><option value="">${tr('Tutti i lavori', 'All works')}</option>
              ${areas.map(a => `<option value="${e(a.id)}">${e(a.shortTitle)}</option>`).join('')}</select></label>
          <label>${tr('Legami', 'Links')}<select data-rm-links><option value="all">${tr('Tutti i legami', 'All links')}</option>
              <option value="authors">${tr('Collaborazioni', 'Collaborations')}</option>
              <option value="topics">${tr('Temi e metodi', 'Topics and methods')}</option></select></label>
          <button type="button" class="text-link" data-rm-reset>${tr('Ripristina', 'Reset')} ↺</button>
        </div>
        <div class="rm-layout">
          <div>
            <svg data-rm-stage viewBox="0 0 640 365" role="group" aria-label="${tr('Rete tridimensionale delle pubblicazioni', '3D publication network')}"></svg>
            <div class="rm-orbit"><button type="button" data-rm-left aria-label="${tr('Ruota a sinistra', 'Rotate left')}">↶</button>
              <span>${tr(
                'Trascina per ruotare. Seleziona un nodo per leggere la scheda.',
                'Drag to rotate. Select a node to read the entry.',
              )}</span>
              <button type="button" data-rm-right aria-label="${tr('Ruota a destra', 'Rotate right')}">↷</button></div>
          </div>
          <div class="rm-card">
            <div aria-live="polite" aria-atomic="true">
              <span class="meta" data-rm-date></span>
              <h3 data-rm-title>${e(works[0].title)}</h3>
              <p data-rm-authors></p>
              <p data-rm-count></p>
            </div>
            <a class="text-link" data-rm-jump href="ricerca.html#bibliografia">${tr('Apri la scheda', 'Open entry')} ↗</a>
            <div class="rm-step"><button type="button" data-rm-prev aria-label="${tr('Lavoro precedente', 'Previous work')}">←</button><span data-rm-position></span><button type="button" data-rm-next aria-label="${tr('Lavoro seguente', 'Next work')}">→</button></div>
          </div>
        </div>
        <div class="rm-timeline" role="group" aria-labelledby="rm-year-label">
          <span id="rm-year-label" class="label">${tr('Anno bibliografico', 'Bibliographic year')}</span>
          <button type="button" data-rm-year="">${tr('Tutti gli anni', 'All years')}</button>
          ${years.map(y => `<button type="button" data-rm-year="${e(y)}">${e(y)}</button>`).join('')}
        </div>
        <p class="rm-key"><span>${tr('Linea continua', 'Solid line')}</span> ${tr(
          'almeno un collaboratore in comune oltre a M. De Corato.',
          'at least one shared contributor besides M. De Corato.',
        )}
          <span>${tr('Linea tratteggiata', 'Dashed line')}</span> ${tr(
            'un tema di ricerca, un argomento del titolo o un metodo descritto in entrambe le schede.',
            'a shared research area, topic in the title or method described in both entries.',
          )}</p>
        <details class="rm-connections">
          <summary>${tr('Legami del lavoro selezionato', 'Connections of this work')}</summary>
          <p>${tr(
            'I legami usano solo i nomi riportati e i temi documentati. Le liste abbreviate possono omettere collaborazioni. Le distanze sono illustrative.',
            'Links use named contributors and documented topics. Abbreviated author lists can omit collaborations. Distances are illustrative.',
          )}</p>
          <ul data-rm-list></ul>
        </details>
      </div>
      <details data-rm-index>
        <summary>${tr('Cronologia delle pubblicazioni', 'Publication timeline')}</summary>
        <ol>${[...works]
          .reverse()
          .map(
            w =>
              `<li data-rm-record="${e(JSON.stringify(w))}"><a href="ricerca.html#${e(w.id)}"><span>${e(w.date)}</span> ${e(w.title)}</a></li>`,
          )
          .join('')}</ol>
      </details>
    </section>`;
}
