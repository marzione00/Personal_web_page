import { publicationDate } from './publications.mjs';
import { meshCatalog } from './mesh-studies.mjs';
import { objectCatalog } from './object-studies.mjs';
import { profileChapters } from './profile.mjs';
import { profileModels } from './profile-models.mjs';
import { asanas, roleFigures } from './body-figures.mjs';
import { escapeHtml as e } from './safety.mjs';
import { collectionName, teachingAppSearchEntries } from './teaching-apps.mjs';
import { experimentSearchEntries } from './experiments.mjs';
import { themeSearchEntries } from './themes.mjs';
import { textFor } from './i18n.mjs';
import { articleReading } from './paths.mjs';
import { branchesEssayId, equilibriumId, modelEssayId } from './scientific-articles.mjs';

function searchText(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(
      /&(?:amp|lt|gt|quot|#39);/g,
      entity =>
        ({
          '&amp;': '&',
          '&lt;': '<',
          '&gt;': '>',
          '&quot;': '"',
          '&#39;': "'",
        })[entity],
    )
    .replace(/\s+/g, ' ')
    .trim();
}
function postRows(post, data) {
  const url = `articolo-${post.id}.html`,
    en = data.language === 'en';
  const { sections, body } = articleReading(post, data);
  const rows = [
    {
      url,
      title: post.title,
      kind: 'Blog',
      context: post.excerpt,
      keywords: [post.subtitle, ...(post.tags || [])].filter(Boolean).join(' '),
    },
  ];
  const text = body.replace(/<svg\b[\s\S]*?<\/svg>/g, '').replace(/<annotation\b[\s\S]*?<\/annotation>/g, '');
  const terms = /\b(?:LaSalle|Lyapunov|Krasovskii|centro di pressione|cent(?:re|er) of pressure)\b/gi;
  for (const [i, { id, label }] of sections.entries()) {
    const start = text.indexOf(`id="${id}"`);
    const end = sections[i + 1] ? text.indexOf(`id="${sections[i + 1].id}"`) : text.length;
    const keywords =
      post.id === equilibriumId ? [...new Set(searchText(text.slice(start, end)).match(terms) || [])].join(' ') : '';
    rows.push({
      url: url + '#' + id,
      title: searchText(label),
      kind: en ? 'Article section' : 'Sezione di un articolo',
      context: post.title,
      keywords,
    });
  }
  if (post.id === branchesEssayId || post.id === modelEssayId) {
    for (const figure of text.matchAll(
      /<figure\b[^>]*\bid="(figura-\d+|misura-costa|mucca-sferica)"[^>]*>([\s\S]*?)<\/figure>/g,
    )) {
      const caption = figure[2].match(
        /<figcaption\b[^>]*>\s*<strong\b[^>]*>([\s\S]*?)<\/strong>([\s\S]*?)<\/figcaption>/,
      );
      if (!caption) continue;
      const kind = ['misura-costa', 'mucca-sferica'].includes(figure[1])
        ? en
          ? 'Interactive experiment'
          : 'Esperimento interattivo'
        : en
          ? 'Article figure'
          : 'Figura di un articolo';
      const rulerLabel = figure[2].match(/<label\b[^>]*\bdata-ruler-control[^>]*>([^<]*)/);
      const modelTerms = post.id === modelEssayId ? (post.tags || []).join(' ') : '';
      const keywords = searchText([caption[2], rulerLabel?.[1], modelTerms].filter(Boolean).join(' '));
      rows.push({
        url: url + '#' + figure[1],
        title: searchText(caption[1]).replace(/\.$/, ''),
        kind,
        context: post.title,
        keywords,
      });
    }
  }
  for (const [, id, term, definition] of text.matchAll(
    /<dt id="(glossario-\d+)"[^>]*>(.*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g,
  )) {
    rows.push({
      url: url + '#' + id,
      title: searchText(term).replace(/\.$/, ''),
      kind: en ? 'Glossary' : 'Glossario',
      context: searchText(definition),
    });
  }
  return rows;
}
function profileRows({ profile, home, language }) {
  const labels = home.soprattitolo.split('·').map(s => s.trim());
  const roles = new Map(roleFigures.map(({ chapter }, i) => [chapter, labels[i]]));
  const aliases = {
    'fisica-geometria': 'fisico physicist',
    'sicurezza-sistemi':
      'scheda madre motherboard cpu processore processor ram memoria memory architettura dei sistemi systems architecture',
    'geometria-vissuta': 'yoga yogin padmasana',
    'percorso-vinyasa': 'yoga asana krama yin shvanasana',
    'disciplina-ashtanga': 'yoga triangolo esteso extended triangle',
    pranayama: 'prāṇāyāma',
    'appigli-equilibri': 'arrampicata climbing indoor',
  };
  // Keep a single result per destination, including the three Vinyasa poses.
  return [...profileChapters(profile.biography, 'scienza'), ...profileChapters(profile.personalInterests, 'personale')]
    .filter(c => c.title)
    .map(({ id, title }) => {
      const role = roles.get(id),
        models = profileModels.filter(m => m.chapter === id),
        poses = asanas.filter(a => a.chapter === id);
      const names = [...models.map(m => m[language].name), ...poses.map(a => a[language][0])].filter(
        name => !title.includes(name),
      );
      const context = [role ? title : '', ...names].filter(Boolean).join(' · ');
      const keywords = [
        aliases[id],
        ...models.flatMap(m => [m.it.name, m.en.name]),
        ...poses.flatMap(a => [a.pose, a.it[0], a.en[0]]),
      ];
      return {
        url: 'cv.html#' + id,
        title: role || title,
        kind: language === 'en' ? 'Profile' : 'Profilo',
        context,
        keywords: [...new Set(keywords.filter(Boolean))].join(' '),
      };
    });
}
export function searchEntries(data) {
  const en = data.language === 'en';
  const courses = 'corso corsi insegnamento insegnamenti course courses';
  const base = [
    ['index.html', 'Home', 'Topological Manifolds homepage'],
    [
      'didattica.html',
      'Didattica',
      courses + ' didattica teaching lezioni dispense materiali lessons lectures materials',
    ],
    [
      'laboratori.html',
      collectionName,
      'laboratori laboratories labs lezioni lectures percorsi paths atlante atlas ars',
    ],
    ['ricerca.html', 'Ricerca', 'ricerca research'],
    ['blog.html', 'Blog', 'articoli saggi articles essays'],
    [
      'cv.html',
      'Profilo & CV',
      data.profile.name + ' profilo profile curriculum vitae resume biografia biography docente lecturer pdf',
    ],
    ['geometrie.html', 'Atlante delle forme', 'atlante geometrie modelli 3D atlas geometry models'],
    ['esperimenti.html', en ? 'Variations and measurements' : 'Variazioni e misure', 'esperimenti experiments'],
    ['viaggi.html', 'Viaggi'],
    [
      'contatti.html',
      'Contatti',
      data.profile.name +
        ' contatti contatto contact contacts email e-mail posta elettronica scrivimi mail github linkedin',
    ],
    ['risorse.html', 'Risorse'],
    ['manifold.html', data.identity.manifold.titolo],
    ['licenza.html', data.identity.licenza.titolo],
  ].map(([url, title, keywords]) => ({ url, title, keywords, kind: en ? 'Section' : 'Sezione' }));
  const rows = [
    ...base,
    ...themeSearchEntries(data),
    ...data.teachingFeatures.map(f => ({
      url: f.url,
      title: f.title,
      kind: f.label,
      context: f.intro,
      keywords: f.keywords,
    })),
    ...teachingAppSearchEntries(data),
    {
      url: 'geometrie.html#cyber-network',
      title: data.cyberNetwork.copy.titolo,
      kind: en ? 'Graph theory' : 'Teoria dei grafi',
      context: data.cyberNetwork.copy.introduzione,
      keywords: 'cybersecurity cyber attack graph grafo rete propagazione compromissione',
    },
    ...experimentSearchEntries(data),
    {
      url: 'esperimenti.html#vortice',
      title: en ? 'A rotating fluid' : 'Un fluido in rotazione',
      kind: en ? '3D model' : 'Modello 3D',
      keywords: 'vortice vortex',
    },
    {
      url: 'ricerca.html#mappa-ricerca',
      title: en ? 'Publication map' : 'Mappa delle pubblicazioni',
      kind: en ? 'Research' : 'Ricerca',
      keywords: 'coautori coauthors metodi methods timeline cronologia BibTeX RIS',
    },
    {
      url: 'corso-quantum-post-quantum-computing-2026-2027.html#percorso-moduli',
      title: en ? 'My study plan' : 'Il mio percorso',
      kind: en ? 'Teaching' : 'Didattica',
      keywords: 'quantum moduli segnalibri modules bookmarks slide PDF',
    },
    ...data.courses.map(x => ({
      url: `corso-${x.id}.html`,
      title: x.title + ' · ' + x.academicYear,
      kind: x.forUniversity || (en ? 'Course' : 'Corso'),
      context: x.summary,
      keywords: [courses, x.universityShort, x.university].join(' '),
    })),
    ...data.lectures.map(x => ({
      url: `corso-${x.course}.html#lezione-${x.id}`,
      title: x.title,
      kind: en ? 'Module' : 'Modulo',
      context: x.summary,
      keywords: x.topics.join(' '),
    })),
    ...data.studyGuide.modules.flatMap(m =>
      m.chapters.map(c => ({
        url: `corso-quantum-post-quantum-computing-2026-2027.html#argomento-${m.id}-${c.page}`,
        title: en ? c.titleEn : c.title,
        kind: en ? 'Slide topic' : 'Argomento della dispensa',
        keywords: en ? c.title : c.titleEn,
        context: `${en ? 'Module' : 'Modulo'} ${Number(m.id.slice(-2))} · PDF p. ${c.page}`,
      })),
    ),
    ...meshCatalog.map(m => {
      const copy = m[en ? 'en' : 'it'];
      return {
        url: `geometrie.html#maglia-${m.id}`,
        title: copy.name,
        kind: en ? '3D mesh' : 'Maglia 3D',
        context: copy.description,
        keywords: [m.it.name, m.en.name, copy.group, 'maglie mesh'].join(' '),
      };
    }),
    ...objectCatalog.map(m => {
      const copy = m[en ? 'en' : 'it'];
      return {
        url: `geometrie.html#${m.id}`,
        title: copy.name,
        kind: en ? '3D object' : 'Oggetto 3D',
        context: copy.description,
        keywords: [m.it.name, m.en.name, copy.group, 'modello 3D model'].join(' '),
      };
    }),
    ...data.geometry.items.map(g => ({
      url: `geometrie.html#${g.id}`,
      title: g.titolo,
      kind: en ? 'Geometry' : 'Geometria',
      context: g.spiegazione,
      keywords: g.id + ' ' + g.tema + ' ' + g.osservazione,
    })),
    ...data.posts.flatMap(post => postRows(post, data)),
    {
      url: 'ricerca.html#bibliografia',
      title: en ? 'Publications and research profiles' : 'Pubblicazioni e profili scientifici',
      kind: en ? 'Research' : 'Ricerca',
      keywords: 'Google Scholar AIR ORCID publications pubblicazioni bibliography bibliografia',
    },
    ...data.publications.map(x => ({
      url: `ricerca.html#${x.id}`,
      title: x.title + (x.plainTitle ? ' · ' + x.plainTitle : ''),
      kind: x.category + ' / ' + publicationDate(x, data),
      context: x.plainSummary || x.where,
      keywords: [x.authors, x.where, x.href?.startsWith('https://doi.org/') ? 'DOI ' + x.href : '']
        .filter(Boolean)
        .join(' '),
    })),
    ...data.research.areas.map(x => ({
      url: `tema-${x.id}.html`,
      title: x.title,
      kind: en ? 'Research topic' : 'Tema di ricerca',
      context: x.question,
      keywords: x.methods.join(' '),
    })),
    ...data.travels.map(x => ({
      url: `viaggio-${x.id}.html`,
      title: x.title + ' · ' + x.place,
      kind: en ? 'Travels' : 'Viaggi',
      context: x.excerpt,
    })),
    {
      url: 'cv.html#interessi-personali',
      title: en ? 'Geometry and the body' : 'Geometria e corpo',
      kind: en ? 'Profile' : 'Profilo',
      keywords: 'yoga hiking escursionismo',
    },
    ...profileRows(data),
    ...data.profile.education.map(x => ({
      url: 'cv.html#formazione',
      title: x.degree,
      kind: (en ? 'Education' : 'Formazione') + ' / ' + x.year,
    })),
  ];
  const aliases = [
    [/geostat|earth sciences|scienze della terra/i, 'geologia statistica R geology spatial statistics'],
    [/xai|spiegabil|explainab/i, 'XAI explainable AI IA intelligenza artificiale spiegabile'],
    [/mobius|möbius/i, 'Moebius Möbius Mobius nastro ribbon'],
    [/quantistic|quantum/i, 'quantum quantistico qubit'],
    [/euclid/i, 'Euclide Euclidean Euclid gcd MCD'],
    [/bloch/i, 'Bloch qubit sfera sphere'],
  ];
  return rows.map(r => {
    const title = textFor(r.title, data),
      context = r.context || '';
    return {
      ...r,
      title,
      kind: textFor(r.kind, data),
      context,
      keywords: [r.keywords || '', ...aliases.filter(([re]) => re.test(title + ' ' + context)).map(([, v]) => v)].join(
        ' ',
      ),
    };
  });
}
export function searchRows(data) {
  return (
    searchEntries(data)
      .map(
        x => `<a class="search-row" data-item data-search-title="${e(x.title)}" data-search-keywords="${e(x.keywords || '')}" href="${e(x.url)}">
            <div><span class="meta">${e(x.kind)}</span><strong>${e(x.title)}</strong>${x.context ? `<p>${e(x.context)}</p>` : ''}</div>
            <span aria-hidden="true">↗</span></a>`,
      )
      .join('') +
    `<div class="empty" data-empty hidden>${
      data.language === 'en' ? 'No results. Try another term.' : 'Nessun risultato. Prova un altro termine.'
    }</div>`
  );
}
