/** Navigation galaxies are procedural illustrations; laboratory URLs belong to the shared registry. */
import { meshFigure } from './mesh-studies.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml as e } from './safety.mjs';
import { launchAttributes } from './teaching-apps.mjs';
import { laboratoryModel } from './lab-models.mjs';

const routePatterns = new Map([
  ['quantum', /^#modulo-[1-7]$/],
  ['geostat', /^#modulo-(?:M(?:0[1-9]|1[0-6])|T00|P(?:0[1-9]|1[01]))$/],
  ['systems', /^#\/m\/[0-6]$/],
]);

export function loadGalaxies(root) {
  const file = path.join(root, 'content/galaxies.json');
  if (fs.statSync(file).size > 24000) throw Error('Galassie: catalogo troppo grande');
  const data = JSON.parse(fs.readFileSync(file, 'utf8')),
    ids = new Set(),
    themes = new Set();
  const bilingual = v => v && ['it', 'en'].every(l => typeof v[l] === 'string' && v[l].trim() && v[l].length < 600);
  if (data.schemaVersion !== 1 || !Array.isArray(data.galaxies) || data.galaxies.length > 12)
    throw Error('Galassie: catalogo non valido');
  for (const g of data.galaxies) {
    if (
      !/^[a-z]+(?:-[a-z]+)*$/.test(g.app) ||
      ids.has(g.app) ||
      !routePatterns.has(g.theme) ||
      themes.has(g.theme) ||
      !bilingual(g.subtitle) ||
      !bilingual(g.intro) ||
      !Array.isArray(g.routes) ||
      g.routes.length < 1 ||
      g.routes.length > 6
    )
      throw Error('Galassie: scheda non valida');
    ids.add(g.app);
    themes.add(g.theme);
    const routes = new Set();
    for (const r of g.routes) {
      if (
        !routePatterns.get(g.theme).test(r.fragment) ||
        routes.has(r.fragment) ||
        !bilingual(r.title) ||
        !bilingual(r.note)
      )
        throw Error('Galassie: percorso non valido');
      routes.add(r.fragment);
    }
  }
  return data.galaxies;
}

export function galaxiesPage(data) {
  const en = data.language === 'en',
    l = en ? 'en' : 'it';
  const entries = (data.galaxies || [])
    .map(g => ({ ...g, app: (data.teachingApps || []).find(a => a.id === g.app && a.enabled) }))
    .filter(g => g.app);
  const image = theme => `assets/labs/galaxy-${theme}.svg`;
  const choices = entries
    .map(
      (g, i) => `<label class="lab-destination lab-destination-${g.theme}">
   <input class="lab-choice" type="radio" name="laboratory-galaxy" id="galaxy-${e(g.app.id)}" value="${e(g.app.id)}" data-lab-choice aria-controls="mission-${e(g.app.id)}"${i === 0 ? ' checked' : ''}>
   <span class="lab-disc" aria-hidden="true"><img src="${image(g.theme)}" alt="" width="800" height="800"></span>
   <span class="lab-destination-label"><strong>${e(g.app.title)}</strong><span>${e(g.subtitle[l])}</span></span></label>`,
    )
    .join('');
  const missions = entries
    .map(g => {
      const note =
        g.app.interfaceLanguage === 'it'
          ? en
            ? 'Laboratory in Italian'
            : 'Laboratorio in italiano'
          : en
            ? 'Laboratory in English'
            : 'Laboratorio in inglese';
      const links = g.routes
        .map(
          r =>
            `<a href="${e(g.app.url.split('#')[0] + r.fragment)}"${launchAttributes(g.app, g.app.title + ' · ' + r.title[l])}><span><strong>${e(r.title[l])}</strong><small>${e(r.note[l])}</small></span><span class="lab-arrow" aria-hidden="true">↗</span></a>`,
        )
        .join('');
      return `<section class="lab-mission lab-mission-${g.theme}" id="mission-${e(g.app.id)}" aria-labelledby="mission-title-${e(g.app.id)}">
          <div class="lab-introduction">
            <div class="lab-mission-copy">
              <h2 id="mission-title-${e(g.app.id)}">${e(g.app.title)}</h2>
              <p class="lab-intro">${e(g.intro[l])}</p>
              <a class="button primary lab-enter" href="${e(g.app.url)}"${launchAttributes(g.app)}>${en ? 'Enter the laboratory' : 'Entra nel laboratorio'} <span aria-hidden="true">→</span></a>
              <p class="lab-language">${note} · <a href="${e(g.app.repository)}" target="_blank" rel="noopener noreferrer">${en ? 'Source code' : 'Codice sorgente'}</a></p>
            </div>
            ${laboratoryModel(g.theme, en)}</div>
          <h3 class="lab-path-heading">${en ? 'Paths to explore' : 'Percorsi da esplorare'}</h3>
          <nav class="lab-paths" aria-label="${e(g.app.title)} · ${en ? 'paths' : 'percorsi'}">${links}</nav>
        </section>`;
    })
    .join('');
  return `<section class="lab-page shell">
      <div class="lab-heading">
        <div><a class="lab-back text-link" href="didattica.html">← ${en ? 'Teaching' : 'Didattica'}</a>
          <p class="eyebrow">${en ? 'Laboratories' : 'Laboratori'}</p>
          <h1>${en ? 'Galaxies to explore' : 'Galassie da esplorare'}<span class="dot">.</span></h1>
        </div>
        <p class="lab-lead">${
          en
            ? 'Choose a galaxy to explore its model and open the laboratory.'
            : 'Scegli una galassia per esplorare il modello ed entrare nel laboratorio.'
        }</p>
      </div>
      <div class="lab-hub">
        <fieldset class="lab-chart"><legend class="visually-hidden">${en ? 'Choose a laboratory galaxy' : 'Scegli la galassia del laboratorio'}</legend>
          <div class="lab-chart-space"><img class="lab-stars" src="assets/labs/star-field.svg" alt="" width="1000" height="800">${choices}</div>
        </fieldset>
        <div class="lab-missions">${missions}</div>
      </div>
      <section class="section">
        <div class="section-head">
          <h2>${en ? 'Explore two surfaces' : 'Esplora due superfici'}</h2>
          <a class="text-link" href="geometrie.html#maglie">${en ? 'Mesh geometries' : 'Geometrie a maglia'} ↗</a></div>
        <div class="mesh-duo">${meshFigure(data, 'catenoide')}${meshFigure(data, 'buca')}</div>
      </section>
    </section>`;
}
