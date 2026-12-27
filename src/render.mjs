import { studyWorkbench, moduleGoal } from './study-workbench.mjs';
import { researchMap, citationButtons } from './research-map.mjs';
import { meshFigure } from './mesh-studies.mjs';
import { equilibriumId, thinkingEssayId, branchesEssayId } from './scientific-articles.mjs';
import { blogIndex } from './blog.mjs';
import { coastHeading } from './coast-cover.mjs';
import { profilePage } from './profile.mjs';
import { publicationDate, publicationHighlights, scholarLink } from './publications.mjs';
import { labPanelsPage } from './lab-panels.mjs';
import { cyberNetworkMarkup, cyberNetworkDialog } from './cyber-network.mjs';
import { experimentsPage } from './experiments.mjs';
import {
  t,
  articleReading,
  studyMap,
  resumeStudy,
  printButton,
  citationText,
  slidesAddress,
  lecturesAddress,
} from './paths.mjs';
import { searchEntries, searchRows } from './search.mjs';
export { searchEntries } from './search.mjs';
import { homeTerminal, homeAcross } from './home-terminal.mjs';
import { moduleAnchor, themeModules, themePages, themeReturn, hueOf } from './themes.mjs';
import { bilayerComparison } from './editorial-plates.mjs';
import { ambientContext, studyLinks, shareMetadata } from './experience.mjs';
import {
  collectionName,
  renderTeachingApps,
  renderAppLaunchDialog,
  launchAttributes,
  labNames,
} from './teaching-apps.mjs';
import { laboratoryModel } from './lab-models.mjs';
import { identityPages } from './identity.mjs';
import { effectsButton, effectsDialogs } from './effects-ui.mjs';
import { localiseHtml, textFor, prefixResources, languageSwitch } from './i18n.mjs';
import { geometryMarkup, geometryTemplates, geometryDialog, geometryAtlas, carbonGallery } from './geometry.mjs';
import { escapeHtml as e, safeExternal, safeMedia, markdown, inlineMarkdown } from './safety.mjs';
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  book: '<path d="M12 5c-3-2-7-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1v15"/>',
  research:
    '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(60 12 12)"/>',
  write: '<path d="M5 4h9M5 10h6M5 16h5m4-4 6-6 3 3-6 6-4 1 1-4Z"/>',
  menu: '<path d="M3 7h18M3 12h18M3 17h18"/>',
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 4c10 0 10 16 0 16"/>',
  'sound-on': '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11"/>',
  'sound-off': '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6m0-6-5 6"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
};
export const icon = name =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.book}</svg>`;
const ext = (url, text, cls = 'text-link') =>
  safeExternal(url)
    ? `<a class="${cls}" href="${e(safeExternal(url))}" target="_blank" rel="noopener noreferrer">${e(text)} <span aria-hidden="true">↗</span></a>`
    : '';
const extMedia = (url, text) =>
  `<a class="text-link" href="${e(safeMedia(url))}" target="_blank" rel="noopener noreferrer">${e(text)} <span aria-hidden="true">↗</span></a>`;
const btn = (href, text, primary = false) =>
  `<a class="button ${primary ? 'primary' : ''}" href="${e(href)}">${e(text)} <span class="arrow" aria-hidden="true">↗</span></a>`;
const notice = text => `<div class="notice">${text}</div>`;
const empty = (title, text, label = 'Archivio aperto') =>
  `<div class="empty"><span class="label">${e(label)}</span><h2>${e(title)}</h2><p>${e(text)}</p></div>`;
const titleHead = (number, title, description, parent = '', visual = '', actions = '') => `<div class="page-head">
    <div class="shell ${visual ? 'page-head-grid' : 'page-head-simple'}">
      <div>
        <div class="breadcrumb"><a href="index.html">Topological Manifolds</a><span aria-hidden="true">/</span>${parent ? `<a href="${e(parent)}">Didattica</a><span aria-hidden="true">/</span>` : ''}<span>${e(title)}</span></div>
        ${number === '404' ? '<div class="eyebrow">404</div>' : ''}
        <h1>${e(title)}<span class="dot">.</span></h1>
        <p class="lead">${e(description)}</p>
        ${actions}</div>
      ${visual ? `<div class="page-head-visual">${visual}</div>` : ''}</div>
  </div>`;
const geometry = (id, extra = '', data) => geometryMarkup(data, id, extra);
function courseArtwork(c, data) {
  if (c.id === 'matematica-i-informatica-2026-27')
    return laboratoryModel('geostat', data.language === 'en', 'course-geostat');
  const map = {
    'quantum-post-quantum-computing-2026-2027': 'bloch-sphere',
    'advanced-calculus-2026-2027': 'gaussian-density',
  };
  return map[c.id] ? geometry(map[c.id], '', data) : '';
}
function topicArtwork(area, data) {
  if (area.id === 'cybersecurity') return cyberNetworkMarkup(data);
  if (area.id === 'fisica-nanostrutture')
    return carbonGallery(data, ['carbon-nanoribbon', 'twisted-nanoribbon', 'bilayer-nanoflake', 'schwarzite-neck']);
  const map = { 'metodi-quantitativi': ['covariance'], 'calcolo-quantistico': ['quantum-circuit'] };
  const ids = map[area.id] || [];
  return ids.length
    ? `<div class="research-model-grid ${ids.length === 1 ? 'single-model' : ''}">${ids.map(id => geometry(id, 'topic-model', data)).join('')}</div>`
    : '';
}
// The sections cross every theme; the header shows them beside the six themes.
export const mainNav = [
  ['didattica.html', 'nav.teaching'],
  ['ricerca.html', 'nav.research'],
  ['blog.html', 'nav.blog'],
  ['geometrie.html', 'nav.atlas'],
  ['cv.html', 'nav.profile'],
];
// Hosted build only: the typefaces of the first screen, the icons, and the script that declares JavaScript before the header is laid out.
function headAssets({ icons = [], boot = null, fonts = [] }) {
  const faces = fonts
    .map(src => `<link rel="preload" as="font" type="font/woff2" href="${e(src)}" crossorigin="anonymous">`)
    .join('');
  const links = icons
    .map(({ rel, size, src }) => `<link rel="${rel}" type="image/png" sizes="${size}x${size}" href="${e(src)}">`)
    .join('');
  return (
    faces +
    links +
    (boot ? `<script src="${e(boot.src)}" integrity="${e(boot.integrity)}" crossorigin="anonymous"></script>` : '')
  );
}
const skipLink = '<a class="skip" href="#main">Vai al contenuto</a>';

function pageHead({ data, page, css, csp, canonical, alternates, assets, structured }) {
  const owner = page.title === 'Marzio De Corato' ? '' : ' · Marzio De Corato';
  const styles = assets
    ? `<link rel="stylesheet" href="${e(assets.css.src)}" integrity="${e(assets.css.integrity)}" crossorigin="anonymous">${headAssets(assets)}`
    : `<style>${css}</style>`;
  return `<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="${e(csp)}">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <meta name="theme-color" content="#0c0b09">
    <meta name="description" content="${e(page.description)}">
    <meta name="robots" content="${data.preview || !canonical ? 'noindex,nofollow' : 'index,follow'}">
    <title>${e(page.title)} — Topological Manifolds${owner}</title>
    ${canonical ? `<link rel="canonical" href="${e(canonical)}">` : ''}${alternates}
    ${shareMetadata(data, page, canonical)}
    ${structured ? `<script type="application/ld+json">${structured}</script>` : ''}
    ${styles}
  </head>`;
}

function headerTools(data) {
  return `<div class="header-tools">
    <a class="icon-button" href="cerca.html" data-open-search aria-label="Cerca nel sito (Ctrl o Cmd K)" title="Cerca nel sito">${icon('search')}</a>
    <button class="icon-button js-only" type="button" data-reading aria-pressed="false" aria-label="Attiva o disattiva la modalità lettura chiara" title="Modalità lettura">${icon('theme')}</button>
    <button class="icon-button js-only sound-toggle" type="button" data-sound-toggle aria-pressed="false" aria-label="Attiva gli effetti sonori" title="Effetti sonori"><span data-sound-off>${icon('sound-off')}</span><span data-sound-on hidden>${icon('sound-on')}</span></button>
    ${effectsButton(data)}
    <button class="icon-button menu-button" type="button" data-menu aria-controls="primary-nav" aria-expanded="false" aria-label="Apri o chiudi il menu">${icon('menu')}</button>
  </div>`;
}

function siteHeader(data, page) {
  const active = page.section || page.file;
  const navLink = (file, text) =>
    `<a href="${file}"${hueOf(file, data)}${file === active ? ' aria-current="page"' : ''}>${e(text)}</a>`;
  // A theme and, in larger letters, the laboratories and the atlases it holds.
  const themes = data.themes.items
    .map(
      theme =>
        `<li data-hue="${theme.id}"><a class="nav-theme" href="${theme.file}"${theme.file === active ? ' aria-current="page"' : ''}>${e(theme.short)}</a><span class="nav-modules">${themeModules(
          theme,
          data,
        )
          .map(moduleAnchor)
          .join('')}</span></li>`,
    )
    .join('');
  const sections = mainNav.map(([file, key]) => navLink(file, t(data, key))).join('');
  return `<header class="header">
    <div class="shell header-inner">
      <a class="brand" href="index.html" aria-label="Topological Manifolds, pagina iniziale"><span class="brand-mark" aria-hidden="true">M</span><span><span class="brand-word">Topological Manifolds</span><span class="brand-desc">Marzio De Corato</span></span></a>
      <nav class="nav" id="primary-nav" aria-label="Navigazione principale">
        <span class="nav-sections">${sections}</span>
        <ul class="nav-themes">${themes}</ul>
      </nav>
      <div class="header-language">${languageSwitch(data, page)}</div>
      ${headerTools(data)}
    </div>
  </header>`;
}

const editorialNote = `<div class="header-note">
    <div class="shell"><span>Area editoriale</span><span class="note-extra">Docenze, ricerca e materiali didattici</span></div>
  </div>`;

function siteFooter(data) {
  const en = data.language === 'en';
  const links = [
    ['manifold.html', en ? 'About Topological Manifolds' : 'Il nome Topological Manifolds'],
    ['feed.xml', 'RSS'],
    ['laboratori.html', collectionName],
    ['esperimenti.html', en ? 'Experiments' : 'Esperimenti'],
    ['geometrie.html', 'Atlante delle forme'],
    ['viaggi.html', 'Viaggi'],
    ['risorse.html', 'Risorse'],
    ['contatti.html', 'Contatti'],
  ].map(([href, text]) => `<a href="${href}">${text}</a>`);
  const profiles = ext(data.profile.orcid, 'ORCID', '') + ext(data.profile.github, 'GitHub', '');
  const scope = en ? 'Original content · scope and exceptions' : 'Contenuti originali · ambito ed eccezioni';
  return `<footer class="footer">
    <div class="shell">
      <div class="footer-main">
        <div>
          <a class="brand" href="index.html"><span class="brand-word">Topological Manifolds</span></a>
          <p>Sito personale dedicato alla didattica, alla ricerca, alla scrittura e ai viaggi.<br>Marzio De Corato · Milano</p>
        </div>
        <nav class="footer-links" aria-label="Collegamenti di approfondimento">${links.join('')}${profiles}</nav>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} Marzio De Corato · Sito personale, non istituzionale</span>
        <span class="footer-license"><a href="licenza.html">${scope}</a> · <a rel="license noopener noreferrer" href="https://creativecommons.org/licenses/by-nc-nd/4.0/" target="_blank">CC BY-NC-ND 4.0</a></span>
      </div>
    </div>
  </footer>`;
}

function searchDialog(data) {
  const complete = data.language === 'en' ? 'Complete search page' : 'Pagina di ricerca completa';
  return `<dialog id="search-dialog" data-search-index="${e(data.searchIndex || '')}" aria-labelledby="search-title">
    <header>
      <h2 id="search-title">Esplora Topological Manifolds</h2>
      <button class="icon-button" type="button" data-close-search aria-label="Chiudi ricerca">${icon('close')}</button>
    </header>
    <div class="filter-panel">
      <label>Cerca contenuti<input id="dialog-search" type="search" placeholder="${e(t(data, 'search.description'))}" autocomplete="off" maxlength="160"></label>
      <span class="result-count" data-search-count aria-live="polite"></span>
    </div>
    <div id="dialog-results"></div>
    <p class="search-fallback"><a href="cerca.html">${complete} ↗</a></p>
  </dialog>`;
}

/** The dialogs shared by every page: 3D viewers, search, photographs, effects, laboratories. */
function sharedDialogs(data, page) {
  const runtime = data.geometryRuntime;
  const viewer = `class="geometry-dialog" data-viewer-src="${e(runtime?.src || 'assets/geometry-viewer.js')}" data-viewer-integrity="${e(runtime?.integrity || '')}"`;
  return `<dialog id="mesh-dialog" aria-label="${data.language === 'en' ? '3D models' : 'Modelli 3D'}"></dialog>
    ${searchDialog(data)}
    <div data-geometry-bank hidden>${geometryTemplates(data, page.body)}</div>
    ${cyberNetworkDialog(data)}
    ${geometryDialog().replace('class="geometry-dialog"', viewer)}
    ${travelLightbox(data, page.body)}
    ${effectsDialogs(data)}
    ${renderAppLaunchDialog(data, page.body)}`;
}

/** A complete page. Without `assets` it is self-contained, as the offline edition needs. */
export function shellHtml({
  data,
  page,
  css,
  js,
  csp,
  canonical = '',
  alternates = '',
  assets = null,
  structured = '',
}) {
  const theme = hueOf(page.file, data);
  const base = data.language === 'en' ? '../' : '';
  const script = assets
    ? `<script src="${e(assets.js.src)}" integrity="${e(assets.js.integrity)}" crossorigin="anonymous" defer></script>`
    : `<script>${js}</script>`;
  const html = `<!doctype html>
<html lang="${data.language || 'it'}">
  ${pageHead({ data, page, css, csp, canonical, alternates, assets, structured })}
  <body data-page="${e(page.file)}"${theme} data-ambient-context="${ambientContext(page.file)}" data-resource-base="${base}">
    ${skipLink}
    ${siteHeader(data, page)}
    ${data.preview || !data.site.published ? editorialNote : ''}
    <main id="main" tabindex="-1">${page.body}</main>
    <noscript><p class="noscript">Le pagine, i contenuti e i collegamenti funzionano senza JavaScript. Per filtri, ricerca interattiva e modalità lettura è necessario abilitarlo.</p></noscript>
    ${siteFooter(data)}
    ${sharedDialogs(data, page)}
    ${script}
  </body>
</html>`;
  return prefixResources(localiseHtml(html, data), data.language);
}

const courseFeature = (c, data) => data.teachingFeatures.find(f => f.courseId === c.id);
function courseCard(c, data) {
  const count = data.lectures.filter(l => l.course === c.id).length;
  const feature = courseFeature(c, data),
    hasMaterials = Boolean(count || feature);
  const label = feature
    ? data.language === 'en'
      ? 'R NOTEBOOKS'
      : 'NOTEBOOK IN R'
    : count
      ? count + (c.materialsLabel || data.lectures.some(l => l.course === c.id && l.site) ? ' MODULI' : ' LEZIONI')
      : t(data, 'course.references');
  const page = `corso-${c.id}.html`;
  const action = t(data, hasMaterials ? 'course.materials' : 'course.reference');
  const keywords = [c.universityShort, feature?.title, feature?.keywords].filter(Boolean).join(' ');
  return `<article class="course-card"${hueOf(page, data)} data-item data-university="${e(c.universityShort)}" data-year="${e(c.academicYear)}" data-materials="${hasMaterials ? 'yes' : 'no'}" data-search-keywords="${e(keywords)}">
      <header><span class="tag">${e(c.forUniversity || c.universityShort)}</span><span class="meta">A.A. ${e(c.academicYear)}</span></header>
      <h3><a href="${e(page)}">${e(c.title)}</a></h3>
      <p>${e(c.summary)}</p>
      <footer><span class="${!c.verified ? 'warning' : ''}">${!c.verified ? 'DA RICONFERMARE' : e(label)}</span><a href="${e(feature?.url || page)}" aria-label="${e(action + ' · ' + c.title + ' ' + c.academicYear)}">${e(action)} ↗</a></footer>
    </article>`;
}
function filterPanel(target, fields = [], placeholder = 'Cerca per titolo o parola chiave…') {
  return `<div class="filter-panel" data-filter-panel data-target="${target}"><label>Cerca<input type="search" placeholder="${e(placeholder)}" autocomplete="off" maxlength="160"></label>${fields
    .map(
      f =>
        `<label>${e(f.label)}<select name="${f.name}"><option value="">${e(f.all)}</option>${f.options.map(x => `<option value="${e(typeof x === 'string' ? x : x.value)}">${e(typeof x === 'string' ? x : x.label)}</option>`).join('')}</select></label>`,
    )
    .join(
      '',
    )}<button class="reset js-only" type="button" data-reset>Azzera</button><span class="result-count" data-count aria-live="polite"></span></div>`;
}
const biographyHtml = text =>
  String(text)
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map(paragraph => '<p>' + e(paragraph.trim()) + '</p>')
    .join('');
const tagList = items => `<div class="skills">${items.map(x => `<span class="tag">${e(x)}</span>`).join('')}</div>`;

function linkedPublications(ids, data) {
  if (!ids.length) return '';
  return `<div class="research-related">
      <h3>Lavori collegati</h3>
      <ul>${ids
        .map(id => {
          const pub = data.publications.find(p => p.id === id);
          return `<li><span class="meta">${e(publicationDate(pub, data))} / ${e(pub.category)}</span><a href="ricerca.html#${e(id)}">${e(pub.title)} <span aria-hidden="true">↗</span></a></li>`;
        })
        .join('')}</ul>
    </div>`;
}

function researchBody(data, detail = null) {
  const r = data.research;
  const core = r.areas.filter(a => a.group === 'ricerca');
  const cross = r.areas.filter(a => a.group === 'trasversale');
  const other = r.areas.filter(a => a.group === 'approfondimenti');
  const card = (
    a,
    i,
  ) => `<a class="research-index-card"${hueOf(`tema-${a.id}.html`, data)} id="tema-${e(a.id)}" href="tema-${e(a.id)}.html"><span class="label">${String(i + 1).padStart(2, '0')} / ${e(a.scope)}</span>
      <h3>${e(a.shortTitle)}</h3>
      <p>${e(a.question)}</p>
      <span class="research-index-link">Leggi la scheda <span aria-hidden="true">↗</span></span></a>`;
  const cards = `<div class="research-index-head" id="linee-ricerca"><span class="label">Linee di ricerca documentate</span>
      <h2>Problemi e risultati</h2>
    </div>
    <div class="research-index-grid">${core.map(card).join('')}</div>
    <div class="research-index-minor">
      <div><span class="label">Questione trasversale</span>${cross.map((a, i) => card(a, i + core.length)).join('')}</div>
      <div><span class="label">Interessi di studio e didattica</span>${other.map((a, i) => card(a, i + core.length + cross.length)).join('')}</div>
    </div>`;
  const navGroup = (title, arr) =>
    arr.length
      ? `<span class="label research-toc-label">${e(title)}</span>${arr.map(a => `<a href="tema-${e(a.id)}.html">${e(a.shortTitle)}</a>`).join('')}`
      : '';
  const toc = `<nav class="research-toc" aria-label="Indice dei temi di ricerca">${navGroup('Linee di ricerca', core)}${navGroup('Questioni metodologiche', cross)}${navGroup('Interessi e didattica', other)}<a href="ricerca.html#collaborazioni">Tesi e collaborazioni</a><a href="ricerca.html#bibliografia">Bibliografia</a></nav>`;
  const experimentLinks = {
    cybersecurity: ['geometrie.html#cyber-network', 'Il grafo nell’atlante', 'The graph in the atlas'],
    'fisica-nanostrutture': [
      'geometrie.html#schwarzite-neck',
      'La schwarzite nell’atlante',
      'The schwarzite in the atlas',
    ],
    'calcolo-quantistico': ['esperimenti.html#bloch', 'Esperimento sulla sfera di Bloch', 'Bloch sphere experiment'],
  };
  const topicLink = id => {
    const link = experimentLinks[id];
    return link ? `<p><a class="text-link" href="${link[0]}">${link[data.language === 'en' ? 2 : 1]} ↗</a></p>` : '';
  };
  const topic = (
    a,
    i,
  ) => `<section class="research-topic${a.group !== 'ricerca' ? ' research-topic-secondary' : ''}" id="tema-${e(a.id)}" aria-label="${e(a.title)}">
      <h2 class="visually-hidden">${data.language === 'en' ? 'Research focus' : 'Tema di studio'}</h2>
      ${topicArtwork(a, data)}${
        a.group !== 'approfondimenti'
          ? `<div class="research-question"><span class="label">${a.group === 'ricerca' ? 'Problema affrontato' : 'Questione epistemologica'}</span>
              <p>${e(a.question)}</p>
            </div>`
          : ''
      }
      <div class="bio-prose">${biographyHtml(a.overview)}${
        a.approach ? `${a.group === 'ricerca' ? '<h3>Approccio e strumenti</h3>' : ''}${biographyHtml(a.approach)}` : ''
      }</div>
      ${a.methods.length ? `<div class="research-methods">${tagList(a.methods)}</div>` : ''}${
        a.activities.length
          ? `<div class="research-activities">
              <h3>Attività collegate</h3>
              ${a.activities.map(t => `<p>${e(t)}</p>`).join('')}</div>`
          : ''
      }${
        a.courseLink
          ? `<div class="actions">${btn('corso-' + a.courseLink + '.html', 'Vai al corso e ai materiali')}</div>`
          : ''
      }${a.id === 'fisica-nanostrutture' ? bilayerComparison(data) : ''}${topicLink(a.id)}${linkedPublications(a.publications, data)}</section>`;
  const refs = `<section class="research-bibliography" id="bibliografia" aria-labelledby="titolo-bibliografia">
      <div class="section-head">
        <div><span class="label">Bibliografia / ${data.publications.length} riferimenti</span>
          <h2 id="titolo-bibliografia">Pubblicazioni</h2>
          <p class="muted">Ogni scheda introduce il problema e i metodi trattati nel lavoro, sulla base dell’abstract o della sinossi editoriale consultati. La fonte è indicata accanto alla spiegazione.</p>
        </div>
        <div class="publication-profile-links">${scholarLink(data)}${ext(data.profile.air, 'Archivio AIR')}</div>
      </div>
      ${publicationHighlights(data)}${filterPanel('publications', [
        {
          name: 'category',
          label: 'Tipologia',
          all: 'Tutte le tipologie',
          options: [...new Set(data.publications.map(x => x.category))],
        },
      ])}
      <div id="publications">${data.publications.map(x => publicationCard(x, data)).join('')}
        <div class="empty" data-empty hidden>Nessuna pubblicazione corrisponde ai filtri.</div>
      </div>
    </section>`;
  if (detail)
    return `${titleHead('02', detail.title, detail.scope)}
      <div class="shell page-body">
        <div class="research-layout">${toc}
          <div class="research-content">${topic(detail)}<a class="return-link" href="ricerca.html#tema-${e(detail.id)}">← ${e(t(data, 'research.back'))}</a></div>
        </div>
      </div>`;
  return `${titleHead('02', 'Ricerca', r.subtitle, '', meshFigure(data, 'costa'))}
    <div class="shell page-body">
      <div class="research-opening">
        <div class="bio-prose">${biographyHtml(r.introduction)}</div>
        <div class="actions"><a class="text-link" href="ricerca.html#linee-ricerca">${data.language === 'en' ? 'Research topics' : 'Temi di ricerca'} ↓</a></div>
      </div>
      ${researchMap(data)}${cards}
      <details class="research-connections" id="collaborazioni">
        <summary>${e(r.connectionsTitle)}</summary>
        <div class="bio-prose">${biographyHtml(r.connections)}</div>
        <a class="text-link" href="cv.html#tesi">${data.language === 'en' ? 'Theses and projects' : 'Tesi e progetti'} ↗</a></details>
      ${refs}</div>`;
}

function publicationCard(x, data) {
  const en = data.language === 'en';
  const reviewed = x.readingStatus === 'reviewed';
  const source = x.readingUrl ? ext(x.readingUrl, 'Fonte della spiegazione') : '';
  const note =
    x.bibliographicNote && x.id !== 'pub-08' ? `<p class="publication-note">${e(x.bibliographicNote)}</p>` : '';
  const carbonModel = {
    'pub-04': 'carbon-nanoribbon',
    'pub-05': 'twisted-nanoribbon',
    'pub-06': 'carbon-nanoribbon',
    'pub-07': 'bilayer-nanoflake',
    'pub-12': 'schwarzite-neck',
    'pub-13': 'schwarzite-neck',
    'pub-17': 'schwarzite-neck',
  }[x.id];
  const modelLink = carbonModel
    ? `<p class="publication-model-link"><a class="text-link" href="geometrie.html#${carbonModel}">${en ? 'Explore the related geometry' : 'Esplora la geometria collegata'} ↗</a></p>`
    : '';
  const citationWarning = x.id === 'pub-08' ? `<p class="publication-note">${e(x.bibliographicNote)}</p>` : '';
  return `<article id="${e(x.id)}" class="publication-row publication-explained" data-item data-category="${e(x.category)}"><span class="pub-year">${e(x.year)}</span>
      <div class="publication-content"><span class="meta">${e(x.category)} / ${e(x.tag)}${x.id === 'pub-09' ? ' · ANNPR 2026' : ''}</span>
        <h3>${e(reviewed ? x.plainTitle : x.title)}</h3>
        ${
          reviewed
            ? `<p class="publication-contribution"><span class="label">${en ? 'Contribution in brief' : 'Il contributo in breve'}</span>${e(x.plainSummary)}</p>
              <details class="publication-bibliographic">
                <summary>${en ? 'Full bibliographic reference' : 'Riferimento bibliografico completo'}</summary>
                <p class="publication-original-title">${e(x.title)}</p>`
            : ''
        }
        <p class="publication-authors">${e(x.authors)}</p>
        <p class="publication-citation">${e(x.where)}</p>
        ${reviewed ? '</details>' : ''}${
          reviewed
            ? `<div class="publication-story">
                <details class="publication-detail">
                  <summary>Problema, metodo e risultati <span aria-hidden="true">+</span></summary>
                  <div class="publication-detail-body">
                    <p>${e(x.explanation)}</p>
                    <div class="publication-source"><span>${e(x.readingBasis)} · ${e(x.readDate)}</span>${source}</div>
                    ${note}</div>
                </details>
              </div>`
            : `<div class="publication-pending"><span class="label">Fonte incompleta</span>
                <p>Non è disponibile un abstract consultabile. È riportato il riferimento bibliografico, senza una sintesi dei risultati.</p>
              </div>`
        }${citationWarning}${modelLink}</div>
      <div class="pub-link"><button type="button" class="text-link js-only" data-copy-citation="${e(citationText(x))}">${e(t(data, 'research.cite'))}</button><span class="small" data-copy-status role="status"></span>${citationButtons(x, data)}${x.href ? ext(x.href, x.href.includes('doi.org/') ? 'DOI' : 'Riferimento') : ''}</div>
    </article>`;
}
function teachingFeature(f) {
  const { path, width, height } = f.poster;
  const heading = f.courseId ? 'h3' : 'h2';
  const actions = f.links.map(([url, label], i) => ext(url, label, i ? 'text-link' : 'button primary')).join('');
  return `<section class="teaching-feature" id="${f.id}" aria-labelledby="${f.id}-title">
      <div class="feature-head"><span class="eyebrow"${f.labelLang ? ` lang="${e(f.labelLang)}"` : ''}>${e(f.label)}</span>
        <${heading} id="${f.id}-title"${f.id === 'gaia' ? ' lang="en"' : ''}>${e(f.title)}</${heading}></div>
      <div class="mesh-figure feature-world"><img src="${path}" width="${width}" height="${height}" alt="" loading="lazy" decoding="async"></div>
      <div class="feature-copy">
        <p>${e(f.intro)}</p>
        ${f.programme ? `<p class="feature-programme">${inlineMarkdown(f.programme)}</p>` : ''}
        <p class="feature-question">${e(f.question)}</p>
        <p>${e(f.experiment)}</p>
        <div class="actions">${actions}</div>
        <p class="feature-note">${e(f.note)}</p>
      </div>
    </section>`;
}
function teachingBody(data) {
  const current = data.courses.reduce((v, c) => (c.academicYear > v ? c.academicYear : v), ''),
    hasMaterials = c => courseFeature(c, data) || data.lectures.some(l => l.course === c.id);
  const groups = [
    ['materials', 'course.available', data.courses.filter(hasMaterials)],
    ['current', 'course.current', data.courses.filter(c => c.academicYear === current && !hasMaterials(c))],
    ['archive', 'course.archive', data.courses.filter(c => c.academicYear !== current && !hasMaterials(c))],
  ];
  const filters = filterPanel(
    'courses',
    [
      {
        name: 'university',
        label: 'Ateneo',
        all: 'Tutti gli atenei',
        options: [
          ...new Map(
            data.courses.map(c => [
              c.universityShort,
              { value: c.universityShort, label: c.forUniversity || c.universityShort },
            ]),
          ).values(),
        ],
      },
      {
        name: 'year',
        label: 'Anno accademico',
        all: 'Tutti gli anni',
        options: [...new Set(data.courses.map(c => c.academicYear))],
      },
      {
        name: 'materials',
        label: data.language === 'en' ? 'Resources' : 'Risorse',
        all: data.language === 'en' ? 'All entries' : 'Tutte le schede',
        options: [
          { value: 'yes', label: t(data, 'course.available') },
          { value: 'no', label: t(data, 'course.references') },
        ],
      },
    ],
    'Cerca un insegnamento…',
  );
  const en = data.language === 'en';
  const intro = en
    ? 'Courses by university and academic year, with their materials. Under Artes are the lectures of the courses, the illustrated paths and the laboratories; GAIA is the scientific atlas.'
    : 'I corsi per ateneo e anno accademico, con i loro materiali. In Artes si trovano le lezioni dei corsi, i percorsi illustrati e i laboratori; GAIA è l’atlante scientifico.';
  const links = `<nav class="teaching-links" aria-label="${en ? 'Teaching shortcuts' : 'Collegamenti rapidi alla didattica'}">
      <a class="text-link" href="didattica.html#insegnamenti">${en ? 'Courses' : 'Corsi'} <span aria-hidden="true">↓</span></a>
      ${data.teachingFeatures
        .map(
          f =>
            `<a class="text-link"${f.courseId ? ` id="${f.id}"` : ''} href="${e(f.url)}">${e(f.short)} <span aria-hidden="true">${f.courseId ? '↗' : '↓'}</span></a>`,
        )
        .join('')}
      <a class="text-link" href="didattica.html#tm-apps-title">${collectionName} <span aria-hidden="true">↓</span></a>
    </nav>`;
  return `${titleHead('01', 'Didattica', intro, '', meshFigure(data, 'elicoide'), links)}
    <div class="shell page-body">${resumeStudy(data)}
      <div id="insegnamenti">${filters}</div>
      <div id="courses">${groups
        .filter(([, , courses]) => courses.length)
        .map(
          ([id, key, courses]) => `<section class="teaching-group" data-filter-group id="${id}">
              <h2>${e(t(data, key))}${id === 'current' ? ' · ' + e(current) : ''}</h2>
              <div class="course-grid">${courses.map(c => courseCard(c, data)).join('')}</div>
            </section>`,
        )
        .join('')}
        <div class="empty" data-empty hidden>${
          data.language === 'en' ? 'No course matches these filters.' : 'Nessun insegnamento corrisponde ai filtri.'
        }</div>
      </div>
      ${data.teachingFeatures
        .filter(f => !f.courseId)
        .map(teachingFeature)
        .join('')}${renderTeachingApps(data)}</div>`;
}
/** Slides, notes, topics and program of a module kept in the website of its course: the paths are in the field `site`. */
function courseSiteLinks(lecture, data, blank) {
  const en = data.language === 'en',
    { app, slides, notes, lab } = lecture.site,
    { url } = data.teachingApps.find(a => a.id === app),
    at = target => safeExternal(new URL(target, url).href);
  return [
    [at(slides), en ? 'Open slides' : 'Apri le slide', '↗', blank + ' hreflang="en"'],
    [at(notes), en ? 'Teaching notes' : 'Note', '↗', blank + ' hreflang="en"'],
    [at('#modulo/' + lecture.order), en ? 'Topics and exercises' : 'Argomenti e verifiche', '→', ' hreflang="en"'],
    [at(lab), en ? 'Python program' : 'Programma in Python', '↗', blank],
  ];
}
function courseExtension(course, data) {
  const en = data.language === 'en';
  if (course.id === 'matematica-i-informatica-2026-27') {
    const app = data.teachingApps.find(a => a.enabled && a.id === 'geostat-lab');
    if (app && safeExternal(app.url))
      return `<p><a class="text-link" href="${e(app.url)}"${launchAttributes(app)}>${en ? 'Explore spatial data in GeoStat Lab' : 'Esplora i dati spaziali in GeoStat Lab'} ↗</a></p>`;
  }
  if (course.id === 'advanced-calculus-2026-2027')
    return `<p><a class="text-link" href="geometrie.html#stochastic-paths">${
      en ? 'Explore stochastic paths in the atlas' : 'Esplora le traiettorie stocastiche nell’Atlante'
    } ↗</a></p>`;
  return '';
}
function courseBody(c, data) {
  const lectures = data.lectures.filter(l => l.course === c.id),
    modular = Boolean(c.materialsLabel);
  const feature = courseFeature(c, data);
  const materialsLabel = feature
    ? data.language === 'en'
      ? 'Notebooks and exercises'
      : 'Notebook ed esercitazioni'
    : modular
      ? 'Moduli scaricabili'
      : 'Lezioni e allegati';
  const en = data.language === 'en',
    slidesOf = l => data.studyGuide.modules.find(m => m.id === l.id);
  const countPages = lectures.reduce((n, l) => n + (slidesOf(l)?.pages || 0), 0);
  const humanSize = bytes =>
    (bytes / 1024 / 1024).toLocaleString(data.language === 'en' ? 'en-GB' : 'it-IT', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + ' MB';
  // Slides in the language of the page, the other edition with the same pages, then the topics one by one.
  const files = l => {
    const m = slidesOf(l),
      pdf = en ? 'Open PDF' : 'Apri PDF',
      other = en ? 'Italian PDF' : 'PDF in inglese',
      topics = en ? 'Topics and exercises' : 'Argomenti e verifiche',
      blank = ' target="_blank" rel="noopener noreferrer"';
    const links = m
      ? [
          [slidesAddress(m, data), pdf, '↗', blank],
          [slidesAddress(m, data, en ? 'it' : 'en'), other, '↗', blank + ` hreflang="${en ? 'it' : 'en'}"`],
          [lecturesAddress(data, '#modulo/' + l.order), topics, '→', ''],
        ]
      : l.site
        ? courseSiteLinks(l, data, blank)
        : l.files.map(f => [safeMedia(f), pdf, '↗', blank]);
    return links
      .map(
        ([href, label, arrow, attributes], i) =>
          `<a class="button${i ? '' : ' primary'}" href="${e(href)}"${attributes} aria-label="${label}: ${e(l.title)}">${label} <span aria-hidden="true">${arrow}</span></a>`,
      )
      .join('');
  };
  const details = l => {
    const m = slidesOf(l);
    return [m && `${m.pages} pagine PDF`, m && humanSize(m.bytes[data.language || 'it']), e(l.authors || '')]
      .filter(Boolean)
      .join(' · ');
  };
  const meta = [
    ['Ateneo', c.forUniversity ? null : c.universityShort],
    ['Dipartimento', c.department],
    ['Anno accademico', c.academicYear],
    ['Docente e materiali', c.teacher],
    ['Responsabile dell’insegnamento', c.coordinator],
    ['Crediti', c.credits],
    ['Durata', c.hours],
    ['Accesso', 'Pubblico'],
  ].filter(([, v]) => v);
  const intro = `<div class="course-overview"><span class="label">${modular ? 'Il percorso dei materiali' : 'Il corso'}</span>
      <p class="course-intro">${e(c.summary)}</p>
      ${c.description ? `<p class="muted">${e(c.description)}</p>` : ''}${
        modular
          ? `<div class="course-facts">
              <div><strong>${lectures.length}</strong><span>moduli</span></div>
              <div><strong>${countPages.toLocaleString(data.language === 'en' ? 'en-GB' : 'it-IT')}</strong><span>pagine PDF</span></div>
              <div><strong>PDF</strong><span>accesso libero</span></div>
            </div>
            <p class="learning-path">${e(c.learningPath)}</p>`
          : ''
      }</div>`;
  const index = modular
    ? `<nav class="module-index" aria-label="Indice dei moduli del corso"><span class="label">Scegli un modulo</span>${lectures
        .map(
          l =>
            `<a href="corso-${e(c.id)}.html#lezione-${e(l.id)}"><span>${String(l.order).padStart(2, '0')}</span>${e(l.title)}</a>`,
        )
        .join('')}</nav>`
    : '';
  const body = lectures.length
    ? lectures
        .map(
          l => `<article class="lesson${modular ? ' quantum-module' : ''}" id="lezione-${e(l.id)}"><span class="number">${String(l.order).padStart(2, '0')}</span>
              <div class="lesson-content"><span class="label">${modular || l.site ? 'Modulo' : 'Lezione'} ${String(l.order).padStart(2, '0')}</span>
                <h3>${e(l.title)}</h3>
                <p>${e(l.summary || '')}</p>
                ${l.topics?.length ? `<ul class="module-topics">${l.topics.map(t => `<li>${e(t)}</li>`).join('')}</ul>` : ''}
                <p class="module-meta">${details(l)}</p>
                <div class="lesson-files">${files(l)}</div>
                ${modular ? moduleGoal(data, l) : ''}${studyMap(l, data)}${studyLinks(l, data)}${
                  l.license ? `<p class="module-license">Licenza indicata nel documento: ${e(l.license)}.</p>` : ''
                }${l.body ? `<div class="prose">${markdown(l.body)}</div>` : ''}</div>
            </article>`,
        )
        .join('')
    : feature
      ? ''
      : empty(
          t(data, 'course.references'),
          t(data, 'course.noFiles'),
          data.language === 'en' ? 'Course details' : 'Scheda del corso',
        );
  return `${titleHead(
    '01',
    c.title,
    (c.forUniversity || c.university) + ' · Anno accademico ' + c.academicYear,
    'didattica.html',
    courseArtwork(c, data),
  )}
    <div class="shell page-body">
      <div class="content-grid course-layout">
        <div>${
          !c.verified
            ? notice('<strong>Anno accademico da riconfermare.</strong> La scheda non è inclusa nella build pubblica.')
            : ''
        }${intro}${courseExtension(c, data)}${modular ? resumeStudy(data) + studyWorkbench(data, lectures) : ''}${index}${
          c.id === 'quantum-post-quantum-computing-2026-2027'
            ? `<section class="course-model-note">
                <div>
                  <h2>Quantum e post-quantum</h2>
                  <p>La sfera di Bloch descrive gli stati puri di un qubit, mentre i reticoli offrono la struttura matematica su cui si fondano alcune costruzioni crittografiche post-quantistiche, mettendo in relazione due ambiti che affrontano problemi differenti.</p>
                </div>
                ${geometry('lattice', '', data)}</section>`
            : ''
        }
          <section class="section module-library" aria-label="${modular ? 'Moduli didattici' : materialsLabel}">
            <div class="section-head">
              <div><span class="label">${materialsLabel}</span>
                <h2>${modular ? 'Materiali del corso' : 'Materiali didattici.'}</h2>
              </div>
            </div>
            ${
              modular
                ? `<p class="course-note">${e(t(data, 'study.note'))} ${e(t(data, 'study.destinations'))}</p>`
                : ''
            }${feature ? teachingFeature(feature) : ''}${body}</section>
          <a class="return-link" href="didattica.html">← Tutti gli insegnamenti</a></div>
        <aside class="side-panel course-sidebar"><span class="label">Scheda del corso</span>
          <h2>Dati del corso</h2>
          <dl>${meta.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
          ${ext(c.source, 'Pagina istituzionale')}
          <p class="small muted">I materiali pubblicati sono liberamente consultabili. Per programma ufficiale, esami e calendario resta valido il riferimento istituzionale.</p>
        </aside>
      </div>
    </div>`;
}

// Travel diaries, generated from one Markdown source per journey. The grid shows only uploaded originals.
function travelDate(date, language) {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'it-IT', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'));
}
function travelImage(file, alt, cls = '') {
  return `<img class="${cls}" src="${e(safeMedia(file))}" alt="${e(alt)}" loading="lazy" decoding="async">`;
}
function travelLightbox(data, body) {
  const en = data.language === 'en';
  return `<dialog class="travel-lightbox" id="travel-lightbox" aria-label="${en ? 'Viewer' : 'Visualizzatore'}">
      <div class="travel-lightbox-inner">
        <div class="travel-lightbox-head"><span data-travel-count aria-live="polite"></span><button type="button" class="travel-lightbox-close" data-travel-close aria-label="${en ? 'Close' : 'Chiudi'}">×</button></div>
        <figure aria-label="${en ? 'Image or diagram' : 'Immagine o diagramma'}"><img data-travel-large alt="">
          <figcaption data-travel-caption></figcaption>
        </figure>
        <div class="travel-lightbox-controls"><button type="button" data-travel-prev aria-label="${en ? 'Previous' : 'Precedente'}">← ${en ? 'Previous' : 'Precedente'}</button><button type="button" data-travel-zoom aria-pressed="false">Zoom</button><button type="button" data-travel-next aria-label="${en ? 'Next' : 'Successiva'}">${en ? 'Next' : 'Successiva'} →</button></div>
      </div>
    </dialog>`;
}
function travelCard(trip, data) {
  const en = data.language === 'en',
    date = travelDate(trip.date, data.language),
    dest = `viaggio-${trip.id}.html`;
  return `<article class="travel-card" data-item data-kind="${e(trip.kind)}"><a href="${e(dest)}" class="travel-card-link">
        <div class="travel-card-image">${
          trip.cover
            ? travelImage(trip.cover, trip.photos.find(p => p.file === trip.cover)?.alt || trip.title)
            : '<div class="travel-contours" aria-hidden="true"></div>'
        }</div>
        <div class="travel-card-copy"><span class="travel-card-meta">${e(trip.kind)} · ${e(date)}</span>
          <h2>${e(trip.title)}</h2>
          <p class="travel-card-place">${e(trip.place)}</p>
          <p>${e(trip.excerpt)}</p>
          <span class="text-link">${en ? 'Read diary' : 'Leggi il diario'} ↗</span></div>
      </a></article>`;
}
function travelIndexPage(data) {
  const en = data.language === 'en',
    t = data.travelIndex;
  const count = data.travels.length;
  const list = count
    ? `<div class="travel-list" id="travel-list">${data.travels.map(x => travelCard(x, data)).join('')}
        <div class="empty" data-empty hidden>${en ? 'No journeys match these filters.' : 'Nessun viaggio corrisponde ai filtri.'}</div>
      </div>`
    : `<div class="travel-empty">
        <div class="travel-contours" aria-hidden="true"></div>
        <div><span class="label">${en ? 'A personal archive' : 'Un archivio personale'}</span>
          <p>${e(t.nessunViaggio)}</p>
          <a class="text-link" href="cv.html#interessi-personali">${en ? 'About the personal interests' : 'Gli interessi personali'} ↗</a></div>
      </div>`;
  const filter =
    count > 1
      ? filterPanel(
          'travel-list',
          [
            {
              name: 'kind',
              label: en ? 'Category' : 'Categoria',
              all: en ? 'All types' : 'Tutti i tipi',
              options: [...new Set(data.travels.map(x => x.kind))],
            },
          ],
          en ? 'Search a place or journey…' : 'Cerca un luogo o un viaggio…',
        )
      : '';
  return `${titleHead('09', t.titolo, t.introduzione, '', meshFigure(data, 'arco'))}
    <div class="shell page-body travel-page">
      <div class="travel-page-intro">
        <p>${e(t.nota)}</p>
      </div>
      ${filter}${list}</div>`;
}
function travelDiaryPage(trip, data) {
  const en = data.language === 'en';
  const photos = trip.photos;
  const gallery = photos.length
    ? `<section class="travel-gallery-block" aria-labelledby="travel-album-title">
        <div class="section-head">
          <div><span class="label">${en ? 'Photographs' : 'Fotografie'}</span>
            <h2 id="travel-album-title">${en ? 'Photo album' : 'Album fotografico'}</h2>
          </div>
          <p>${photos.length} ${en ? (photos.length === 1 ? 'photo' : 'photos') : photos.length === 1 ? 'fotografia' : 'fotografie'}</p>
        </div>
        <div class="travel-gallery" data-travel-gallery>${photos
          .map(
            (
              photo,
              i,
            ) => `<figure><a href="${e(safeMedia(photo.file))}" data-travel-photo data-photo-index="${i}" target="_blank" rel="noopener noreferrer" aria-label="${en ? 'Open photo' : 'Apri fotografia'} ${i + 1}: ${e(photo.alt)}">${travelImage(photo.file, photo.alt)}</a>
                <figcaption>${e(photo.alt)}</figcaption>
              </figure>`,
          )
          .join('')}</div>
      </section>`
    : '';
  const languageNote = trip.translationMissing
    ? `<div class="notice">
        <p>${
          en
            ? 'This diary has not yet been translated into English. Read the original Italian text for the full account.'
            : 'La traduzione inglese non è ancora disponibile.'
        } <a href="../viaggio-${e(trip.id)}.html" lang="it">Italiano ↗</a></p>
      </div>`
    : '';
  const status = trip.draft
    ? `<div class="notice"><strong>${en ? 'Unpublished draft' : 'Bozza non pubblicata'}</strong></div>`
    : '';
  const photoAlert = trip.missingPhotoCount
    ? `<p class="notice">${
        en
          ? 'Some draft photographs have not been uploaded yet.'
          : 'Alcune fotografie della bozza non sono ancora state caricate.'
      }</p>`
    : '';
  return `${titleHead('09', trip.title, trip.excerpt)}
    <div class="shell page-body travel-detail">
      <nav class="travel-back"><a class="text-link" href="viaggi.html">← ${en ? 'All journeys' : 'Tutti i viaggi'}</a></nav>
      ${status}${photoAlert}${languageNote}
      <div class="travel-diary-meta"><span>${e(trip.kind)}</span><span>${e(trip.place)}</span><time datetime="${e(trip.date)}">${e(travelDate(trip.date, data.language))}</time></div>
      <div class="travel-diary-layout">
        <article class="prose travel-diary">${markdown(trip.diary)}</article>
        ${
          trip.cover
            ? `<aside class="travel-diary-cover">${travelImage(trip.cover, trip.photos.find(p => p.file === trip.cover)?.alt || trip.title)}</aside>`
            : ''
        }</div>
      ${gallery}</div>`;
}
export function renderPages(data) {
  const pages = [],
    p = data.profile,
    h = data.home;
  const add = (file, title, description, body, section) =>
    pages.push({ file, title: textFor(title, data), description: textFor(description, data), body, section });
  const otherPost = data.posts.find(post => !post.draft && post.id !== equilibriumId);
  const selected = data.editorialSelection.publications
    .map(record => ({ record, pub: data.publications.find(x => x.id === record.id) }))
    .filter(x => x.pub);
  add(
    'index.html',
    'Marzio De Corato',
    'Topological Manifolds: ricerca, didattica e scrittura di Marzio De Corato.',
    `
      ${homeTerminal(data)}
      ${homeAcross(data)}
      <section class="section home-research">
        <div class="shell">
          <div class="section-head">
            <div><span class="label">${e(t(data, 'home.selected'))}</span>
              <h2>${data.language === 'en' ? 'Recent research' : 'Attività scientifica recente'}</h2>
              <p class="small muted">${e(h.settori)}</p>
            </div>
            <div class="actions"><a class="text-link" href="ricerca.html#mappa-ricerca">${data.language === 'en' ? 'Publication map' : 'Mappa delle pubblicazioni'} ↗</a><a class="text-link" href="ricerca.html#bibliografia">${e(t(data, 'research.bibliography'))} ↗</a></div>
          </div>
          <div class="selected-grid">${selected
            .map(
              ({
                record,
                pub: x,
              }) => `<article class="publication-feature"><span class="meta">${e(publicationDate(x, data))}${x.id === 'pub-09' ? '' : ' / ' + e(x.category)}</span>
                  <h3><a href="ricerca.html#${x.id}">${e(x.plainTitle || x.title)}</a></h3>
                  <p>${e(record.reason[data.language || 'it'])}</p>
                  <a class="text-link" href="ricerca.html#${x.id}">${data.language === 'en' ? 'Read the entry' : 'Leggi la scheda'} ↗</a></article>`,
            )
            .join('')}</div>
        </div>
      </section>
      ${
        otherPost
          ? `<section class="section home-latest-post">
              <div class="shell">
                <div class="home-latest-grid">
                  <div><span class="label">Dal blog</span>
                    <h2>${e(otherPost.title)}</h2>
                    <p>${e(otherPost.excerpt)}</p>
                  </div>
                  <a class="text-link" href="articolo-${e(otherPost.id)}.html">Leggi l'articolo ↗</a></div>
              </div>
            </section>`
          : ''
      }`,
  );
  for (const page of themePages(data)) add(page.file, page.title, page.description, page.body);
  add(
    'laboratori.html',
    collectionName,
    data.language === 'en'
      ? `Lectures, illustrated paths and laboratories: ${labNames(data)}, with the GAIA atlas.`
      : `Lezioni, percorsi illustrati e laboratori: ${labNames(data)}, con l’atlante GAIA.`,
    labPanelsPage(data),
    'didattica.html',
  );
  add(
    'didattica.html',
    'Didattica',
    'Insegnamenti e materiali didattici pubblici, organizzati per ateneo e anno accademico.',
    teachingBody(data),
  );
  for (const c of data.courses) {
    add(
      `corso-${c.id}.html`,
      c.title + ' · ' + c.academicYear,
      (data.language === 'en' ? 'Course details and available materials: ' : 'Scheda e materiali disponibili: ') +
        c.title +
        ' · ' +
        (c.forUniversity || c.universityShort) +
        ' · ' +
        c.academicYear,
      courseBody(c, data),
      'didattica.html',
    );
  }
  for (const area of data.research.areas)
    add(`tema-${area.id}.html`, area.shortTitle, area.question, researchBody(data, area), 'ricerca.html');
  add(
    'ricerca.html',
    'Ricerca',
    'Temi e metodi di ricerca di Marzio De Corato: Explainable AI, cybersecurity, fisica computazionale, metodi quantitativi e calcolo quantistico.',
    researchBody(data),
  );
  add(
    'blog.html',
    'Blog & idee',
    'Il quaderno editoriale di Topological Manifolds: appunti, riflessioni e approfondimenti.',
    `${titleHead(
      '03',
      'Blog & idee',
      'Raccolgo qui saggi e letture attraverso i quali approfondisco il rapporto fra informazione, conoscenza e decisioni, seguendo gli interrogativi che emergono quando i problemi scientifici incontrano le loro implicazioni storiche e culturali.',
      '',
      meshFigure(data, 'frangente'),
    )}
      <div class="shell page-body">${
        data.posts.length
          ? blogIndex(data)
          : empty(
              'Nessun articolo pubblicato',
              'La raccolta si aprirà con la pubblicazione del primo contributo.',
              'Blog / In preparazione',
            )
      }${
        data.preview && data.posts.some(x => x.draft && !x.demo)
          ? notice(
              '<strong>Bozza editoriale.</strong> L’articolo in preparazione è visibile soltanto nell’anteprima: il testo Overleaf non è ancora stato importato e non entra nel sito pubblico.',
            )
          : data.preview && data.posts.some(x => x.demo)
            ? notice('<strong>Articolo di esempio.</strong> Testo dimostrativo escluso dal sito pubblico.')
            : ''
      }</div>`,
  );
  for (const post of data.posts) {
    const reading = articleReading(post, data);
    const en = data.language === 'en';
    add(
      `articolo-${post.id}.html`,
      post.title,
      post.excerpt || post.title,
      `${
        post.id === branchesEssayId
          ? coastHeading(post, data.language)
          : titleHead(
              '03',
              post.title,
              post.subtitle || post.excerpt || '',
              '',
              post.geometria
                ? geometry(post.geometria, '', data)
                : post.id === 'colpire-i-nervi-del-sistema'
                  ? geometry('program-flow', '', data)
                  : '',
            )
      }
        <div class="shell page-body">
          <div class="article-layout">
            <aside class="article-sidebar">${reading.resume}${reading.toc}${printButton(data)}
              <p>${e(post.category)}<br>${e(post.date)}</p>
              <p>${reading.minutes} min di lettura</p>
              ${
                post.pdf
                  ? `<p><a class="article-pdf-link" href="${e(safeMedia(post.pdf))}" target="_blank" rel="noopener noreferrer">${en ? 'Read the Italian PDF' : 'Leggi il PDF'} ↗</a></p>
                    <p><a class="article-pdf-link" href="${e(safeMedia(post.pdf))}" download>${en ? 'Download the Italian PDF' : 'Scarica il PDF'} ↓</a></p>`
                  : ''
              }
              <p><a href="blog.html">← Tutti gli articoli</a></p>
            </aside>
            <article>${
              post.translationMissing
                ? notice(
                    'The English translation is not yet available. <a href="../articolo-' +
                      e(post.id) +
                      '.html" lang="it">Read the original Italian article ↗</a>',
                  )
                : data.language === 'en'
                  ? notice(
                      'English translation of the Italian essay.' +
                        (post.pdf ? ' The downloadable PDF is the Italian edition.' : ''),
                    )
                  : ''
            }${
              post.demo
                ? notice('<strong>TESTO DI ESEMPIO.</strong> Contenuto dimostrativo, non pubblicato.')
                : post.draft
                  ? notice(
                      '<strong>BOZZA NON PUBBLICATA.</strong> Il testo integrale sarà verificato e inserito a partire dal sorgente Overleaf.',
                    )
                  : ''
            }${post.cover ? `<img src="${e(safeMedia(post.cover))}" alt="${e(post.coverAlt || '')}" loading="lazy">` : ''}
              <div class="prose" data-reading-body>${reading.body}</div>
              ${
                post.id === thinkingEssayId
                  ? `<p>${extMedia(
                      'media/docs/' + thinkingEssayId + '-tavole.pdf',
                      en ? 'Plates in PDF (Italian)' : 'Tavole in PDF',
                    )}</p>`
                  : ''
              }${
                post.id === equilibriumId
                  ? `<p><a class="text-link" href="cv.html#geometria-vissuta">${
                      data.language === 'en'
                        ? 'Geometry and the body in the biography'
                        : 'Geometria e corpo nella biografia'
                    } ↗</a></p>`
                  : ''
              }<a class="return-link" href="blog.html">← Torna al quaderno</a></article>
          </div>
        </div>`,
      'blog.html',
    );
  }
  add(
    'cv.html',
    'Profilo & CV',
    'Biografia, interessi personali, formazione e attività accademiche di Marzio De Corato.',
    profilePage(data),
  );
  add(
    'contatti.html',
    'Contatti',
    'Email di contatto e profili professionali di Marzio De Corato.',
    `${titleHead(
      '05',
      'Contatti',
      'Puoi scrivermi per questioni relative agli insegnamenti, per discutere un lavoro di ricerca o per condividere osservazioni sui materiali pubblicati, indicando il corso o il tema cui desideri riferirti.',
      '',
      meshFigure(data, 'membrana'),
    )}
      <div class="shell page-body">
        <div class="contact-grid">
          <section class="contact-block"><span class="label">Email</span>
            <h2>Contatto accademico</h2>
            <a class="email" href="mailto:${e(p.email)}">${e(p.email)}</a>
            <p class="small muted">Per le richieste didattiche, indica nell’oggetto il nome dell’insegnamento e l’anno accademico, così che possa individuare i materiali ai quali fai riferimento.</p>
            <p class="small muted">Se scrivi a proposito di una pubblicazione o di una pagina del sito, aggiungi il titolo o il collegamento insieme alle osservazioni che desideri discutere.</p>
          </section>
          <section class="contact-block"><span class="label">Riferimenti</span>
            <h2>Profili e atenei</h2>
            <div class="contact-links">${scholarLink(data)}${[
              [p.unimi, 'Università degli Studi di Milano'],
              [p.cattolica, 'Università Cattolica del Sacro Cuore'],
              [p.orcid, 'ORCID'],
              [p.air, 'AIR — Archivio della ricerca'],
              [p.github, 'GitHub'],
              [p.linkedin, 'LinkedIn'],
            ]
              .map(([url, label]) => ext(url, label, ''))
              .join('')}</div>
          </section>
        </div>
      </div>`,
  );
  add(
    'risorse.html',
    'Risorse',
    'Accessi ai materiali didattici, al curriculum e agli archivi della ricerca.',
    `${titleHead(
      '06',
      'Risorse',
      'Questa pagina riunisce i collegamenti attraverso i quali puoi raggiungere i materiali dei corsi, risalire alle pubblicazioni nell’archivio istituzionale e consultare il curriculum, mantenendo a portata di mano i riferimenti utili durante la lettura del sito.',
      '',
      meshFigure(data, 'dune'),
    )}
      <div class="shell page-body">
        <div class="resource-list">
          <section class="resource"><span class="label">01 / Per studiare</span>
            <h2>Materiali didattici</h2>
            <p>Consulta le lezioni dei corsi, analizza i dati geologici con R, apri i percorsi e i laboratori di Artes o esplora l’atlante scientifico GAIA.</p>
            <div class="resource-links"><a class="text-link" href="corso-quantum-post-quantum-computing-2026-2027.html">Quantum · 7 moduli ↗</a>${data.teachingFeatures
              .map(f => `<a class="text-link" href="${e(f.url)}">${e(f.short)} ↗</a>`)
              .join('')}</div>
          </section>
          <section class="resource"><span class="label">02 / Per approfondire</span>
            <h2>Archivio della ricerca</h2>
            <p>Il profilo AIR dell’Università degli Studi di Milano consente di risalire ai riferimenti delle pubblicazioni, che nel sito sono accompagnati da schede introduttive sui problemi e sui metodi affrontati.</p>
            ${ext(p.air, 'Apri AIR')}</section>
          <section class="resource"><span class="label">03 / Profilo</span>
            <h2>Curriculum PDF</h2>
            <p>Il curriculum in PDF riunisce formazione, esperienze professionali e attività accademiche, offrendo un documento da consultare o conservare insieme al profilo presentato nel sito.</p>
            <a class="text-link" href="${safeMedia(p.cvPdf)}">Apri il curriculum ↗</a></section>
          <section class="resource"><span class="label">04 / Codice</span>
            <h2>Profilo GitHub</h2>
            <p>Il profilo GitHub permette di consultare le repository pubbliche e di seguire il codice dei progetti disponibili, mantenendo il riferimento alle rispettive descrizioni e istruzioni d’uso.</p>
            ${ext(p.github, 'Vai al profilo')}</section>
        </div>
      </div>`,
  );
  add(
    'cerca.html',
    'Cerca',
    'Ricerca locale tra pagine, corsi, pubblicazioni e profilo.',
    `${titleHead(
      '07',
      'Cerca',
      'Trova un insegnamento, una pubblicazione o una sezione. La ricerca avviene nel browser, senza inviare le parole cercate a un servizio esterno.',
    )}
      <div class="shell page-body">${filterPanel('search-results', [], 'Cerca in Topological Manifolds…')}
        <div id="search-results">${searchRows(data)}</div>
      </div>`,
  );
  add(
    '404.html',
    'Pagina non trovata',
    'Il percorso richiesto non è presente nel sito.',
    `${titleHead(
      '404',
      'Percorso non trovato',
      'La pagina potrebbe essere stata spostata oppure il collegamento non è corretto.',
    )}
      <div class="shell page-body">${btn('index.html', 'Torna alla home', true)} <a class="text-link" href="cerca.html">Cerca un contenuto ↗</a></div>`,
  );
  add(
    'viaggi.html',
    'Viaggi ed escursioni',
    data.language === 'en'
      ? 'Travel diaries, walks and photo albums.'
      : 'Diari di viaggio, cammini e album fotografici.',
    travelIndexPage(data),
  );
  for (const trip of data.travels) {
    add(`viaggio-${trip.id}.html`, trip.title, trip.excerpt, travelDiaryPage(trip, data), 'viaggi.html');
  }
  add(
    'esperimenti.html',
    t(data, 'experiments.title'),
    data.language === 'en'
      ? 'Interactive qubit, wave and decision-threshold experiments.'
      : 'Esperimenti interattivi su qubit, onde e soglie decisionali.',
    `${titleHead('10', t(data, 'experiments.title'), t(data, 'experiments.intro'), '', meshFigure(data, 'interferenza'))}${experimentsPage(data)}`,
    'geometrie.html',
  );
  add(
    'geometrie.html',
    'Atlante delle forme',
    data.language === 'en'
      ? 'Explore a basalt cliff, twelve interactive mesh studies, 3D objects by theme, scientific models and a cyberattack graph.'
      : 'Esplora una falesia di basalto, dodici studi a maglia interattivi, oggetti 3D per tema, modelli scientifici e un grafo dei cyberattacchi.',
    `${titleHead('08', 'Atlante delle forme', data.language === 'en' ? 'From rock formations to mathematical surfaces, waves and graphs.' : 'Dalle forme della roccia alle superfici matematiche, alle onde e ai grafi.')}${geometryAtlas(data)}`,
  );
  const identity = identityPages(data);
  const namePage = identity.find(x => x.file === 'manifold.html');
  if (namePage)
    namePage.body += `<div id="letture"></div> <section class="section epigraphs" aria-labelledby="epigraphs-title">
        <div class="shell">
          <div class="section-head">
            <div><span class="label">${e(h.etichettaEpigrafi)}</span>
              <h2 id="epigraphs-title">${e(h.titoloEpigrafi)}</h2>
            </div>
          </div>
          <div class="epigraph-grid">${data.epigraphs
            .map(
              q => `<figure class="epigraph-card" data-epigraph="${q.id}">
                  <div class="epigraph-author">${e(q.author)}</div>
                  <div class="epigraph-reading">
                    <p>${e(q.note)}</p>
                    <details>
                      <summary>Leggi il passo</summary>
                      <blockquote lang="${data.language || 'it'}">
                        <p>“${e(q.quote)}”</p>
                      </blockquote>
                    </details>
                  </div>
                  <figcaption>${inlineMarkdown(q.source)}</figcaption>
                </figure>`,
            )
            .join('')}</div>
        </div>
      </section>
`;
  pages.push(...identity);
  return pages.map(page => ({
    ...page,
    title: textFor(page.title, data),
    description: textFor(page.description, data),
    body: localiseHtml(page.body + themeReturn(page.file, data), data),
  }));
}
