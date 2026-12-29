# Linee guida per lo sviluppo

Questa è la guida da leggere prima di cambiare il sito. Dice dove va ogni cosa, quali regole seguire e come si pubblica una versione. Le guide specifiche approfondiscono un solo argomento e sono elencate in fondo.

## Regole generali

1. **Ogni informazione sta in un solo posto.** Titoli, date, temi e collegamenti si scrivono nei contenuti e il codice li legge da lì. Se una modifica richiede di ritoccare lo stesso dato in due file, va prima eliminato il doppione.
2. **Contenuto, aspetto e comportamento restano separati.** I testi sono in `content/`, le pagine in `src/*.mjs`, gli stili in `src/*.css`, le interazioni in `src/*.js`.
3. **Una versione nuova sostituisce la precedente.** Codice, stili, voci di interfaccia e documenti superati si tolgono nello stesso intervento.
4. **Gli indirizzi pubblicati non cambiano.** Pagine, ancore e PDF già diffusi continuano a funzionare.
5. **Italiano e inglese avanzano insieme.** Le due lingue hanno le stesse pagine e gli stessi identificativi di sezione.
6. **Il sito funziona da solo.** Nessuna libreria, carattere, immagine o servizio caricato da altri siti.

## Dove va ogni cosa

| Che cosa | Dove |
| --- | --- |
| Testi italiani e inglesi | `content/markdown/` e `content/markdown/en/` |
| Date, identificativi, collegamenti | file JSON in `content/` |
| Temi: nomi, oggetti, percorsi, formule | `content/themes.json` |
| Voci brevi dell’interfaccia | `content/ui.json` |
| Cornice comune delle pagine | `src/render.mjs` |
| Pagine dei temi e righe della home | `src/themes.mjs` |
| Colori, misure e fondi comuni | inizio di `src/site.css` |
| Colori dei temi | `src/hues.css` e `themeColours` in `src/drawing/solid.mjs` |
| Disegno di tutti i solidi | `src/drawing/` |
| Penne e fondo delle figure piane | `src/figures.css` |
| Menu a tendina | `src/select.css` |
| Apertura delle pagine | `src/opening.css`, `src/opening.js` e la classe messa da `src/boot.js` |
| Luce sui titoli e sui solidi | `src/light.css` e `src/light.js` |
| Effetti sonori | `src/sound.js`, tabella `sounds` |
| Oggetti 3D | `src/objects/` |
| Forme a maglia | `src/meshes/` |
| Gesti e tasti per ruotare un oggetto | `src/orbit-controls.js` |
| Build e controlli | `scripts/` |
| Strumenti che generano immagini e caratteri | `tools/` |
| Immagini, PDF e caratteri pubblicati | `public/` |
| Documenti di versioni passate | `docs/storico/` |

`dist/`, `preview/`, `reports/`, `anteprime/` e le due anteprime HTML sono generate: non si modificano e non entrano nei commit.

## Aggiungere contenuti

| Che cosa | Come |
| --- | --- |
| Articolo | `npm run new:post -- "Titolo" --en "Title"`, poi [BLOG.md](BLOG.md) |
| Corso | un file in `content/courses/` e uno per lingua in `content/markdown/courses/` e `content/markdown/en/courses/` |
| Nuovo anno di un corso | come sopra, con lo stesso inizio dell’identificativo: il tema lo riconosce da solo |
| Pubblicazione | un file in `content/publications/`, uno per lingua, poi l’identificativo in un tema di `content/themes.json` |
| Viaggio | [VIAGGI_E_ALBUM.md](VIAGGI_E_ALBUM.md) |
| Laboratorio | [INTEGRAZIONE_LABORATORI.md](INTEGRAZIONE_LABORATORI.md), sezione «Aggiungere un laboratorio» |
| Oggetto 3D | [GEOMETRIE.md](GEOMETRIE.md), sezione «Oggetti per tema» |
| Tema | [TEMI.md](TEMI.md), sezione «Aggiungere un tema» |

Il modo più sicuro è copiare un elemento simile già presente e cambiarne i dati. Un riferimento sbagliato ferma la build e il messaggio ne riporta il nome.

## Scrivere codice

- Lo stile è quello di Prettier: `npm run format` lo applica, `npm run check:format` lo controlla. Gli script Python seguono Ruff, con le regole di `ruff.toml`.
- Un file nuovo ha un solo compito e lo dichiara nel primo commento. Quando ne ha due, si divide.
- Una funzione che compone una parte di pagina porta il nome di quella parte, come `siteHeader` o `searchDialog`.
- Nel codice i sorgenti si scrivono per essere letti. Commenti e spazi li toglie la build, con `scripts/compact.mjs`.
- Un testo inserito nell’HTML passa sempre da `escapeHtml` e un indirizzo esterno da `safeExternal`, in `src/safety.mjs`.
- Un nuovo script o foglio di stile si registra una volta sola nella build. Se serve a poche pagine si carica soltanto lì.
- La navigazione cambia pagina senza ricaricare. Un componente si prepara su `mdc:content-change` e su `mdc:before-content-change` ferma animazioni, osservatori e ascoltatori.

## Aspetto

- Nei fogli di stile si usano le variabili: `--bg`, `--panel`, `--ink`, `--body`, `--muted`, `--line` e `--theme` per il colore del tema corrente. Un colore scritto a mano in un componente è un doppione.
- Il fondo è nero, il testo avorio e ogni tema ha la propria tinta, viva: ambra per i sistemi, verde per l’informazione, blu per i due temi della fisica, verde acqua per la Terra, corallo per le forme e i miti. Il sito nel suo insieme è avorio: menu, pulsanti e cascata delle pagine generali non prendono la tinta di un tema, e una pagina generale non ne aggiunge di proprie. I colori spenti non si usano: un’ombra scurisce la tinta e ne conserva la saturazione. La cascata Matrix resta l’ambiente del sito.
- I caratteri sono Chakra Petch per i titoli, IBM Plex Sans per i testi, IBM Plex Mono per etichette e formule.
- Nella barra i laboratori sono le voci grandi e i temi le etichette che li raggruppano. Le voci di un tema stanno in colonne di due; a 1141 px di larghezza devono rientrare nei margini in entrambe le lingue: `tests/browser-revision.py` lo controlla. La raccolta si chiama «Artes» nelle due lingue (`collectionName` in `src/teaching-apps.mjs`); una singola voce si indica con il suo nome o con ciò che è, «lezioni», «percorso», «laboratorio», «atlante», mai «libro». Quando un modulo cresce si rileggono scheda, pannello e didascalia del tema che lo contiene.
- Un modulo si apre nella finestra del sito, con «Torna al sito» in alto a sinistra: un collegamento non porta mai il lettore fuori senza dirlo. Come funziona è in [Laboratori](INTEGRAZIONE_LABORATORI.md#la-finestra).
- Un menu a tendina è un `select` semplice: l’aspetto è tutto in `src/select.css`, gli altri fogli ne danno soltanto posizione e larghezza.
- Una pagina si apre come una tavola di disegno, una volta per visita e in meno di tre secondi: filetti, titolo, testi, figure dal basso. Pulsanti e collegamenti rispondono dal primo istante. La luce è una sola lampada, tenue e lenta, che cambia il tono e mai la forma. Aloni, lampi, linee luminose e lettere che si muovono non appartengono al sito. Riquadri, pulsanti e campi hanno angoli netti.
- Gli effetti sonori sono poche note basse di una sola scala, spente finché il visitatore non le attiva. Il puntatore che si muove è silenzioso; lo scorrimento suona soltanto all’inizio di una sezione.
- Ogni pagina si prova a 320, 390, 768 e 1440 px di larghezza, nel tema scuro e in quello chiaro.

## Oggetti 3D e immagini

- La qualità non si riduce: niente varianti alleggerite, e stessa risoluzione da fermo e in movimento.
- Il modello di stile è Ars Programmandi. Tutti i solidi passano da `src/drawing/`: proiezione parallela, facce opache con un tono per orientazione, contorni netti, corpo bianco e la sola tinta del tema sulla parte da guardare, nomi delle parti ai lati. Un secondo motore di disegno è un doppione.
- Le figure piane usano le penne di `src/figures.css` sul fondo scuro quadrettato con gli angoli segnati, anche nel tema chiaro: bianco, grigio e la tinta del tema dell’articolo, in tre gradazioni; i pannelli hanno due angoli tagliati. Un testo che rimanda a un colore della figura si aggiorna insieme alla figura. I diagrammi in PNG li disegna `tools/render-nervi.py` con gli stessi colori.
- Le illustrazioni sono oggetti 3D renderizzati. Fanno eccezione i diagrammi, le figure umane e i quattro simboli della home. Figure umane e simboli sono sagome 2D a contorno con un velo del colore del tema: le disegna `tools/body-figures.py`, le voci sono in `src/body-figures.mjs`. Non si usano immagini generate con IA.
- Ogni oggetto ha spiegazione, formula, limiti del modello e un collegamento a un contenuto del sito.
- Dopo una modifica ai generatori o ai colori si rigenerano le immagini con `python3 tools/render-pictures.py`.
- Le fotografie originali non si ritoccano: un controllo ne verifica l’impronta.

## Accessibilità e sicurezza

- Tutto si usa da tastiera, con il punto attivo sempre visibile. Le immagini hanno un testo alternativo.
- Con il movimento ridotto le animazioni si fermano. Senza JavaScript restano leggibili testi, immagini e collegamenti.
- Il contrasto minimo del testo è 4,5. Il colore accompagna sempre un’etichetta scritta.
- La politica di sicurezza delle pagine non si allenta per far funzionare un componente: si cambia il componente.
- Chiavi, bozze riservate e dati personali non entrano nel repository, che è pubblico.

## Peso

La build verifica questi limiti sui file compressi: 12.500 byte per ciascuna delle due home, 27.000 per lo stile comune, 43.000 per lo script comune. I valori comprendono la finestra dei moduli, presente in ogni pagina. Se un limite viene superato si sposta il codice nelle pagine che lo usano. Alzare il limite è l’ultima scelta e va motivata nel `CHANGELOG.md`.

## Test

- Ogni difetto corretto lascia un test che lo avrebbe trovato.
- Il numero di corsi, moduli, pubblicazioni, articoli, oggetti e temi si ricava dai contenuti e non si scrive nei test.
- Un test che legge il codice usa `flat()` di `tests/flat.mjs`, così non dipende dagli spazi.
- Un intervento sul solo codice non deve cambiare le pagine: prima di pubblicarlo si confrontano le due build.
- Quando un test fallisce si cerca la causa. Si modifica il test soltanto se descrive un comportamento che non si vuole più.

## Documenti

- Una guida per argomento, con un nome stabile e senza numero di versione. Se l’argomento esiste già, si aggiorna quella guida.
- I resoconti di una versione vanno in `docs/storico/`.
- `CHANGELOG.md` racconta che cosa cambia per chi visita o mantiene il sito, in poche righe per versione.
- I testi sono in italiano semplice, con frasi complete e senza inglese superfluo.

`tests/guidelines.test.mjs` controlla le regole verificabili: file e comandi citati qui, nomi dei documenti, versioni allineate.

## Pubblicare una versione

1. Crea un ramo da `main`, per esempio `release/4.5.0`.
2. Fai le modifiche e togli ciò che sostituiscono.
3. Aggiorna la versione in `package.json`, `content/site.json` e `LEGGIMI_PRIMA_DI_CARICARE.md`, e aggiungi la voce in `CHANGELOG.md`. Il terzo numero cresce per correzioni, il secondo per novità visibili, il primo per un rifacimento.
4. Esegui `npm run format`, `npm test` e `npm run package:aruba`.
5. Estrai lo ZIP e prova pagine nelle due lingue, ricerca e PDF.
6. Esegui `npm run manifest` e fai il commit.
7. Apri la richiesta di merge e attendi i controlli. Le prove nel browser diverse da `browser-revision` non bloccano la pubblicazione, ma un errore si risolve prima del merge.
8. Dopo il merge controlla il sito su GitHub Pages e carica lo ZIP su Aruba.

Una correzione di testo o un nuovo articolo non richiede una versione: basta il commit su `main`, e GitHub ripete i controlli e pubblica. Aruba si aggiorna sempre a mano.

## Prima di chiudere un intervento

- [ ] Il dato nuovo è scritto in un solo posto.
- [ ] Ciò che è stato sostituito non c’è più.
- [ ] Italiano e inglese sono allineati.
- [ ] Le pagine sono state viste su telefono e computer, nei due temi.
- [ ] La guida dell’argomento è aggiornata.
- [ ] Test e controlli passano.

## Guide specifiche

- [Modificare i testi](../COME_MODIFICARE_I_TESTI.md) · [Italiano e inglese](BILINGUE_IT_EN.md) · [Blog](BLOG.md)
- [Temi, banco, caratteri e colori](TEMI.md) · [Geometrie e oggetti 3D](GEOMETRIE.md)
- [Materiali didattici](MATERIALI_DIDATTICI.md) · [Laboratori](INTEGRAZIONE_LABORATORI.md) · [Viaggi e album](VIAGGI_E_ALBUM.md)
- [Contenuti da preservare](RIPRESA_E_MANUTENZIONE.md) · [Pubblicazione](PUBBLICAZIONE.md)
