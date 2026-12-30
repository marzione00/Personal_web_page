import { bodyFigures } from './body-figures.data.mjs';
import { escapeHtml as e } from './safety.mjs';

// Flat silhouettes in two tones, from the body model of the author. tools/body-figures.py draws them.
const site = 'https://marzione00.github.io/Ars_Fabulandi_et_Philosophandi/';
// The five roles of the home, in the order of its first line: the chapter each one opens and the theme that colours it.
export const roleFigures = [
  { figure: 'pianeta', chapter: 'fisica-geometria', hue: 'spazio' },
  { figure: 'processore', chapter: 'sicurezza-sistemi', hue: 'sistemi' },
  { figure: 'rete', chapter: 'statistica', hue: 'informazione' },
  { figure: 'loto', chapter: 'geometria-vissuta', hue: 'corpo' },
  { figure: 'scalata', chapter: 'appigli-equilibri', hue: 'corpo' },
];
const asana = (figure, chapter, sheet, pose, it, en) => ({ figure, chapter, sheet, pose, it, en });
export const asanas = [
  asana(
    'chaturanga',
    'percorso-vinyasa',
    'chaturanga-dandasana',
    'Chaturaṅga Daṇḍāsana',
    ['Plancia bassa', 'Il corpo si distende tra le mani e le punte dei piedi. I gomiti sono piegati accanto al busto.'],
    ['Low plank', 'The body extends between the hands and the toes, with the elbows bent alongside the torso.'],
  ),
  asana(
    'urdhva',
    'percorso-vinyasa',
    'urdhva-mukha-svanasana',
    'Ūrdhva Mukha Śvānāsana',
    ['Cane a faccia in su', 'Il petto si solleva tra le braccia distese. Le mani e il dorso dei piedi sono a terra.'],
    [
      'Upward-facing dog',
      'The chest rises between the straight arms. The hands and the tops of the feet touch the ground.',
    ],
  ),
  asana(
    'adho',
    'percorso-vinyasa',
    'adho-mukha-svanasana',
    'Adho Mukha Śvānāsana',
    [
      'Cane a faccia in giù',
      'Il bacino è il vertice della figura. Le braccia e il dorso formano una linea che dalle mani sale verso i fianchi.',
    ],
    [
      'Downward-facing dog',
      'The hips form the apex. The arms and back trace a line rising from the hands to the hips.',
    ],
  ),
  asana(
    'triangolo',
    'disciplina-ashtanga',
    'trikonasana',
    'Utthita Trikoṇāsana',
    ['Triangolo esteso', 'Nel triangolo esteso, le gambe formano la base e le braccia seguono due direzioni opposte.'],
    [
      'Extended triangle',
      'In the extended triangle pose, the legs form the base and the arms reach in opposite directions.',
    ],
  ),
];

/** The figure as inline SVG. With a stage, [width, height], it stands on the ground of that box at its own scale. */
function bodyFigure(name, { stage, label } = {}) {
  const [width, height, near, far] = bodyFigures[name],
    [w, h] = stage || [width, height];
  const box = [(width - w) / 2, height - h, w, h].map(n => Number(n.toFixed(2))).join(' ');
  const ground = stage ? `<path class="body-ground" d="M${(width - w) / 2} ${height + 0.4}h${w}"/>` : '';
  const about = label ? `role="img" aria-label="${e(label)}"` : 'aria-hidden="true"';
  return `<svg class="body-figure" viewBox="${box}" ${about}>${ground}${far ? `<path class="body-far" d="${far}"/>` : ''}<path d="${near}"/></svg>`;
}

const link = (item, lang, stage, caption) => {
  const [name, description] = item[lang],
    address = site + (lang === 'en' ? 'en/' : '') + '#asana-' + item.sheet;
  return `<a class="asana-figure" data-hue="corpo" href="${address}" target="_blank" rel="noopener noreferrer">${bodyFigure(item.figure, { stage, label: description })}${caption(name)}</a>`;
};

export function chapterAsana(chapter, lang) {
  const item = asanas.find(a => a.chapter === chapter);
  return `<figure class="chapter-model">${link(item, lang, [96, 104], () => `<span class="mesh-caption"><strong lang="sa-Latn">${e(item.pose)}</strong><span>${lang === 'en' ? 'Sheet' : 'Scheda'} ↗</span></span>`)}</figure>`;
}

export function vinyasaSequence(lang) {
  const en = lang === 'en',
    poses = asanas.filter(a => a.chapter === 'percorso-vinyasa');
  const caption = (item, i) => name =>
    `<span class="flow-label"><span class="flow-step" aria-hidden="true">0${i + 1}<span>↗</span></span><strong lang="sa-Latn">${e(item.pose)}</strong><span>${e(name)}</span></span>`;
  return `<figure class="vinyasa-sequence">
      <figcaption><span>${en ? 'Three poses in sequence' : 'Tre asana in sequenza'}</span><span>${en ? 'Each pose opens its history in Ars Fabulandi' : 'Ogni posa apre la sua storia in Ars Fabulandi'}</span></figcaption>
      <ol>${poses.map((item, i) => `<li>${link(item, lang, [104, 62], caption(item, i))}</li>`).join('')}</ol>
    </figure>`;
}
