# Quantum e post-quantum computing — A.A. 2026/2027

Università degli Studi di Milano · Dipartimento di Informatica «Giovanni Degli Antoni».

Le slide, gli argomenti e gli esercizi del corso stanno in un sito proprio, [Ars Computandi Quantica · Lectiones](https://github.com/marzione00/Ars_Computandi_Quantica_Lectiones). La pagina del corso ne presenta i moduli e apre i PDF, nelle due edizioni con le stesse pagine, e il sito delle lezioni nella finestra. Nel portale non c’è una copia delle dispense in corso: ogni revisione è subito quella che si legge.

| Che cosa | Dove |
| --- | --- |
| Indirizzo del sito delle lezioni | voce `lectiones` di `content/teaching-apps.json` |
| Titolo, riassunto e temi di un modulo | `content/lectures/`, `content/markdown/lectures/` e `content/markdown/en/lectures/` |
| Argomenti con la pagina, traccia e preparazione | `content/study-guide.json` |
| Indirizzi, pagine e peso dei PDF | `content/study-guide.json`, scritti da `npm run import:lectiones` |

## Quando le lezioni cambiano

1. Aggiorna la copia locale della repository delle lezioni.
2. Per un modulo nuovo scrivi la scheda nelle due lingue e aggiungi in `content/study-guide.json` la voce con `id`, `chapters`, `goal` e `preparation`, sul modello delle altre. In `src/study-workbench.mjs` si può indicare un ripasso.
3. Esegui `npm run import:lectiones -- <cartella>`. Il comando legge il catalogo, aggiorna indirizzi, pagine e peso, annota il commit e si ferma se manca un modulo o se un argomento cade oltre l’ultima pagina.

Le ancore degli argomenti contengono la pagina, per esempio `#argomento-quantum-2026-2027-modulo-01-96`, e sono già pubblicate: un argomento che cambia pagina ne aggiunge una e non toglie la precedente. `tests/revision-v38.test.mjs` lo controlla.

## Prima edizione

I sette PDF pubblicati nel novembre 2026 restano in `public/media/docs/quantum-2026-2027/`, ai loro indirizzi, per chi li ha già collegati. Le pagine del sito non vi rimandano. Le copie in `Modulo_01`, `Modulo_02` e `Modulo_03` servono ai rinvii interni di quei documenti. `docs/MATERIALI_MANIFEST.json` ne conserva le impronte.

## Attribuzione

Le copertine riportano Marzio De Corato e Danilo Bruschi e la licenza CC BY-NC-SA 4.0. Danilo Bruschi è il responsabile dell’insegnamento; le 42 ore e i 6 CFU si riferiscono all’intero corso, il cui programma ufficiale è quello della scheda istituzionale.

# Advanced Calculus and Stochastic Processes — A.A. 2026/2027

Università Cattolica del Sacro Cuore. Slide, note, verifiche e programmi stanno nel sito del corso, [Ars Modellandi Mathematica · Lectiones](https://github.com/marzione00/Ars_Modellandi_Mathematica_Lectiones), in inglese. La pagina del corso presenta i moduli e ne apre i materiali; nel portale non c’è una copia.

Ogni modulo è un file `content/lectures/advanced-calculus-NN.json`, con i testi in `content/markdown/lectures/` e `content/markdown/en/lectures/`. Il campo `site` contiene `app`, cioè la voce di `content/teaching-apps.json` che dà l’indirizzo del sito, e i percorsi di `slides`, `notes` e `lab` in quel sito. Quando esce un modulo nuovo si aggiungono i tre file sul modello dei precedenti, con il numero successivo in `order`. Non si riportano numeri di pagine o di argomenti, che cambiano a ogni revisione delle lezioni.

Un indirizzo di GitHub Pages non viene reindirizzato quando si cambia nome a una repository: in quel caso si aggiornano `url` e `repository` in `content/teaching-apps.json`.
