import { meshFigure } from './mesh-studies.mjs';
import { escapeHtml as e } from './safety.mjs';
const spec = [
  {
    id: 'bloch',
    model: 'bloch-sphere',
    title: ['Stato di un qubit', 'State of a qubit'],
    formula: '|ψ⟩ = cos(θ/2)|0⟩ + eⁱᵠ sin(θ/2)|1⟩; P(0) = cos²(θ/2)',
    sliders: [
      ['theta', 'θ', [0, 180, 1, 60]],
      ['phi', 'φ', [0, 360, 1, 45]],
    ],
    copy: [
      'Modificando θ vari le probabilità della misura nella base computazionale, mentre φ descrive la fase relativa, che potresti distinguere scegliendo altre basi di misura; il vettore mostra lo stato puro entro una proiezione della sfera.',
      'Changing θ varies the probabilities of a measurement in the computational basis, while φ describes the relative phase, which can be distinguished in other measurement bases; the vector represents a pure state in a projection of the sphere.',
    ],
    note: [
      'Gli angoli sono espressi in gradi; la posizione del vettore rappresenta lo stato preparato e le probabilità indicate riguardano la base {|0⟩, |1⟩}.',
      'Angles are expressed in degrees; the vector represents the prepared state and the displayed probabilities refer to the {|0⟩, |1⟩} basis.',
    ],
  },
  {
    id: 'waves',
    model: 'interference',
    title: ['Sovrapposizione e fase', 'Superposition and phase'],
    formula: 'u₁(x) = cos x; u₂(x) = A cos(x + φ); u(x) = u₁(x) + u₂(x)',
    sliders: [
      ['amplitude', 'A', [0, 2, 0.05, 1]],
      ['phase', 'φ', [0, 360, 1, 0]],
    ],
    copy: [
      'Confronta i due contributi con la loro somma mentre cambi fase e ampiezza, osservando come creste e depressioni si rafforzino o si compensino nello stesso intervallo spaziale.',
      'Compare the two contributions with their sum while changing phase and amplitude, observing how peaks and troughs reinforce or cancel each other over the same spatial interval.',
    ],
    note: [
      'Il diagramma rappresenta due onde armoniche della stessa frequenza a un istante fissato; l’ampiezza A è relativa alla prima onda e x è espresso in radianti.',
      'The diagram represents two harmonic waves of equal frequency at a fixed instant; A is relative to the first wave and x is measured in radians.',
    ],
  },
  {
    id: 'decision',
    model: 'decision-surface',
    title: ['Probabilità e soglia', 'Probability and threshold'],
    formula: 'p(x,y) = 1 / (1 + exp[−(1.2x − 0.5y + 0.45xy)]); classe 1 ⇔ p ≥ τ',
    sliders: [
      ['threshold', 'τ', [0.1, 0.9, 0.01, 0.5]],
      ['x', 'x', [-2, 2, 0.05, 0]],
      ['y', 'y', [-2, 2, 0.05, 0]],
    ],
    copy: [
      'La superficie conserva la stessa funzione mentre sposti la soglia, così che il cambiamento della classe assegnata a un punto possa essere confrontato con il valore di probabilità che gli appartiene.',
      'The surface retains the same function while you move the threshold, allowing you to compare a point’s changing assigned class with its unchanged probability value.',
    ],
    note: [
      'Esempio analitico su x,y ∈ [−2,2], indipendente da dati sperimentali; la griglia è una rappresentazione campionata della funzione e il piano indica la soglia τ.',
      'An analytic example on x,y ∈ [−2,2], independent of experimental data; the grid samples the function and the plane indicates threshold τ.',
    ],
  },
];
export function experimentSearchEntries(data) {
  const en = data.language === 'en',
    language = en ? 1 : 0;
  return spec.map(item => ({
    url: 'esperimenti.html#' + item.id,
    title: item.title[language],
    kind: en ? 'Interactive experiment' : 'Esperimento interattivo',
    context: item.copy[language],
    keywords: item.model,
  }));
}
export function experimentsPage(data) {
  const en = data.language === 'en',
    i = en ? 1 : 0;
  return `<div class="shell page-body experiments-page"><noscript>
        <p>${
          en
            ? 'Enable JavaScript to change the parameters. The formula and notes remain available.'
            : 'Abilita JavaScript per modificare i parametri. Formula e spiegazione rimangono consultabili.'
        }</p>
      </noscript>
      <nav class="atlas-index" aria-label="${en ? 'Experiments' : 'Esperimenti'}">${spec.map(s => `<a href="esperimenti.html#${s.id}">${e(s.title[i])}</a>`).join('')}</nav>
      ${spec
        .map(
          s => `<section class="experiment" id="${s.id}" data-experiment="${s.id}">
              <div class="experiment-heading">
                <h2>${e(s.title[i])}</h2>
                <p>${e(s.copy[i])}</p>
              </div>
              <div class="experiment-layout">
                <div class="experiment-figure" data-hue="quanti">
                  <svg data-experiment-plot viewBox="0 0 600 360" role="img" aria-label="${e(s.title[i])}" tabindex="-1">
                    <title>${e(s.title[i])}</title>
                    <g data-plot-lines></g></svg>
                  <p class="experiment-result" data-experiment-result role="status"></p>
                </div>
                <div class="experiment-controls">${s.sliders
                  .map(
                    ([name, label, [min, max, step, value]]) =>
                      `<label for="${s.id}-${name}">${label}<output for="${s.id}-${name}" data-value="${name}">${value}</output></label><input id="${s.id}-${name}" name="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-initial="${value}">`,
                  )
                  .join(
                    '',
                  )}<button type="button" class="button" data-experiment-reset>${en ? 'Reset parameters' : 'Ripristina parametri'}</button>
                  <p class="small">${e(s.note[i])}</p>
                </div>
              </div>
              <p class="experiment-formula" role="math">${e(en ? s.formula.replace('classe 1', 'class 1') : s.formula)}</p>
              <a class="text-link" href="geometrie.html#${s.model}">${en ? 'Model, assumptions and references' : 'Modello, ipotesi e riferimenti'} ↗</a></section>`,
        )
        .join('')}
      <section class="experiment experiment-vortex" id="vortice">
        <div class="experiment-heading">
          <h2>${en ? 'A rotating fluid' : 'Un fluido in rotazione'}</h2>
          <p>${
            en
              ? 'Look down at the spiral crests, then tilt the surface to see the central dip. The funnel is a geometric study of a fluid’s free surface.'
              : 'Osserva le creste a spirale dall’alto, poi inclina la superficie per distinguere la depressione centrale. L’imbuto è una rappresentazione geometrica della superficie libera di un fluido.'
          }</p>
          <a class="text-link" href="geometrie.html#maglia-vortice">${en ? 'View in the atlas' : 'Scheda nell’Atlante'} ↗</a></div>
        ${meshFigure(data, 'vortice')}</section>
    </div>`;
}
