import { escapeHtml as e } from './safety.mjs';

// The chapter anchors belong to the bilingual Markdown. The two alternatives
// for physics stay in the viewer, so the chapter has only one illustration.
const flow = 'percorso-vinyasa';
function model(key, chapter, it, en, description, english, pose = '') {
  const sequence = chapter === flow;
  return {
    id: 'profilo-' + key,
    chapter,
    pose,
    width: 560,
    height: sequence ? 350 : 560,
    it: { name: it, description, group: sequence ? 'Vinyasa' : 'Profilo' },
    en: { name: en, description: english, group: sequence ? 'Vinyasa' : 'Profile' },
  };
}
export const profileModels = [
  model(
    'p688',
    'fisica-geometria',
    'Schwarzite P688',
    'P688 schwarzite',
    'Gli anelli a sei e otto atomi disegnano i colli del reticolo di carbonio. Le otto celle sono ricostruite dai dati di Mélinon (2021), tabella 8, CC BY 4.0.',
    'Six- and eight-membered rings form the necks of the carbon lattice. The eight cells are reconstructed from Mélinon (2021), Table 8, CC BY 4.0.',
  ),
  model(
    'schwarz',
    null,
    'Superficie di Schwarz P',
    'Schwarz P surface',
    'Una superficie continua aiuta a leggere la curvatura dei passaggi. Approssimazione nodale.',
    'A continuous surface reveals the curvature of the passages. Nodal approximation.',
  ),
  model(
    'catenoide',
    null,
    'Catenoide',
    'Catenoid',
    'Il collo si stringe tra due anelli. Le curve della maglia mostrano le due curvature opposte.',
    'A neck narrows between two rings. The mesh curves in opposite directions along its two families of lines.',
  ),
  model(
    'grafene',
    'dottorato',
    'Nanonastro di grafene',
    'Graphene nanoribbon',
    'Una lieve torsione del nastro mette in risalto gli esagoni e i bordi. Deformazione illustrativa.',
    'A slight twist brings out the hexagons and the edges of the ribbon. Illustrative deformation.',
  ),
  model(
    'albero',
    'interpretabilita',
    'Albero di decisione',
    'Decision tree',
    'Un ramo più luminoso permette di seguire una decisione dalla radice alla foglia.',
    'The highlighted branches trace one decision from the root to a leaf.',
  ),
  model(
    'calcolatore',
    'sicurezza-sistemi',
    'Architettura di un calcolatore',
    'Computer architecture',
    'Il processore è sollevato per mostrare i contatti dello zoccolo. Sulla scheda madre le piste collegano la CPU ai due moduli di memoria RAM e alle porte di ingresso e uscita.',
    'The processor is raised to reveal the socket contacts. Traces on the motherboard connect the CPU to two RAM modules and the input and output ports.',
  ),
  model(
    'rilievo',
    'didattica',
    'Rilievo a curve di livello',
    'Contour map',
    'Ogni curva unisce punti alla stessa quota. Un esempio di come la matematica descrive il paesaggio.',
    'Each line connects points at the same elevation, showing how mathematics describes a landscape.',
  ),
  model(
    'chaturanga',
    flow,
    'Plancia bassa',
    'Low plank',
    'Il corpo si distende tra le mani e le punte dei piedi. I gomiti sono piegati accanto al busto.',
    'The body extends between the hands and the toes, with the elbows bent alongside the torso.',
    'Chaturaṅga Daṇḍāsana',
  ),
  model(
    'urdhva',
    flow,
    'Cane a faccia in su',
    'Upward-facing dog',
    'Il petto si solleva tra le braccia distese. Le mani e il dorso dei piedi sono a terra.',
    'The chest rises between the straight arms. The hands and the tops of the feet touch the ground.',
    'Ūrdhva Mukha Śvānāsana',
  ),
  model(
    'adho',
    flow,
    'Cane a faccia in giù',
    'Downward-facing dog',
    'Il bacino è il vertice della figura. Le braccia e il dorso formano una linea che dalle mani sale verso i fianchi.',
    'The hips form the apex. The arms and back trace a line rising from the hands to the hips.',
    'Adho Mukha Śvānāsana',
  ),
  model(
    'triangolo',
    'disciplina-ashtanga',
    'Utthita Trikoṇāsana',
    'Utthita Trikoṇāsana',
    'Nel triangolo esteso, le gambe formano la base e le braccia seguono due direzioni opposte.',
    'In the extended triangle pose, the legs form the base and the arms reach in opposite directions.',
  ),
  model(
    'respiro',
    'pranayama',
    'Il respiro',
    'Breathing',
    'Due volumi a maglia e le prime diramazioni dei bronchi. Una figura stilizzata del respiro.',
    'Two mesh volumes and the first branches of the bronchi form a stylised study of breathing.',
  ),
];
export function profileImage(m) {
  return 'media/images/profilo/' + m.id.slice('profilo-'.length) + '.png';
}
function link(m, lang, n) {
  const { name, description } = m[lang],
    url = profileImage(m);
  const label = lang === 'en' ? 'Explore in 3D' : 'Esplora in 3D';
  const title = m.pose ? m.pose + ' · ' + name : name;
  const caption = m.pose
    ? `<span class="flow-label"><span class="flow-step" aria-hidden="true">0${n + 1}<span>↗</span></span><strong lang="sa-Latn">${e(m.pose)}</strong><span>${e(name)}</span></span>`
    : `<span class="mesh-caption"><strong>${e(name)}</strong><span>3D ↗</span></span>`;
  return `<a class="mesh-figure" href="${url}" data-profile-mesh="${m.id}" aria-haspopup="dialog" aria-label="${e(title)} · ${label}"><img src="${url}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async" alt="${e(description)}">${caption}</a>`;
}

export function chapterModel(chapter, lang) {
  const m = profileModels.find(m => m.chapter === chapter && !m.pose);
  if (!m) return '';
  const source =
    m.id === 'profilo-p688'
      ? `<figcaption><a href="https://doi.org/10.3390/nano11071694">Mélinon (2021)</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>`
      : '';
  return `<figure class="chapter-model">${link(m, lang)}${source}</figure>`;
}

export function vinyasaSequence(lang) {
  const en = lang === 'en';
  const poses = profileModels.filter(m => m.chapter === flow);
  return `<figure class="vinyasa-sequence">
      <figcaption><span>${en ? 'Three poses in sequence' : 'Tre asana in sequenza'}</span><span>${en ? 'Select a pose to explore in 3D' : 'Scegli una posa da esplorare in 3D'}</span></figcaption>
      <ol>${poses.map((m, i) => `<li>${link(m, lang, i)}</li>`).join('')}</ol>
    </figure>`;
}
