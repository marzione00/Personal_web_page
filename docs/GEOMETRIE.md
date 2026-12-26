# Geometrie — Topological Manifolds

## Geometrie a maglia

La [galleria](https://marzione00.github.io/Personal_web_page/geometrie.html#maglie) riunisce la falesia di apertura e dodici studi. Il pulsante **Confronta** affianca due modelli. Con **Viste collegate** una rotazione modifica entrambe le inquadrature a partire dall’orientamento di ciascun modello. Puoi trascinare la maglia o usare i tasti freccia, regolare lo zoom con `+` e `−`, ripristinare la vista con `Home` e chiudere con `Esc`.

| Numero | Modello | Pagina di accesso |
|---|---|---|
| 00 | Falesia di basalto | Home |
| 01 | Cresta alpina | Profilo, arrampicata e montagna |
| 02 | Dune al vento | Risorse |
| 03 | Arco marino | Viaggi |
| 04 | Frangente | Blog |
| 05 | Superficie di Costa | Ricerca |
| 06 | Elicoide | Didattica |
| 07 | Catenoide | Laboratori |
| 08 | Nodo a trifoglio | Il nome Topological Manifolds |
| 09 | Interferenza | Esperimenti |
| 10 | Doppia buca | Laboratori |
| 11 | Membrana circolare | Contatti |
| 12 | Vortice | Esperimenti |

Il codice in `src/meshes/` costruisce in tre dimensioni i vertici, le facce e gli spigoli. `scripts/mesh-posters.mjs` calcola le viste iniziali con il disegno comune di `src/drawing/`, compreso il rilievo basso che separa le sezioni della home. Le forme sono studi stilizzati.

Per aggiornare nomi e descrizioni nelle due lingue modifica `src/mesh-studies.mjs`. Con `npm run build` Node genera le immagini in `dist/media/images/maglie/` e lo script con hash in `dist/assets/`. Non servono applicazioni grafiche o servizi esterni. Senza JavaScript le schede rimangono leggibili e si può aprire il render a piena risoluzione. I test confrontano i pixel delle anteprime con la resa delle geometrie del browser.

## Il disegno comune

Tutti i solidi del sito, dagli oggetti dei temi alle scogliere, dalle superfici ai modelli didattici, passano dallo stesso disegno: proiezione parallela, facce opache con un tono per orientazione, contorni netti, fondo nero.

- `src/drawing/solid.mjs`: colori, livelli, proiezione e disegno di riferimento su processore. Ogni solido è bianco; `themeColours` ripete le tinte dei temi di `src/hues.css`, per le parti da guardare, e un test ne controlla l’uguaglianza.
- I livelli dicono che cosa fa una parte: 0 è il corpo, 1 una parte che se ne distingue, 2 una parte accesa.
- L’ultimo argomento di `solidFrame` è facoltativo: `lamp` è la lampada della pagina e cambia soltanto il tono delle facce, `seconds` è il tempo dall’apertura e traccia i contorni prima di dipingere.
- `src/drawing/solid-gl.js` disegna lo stesso fotogramma con WebGL 2 e ne conserva le formule. La risoluzione non dipende dal movimento.
- `src/drawing/names.js` scrive i nomi delle parti ai lati della figura, in italiano o in inglese.
- `src/drawing/runtime.js` espone il disegno alle pagine come `window.MDCDrawing`; `src/drawing/plates.mjs` contiene le figure degli articoli e dei capitoli.

## Oggetti per tema

La [sezione](https://marzione00.github.io/Personal_web_page/geometrie.html#oggetti) raccoglie gli oggetti in gruppi, elencati in `src/object-studies.mjs`.

- `src/objects/`: generatori, uno per gruppo. `kit.mjs` contiene griglie, tubi, sfere, parallelepipedi e linee; `ink(livello)` disegna in bianco le parti che seguono, `tint(livello)` nella tinta del tema, e `name(punto, it, en)` scrive il nome di una parte. `index.mjs` assegna a ogni oggetto identificativo e ambientazione: `floor` poggia sul pavimento quadrettato, `free` è sospeso.
- `src/object-studies.mjs`: testi, gruppi e collegamenti in italiano e in inglese. `src/object-equations.mjs`: formule e limiti dei modelli.
- `scripts/object-bundle.mjs`: file unico per il browser, caricato soltanto dalle pagine che contengono gli oggetti.

Dopo una modifica ai generatori o al disegno rigenera le immagini con `python3 tools/render-pictures.py` (richiede Pillow). Il test `tests/theme-objects.test.mjs` segnala le immagini non aggiornate.

Per aggiungere un oggetto: scrivi il generatore nel file del gruppo, registralo in `index.mjs` (un file nuovo anche in `scripts/object-bundle.mjs`), aggiungi scheda e formula, assegnalo a un tema in `content/themes.json` e rigenera le immagini. Il tema gli dà il colore.

I gesti e i tasti che ruotano un oggetto sono in `src/orbit-controls.js`, comune al banco e al visualizzatore.

## Parametri e condivisione

I filtri combinano parole, disciplina e famiglia. In `src/atlas-controls.mjs` sono indicate le famiglie dei modelli. `src/meshes/parameters.js` descrive gli intervalli dei parametri e le animazioni. `src/mesh-equations.mjs` contiene le formule in MathML. Le ricostruzioni dei paesaggi sono stilizzate.

Per confrontare una catenoide e un elicoide seleziona la catenoide, aumenta gradualmente l’angolo fino a 90° e apri il confronto. In sovrapposizione il cursore miscela le due viste. La condivisione ferma il moto e registra nel frammento del collegamento i parametri, la fase e l’orientamento di ciascuna forma.

I formati OBJ, STL e GLB descrivono il modello corrente in unità convenzionali. STL contiene i triangoli della superficie. Molti modelli hanno bordi aperti e richiedono un’elaborazione prima della stampa 3D. Il piano di Julia non ha una superficie tridimensionale da esportare.

## Repertorio didattico

L’Atlante conserva 28 soggetti, 28 anteprime e 32 scene binarie, comprese le viste alternative. Le strutture del carbonio hanno una sezione dedicata nell’Atlante e nella pagina scientifica di fisica delle nanostrutture.

| ID | Titolo | Famiglia | Byte modello |
|---|---|---|---:|
| `fullerene-cage` | Fullerene C₆₀ | carbonio | 25,332 |
| `carbon-nanoribbon` | Nanonastri di grafene | carbonio | 29,938 |
| `twisted-nanoribbon` | Nanonastro deformato | carbonio | 29,938 |
| `bilayer-nanoflake` | Nanoframmenti a doppio strato | carbonio | 29,478 |
| `gyroid` | Giroide | carbonio | 120,006 |
| `schwarz-p` | Superficie di Schwarz P | carbonio | 91,872 |
| `schwarz-d` | Superficie di Schwarz D | carbonio | 107,886 |
| `schwarzite-neck` | Schwarzite P688 | carbonio | 178,440 |
| `vibrational-mode` | Deformazione fuori piano | carbonio | 73,032 |
| `schwarz-network` | Connessioni a curvatura negativa | carbonio | 137,076 |
| `markov-network` | Grafo probabilistico | sicurezza-xai | 39,984 |
| `program-flow` | Percorsi di esecuzione | sicurezza-xai | 30,264 |
| `decision-surface` | Superficie di decisione | sicurezza-xai | 46,812 |
| `entropy-trace` | Regolarità di una traccia | sicurezza-xai | 38,952 |
| `bloch-sphere` | Sfera di Bloch | quantum | 190,824 |
| `interference` | Sovrapposizione di onde | quantum | 62,052 |
| `quantum-circuit` | Circuito per uno stato di Bell | quantum | 7,584 |
| `lattice` | Reticolo e base | quantum | 60,864 |
| `stochastic-paths` | Traiettorie stocastiche | quantitativa | 150,360 |
| `gaussian-density` | Densità gaussiana | quantitativa | 54,240 |
| `covariance` | Ellissoide di covarianza | quantitativa | 64,932 |
| `julia` | Insieme di Julia | geometria | 72 |
| `sierpinski` | Tetraedro di Sierpiński | geometria | 8,472 |
| `menger` | Spugna di Menger | geometria | 115,224 |
| `mobius` | Nastro di Möbius | geometria | 40,596 |
| `helicoid` | Elicoide | geometria | 45,012 |
| `catenoid` | Catenoide | geometria | 51,672 |
| `torus` | Toro | geometria | 51,672 |

## Correttezza e limiti

Le superfici G/P/D sono approssimazioni nodali, non soluzioni minime esatte né modelli atomistici di schwarziti. `schwarz-network` è una costruzione di colli iperbolici scalati, priva di atomi e legami chimici. La schwarzite P688 usa coordinate cristallografiche pubblicate e una guida nodale del collo a curvatura negativa; il modello vibrational-mode conserva uno spostamento sintetico fuori piano, privo di relazione con un calcolo DFT o con un modo normale misurato. I grafi, la superficie di classificazione e le traiettorie sono esempi deterministici, non risultati sperimentali o previsioni finanziarie.

La sfera di Bloch illustra un singolo qubit. Il reticolo post-quantistico è tridimensionale e illustrativo, non un insieme di parametri crittografici utilizzabili. La rotazione del visualizzatore cambia la camera e non applica operazioni quantistiche, dinamiche molecolari o evoluzioni finanziarie. Julia è un frattale piano calcolato nello shader, non un volume frattale: l’interazione orienta il suo piano nello spazio.

Ogni Markdown contiene formula/costruzione, spiegazione, limiti e fonte. Per gli oggetti parametrici elementari la costruzione è riproducibile nei sorgenti; per gli ambiti scientifici le schede rinviano a fonti primarie o documentazione ufficiale. Le scritte sono esterne alle figure e visibili solo nelle schede o nei controlli funzionali.

## Generazione facoltativa delle 28 scene didattiche

La build Node usa gli asset già inclusi: nessun software 3D deve essere installato dall’autore per modificare un testo. Per rigenerare i modelli:

```sh
python -m pip install -r tools/requirements-geometry.txt
python tools/generate-explorer.py
python tools/render-pictures.py
npm test
```

Il secondo comando produce le mesh e il terzo produce le WebP e completa gli hash nel manifest: eseguire entrambi prima della build. Le immagini sono calcolate su processore e non dipendono dalla scheda grafica. Il generatore usa seed espliciti e non legge o scrive `public/media/`.

## Formato e sicurezza

`MDC3` contiene intestazione, posizioni quantizzate Int16, colori Uint8 e indici Uint16. La build verifica dimensioni, firma e SHA-256. Il client valida conteggi, indici e limiti prima dell’allocazione. Le formule sono testo escappato: nessun eval o parser di espressioni eseguibili.
