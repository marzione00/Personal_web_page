# Laboratori

Topological Manifolds è il portale: ogni laboratorio conserva interfaccia, repository e pubblicazione proprie. Il collegamento lo apre in una finestra del sito, dalla quale si torna al punto di partenza. Il portale non copia il codice dei laboratori.

## Dove sono i dati

| Che cosa | Dove |
| --- | --- |
| Titolo, indirizzo, repository, lingue | `content/teaching-apps.json` |
| Tema a cui appartiene | voce `labs` di `content/themes.json` |
| Pannello: domanda, introduzione, oggetto 3D, punti di partenza | `content/lab-panels.json` |
| Scheda nella Didattica | `content/markdown/laboratori/` e `content/markdown/en/laboratori/` |

La raccolta si chiama «Artes» e comprende lezioni, percorsi illustrati, laboratori e un atlante: nei testi del sito non la si presenta come una serie di laboratori. La sua pagina conserva l’indirizzo `laboratori.html`, già pubblicato. Mostra uno scaffale e un pannello per laboratorio, nell’ordine dei temi. Le schede della Didattica contengono paragrafi di solo testo: ogni segno HTML viene mostrato come testo.

## Aggiungere un laboratorio

1. In `content/teaching-apps.json` duplica la voce `nuovo-laboratorio` con un altro `id`. Indica l’indirizzo HTTPS del sito pubblicato, la repository, `launch` (`terminal` oppure `none`) e `interfaceLanguage`: `it`, `en` oppure `it-en`. Con `it-en` le pagine inglesi del portale aprono la cartella `en/` del laboratorio. Se il laboratorio ne sostituisce un altro, `formerId` contiene l’`id` precedente e ne conserva le ancore.
2. Scrivi la scheda nelle due lingue, con lo stesso `id`.
3. Aggiungi l’`id` alla voce `labs` di un solo tema e la sua scheda al `path` dello stesso tema, come in [TEMI.md](TEMI.md).
4. Aggiungi il pannello in `content/lab-panels.json`. `object` è un oggetto di `src/objects/index.mjs`; per crearne uno segui [GEOMETRIE.md](GEOMETRIE.md). `model` è facoltativo e sceglie uno schema interattivo di `src/lab-models.mjs`. Ogni punto di partenza ha titolo, nota e `target`, cioè la parte dell’indirizzo dopo quello del laboratorio; se cambia con la lingua si scrive `{"it": "…", "en": "…"}`.
5. Quando il sito è in linea e i testi sono pronti, imposta `enabled: true`.

Se manca il pannello o il tema la build si ferma e lo dice. Le voci disabilitate sono escluse da pagine e ricerca, ma restano leggibili nella repository pubblica: non inserire dati riservati. Non si riportano numeri di attività o versioni del laboratorio, che invecchierebbero.

## Un modulo senza pannello

GAIA sta nella barra e nello scaffale di Artes senza un pannello, perché ha la propria scheda nella Didattica. È una voce di `links` in `content/themes.json`, richiamata da `more` nel tema: nome, indirizzo, oggetto 3D e sottotitolo. Se il modulo ha due edizioni, `href` si scrive `{"it": "…", "en": "…"}`.

## Le lezioni accanto alle slide

`content/study-paths.json` collega i moduli da 1 a 7 del corso alle lezioni di Ars Computandi Quantica. `lesson` è il nome del file della lezione in quel sito, uguale nelle due lingue, e `page` la pagina del PDF da cui parte l’argomento. Quando le lezioni cambiano nome si aggiorna questo file, con il commit a cui è stato confrontato.

## La finestra

`src/module-window.js` apre nella finestra ogni collegamento verso la pagina di un modulo, in qualunque punto del sito si trovi; i file, come i PDF, seguono il comportamento normale. I moduli sono le voci della barra con `data-launch-id`: da lì vengono nome, indirizzo e colore, e `moduleSites` in `src/teaching-apps.mjs` ne ricava le sole cartelle che la politica di sicurezza ammette in `frame-src`. Un modulo nuovo nella barra non richiede altro.

- **Storia.** L’apertura è una voce della cronologia, con l’indirizzo `#modulo-<id>`, che si può ricaricare o condividere. Indietro ripercorre le pagine del modulo e poi chiude la finestra; «Torna al sito» le salta tutte.
- **Collegamenti che escono dal modulo.** Su GitHub Pages sito e moduli hanno la stessa origine, e la finestra li apre in una nuova scheda. Sul dominio Aruba l’origine è diversa e il browser comunica soltanto il nome del sito di arrivo: la finestra resta sulla pagina del collegamento e indica come seguirlo.
- **Moduli protetti.** Ars Programmandi, Ars Computandi Quantica, Ars Cybernetica e Ars Cyberspatii Custodiendi si avviano soltanto da soli o dentro questo sito. Chiedono chi li mostra con il messaggio `mdc:module`, inviato ai due indirizzi del portale; la finestra risponde `mdc:portal`. Se il portale cambia dominio, il nuovo indirizzo va aggiunto nei quattro repository (`portal.mjs`, `portale.mjs`).
- **Dati salvati.** Sul dominio Aruba il browser tiene i progressi della finestra separati da quelli di chi apre il modulo direttamente su GitHub.

Senza JavaScript e nell’anteprima da file i collegamenti portano al modulo come prima. `tests/browser-modules.py` prova la finestra nelle due situazioni e nelle due lingue.

## Animazione

`src/teaching-app-launch.js` mostra il terminale che precede la finestra. Il nome mostrato è `data-launch-name` o, se manca, quello del modulo nella barra. Alla prima apertura di ciascun laboratorio la transizione dura circa 550 ms, con un timer di riserva a 600 ms. Nella stessa sessione della scheda gli accessi successivi sono immediati. La modalità Cinema conserva la sequenza completa a ogni accesso, con 5 secondi di avanzamento, 350 ms di dissolvenza e un timer di riserva a 5.650 ms. Un browser occupato o sospeso può ritardare l’esecuzione dei timer.

La percentuale indica l’avanzamento della **transizione visiva**. I comandi del terminale sono decorativi. Il browser richiede il modulo solo all’apertura della finestra.

La finestra supporta `Apri subito`, `Annulla`/Escape e il ciclo del focus. I comandi decorativi sono esclusi dall’albero accessibile. Lo stato è annunciato una sola volta. La preferenza di movimento ridotto e la disattivazione delle transizioni del sito saltano completamente l’animazione. Ctrl/Cmd/Shift-click mantengono il comportamento nativo. Senza JavaScript, il collegamento normale continua a funzionare. All’uscita e al ritorno nella pagina vengono annullati eventuali timer in corso. L’elenco dei laboratori visitati resta in `sessionStorage` se disponibile.

I colori derivano dalle variabili del sito, incluso il tema chiaro. Il codice non inserisce stili inline, né carica font o risorse esterne. I microcaratteri decorativi rimangono nel margine destro del terminale.

## Struttura

- `src/teaching-apps.mjs`: registro, schede della Didattica e finestra di ingresso. `src/teaching-apps.css` ne contiene lo stile.
- `src/lab-panels.mjs` e `src/lab-panels.css`: pagina dei laboratori. Lo stile si carica soltanto lì.
- `src/lab-models.mjs` e `src/lab-models.css`: schemi interattivi, usati nei pannelli e nel corso di Matematica I e Informatica.
- `src/teaching-app-launch.js`: transizione di ingresso.
- `src/module-window.js` e `src/module-window.css`: finestra del modulo.
- `scripts/audit-teaching-apps.mjs`: controllo delle pagine generate. `tests/lab-panels.test.mjs`, `tests/lab-models.test.mjs` e `tests/teaching-apps.test.mjs`: prove.

I controlli e la pubblicazione sono quelli comuni, in [LINEE_GUIDA.md](LINEE_GUIDA.md).
