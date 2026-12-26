import { atlasTags } from './atlas-controls.mjs';
import { meshEquation } from './mesh-equations.mjs';
import { escapeHtml as e } from './safety.mjs';

const groups = [
  ['Falesia', 'Cliff'],
  ['Natura', 'Nature'],
  ['Matematica', 'Mathematics'],
  ['Fisica', 'Physics'],
];
const readings = {
  basalto: ['articolo-larte-di-semplificare-la-realta.html', 'Dal paesaggio al modello', 'From landscape to model'],
  cresta: [
    'corso-matematica-i-informatica-2026-27.html',
    'Matematica I e Informatica',
    'Mathematics I and Information Technology',
  ],
  dune: ['geometrie.html#gaussian-density', 'Confronta la campana gaussiana', 'Compare the Gaussian bell'],
  arco: ['articolo-la-liberta-dei-rami.html#misura-costa', 'Misura una linea di costa', 'Measure a coastline'],
  frangente: ['esperimenti.html#waves', 'Sovrapponi due onde', 'Superimpose two waves'],
  costa: ['geometrie.html#gyroid', 'Confronta il giroide', 'Compare the gyroid'],
  elicoide: ['geometrie.html#maglia-catenoide', 'Dall’elicoide alla catenoide', 'From the helicoid to the catenoid'],
  catenoide: ['geometrie.html#maglia-elicoide', 'Confronta l’elicoide', 'Compare the helicoid'],
  trifoglio: ['manifold.html', 'Uno sguardo alla topologia', 'An introduction to topology'],
  interferenza: ['esperimenti.html#waves', 'Varia ampiezza e fase', 'Vary amplitude and phase'],
  buca: ['articolo-lequilibrio-sul-tappetino.html', 'Equilibrio e stabilità', 'Equilibrium and stability'],
  membrana: [
    'geometrie.html#vibrational-mode',
    'Confronta la deformazione fuori piano',
    'Compare the out-of-plane deformation',
  ],
  vortice: ['esperimenti.html#vortice', 'Un fluido in rotazione', 'A rotating fluid'],
};
function study(id, family, it, en, description, english) {
  const [href, related, link] = readings[id];
  return {
    id,
    href,
    it: { name: it, related, group: groups[family][0], description },
    en: { name: en, related: link, group: groups[family][1], description: english },
  };
}

// The order is shared by the atlas, the viewer and the search index.
export const meshCatalog = [
  study(
    'basalto',
    0,
    'Basalto colonnare',
    'Columnar basalt',
    'Dall’alto si distinguono le sezioni poligonali delle 43 colonne. Di lato si vede come le diverse altezze disegnano il profilo della falesia. Nella pagina iniziale le colonne raccolgono i sei temi del sito.',
    'Look down to see the polygonal cross sections of the 43 columns. From the side, their different heights trace the outline of the cliff. On the home page the columns gather the six themes of the site.',
  ),
  study(
    'cresta',
    1,
    'Cresta alpina',
    'Alpine ridge',
    'La maglia segue lo spartiacque e scende nei canaloni sui due versanti. Di profilo si vede la differenza di quota fra le cime.',
    'The mesh follows the divide and dips into gullies on both slopes. A side view reveals the difference in height between the peaks.',
  ),
  study(
    'dune',
    1,
    'Dune al vento',
    'Windswept dunes',
    'Ogni cresta separa un pendio lungo da uno più ripido. Abbassa il punto di vista per seguire le linee della sabbia.',
    'Each crest separates a long slope from a steeper one. Lower the viewpoint to follow the lines in the sand.',
  ),
  study(
    'arco',
    1,
    'Arco marino',
    'Sea arch',
    'Una volta di roccia unisce i due pilastri. Ruota l’arco di un quarto di giro per vederne lo spessore e distinguere i cinque scogli.',
    'A rocky vault spans two pillars. Turn the arch a quarter turn to see how thick it is and pick out the five rocks below.',
  ),
  study(
    'frangente',
    1,
    'Frangente',
    'Breaking wave',
    'La cresta si ripiega in avanti e lascia un passaggio sotto il labbro dell’onda. Osserva di lato come cambia la curvatura.',
    'The crest curls forward, leaving an opening under the lip of the wave. Look from the side to see how the curvature changes.',
  ),
  study(
    'costa',
    2,
    'Superficie di Costa',
    'Costa’s minimal surface',
    'Questa superficie minima ha un manico e tre estremità. Ruotala per distinguere l’estremità piana dalle due a forma di catenoide.',
    'This minimal surface has one handle and three ends. Rotate it to distinguish the planar end from the two catenoidal ends.',
  ),
  study(
    'elicoide',
    2,
    'Elicoide',
    'Helicoid',
    'Una retta ruota mentre sale lungo un asse. Segui una maglia dal centro al bordo e osserva il passo costante della spirale.',
    'A straight line turns as it rises along an axis. Follow a mesh line from the centre to the edge and notice the constant pitch.',
  ),
  study(
    'catenoide',
    2,
    'Catenoide',
    'Catenoid',
    'A 0° una catenaria ruota attorno a un asse. Aumenta l’angolo per aprire la superficie fino a ottenere un elicoide a 90°.',
    'At 0° a catenary rotates about an axis. Increase the angle to open up the surface until it becomes a helicoid at 90°.',
  ),
  study(
    'trifoglio',
    2,
    'Nodo a trifoglio',
    'Trefoil knot',
    'La curva fa due giri attorno all’asse del toro e tre attorno alla sua sezione. La vista trasparente aiuta a seguirne il percorso.',
    'The curve winds twice around the axis of a torus and three times around its cross section. Switch to the transparent view to trace its path.',
  ),
  study(
    'interferenza',
    3,
    'Interferenza',
    'Interference',
    'Porta a zero l’ampiezza della seconda sorgente per isolare un’onda circolare. Aumentala per vedere dove le onde si rafforzano o si attenuano.',
    'Set the second source’s amplitude to zero to isolate a circular wave. Increase it to see where the waves reinforce or weaken each other.',
  ),
  study(
    'buca',
    3,
    'Doppia buca',
    'Double well',
    'Un punto di sella separa due minimi di energia. Avvia l’animazione per seguire la particella mentre supera la barriera fra le due buche.',
    'A saddle point separates two energy minima. Start the animation to follow the particle as it crosses the barrier between the two wells.',
  ),
  study(
    'membrana',
    3,
    'Membrana circolare',
    'Circular membrane',
    'Nel modo iniziale (2, 2) restano fermi due diametri e un cerchio interno. Cambia il numero di diametri nodali e osserva quali regioni vibrano in opposizione.',
    'In the initial mode (2, 2), two diameters and an inner circle stay still. Change the number of nodal diameters to see which regions vibrate in opposite directions.',
  ),
  study(
    'vortice',
    3,
    'Vortice',
    'Vortex',
    'La superficie di un fluido in rotazione si abbassa al centro. In questo modello stilizzato, due creste a spirale circondano l’imbuto. Osservale dall’alto, poi inclina la vista per apprezzarne la profondità.',
    'The surface of a rotating fluid dips at the centre. In this stylised model, two spiral crests wind around the funnel. View them from above, then tilt the surface to see how deep the funnel is.',
  ),
];

export function meshFigure(data, id, { atlas = false, number = '' } = {}) {
  const en = data.language === 'en';
  const { name, description } = meshCatalog.find(m => m.id === id)[en ? 'en' : 'it'];
  const label = en ? 'Explore in 3D' : 'Esplora in 3D';
  const size = id === 'basalto' ? 'width="1350" height="780"' : 'width="720" height="480"';
  const image = 'media/images/maglie/' + id + '.png';
  const href = atlas ? image : 'geometrie.html#maglia-' + id;
  return `<a class="mesh-figure" data-mesh-open="${id}" href="${href}" aria-label="${e(name)} · ${label}">
  <img src="${image}" ${size} alt="${e(description)}" loading="lazy" decoding="async">
  <span class="mesh-caption">${number ? `<span aria-hidden="true">${number}</span>` : ''}<strong>${e(name)}</strong><span>3D ↗</span></span></a>`;
}

export function meshCollection(data) {
  const en = data.language === 'en',
    lang = en ? 'en' : 'it';
  const card = (
    model,
    n,
  ) => `<article id="maglia-${model.id}" class="mesh-study" ${atlasTags('maglia-' + model.id, model.it.group.toLowerCase())}>
      ${meshFigure(data, model.id, { atlas: true, number: n ? String(n).padStart(2, '0') : '' })}
      <p>${e(model[lang].description)}</p>
      <details>
        <summary>${en ? 'Model and equation' : 'Modello e formula'}</summary>
        ${meshEquation(model.id, lang)}
        <a class="text-link" href="${e(model.href)}">${e(model[lang].related)} ↗</a>
      </details>
    </article>`;
  return `<section class="mesh-collection" id="maglie" aria-labelledby="maglie-title">
      <div class="mesh-opening">
        <div>
          <h2 id="maglie-title">${en ? 'Mesh geometries' : 'Geometrie a maglia'}</h2>
          <p>${
            en
              ? 'Start at the basalt cliff and explore twelve studies of landscapes, surfaces and waves. Open a model to adjust its parameters or overlay two shapes.'
              : 'Dalla falesia di basalto a dodici studi di paesaggi, superfici e onde. Apri un modello per regolarne i parametri o sovrapporre due forme.'
          }</p>
          <nav aria-label="${en ? 'Mesh collections' : 'Gruppi di modelli'}">${groups
            .slice(1)
            .map(([it, eng]) => `<a href="geometrie.html#maglie-${it.toLowerCase()}">${en ? eng : it} ↓</a>`)
            .join('')}</nav>
        </div>
        ${card(meshCatalog[0], 0)}</div>
      ${groups
        .slice(1)
        .map(
          ([it, eng]) => `<section class="mesh-group" id="maglie-${it.toLowerCase()}">
              <h3>${en ? eng : it}</h3>
              <div class="mesh-studies">${meshCatalog
                .filter(m => m.it.group === it)
                .map(m => card(m, meshCatalog.indexOf(m)))
                .join('')}</div>
            </section>`,
        )
        .join('')}
    </section>`;
}
