# Temi, banco, caratteri e colori

## I sei temi

La home apre sei temi: Sistemi e sicurezza, Informazione e apprendimento, Quanti e materia, Terra e Gaia, Spazio, Forme e miti. Ogni tema ha una pagina, il «banco», con un oggetto 3D da ruotare, un percorso di lettura, l’elenco degli oggetti e quello di tutti i contenuti. Didattica, Ricerca, Blog, Atlante e Profilo attraversano i temi e conservano i loro indirizzi.

Tutto si regola in `content/themes.json`, valido per le due lingue. Titoli, anni e collegamenti sono letti dai contenuti, perciò non si ripetono qui.

| Campo | Contenuto |
| --- | --- |
| `it`, `en` | Nome breve per il menu, nome, frase d’uso, descrizione e introduzione al percorso |
| `context` | Raccolta di formule che la cascata alterna a quelle del tema, fra i nomi di `themes` in `src/matrix-rain.js` |
| `cover` | Oggetto ritratto nella copertina del tema, fra quelli di `objects` |
| `formulas` | Formule che scorrono nella cascata, al massimo 40 caratteri ciascuna |
| `objects` | Oggetti sul banco. Il primo è quello che si vede all’apertura |
| `home` | Righe del riquadro nella home. `laboratori`, `saggi` e `oggetti` si compilano da soli |
| `path` | Percorso di lettura, nell’ordine desiderato: schede delle Artes e, fra l’una e l’altra, riferimenti isolati |
| `courses` | Inizio dell’identificativo di un corso. Gli anni accademici successivi entrano da soli |
| `labs` | Laboratori del tema, nell’ordine in cui compaiono nella barra, nella home e nella pagina Artes |
| `more` | Voci di `links` che la barra aggiunge ai laboratori. Con `object` e `subtitle` entrano anche nello scaffale della pagina Artes |
| `areas`, `publications`, `reading`, `atlas` | Contenuti elencati in «Tutti i contenuti» |
| `rubrics` | Valori di `theme` degli articoli che appartengono al tema |

I riferimenti hanno la forma `tipo:identificativo`: `oggetto:`, `pub:`, `area:`, `post:`, `corso:`, `modulo:`, `lab:`, `guida:`, `atlante:`, `maglia:`. `modulo:` seguito dal solo numero indica un modulo del corso di calcolo quantistico; per gli altri corsi si scrive il nome intero del file in `content/lectures/`. Una parola senza due punti richiama una voce di `links`, in fondo al file. Un riferimento inesistente ferma la build e ne riporta il nome.

**La scheda di un’ars** nel percorso ha questi campi:

| Campo | Contenuto |
| --- | --- |
| `arte` | Identificativo in `content/teaching-apps.json`, oppure una voce di `links` con `subtitle`, come GAIA |
| `modules` | Lezioni ed esperimenti da mostrare, tre o quattro. Ognuno è il `target` italiano di un punto di partenza in `content/lab-panels.json`, da cui vengono titolo e nota; valgono anche i riferimenti del paragrafo precedente |
| `read` | Articoli, saggi, corsi e moduli dei corsi sulla stessa materia |
| `objects` | Oggetti del tema che la scheda porta sul banco |
| `object` | Oggetto ritratto, soltanto per una voce di `links` che non ne ha uno |

Ogni ars di un tema deve avere la sua scheda: lo controlla `tests/themes.test.mjs`. «Tutti i contenuti» le ripete con tutti i punti di partenza, senza altri dati da scrivere.

**Un nuovo articolo** compare nel tema giusto se il suo `theme` è già fra le `rubrics`. Con un valore nuovo l’articolo resta nel Blog e `npm run check:posts` segnala che manca nei temi. Nel percorso entra soltanto se lo si aggiunge al `read` di una scheda. Un corso, una pubblicazione o un’area di ricerca vanno assegnati a un tema: `tests/themes.test.mjs` fallisce finché uno di essi resta fuori.

Le copertine della home si rigenerano con `python3 tools/render-pictures.py`, insieme agli oggetti.

### Aggiungere un tema

1. Descrivilo in `content/themes.json`, con almeno un oggetto.
2. Dagli un colore in `src/hues.css`, per il fondo scuro e per quello chiaro, e in `themeColours` di `src/drawing/solid.mjs`.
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
| Quanti e materia | blu |
| Terra e Gaia | verde acqua |
| Spazio | blu |
| Forme e miti | corallo |

I due temi della fisica, Quanti e materia e Spazio, hanno lo stesso blu. `tests/palette.test.mjs` fissa gli intervalli di vivacità e di contrasto sul fondo, perché nessuna tinta appaia spenta o abbagliante accanto alle altre. Il nome del tema accompagna sempre il colore: verde e verde acqua si distinguono male in presenza di un deficit cromatico.

Nei fogli di stile il colore del tema corrente è `var(--theme)`. Le pagine che attraversano i temi usano l’avorio, nel menu, nei pulsanti e nella cascata: un colore indica sempre un tema. Nella home lo portano soltanto il titolo, l’angolo e l’oggetto di ciascun tema. `var(--vivid)` è il colore del tema su fondo scuro e serve alle figure anche nel tema chiaro. Il fondo e i testi sono variabili in testa a `src/site.css`, i colori dei temi in `src/hues.css`. I solidi e le figure piane sono bianchi, con la sola tinta del tema sulla parte da guardare: un secondo colore accanto al primo confonde. Le tinte sono scelte per stare accanto al bianco, con luminosità e intensità vicine fra loro. I solidi sono dipinti da `src/drawing/solid.mjs`, le figure piane usano le penne di `src/figures.css`: piena, scura e chiara della stessa tinta, più bianco e grigio. `tests/palette.test.mjs` controlla che coincidano e che il contrasto resti leggibile nei due temi, scuro e chiaro.

Dopo un cambio di colore rigenera le immagini degli oggetti, le copertine e le anteprime per i social con `scripts/generate-share-cards.py`.
