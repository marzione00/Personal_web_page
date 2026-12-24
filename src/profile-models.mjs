import { escapeHtml as e } from './safety.mjs';

// The chapter anchors belong to the bilingual Markdown. The two alternatives
// for physics stay in the viewer, so the chapter has only one illustration.
function model(key, chapter, it, en, description, english) {
  return {
    id: 'profilo-' + key,
    chapter,
    width: 560,
    height: 560,
    it: { name: it, description, group: 'Profilo' },
    en: { name: en, description: english, group: 'Profile' },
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
    'statistica',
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

export function chapterModel(chapter, lang) {
  const m = profileModels.find(m => m.chapter === chapter);
  if (!m) return '';
  const { name, description } = m[lang],
    url = profileImage(m);
  const source =
    m.id === 'profilo-p688'
      ? `<figcaption><a href="https://doi.org/10.3390/nano11071694">Mélinon (2021)</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>`
      : '';
  return `<figure class="chapter-model"><a class="mesh-figure" href="${url}" data-profile-mesh="${m.id}" aria-haspopup="dialog" aria-label="${e(name)} · ${lang === 'en' ? 'Explore in 3D' : 'Esplora in 3D'}"><img src="${url}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async" alt="${e(description)}"><span class="mesh-caption"><strong>${e(name)}</strong><span>3D ↗</span></span></a>${source}</figure>`;
}
