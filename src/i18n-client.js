/* Small runtime dictionary for asynchronous viewer messages only. Prose is built statically. */
(() => {
  'use strict';
  const messages = {
    'Caricamento annullato.': 'Loading cancelled.',
    'I colori rimandano alla legenda; ogni faccia ha il tono della propria orientazione.':
      'Colours refer to the figure key; each face has the tone of its orientation.',
    'Le linee sottili seguono la superficie. La legenda identifica legami, curve e punti del modello.':
      'Fine lines follow the surface. The key identifies bonds, curves and points in the model.',
    'La maglia triangolare mostra la suddivisione del modello. Scegli Superficie per ritrovare i colori della legenda.':
      'The triangle mesh shows how the model is divided. Choose Surface to see the colours in the figure key.',
    'Parametri modello non validi.': 'Invalid model parameters.',
    'Modello degenere.': 'Degenerate model.',
    'Movimento ridotto: animazioni automatiche disattivate': 'Reduced motion: automatic animations are disabled',
    'Attiva le animazioni al passaggio del puntatore': 'Enable animations on hover',
    'Disattiva le animazioni al passaggio del puntatore': 'Disable animations on hover',
    'Visualizzatore non disponibile.': 'Viewer unavailable.',
    'Caricamento del visualizzatore non riuscito.': 'The viewer could not be loaded.',
    'Percorso modello non valido.': 'Invalid model path.',
    'Modello non disponibile.': 'Model unavailable.',
    'Modello troppo grande.': 'Model exceeds the size limit.',
    'Il contesto 3D è stato interrotto. Immagine, formula e spiegazione restano disponibili.':
      'The 3D context was interrupted. The image, formula and explanation remain available.',
    'Esplora il modello': 'Explore the model',
    'Caricamento del modello…': 'Loading the model…',
    '3D non disponibile. La spiegazione resta consultabile.': '3D unavailable. The explanation is still available.',
    'La preferenza di movimento ridotto è attiva. Puoi orientare il modello con le frecce.':
      'Reduced motion is enabled. You can orient the model using the arrow keys.',
    'Modello non valido.': 'Invalid model.',
    'Formato modello non riconosciuto.': 'Unrecognised model format.',
    'Limiti del modello superati.': 'Model limits exceeded.',
    'Modello incompleto.': 'Incomplete model.',
    'Indice non valido.': 'Invalid index.',
    'Il 3D non è disponibile: rimangono visibili immagine, formula e spiegazione.':
      '3D is unavailable: the image, formula and explanation remain visible.',
    'Shader non disponibile.': 'Shader unavailable.',
    'Rendering non disponibile.': 'Rendering unavailable.',
    'Trascina per esplorare il modello. Usa i controlli per cambiare la visualizzazione.':
      'Drag to explore the model. Use the controls to change its display.',
    'Ferma rotazione': 'Stop rotation',
    'Avvia rotazione': 'Start rotation',
    'Attiva le animazioni automatiche': 'Enable automatic animations',
    'Disattiva le animazioni automatiche': 'Disable automatic animations',
    'Vista immersiva': 'Immersive view',
    'Mostra spiegazione': 'Show explanation',
    'L’idea': 'The idea',
    'Ruota verso l’alto': 'Rotate upward',
    'Ruota verso il basso': 'Rotate downward',
    Frontale: 'Front',
    Laterale: 'Side',
    'Dall’alto': 'Top',
    'Lettura della formula': 'Formula in words',
    'Apri l’esperimento interattivo': 'Open the interactive experiment',
    'Trascina o usa le frecce per orientare; + e − regolano lo zoom. Per lo zoom con la rotella tieni premuto Ctrl o ⌘. Esc chiude la finestra.':
      'Drag or use the arrow keys to orient the model; + and − control zoom. Hold Ctrl or ⌘ to zoom with the wheel. Esc closes the dialog.',
    'Il sistema richiede movimento ridotto. Usa i controlli di orientamento.':
      'Your system requests reduced motion. Use the orientation controls.',
    'Risparmio dati attivo. Usa i controlli di orientamento.': 'Data saving is enabled. Use the orientation controls.',
    'Gli effetti sono in pausa. Usa i controlli di orientamento.':
      'Visual effects are paused. Use the orientation controls.',
    'Le animazioni automatiche sono disattivate nelle preferenze del modello.':
      'Automatic animations are disabled in the model preferences.',
  };
  window.MDCTranslate = text => (document.documentElement.lang === 'en' ? messages[text] || text : text);
  document.addEventListener('click', event => {
    const a = event.target.closest('[data-language]');
    if (!a) return;
    try {
      localStorage.setItem('mdc-language', a.dataset.language);
    } catch {
      /* Storage is optional. */
    }
    if (document.body.dataset.portable === 'true') {
      const route = location.hash.startsWith('#/') ? location.hash.slice(2) : 'index.html';
      a.href =
        (a.dataset.language === 'en'
          ? 'Topological_Manifolds_preview_EN.html'
          : 'Topological_Manifolds_anteprima.html') +
        '#/' +
        route;
    } else if (location.hash && !location.hash.startsWith('#/')) {
      const url = new URL(a.href, location.href);
      url.hash = location.hash;
      a.href = url.href;
    }
  });
})();
