import { escapeHtml as e, safeExternal } from './safety.mjs';
import { launchAttributes } from './teaching-apps.mjs';
import { lecturesAddress } from './paths.mjs';

const course = 'quantum-post-quantum-computing-2026-2027';
const moduleNumber = id => id.slice(-2);

// These are suggestions. The full reading tasks and preparation remain in studyMap.
const review = {
  '01': ['02', 217], // Events and probability
  '02': ['01', 169], // Two-state systems
  '03': ['02', 167], // Tensor product
  '04': ['03', 3], // Reading a circuit
  '05': ['02', 11], // Complex numbers
  '06': ['03', 26], // Composition and inversion
  '07': ['01', 250], // Joint states
  '08': ['07', 57], // Quantum error correction
  '09': ['02', 396], // The Born rule
  10: ['08', 3], // States and noise channels
  11: ['02', 271], // Joint distributions
  12: ['11', 45], // Von Neumann entropy
  13: ['12', 73], // Typical subspaces
  14: ['09', 37], // The Helstrom bound
  15: ['14', 96], // Classical capacity
  16: ['15', 127], // Quantum capacity
};

export function studyWorkbench(data, lectures) {
  const en = data.language === 'en';
  const modules = lectures.filter(l => l.course === course && data.studyGuide.modules.some(m => m.id === l.id));
  if (!modules.length) return '';
  const name = en ? 'My study plan' : 'Il mio percorso';
  const app = data.teachingApps?.find(a => a.enabled && a.id === 'ars-computandi-quantica');
  const url = app && safeExternal(app.url);
  return `<section class="study-workbench" data-study-workbench id="percorso-moduli" aria-labelledby="titolo-percorso-moduli">
      <h2 id="titolo-percorso-moduli">${name}</h2>
      <div data-plan-tools hidden>
        <div class="plan-row"><span role="status" data-plan-status></span><a data-plan-next class="text-link"></a></div>
        <progress data-plan-progress value="0" max="${modules.length}" aria-label="${en ? 'Completed modules' : 'Moduli completati'}"></progress>
        <div class="plan-row" data-plan-saved hidden></div>
        <p class="small muted" data-plan-storage role="status">${
          en
            ? 'Use the checkboxes in each module to save bookmarks and track your progress in this browser.'
            : 'In ogni modulo puoi aggiungere un segnalibro e segnare i progressi. I dati restano in questo browser.'
        }</p>
        <label class="plan-search">${en ? 'Find a topic in the slide index' : 'Cerca un argomento nell’indice delle slide'}
          <input type="search" data-plan-search aria-controls="risultati-moduli" autocomplete="off" maxlength="100" placeholder="${en ? 'Try interference or Born' : 'Prova interferenza o Born'}">
        </label>
        <div role="status" class="small muted" data-plan-count></div>
        <ul id="risultati-moduli" class="plan-results" data-plan-results hidden></ul>
      </div>
      <nav class="plan-row" aria-label="${en ? 'Experiments and laboratory' : 'Esperimenti e laboratorio'}">
        <a class="text-link" href="esperimenti.html#waves">${en ? 'Superposition and phase' : 'Sovrapposizione e fase'} ↗</a>
        <a class="text-link" href="esperimenti.html#bloch">${en ? 'State of a qubit' : 'Stato di un qubit'} ↗</a>
        ${url ? `<a class="text-link" href="${e(url)}"${launchAttributes(app)}>${e(app.title)} ↗</a>` : ''}
        ${
          data.teachingApps?.some(a => a.enabled && a.id === 'lectiones')
            ? `<a class="text-link" href="${e(lecturesAddress(data, '#esercizi'))}">${en ? 'Exercises, Qiskit and Q# guides' : 'Esercizi, guide a Qiskit e Q#'} ↗</a>
        <a class="text-link" href="${e(lecturesAddress(data, '#sorgenti'))}">${en ? 'TeX sources of the slides' : 'Sorgenti TeX delle slide'} ↗</a>`
            : ''
        }
      </nav>
    </section>`;
}

export function moduleGoal(data, l) {
  if (l.course !== course) return '';
  const en = data.language === 'en',
    n = moduleNumber(l.id),
    pair = review[n];
  if (!pair) return '';
  const mod = data.studyGuide.modules.find(m => moduleNumber(m.id) === pair[0]);
  const topic = mod?.chapters.find(c => c.page === pair[1]);
  const label = (en ? 'Module ' : 'Modulo ') + n;
  return `<div class="module-plan">
      ${
        topic
          ? `<a class="text-link" href="corso-${course}.html#argomento-${e(mod.id)}-${topic.page}">${en ? 'Suggested review' : 'Ripasso suggerito'} · ${e(en ? topic.titleEn : topic.title)}</a>`
          : ''
      }
      <div class="plan-row" data-plan-module="${e(l.id)}" hidden>
        <label><input type="checkbox" data-plan-mark><span class="visually-hidden">${label} · </span>${en ? 'Bookmark' : 'Segnalibro'}</label>
        <label><input type="checkbox" data-plan-done><span class="visually-hidden">${label} · </span>${en ? 'Completed' : 'Completato'}</label>
        <a class="text-link" href="corso-${course}.html#percorso-moduli">${en ? 'My study plan' : 'Il mio percorso'} ↑</a>
      </div>
    </div>`;
}
