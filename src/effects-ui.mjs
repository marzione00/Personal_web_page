export function effectsButton(data) {
  const en = data.language === 'en',
    label = en ? 'Appearance and sound effects' : 'Aspetto ed effetti sonori';
  return `<button class="icon-button js-only effects-toggle" type="button" data-effects-open aria-label="${label}" title="${label}" aria-controls="effects-dialog">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 5h16M4 12h16M4 19h16"/><circle cx="9" cy="5" r="2" fill="var(--bg)"/><circle cx="15" cy="12" r="2" fill="var(--bg)"/><circle cx="10" cy="19" r="2" fill="var(--bg)"/></svg>
    </button>`;
}
export function effectsDialogs(data) {
  const en = data.language === 'en';
  return `<dialog id="effects-dialog" class="effects-dialog" aria-labelledby="effects-title">
      <header>
        <div><span class="label">Topological Manifolds</span>
          <h2 id="effects-title">${en ? 'Interface preferences' : 'Preferenze dell’interfaccia'}</h2>
        </div>
        <button class="icon-button" type="button" data-effects-close aria-label="${en ? 'Close preferences' : 'Chiudi preferenze'}">×</button></header>
      <div class="effects-fields"><label>${en ? 'Visual preset' : 'Profilo visivo'}<select data-effects-preset><option value="" disabled>${en ? 'Custom' : 'Personalizzato'}</option><option value="study">${en ? 'Study' : 'Studio'}</option><option value="explore">${en ? 'Explore' : 'Esplorazione'}</option><option value="cinema">Cinema</option></select></label><button type="button" class="button" data-effects-pause aria-pressed="false">${en ? 'Pause visual effects' : 'Ferma gli effetti visivi'}</button><label>${en ? 'Cascade quality' : 'Qualità della cascata'}<select data-effects-quality><option value="auto">${en ? 'Automatic' : 'Automatica'}</option><option value="fixed">${en ? 'Fixed' : 'Costante'}</option></select></label><label>${en ? 'Full-screen cascades' : 'Cascate a tutta schermata'}<select data-effects-ambient><option value="on">${en ? 'Animated' : 'Animate'}</option><option value="static">${en ? 'Static' : 'Statiche'}</option><option value="off">${en ? 'Off' : 'Disattivate'}</option></select></label>
        <label>${en ? 'Cascade intensity' : 'Intensità della cascata'}<select data-effects-intensity><option value="low">${en ? 'Light' : 'Leggera'}</option><option value="normal">${en ? 'Normal' : 'Normale'}</option><option value="cinema">${en ? 'Cinematic' : 'Cinematografica'}</option></select></label>
        <label class="effects-check"><input type="checkbox" data-effects-reading>${
          en ? 'Dim the cascade while reading articles' : 'Attenua la cascata durante la lettura degli articoli'
        }</label>
        <label class="effects-check"><input type="checkbox" data-effects-formulas>${en ? 'Scientific symbols and formulas' : 'Simboli e formule scientifiche'}</label>
        <label class="effects-check"><input type="checkbox" data-effects-transitions>${en ? 'Screen-to-screen transitions' : 'Transizioni fra schermate'}</label>
        <p data-effects-status class="small muted"></p>
        <p class="small muted">${
          en
            ? 'Use the speaker button in the header to turn sound effects on or off.'
            : 'Usa l’altoparlante in alto per attivare o disattivare gli effetti sonori.'
        }</p>
        <label class="sound-volume">${en ? 'Effects volume' : 'Volume effetti'}<input type="range" min="0" max="100" step="1" value="25" data-sound-volume aria-label="${en ? 'Effects volume' : 'Volume effetti'}"><output data-sound-volume-value>25%</output></label>
        <p class="small muted">${
          en
            ? 'Cards, clicks, drop-down menus and the opening of pages have subtle sound effects. While you scroll, a single soft note marks each new section.'
            : 'Le schede, i clic, i menu a tendina e l’apertura delle pagine hanno effetti sonori discreti. Durante lo scorrimento una sola nota lieve segna l’inizio di ogni sezione.'
        }</p>
        <button type="button" class="button" data-formulas-open>${en ? 'Explore the formula catalogue' : 'Consulta il catalogo delle formule'} <span aria-hidden="true">↗</span></button></div>
    </dialog>
    <dialog id="formulas-dialog" class="formula-catalog-dialog" aria-labelledby="formulas-title">
      <header>
        <div><span class="label">Topological Manifolds</span>
          <h2 id="formulas-title">${en ? 'Scientific formulas' : 'Formule scientifiche'}</h2>
        </div>
        <button class="icon-button" type="button" data-formulas-close aria-label="${en ? 'Close formula catalogue' : 'Chiudi catalogo formule'}">×</button></header>
      <p class="small muted">${
        en
          ? 'Relations, assumptions and study references. These are not empirical results from the author’s research.'
          : 'Relazioni, ipotesi e riferimenti di studio. Non sono risultati sperimentali della ricerca dell’autore.'
      }</p>
      <label class="formula-filter">${en ? 'Subject' : 'Argomento'}<select data-formula-family><option value="all">${en ? 'All subjects' : 'Tutti gli argomenti'}</option></select></label>
      <div class="formula-catalog" data-formula-catalog></div>
    </dialog>`;
}
