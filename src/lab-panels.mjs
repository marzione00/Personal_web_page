/** The laboratories page: one panel for each laboratory, grouped by the themes of the site.
 *  content/lab-panels.json holds the texts and the entry points; the theme of a laboratory is in
 *  content/themes.json, its address and languages in content/teaching-apps.json. */
import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml as e } from './safety.mjs';
import { collectionName, formerAnchor, launchAttributes, laboratoryLanguages } from './teaching-apps.mjs';
import { laboratoryModel, laboratoryModels } from './lab-models.mjs';
import { objectCatalog, objectFigure, objectImage } from './object-studies.mjs';

const fields = ['app', 'object', 'model', 'subtitle', 'question', 'intro', 'routes'];
// A page of the laboratory, a query, a fragment: never another address.
const target =
  /^(?=.)(?:[a-z-]+\/|[a-z-]+\.html)?(?:\?[a-z]+=[a-z0-9-]+(?:&[a-z]+=[a-z0-9-]+)*)?(?:#[A-Za-z0-9/._-]+)?$/;
const fail = message => {
  throw Error('Pannelli dei laboratori: ' + message);
};
const bilingual = v => v && ['it', 'en'].every(l => typeof v[l] === 'string' && v[l].trim() && v[l].length < 600);
const inLanguage = (value, language) => (typeof value === 'string' ? value : value?.[language]);

export function loadLabPanels(root) {
  const file = path.join(root, 'content/lab-panels.json');
  if (fs.statSync(file).size > 65536) fail('catalogo troppo grande');
  const { schemaVersion, panels } = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (schemaVersion !== 1 || !Array.isArray(panels)) fail('catalogo non valido');
  const apps = new Set();
  for (const panel of panels) {
    const { app, object, model, subtitle, question, intro, routes } = panel;
    if (Object.keys(panel).some(k => !fields.includes(k)) || typeof app !== 'string' || apps.has(app))
      fail('scheda sconosciuta o duplicata: ' + app);
    apps.add(app);
    if (!objectCatalog.some(m => m.id === 'oggetto-' + object)) fail(app + ': oggetto 3D sconosciuto');
    if (model && !laboratoryModels.includes(model)) fail(app + ': schema interattivo sconosciuto');
    if (![subtitle, question, intro].every(bilingual)) fail(app + ': testi mancanti');
    if (!Array.isArray(routes) || !routes.length || routes.length > 8) fail(app + ': esperimenti mancanti');
    for (const language of ['it', 'en']) {
      const targets = routes.map(r => inLanguage(r.target, language));
      if (targets.some(t => typeof t !== 'string' || !target.test(t)) || new Set(targets).size !== targets.length)
        fail(app + ': destinazione non valida');
    }
    if (!routes.every(r => bilingual(r.title) && bilingual(r.note))) fail(app + ': esperimento senza testo');
  }
  return panels;
}

/** Laboratories under the theme that lists them, in the order of the themes. */
export function labTopics(data) {
  const active = data.teachingApps.filter(app => app.enabled);
  const topics = data.themes.items
    .map(theme => ({ theme, apps: theme.labs.map(id => active.find(app => app.id === id)).filter(Boolean) }))
    .filter(topic => topic.apps.length);
  for (const app of active) {
    if (!data.labPanels.some(panel => panel.app === app.id)) fail('manca il pannello di ' + app.title);
    if (topics.filter(topic => topic.apps.includes(app)).length !== 1)
      fail(app.title + ' deve stare in un solo tema di content/themes.json');
  }
  return topics;
}

function labPanel(app, panel, l) {
  const en = l === 'en',
    object = objectCatalog.find(m => m.id === 'oggetto-' + panel.object),
    routes = panel.routes
      .map(route => {
        const href = new URL(inLanguage(route.target, l), app.url).href;
        return `<li><a href="${e(href)}"${launchAttributes(app, app.title + ' · ' + route.title[l])}><strong>${e(route.title[l])}</strong><small>${e(route.note[l])}</small></a></li>`;
      })
      .join('');
  return `<article class="lab-panel" id="mission-${e(app.id)}" aria-labelledby="mission-title-${e(app.id)}">
          ${objectFigure(object, l)}
          <div class="lab-panel-copy">${formerAnchor(app, 'mission-')}
            <h3 id="mission-title-${e(app.id)}">${e(app.title)}</h3>
            <p class="lab-panel-subtitle">${e(panel.subtitle[l])}</p>
            <p class="lab-panel-question">${e(panel.question[l])}</p>
            <p>${e(panel.intro[l])}</p>
            <div class="lab-panel-entry">
              <a class="button primary" href="${e(app.url)}"${launchAttributes(app)} aria-label="${en ? 'Enter' : 'Entra'}: ${e(app.title)}">${en ? 'Enter' : 'Entra'} <span aria-hidden="true">→</span></a>
              <p>${laboratoryLanguages(app, l)} · <a href="${e(app.repository)}" target="_blank" rel="noopener noreferrer">${en ? 'Source code' : 'Codice sorgente'}</a></p>
            </div>
          </div>
          <div class="lab-panel-routes">
            <h4>${en ? 'Where to start' : 'Da dove cominciare'}</h4>
            <ul>${routes}</ul>
            ${panel.model ? `<details><summary>${en ? 'Try it here' : 'Prova qui'}</summary>${laboratoryModel(panel.model, en)}</details>` : ''}
          </div>
        </article>`;
}

/** The shelf at the head of the page: every laboratory with its object, then the atlases a theme adds under "more". */
function shelf(data, l) {
  const cover = ({ href, object, title, text, theme }) => {
    const id = 'oggetto-' + object;
    if (!objectCatalog.some(m => m.id === id)) fail(title + ': oggetto 3D sconosciuto');
    return `<li data-hue="${theme.id}"><a href="${e(href)}"><img src="${objectImage(id)}" width="1440" height="960" alt="" decoding="async">
            <strong>${e(title)}</strong><span>${e(text)}</span></a></li>`;
  };
  return `<ul class="lab-shelf">${data.themes.items
    .flatMap(theme => [
      ...theme.labs
        .map(id => [data.teachingApps.find(app => app.id === id), data.labPanels.find(panel => panel.app === id)])
        .filter(([app]) => app?.enabled)
        .map(([app, panel]) => ({
          href: '#mission-' + app.id,
          object: panel.object,
          title: app.title,
          text: panel.subtitle[l],
          theme,
        })),
      ...(theme.more || [])
        .map(id => data.themes.links[id])
        .filter(link => link.object)
        .map(link => ({ href: link.href, object: link.object, title: link[l], text: link.subtitle[l], theme })),
    ])
    .map(cover)
    .join('')}</ul>`;
}

export function labPanelsPage(data) {
  const en = data.language === 'en',
    l = en ? 'en' : 'it';
  const topics = labTopics(data)
    .map(
      ({ theme, apps }) => `<section class="lab-topic" data-hue="${theme.id}" aria-labelledby="argomento-${theme.id}">
        <h2 id="argomento-${theme.id}">${e(theme.name)}</h2>
        <div class="lab-topic-panels">${apps
          .map(app =>
            labPanel(
              app,
              data.labPanels.find(panel => panel.app === app.id),
              l,
            ),
          )
          .join('')}</div>
      </section>`,
    )
    .join('');
  return `<div class="lab-page shell">
      <header class="lab-heading">
        <a class="text-link" href="didattica.html">← ${en ? 'Teaching' : 'Didattica'}</a>
        <h1>${collectionName}<span class="dot">.</span></h1>
        <p>${
          en
            ? 'In Latin <i lang="la">ars</i> means at once an art, its method and the treatise that sets them out. The name gathers the lectures on quantum computing and on differential equations, those on computer security with the laboratory of protocols, the illustrated paths through information, quanta and systems that regulate themselves, the laboratories of programming, computer architecture and statistics, the study of āsana sequences and the GAIA atlas.'
            : 'In latino <i lang="la">ars</i> indica insieme un’arte, il suo metodo e il trattato che li espone. Sotto questo nome si raccolgono le lezioni sul calcolo quantistico e sulle equazioni differenziali, quelle sulla sicurezza informatica con il laboratorio dei protocolli, i percorsi illustrati sull’informazione, sui quanti e sui sistemi che si regolano, i laboratori di programmazione, di architettura dei calcolatori e di statistica, lo studio delle sequenze di āsana e l’atlante GAIA.'
        }</p>
        <p>${
          en
            ? 'Each opens in a window of this site, from its front page or from one of the starting points, and sets experiments and exercises beside the theory.'
            : 'Ciascuno si apre in una finestra del sito, dalla pagina iniziale o da uno dei punti di partenza, e affianca alla teoria esperimenti ed esercizi.'
        }</p>
      </header>
      ${shelf(data, l)}
      ${topics}
    </div>`;
}
