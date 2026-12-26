# Cascata, apertura delle pagine e luce

Un solo canvas decorativo occupa l’intera finestra, dietro ai contenuti. Il sito è statico e multipagina, con collegamenti HTML normali. La cascata parte con intensità leggera e le formule sono facoltative; le preferenze già salvate hanno la precedenza. L’aspetto generale del sito è descritto in [TEMI.md](TEMI.md) e nelle [linee guida](LINEE_GUIDA.md).

## Aspetto e leggibilità

Tre livelli con caratteri di 10, 15 e 21 pixel (10, 13 e 18 su mobile) scorrono dall’alto verso il basso con velocità diverse. I simboli matematici hanno teste più luminose e scie graduali. Le texture sono create una volta per dimensione, tema o cambio del tipo di simboli e riutilizzate nei fotogrammi.

Il canvas è dietro al contenuto, non riceve eventi e non viene letto dalle tecnologie assistive. Titoli, testi, fotografie e pulsanti restano davanti. Le zone con paragrafi e sottotitoli hanno un fondo attenuato, senza mascherare tutta la fascia centrale. La modalità chiara adatta il colore dei simboli; la stampa esclude tutti gli effetti.

Le equazioni provengono da `content/markdown/formule-ambiente.md`. Vengono scelte soltanto espressioni complete che entrano nella finestra. Ogni pagina ha le famiglie del proprio argomento: le corrispondenze sono nella tabella `themes` di `src/matrix-rain.js`, e la home le usa tutte. Il catalogo accessibile conserva condizioni, spiegazioni e fonti. Le equazioni decorative non rappresentano calcoli in corso o risultati della ricerca dell’autore. Nella home e sui banchi il colore della cascata segue il tema indicato dal puntatore; nelle pagine generali è avorio.

## Preferenze e prestazioni

Il pannello Aspetto ed effetti sonori offre Animate, Statiche e Disattivate, oltre alle intensità Leggera, Normale e Cinematografica. La preferenza di attenuazione abbassa l’opacità al 16% quando il corpo di un articolo o diario entra nell’area di lettura; è disattivabile. La casella Simboli e formule scientifiche commuta fra la variante scientifica e caratteri numerici senza equazioni. Le preferenze sono salvate nel browser, con un comportamento di riserva quando l’archiviazione non è disponibile.

Il ciclo si interrompe con movimento ridotto, tab nascosta, dialogo aperto, modalità statica o spenta. In modalità statica e con movimento ridotto rimane visibile una composizione completa, comprese le formule; non si tratta di un canvas vuoto. Nessuna richiesta di rete è necessaria per lo sfondo.

Sotto 700 pixel si riducono densità e risoluzione: 20 fps massimi, contro 24 su desktop. Il canvas principale non supera 6 milioni di pixel. Non è una certificazione delle prestazioni su tutti i dispositivi: sono comunque disponibili pausa e spegnimento.

## Apertura e cambio pagina

Dalla 4.9.0 ogni pagina si apre come una tavola di disegno. `src/boot.js` mette la classe `opening` prima che la pagina compaia, `src/opening.css` contiene tutta la sequenza e `src/opening.js` la ripete quando si cambia pagina dentro il sito e ne dà il tempo ai solidi disegnati dal vivo. Una pagina già vista nella stessa visita compare con una breve dissolvenza. Un collegamento a una sezione, il movimento ridotto e le transizioni spente aprono la pagina già completa.

La navigazione fra le pagine del sito sostituisce il solo contenuto; senza JavaScript restano i normali collegamenti. PDF, collegamenti esterni, download e ancore non passano dall’apertura.

## File e verifica

- `src/matrix-rain.js`: composizione, formule e ciclo.
- `src/ambient.css`: livelli, leggibilità, transizioni e dialoghi.
- `src/header.css`: unica definizione dell’intestazione e scala dei livelli.
- `src/boot.js`, `src/opening.js`, `src/opening.css`: apertura delle pagine.
- `src/light.js`, `src/light.css`: la lampada sui titoli e sui solidi.
- `src/navigation.js`: cambio di pagina senza ricaricare, con i collegamenti sempre utilizzabili.
- `src/effects.js` e `src/effects-ui.mjs`: preferenze e catalogo IT/EN.
- `tests/matrix-fullscreen.test.mjs`: regressioni del comportamento.
- `tests/opening-and-light.test.mjs`: apertura, luce e menu a tendina.

I documenti in `docs/storico/` descrivono le versioni precedenti.
