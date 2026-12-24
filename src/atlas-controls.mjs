import { escapeHtml as e } from './safety.mjs';
const disciplines = [
  ['natura', 'Paesaggio', 'Landscape'],
  ['matematica', 'Matematica', 'Mathematics'],
  ['fisica', 'Fisica', 'Physics'],
  ['quantum', 'Calcolo quantistico', 'Quantum computing'],
  ['quantitativa', 'Metodi quantitativi', 'Quantitative methods'],
  ['sicurezza-xai', 'Sicurezza e IA', 'Security and AI'],
  ['sistemi', 'Architettura dei sistemi', 'Computer systems'],
  ['informazione', 'Teoria dell’informazione', 'Information theory'],
  ['terra', 'Sistema Terra', 'Earth system'],
  ['spazio', 'Spazio', 'Space'],
];
const families = [
  ['mesh', 'Maglie 3D', '3D meshes'],
  ['surface', 'Superfici', 'Surfaces'],
  ['graph', 'Grafi e reti', 'Graphs and networks'],
  ['field', 'Onde e campi', 'Waves and fields'],
  ['curve', 'Curve e traiettorie', 'Curves and paths'],
  ['material', 'Strutture del carbonio', 'Carbon structures'],
  ['fractal', 'Frattali', 'Fractals'],
  ['state', 'Stati, circuiti e reticoli', 'States, circuits and lattices'],
  ['machine', 'Macchine e dispositivi', 'Machines and devices'],
];
const kinds = {
  surface:
    'covariance gyroid schwarz-p schwarz-d schwarzite-neck decision-surface mobius helicoid catenoid torus maglia-costa maglia-elicoide maglia-catenoide maglia-buca',
  graph: 'cyber-network markov-network program-flow schwarz-network',
  field:
    'vibrational-mode interference gaussian-density maglia-interferenza maglia-membrana maglia-frangente maglia-vortice',
  curve: 'entropy-trace stochastic-paths maglia-trifoglio',
  material: 'schwarzite-neck vibrational-mode fullerene-cage carbon-nanoribbon twisted-nanoribbon bilayer-nanoflake',
  fractal: 'julia sierpinski menger',
  state: 'bloch-sphere quantum-circuit lattice',
};
export function atlasTags(id, discipline, family = '') {
  const tags = Object.keys(kinds).filter(k => k === family || kinds[k]?.split(' ').includes(id));
  if (family && !families.some(([k]) => k === family)) throw Error('Unknown model family: ' + family);
  if (family && !tags.includes(family)) tags.push(family);
  if (id.startsWith('maglia-') || id.startsWith('oggetto-')) tags.unshift('mesh');
  if (!tags.length) throw Error('Missing model family for ' + id);
  if (discipline === 'geometria') discipline = 'matematica';
  if (discipline === 'carbonio') discipline = 'fisica';
  if (discipline === 'falesia') discipline = 'natura';
  return `data-discipline="${e(discipline)}" data-model-family="${tags.join(' ')}"`;
}
export function atlasControls(data) {
  const en = data.language === 'en';
  const select = (key, label, rows) => `<label>${label}<select name="${key}">
 <option value="">${en ? 'All' : 'Tutte'}</option>${rows.map(([id, it, eng]) => `<option value="${id}">${en ? eng : it}</option>`).join('')}</select></label>`;
  return `<form class="atlas-filter" role="search" aria-label="${en ? 'Find a model' : 'Trova un modello'}" data-atlas-filter hidden>
      <label>${en ? 'Find a model' : 'Cerca un modello'}<input type="search" name="model" placeholder="${en ? 'Try Costa or entropy' : 'Prova Costa o entropia'}" autocomplete="off"></label>
      ${select('discipline', en ? 'Discipline' : 'Disciplina', disciplines)}
      ${select('family', en ? 'Family' : 'Famiglia', families)}
      <button class="button" type="reset">${en ? 'Clear filters' : 'Azzera filtri'}</button>
      <output aria-live="polite"></output></form>`;
}
