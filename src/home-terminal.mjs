import { themeDoors } from './themes.mjs';
import { profilePortrait } from './profile.mjs';
import { labNames } from './teaching-apps.mjs';
import { escapeHtml } from './safety.mjs';
import { roleFigures } from './body-figures.mjs';

function profileLinks(text, en) {
  const roles = text.split('·').map(label => label.trim());
  if (roles.length !== roleFigures.length || roles.some(label => !label)) {
    throw Error('Il soprattitolo della home richiede quattro voci separate da «·».');
  }
  const links = roleFigures.map(
    ({ figure, chapter, hue }, i) =>
      `<a href="cv.html#${chapter}" data-hue="${hue}"><span class="role-figure role-${figure}" aria-hidden="true"></span>${escapeHtml(roles[i])}</a>`,
  );
  return `<nav class="terminal-welcome" aria-label="${en ? 'Chapters of my profile' : 'Capitoli del mio profilo'}">${links.join(' <span aria-hidden="true">·</span> ')}</nav>`;
}

export function homeTerminal(data) {
  const en = data.language === 'en';
  return `<section class="terminal-home"><div class="shell terminal-grid">
        <div class="terminal-copy">${profileLinks(data.home.soprattitolo, en)}<h1>Marzio <span>De Corato</span></h1>
          <p class="terminal-summary">${escapeHtml(data.home.ricercaAttuale)}</p>
          <p class="terminal-question">${en ? 'Which theme do you want to open?' : 'Quale tema vuoi aprire?'}</p></div>
        ${profilePortrait(data.profile.homepagePhoto, '(max-width: 660px) 38vw, 200px')}</div>
      <div class="shell">${themeDoors(data)}</div></section>`;
}
/** The parts of the site that run through every theme, beside the live basalt cliff. */
export function homeAcross(data) {
  const en = data.language === 'en';
  const title = en ? 'Cliff · Columnar basalt' : 'Falesia · Basalto colonnare';
  const alt = en
    ? 'Straight basalt columns of different heights, in six groups: their tops have the colours of the six themes.'
    : 'Colonne di basalto dritte e di altezze diverse, in sei gruppi: le sommità hanno i colori dei sei temi.';
  const parts = [
    [
      'didattica.html',
      en ? 'Teaching' : 'Insegnamenti',
      en ? 'Courses, materials and lessons by academic year.' : 'Corsi, materiali e lezioni per anno accademico.',
    ],
    [
      'ricerca.html#bibliografia',
      en ? 'Publications' : 'Pubblicazioni',
      en
        ? `${data.publications.length} entries with explanation and source.`
        : `${data.publications.length} schede con spiegazione e fonte.`,
    ],
    [
      'blog.html',
      'Blog',
      en ? `${data.posts.length} essays, from the most recent.` : `${data.posts.length} saggi, dal più recente.`,
    ],
    [
      'geometrie.html',
      en ? 'Atlas of forms' : 'Atlante delle forme',
      en ? 'Every 3D model, with filters and comparison.' : 'Tutti i modelli 3D, con filtri e confronto.',
    ],
    ['laboratori.html', en ? 'Laboratories' : 'Laboratori', labNames(data) + '.'],
    ...(data.travels.length
      ? [
          [
            'viaggi.html',
            en ? 'Travels' : 'Viaggi',
            en ? 'Diaries, walks and photo albums.' : 'Diari, cammini e album fotografici.',
          ],
        ]
      : []),
    [
      'cv.html',
      en ? 'Profile and CV' : 'Profilo e CV',
      en ? 'Education, mentors, experience and contacts.' : 'Formazione, maestri, esperienza e contatti.',
    ],
  ];
  return `<section class="section home-across" aria-labelledby="home-across-title">
      <div class="shell">
        <h2 id="home-across-title">${en ? 'Across all the themes' : 'Attraverso tutti i temi'}</h2>
        <div class="across-grid"><a data-mesh-open="basalto" href="geometrie.html#maglia-basalto" class="terminal-model" aria-labelledby="basalt-caption">
            <figure>
              <div class="basalt-stage"><img src="media/images/maglie/basalto.png" alt="${alt}" width="1350" height="780" loading="lazy" decoding="async"></div>
              <figcaption id="basalt-caption"><span>${title}</span><span class="terminal-explore">${en ? 'Explore in 3D' : 'Esplora in 3D'} <span aria-hidden="true">↗</span></span></figcaption>
            </figure>
          </a>
          <ul class="across-list">${parts
            .map(([href, name, copy]) => `<li><a href="${href}"><strong>${name}</strong><span>${copy}</span></a></li>`)
            .join('')}</ul>
        </div>
      </div>
    </section>`;
}
