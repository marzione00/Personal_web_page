/** Linked laboratories: a validated registry, independent editorial paragraphs and one renderer.
 * No remote requests, generated HTML inputs, shared builds or imported lab implementation.
 */
import fs from 'node:fs';
import path from 'node:path';
import { sections } from './i18n.mjs';
import { gaiaPoster } from './meshes/gaia.mjs';
import { geologyPoster } from './meshes/geologia.mjs';

const keys = ['id', 'title', 'url', 'repository', 'interfaceLanguage', 'enabled', 'launch'];
// The name of the laboratory that this one has replaced: the published anchors keep leading here.
const optional = ['formerId'];
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const escape = value =>
  String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const text = (value, max) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.length <= max &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
const fail = message => {
  throw new Error('Laboratori: ' + message);
};

function checkedUrl(value, field, required) {
  if (value === '' && !required) return '';
  if (typeof value !== 'string' || value.length > 1024 || !value.startsWith('https://') || /[\s\\<>"']/.test(value))
    fail(field + ': usare un URL HTTPS assoluto.');
  let u;
  try {
    u = new URL(value);
  } catch {
    fail(field + ': URL non valido.');
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port)
    fail(field + ': credenziali e porte personalizzate non ammesse.');
  if (
    required &&
    (/^(?:localhost|example\.(?:com|org|net))$/.test(u.hostname) || /\.(?:invalid|test|localhost)$/.test(u.hostname))
  )
    fail(field + ': destinazione dimostrativa non pubblicabile.');
  if (field.endsWith('.url') && /^(?:www\.)?github\.com$/.test(u.hostname))
    fail(field + ': indicare il sito pubblicato, non la repository.');
  return u.href;
}

export function validateTeachingRegistry(registry) {
  if (
    !registry ||
    registry.schemaVersion !== 1 ||
    !Array.isArray(registry.apps) ||
    registry.apps.length > 24 ||
    Object.keys(registry).some(k => !['schemaVersion', 'apps'].includes(k))
  )
    fail('schema non valido.');
  const ids = new Set();
  return registry.apps.map(app => {
    if (
      !app ||
      typeof app !== 'object' ||
      Object.keys(app).some(k => !keys.includes(k) && !optional.includes(k)) ||
      keys.some(k => !(k in app))
    )
      fail('campi mancanti o sconosciuti.');
    if (!text(app.id, 60) || !idPattern.test(app.id) || ids.has(app.id)) fail('id non valido o duplicato.');
    ids.add(app.id);
    if ('formerId' in app) {
      if (!text(app.formerId, 60) || !idPattern.test(app.formerId) || ids.has(app.formerId))
        fail(app.id + ': id precedente non valido o duplicato.');
      ids.add(app.formerId);
    }
    if (!text(app.title, 90) || /[\r\n]/.test(app.title)) fail(app.id + ': titolo non valido.');
    if (
      typeof app.enabled !== 'boolean' ||
      !['it', 'en', 'it-en'].includes(app.interfaceLanguage) ||
      !['terminal', 'none'].includes(app.launch)
    )
      fail(app.id + ': opzioni non valide.');
    return {
      ...app,
      url: checkedUrl(app.url, app.id + '.url', app.enabled),
      repository: checkedUrl(app.repository, app.id + '.repository', false),
    };
  });
}

/** Plain paragraphs in independent IT/EN Markdown files; HTML is always escaped. */
export function loadTeachingApps(root, language = 'it', { includeDisabled = false } = {}) {
  if (!['it', 'en'].includes(language)) fail('lingua non supportata.');
  const file = path.join(root, 'content/teaching-apps.json');
  if (fs.statSync(file).size > 32768) fail('registro troppo grande.');
  const apps = validateTeachingRegistry(JSON.parse(fs.readFileSync(file, 'utf8')));
  return apps
    .filter(app => app.enabled || includeDisabled)
    .map(app => {
      const relative = 'content/markdown/' + (language === 'en' ? 'en/' : '') + 'laboratori/' + app.id + '.md';
      const full = path.join(root, relative);
      if (!fs.existsSync(full)) fail('testo mancante: ' + relative);
      if (fs.statSync(full).size > 12000) fail('testo troppo grande: ' + relative);
      const source = fs.readFileSync(full, 'utf8').trim();
      if (!text(source, 4000)) fail('testo vuoto o non valido: ' + relative);
      // A bilingual laboratory keeps its English pages in en/.
      const url = language === 'en' && app.interfaceLanguage === 'it-en' ? new URL('en/', app.url).href : app.url;
      return { ...app, url, paragraphs: source.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()) };
    });
}

// The index and course pages share a single destination for each resource.
export function loadTeachingFeatures(root, language, courses) {
  const en = language === 'en';
  const gaia = 'https://marzione00.github.io/Gaia_UNION/' + (en ? 'en/' : '');
  const geology = 'https://github.com/marzione00/Geology_INFO_Lectures';
  const geologyNames = { it: 'Geologia e R', en: 'Geology and R' };
  const features = [
    {
      id: 'gaia',
      poster: gaiaPoster,
      labelLang: 'it',
      short: en ? 'GAIA atlas' : 'Atlante GAIA',
      keywords:
        'Uni.ON Union Accendi il tuo futuro Fondazione Don Gino Rigoldi UniCredit Foundation Danilo Liuzzi Daisyworld atlante scientifico science atlas frontiera frontier università university statistica statistics informatica computer science algebra analisi calculus clima climate margherite daisies albedo pianeta planet',
      links: [
        [gaia, en ? 'Explore GAIA' : 'Esplora GAIA'],
        [gaia + '#/lab?unit=biology-25&model=daisyworld', en ? 'Try Daisyworld' : 'Prova Daisyworld'],
      ],
    },
    {
      id: 'geologia-r',
      courseId: 'matematica-i-informatica-2026-27',
      poster: geologyPoster,
      short: geologyNames[language],
      keywords: [
        ...Object.values(geologyNames),
        'Geology_INFO_Lectures geologia R geology R GeoStat Lab Ars Programmandi RStudio UniMI pioggia rainfall notebook telerilevamento remote sensing',
      ].join(' '),
      links: [
        [geology, en ? 'Course materials' : 'Materiali del corso'],
        [geology + '/tree/main/Progetto', en ? 'Rainfall project' : 'Progetto sulla pioggia'],
        [
          'https://marzione00.github.io/Ars_Programmandi/' + (en ? 'en/' : '') + 'r.html',
          en ? 'Open the R bench' : 'Apri il banco di R',
        ],
      ],
    },
  ];
  return features
    .filter(f => !f.courseId || courses.some(c => c.id === f.courseId))
    .map(feature => {
      const course = courses.find(c => c.id === feature.courseId);
      const file = path.join(root, 'content/markdown', en ? 'en' : '', feature.id + '.md');
      const copy = sections(file);
      const fields = ['title', 'intro', 'question', 'experiment', 'note'];
      if (!course) fields.push('label');
      if (feature.id === 'gaia') fields.push('programme');
      if (!copy || fields.some(k => !text(copy[k], 600)) || Object.keys(copy).some(k => !fields.includes(k)))
        fail('testi non validi: ' + file);
      const url = (course ? 'corso-' + course.id : 'didattica') + '.html#' + feature.id;
      return { ...feature, ...copy, url, label: course ? course.forUniversity || course.university : copy.label };
    });
}

/** The name of the collection, the same in both languages. A single one is a laboratory. */
export const collectionName = 'Artes';

const copy = language =>
  language === 'en'
    ? {
        eyebrow: 'Explore and experiment',
        title: collectionName,
        intro: 'Lectures, illustrated paths, laboratories and an atlas to open alongside the course materials.',
        type: collectionName,
        launch: 'Enter',
        code: 'Source code',
        note: 'Opens in a window of this site.',
        languages: { it: 'In Italian', en: 'In English', 'it-en': 'In Italian and English' },
        draft: 'Unpublished template',
        dialog: 'Opening the module',
        visual: 'Visual transition',
        sequence: 'Opening sequence',
        status: 'Opening',
        direct: 'Open now',
        cancel: 'Cancel',
        destination: 'Destination',
        leave: 'Back to the site',
        back: 'Previous page of the module',
        forward: 'Next page of the module',
        tab: 'Open in a new tab',
      }
    : {
        eyebrow: 'Esplora e sperimenta',
        title: collectionName,
        intro: 'Lezioni, percorsi illustrati, laboratori e un atlante da aprire accanto ai materiali dei corsi.',
        type: collectionName,
        launch: 'Entra',
        code: 'Codice sorgente',
        note: 'Si apre in una finestra del sito.',
        languages: { it: 'In italiano', en: 'In inglese', 'it-en': 'In italiano e in inglese' },
        draft: 'Modello non pubblicato',
        dialog: 'Apertura del modulo',
        visual: 'Transizione visiva',
        sequence: 'Sequenza di apertura',
        status: 'Apertura di',
        direct: 'Apri subito',
        cancel: 'Annulla',
        destination: 'Destinazione',
        leave: 'Torna al sito',
        back: 'Pagina precedente del modulo',
        forward: 'Pagina successiva del modulo',
        tab: 'Apri in una scheda',
      };

/** The languages in which a laboratory can be used, said in the language of the page. */
export const laboratoryLanguages = (app, language) => copy(language).languages[app.interfaceLanguage];

export function teachingAppSearchEntries(data) {
  return (data.teachingApps || [])
    .filter(app => app.enabled)
    .map(app => ({
      url: 'didattica.html#laboratorio-' + app.id,
      title: app.title,
      kind: `${data.language === 'en' ? 'Teaching' : 'Didattica'} / ${collectionName}`,
      context: app.paragraphs.join(' '),
    }));
}

/** The active laboratories in one line, for menus and descriptions. */
export const labNames = data =>
  data.teachingApps
    .filter(app => app.enabled)
    .map(app => app.title)
    .join(', ');

/** All entry points share one launch contract and the existing terminal. An empty name leaves it to the text of the link. */
export function launchAttributes(app, name = app.title) {
  return app.launch === 'terminal'
    ? ` data-app-launch data-launch-id="${escape(app.id)}"${name && ` data-launch-name="${escape(name)}"`}`
    : '';
}

/** The folders of the sites that the window of the modules may show: the laboratories and the links of the themes. */
export function moduleSites(data) {
  const links = Object.values(data.themes.links).filter(link => link.href.startsWith('https://'));
  const addresses = [...data.teachingApps.filter(app => app.enabled).map(app => app.url), ...links.map(x => x.href)];
  return [...new Set(addresses.map(address => new URL('./', address.replace(/[?#].*$/, '')).href))].sort();
}

/** An empty anchor under the name that the laboratory it replaces had in the page. */
export const formerAnchor = (app, prefix) =>
  app.formerId ? `<span id="${prefix}${escape(app.formerId)}"></span>` : '';

function card(app, language, preview) {
  const c = copy(language),
    disabled = !app.enabled;
  if (disabled && !preview) return '';
  const action = disabled
    ? `<span class="tm-app-draft-label">${c.draft}</span>`
    : `<a class="button primary tm-app-enter" href="${escape(app.url)}"${launchAttributes(app)} aria-label="${c.launch}: ${escape(app.title)}">${c.launch} <span aria-hidden="true">→</span></a>`;
  const languageNote =
    app.interfaceLanguage !== language ? `<p class="tm-app-language">${laboratoryLanguages(app, language)}.</p>` : '';
  return `<article class="tm-app-card${disabled ? ' tm-app-card-draft' : ''}" id="laboratorio-${escape(app.id)}">${formerAnchor(app, 'laboratorio-')}
      <div class="tm-app-card-top"><span class="label">${disabled ? c.draft : c.type}</span><span class="tm-app-mark" aria-hidden="true">&gt;_</span></div>
      <h3>${escape(app.title)}</h3>
      ${app.paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}${languageNote}
      <div class="tm-app-card-actions">${action}${
        !disabled && app.repository
          ? `<a class="text-link" href="${escape(app.repository)}" target="_blank" rel="noopener noreferrer">${c.code} <span aria-hidden="true">↗</span></a>`
          : ''
      }</div>
      ${disabled ? '' : `<p class="tm-app-card-note">${c.note}</p>`}
    </article>`;
}

export function renderTeachingApps(data, { previewDisabled = false } = {}) {
  const apps = (data.teachingApps || []).filter(app => app.enabled || previewDisabled);
  if (!apps.length) return '';
  const c = copy(data.language);
  return `<section class="tm-apps" aria-labelledby="tm-apps-title">
      <div class="section-head">
        <div><span class="label">${c.eyebrow}</span>
          <h2 id="tm-apps-title">${c.title}</h2>
          <p class="tm-apps-intro">${c.intro}</p>
          <a class="tm-apps-map" href="laboratori.html">${collectionName} ${data.language === 'en' ? 'by theme' : 'per argomento'} →</a></div>
      </div>
      <div class="tm-app-grid">${apps.map(app => card(app, data.language, previewDisabled)).join('')}</div>
    </section>`;
}

/** One persistent dialog handles delegated launch links after page navigation. */
export function renderAppLaunchDialog(data, body) {
  const c = copy(data.language);
  const initial = (data.teachingApps || []).find(app => app.enabled && app.launch === 'terminal');
  if (!initial) return '';
  return `<dialog class="tm-launch" data-app-launch-dialog aria-labelledby="tm-launch-title" aria-describedby="tm-launch-status">
      <div class="tm-launch-window">
        <div class="tm-launch-chrome"><span class="tm-launch-lights" aria-hidden="true"><i></i><i></i><i></i></span><span>topological-manifolds / terminal</span><button type="button" class="tm-launch-cancel" data-launch-cancel aria-label="${c.cancel}">×</button></div>
        <div class="tm-launch-content">
          <div class="tm-launch-rain" aria-hidden="true"><span>0101<br>1001<br>0010<br>1010<br>0110</span><span>1010<br>0011<br>1100<br>0101<br>1001</span><span>0011<br>1010<br>0110<br>1001<br>0101</span></div>
          <span class="label">${c.visual}</span>
          <h2 id="tm-launch-title" data-launch-title>${c.dialog}</h2>
          <p id="tm-launch-status" role="status" aria-live="polite" aria-atomic="true" data-launch-status>${c.dialog}…</p>
          <div class="tm-launch-code" aria-hidden="true">
            <div><span class="tm-launch-prompt">$</span> <span data-launch-line></span></div>
            <div><span class="tm-launch-prompt">$</span> <span data-launch-line></span></div>
            <div><span class="tm-launch-prompt">›</span> <span data-launch-line></span><span class="tm-launch-cursor">▍</span></div>
          </div>
          <div class="tm-launch-meter">
            <div class="tm-launch-meter-head"><label for="tm-launch-progress">${c.sequence}</label><span data-launch-percent aria-hidden="true">0%</span></div>
            <progress class="tm-launch-progress" id="tm-launch-progress" data-launch-progress max="100" value="0">0%</progress>
            <div class="tm-launch-scale" aria-hidden="true"><span>0%</span><span>100%</span></div>
          </div>
          <p class="tm-launch-destination"><span>${c.destination}</span><span data-launch-destination></span></p>
        </div>
        <div class="tm-launch-footer"><span aria-hidden="true">ESC · ${c.cancel}</span><a class="button" data-launch-direct href="${escape(initial.url)}">${c.direct} <span aria-hidden="true">→</span></a></div>
      </div>
    </dialog>
    <dialog class="module-window" data-module-window>
      <div class="module-bar">
        <button type="button" class="module-close" data-window-close><span aria-hidden="true">‹</span> ${c.leave}</button>
        <button type="button" data-window-back aria-label="${c.back}">←</button>
        <button type="button" data-window-forward aria-label="${c.forward}">→</button>
        <p class="module-path"><span>topological-manifolds / </span><strong data-window-path></strong><span data-window-page></span></p>
        <p class="module-note" role="status" data-window-note></p>
        <a data-window-direct target="_blank" rel="noopener" aria-label="${c.tab}"><span>${c.tab}</span> ↗</a>
      </div>
      <div class="module-stage" data-window-stage></div>
    </dialog>`;
}
