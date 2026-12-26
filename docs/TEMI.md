# Temi, banco, caratteri e colori

## I sei temi

La home apre sei temi: Sistemi e sicurezza, Informazione e apprendimento, Quanti e materia, Terra e Gaia, Spazio, Corpo e forme. Ogni tema ha una pagina, il «banco», con un oggetto 3D da ruotare, un percorso di lettura, l’elenco degli oggetti e quello di tutti i contenuti. Didattica, Ricerca, Blog, Atlante e Profilo attraversano i temi e conservano i loro indirizzi.

Tutto si regola in `content/themes.json`, valido per le due lingue. Titoli, anni e collegamenti sono letti dai contenuti, perciò non si ripetono qui.

| Campo | Contenuto |
| --- | --- |
| `it`, `en` | Nome breve per il menu, nome, frase d’uso, descrizione e introduzione al percorso |
| `context` | Raccolta di formule che la cascata alterna a quelle del tema, fra i nomi di `themes` in `src/matrix-rain.js` |
| `cover` | Oggetto ritratto nella copertina del tema, fra quelli di `objects` |
| `formulas` | Formule che scorrono nella cascata, al massimo 40 caratteri ciascuna |
| `objects` | Oggetti sul banco. Il primo è quello che si vede all’apertura |
| `home` | Righe del riquadro nella home. `saggi` e `oggetti` si compilano da soli |
| `path` | Percorso di lettura, nell’ordine desiderato |
| `courses` | Inizio dell’identificativo di un corso. Gli anni accademici successivi entrano da soli |
| `labs`, `areas`, `publications`, `reading`, `atlas` | Contenuti elencati in «Tutti i contenuti» |
| `rubrics` | Valori di `theme` degli articoli che appartengono al tema |

I riferimenti hanno la forma `tipo:identificativo`: `oggetto:`, `pub:`, `area:`, `post:`, `corso:`, `modulo:`, `lab:`, `guida:`, `atlante:`, `maglia:`. Una parola senza due punti richiama una voce di `links`, in fondo al file. Un riferimento inesistente ferma la build e ne riporta il nome.

**Un nuovo articolo** compare nel tema giusto se il suo `theme` è già fra le `rubrics`. Con un valore nuovo l’articolo resta nel Blog e `npm run check:posts` segnala che manca nei temi. Un corso, una pubblicazione o un’area di ricerca vanno assegnati a un tema: `tests/themes.test.mjs` fallisce finché uno di essi resta fuori.

Le copertine della home si rigenerano con `python3 tools/render-pictures.py`, insieme agli oggetti.

### Aggiungere un tema

1. Descrivilo in `content/themes.json`, con almeno un oggetto.
2. Dagli un colore in `src/hues.css`, per il fondo scuro e per quello chiaro, e in `inkColours` di `src/drawing/solid.mjs`.
3. Rigenera le immagini degli oggetti e le copertine.

Menu, home, pagina del tema, ricerca e cascata seguono da soli.

## Caratteri

I file sono in `public/assets/fonts`, serviti dal sito senza richieste esterne. La direttiva `font-src` ammette soltanto l’origine del sito.

- **Chakra Petch** per i titoli.
- **IBM Plex Sans** per i testi, con tondo, corsivo e semigrassetto.
- **IBM Plex Mono** per etichette, formule e cascata.
- **Segni**, una famiglia di servizio con i segni che IBM Plex non ha: matematica, greco con gli accenti, lettere col punto della traslitterazione, apici e pedici. È ricavata da IBM Plex Math, Source Sans 3 e Iosevka con `tools/subset-signs.py`.

I file di IBM Plex sono quelli distribuiti da IBM, divisi per scrittura: il browser scarica soltanto quelli che servono alla pagina. Sono gli stessi caratteri di SistemiLab.

Tutti hanno licenza SIL Open Font License 1.1. I testi delle licenze accompagnano i file e devono restare nella cartella pubblicata.

## Colori

Il fondo è nero caldo, lo stesso di Ars Programmandi, e il testo avorio. Ogni tema ha un colore, che compare nel menu, nella home, sul banco, negli oggetti 3D e nella cascata, e poi nei saggi, nei corsi e nelle aree di ricerca che gli appartengono.

| Tema | Colore |
| --- | --- |
| Sistemi e sicurezza | ambra |
| Informazione e apprendimento | verde |
| Quanti e materia | viola |
| Terra e Gaia | turchese |
| Spazio | azzurro |
| Corpo e forme | corallo |

Le sei tinte sono scelte per misura. Hanno la stessa vivacità percepita (circa 40 nella scala CIECAM02), una luminosità percepita simile, corretta per l’effetto Helmholtz–Kohlrausch, e un contrasto sul fondo fra 7,7 e 9,8. Sotto una vivacità di 25 appaiono spente, sopra 45 tendono al neon. Il nome del tema accompagna sempre il colore, perché alcune coppie, come azzurro e viola, si distinguono male in presenza di un deficit cromatico.

Nei fogli di stile il colore del tema corrente è `var(--theme)`. Le pagine che attraversano i temi usano il verde. Il fondo e i testi sono variabili in testa a `src/site.css`, i colori dei temi in `src/hues.css`. I solidi sono dipinti sullo stesso fondo e con gli stessi colori da `src/drawing/solid.mjs`; le figure piane li riprendono in `src/figures.css`. `tests/palette.test.mjs` controlla che coincidano e che il contrasto resti leggibile nei due temi, scuro e chiaro.

Dopo un cambio di colore rigenera le immagini degli oggetti, le copertine e le anteprime per i social con `scripts/generate-share-cards.py`.
