# Blog: come aggiungere un articolo

Un articolo è fatto soltanto di file di contenuto. Formati, temi, anni, indice del Blog, ricerca, feed RSS e sitemap si aggiornano da soli alla build successiva: non serve toccare JavaScript, CSS o modelli di pagina.

## In breve

```sh
npm run new:post -- "Titolo dell'articolo" --en "English title" --theme "Modelli e conoscenza"
npm run preview:editorial && npm run serve   # anteprima locale, bozze comprese
npm run check:posts                          # quadro degli articoli, errori e avvisi
```

Il primo comando crea la bozza italiana e, con `--en`, quella inglese. L'articolo resta fuori dal sito finché l'intestazione contiene `draft: true`. Per pubblicarlo scrivi `draft: false`.

## Dove stanno i file

| Che cosa | Percorso |
|----------|----------|
| Testo italiano | `content/markdown/posts/<nome>.md` |
| Traduzione inglese | `content/markdown/en/posts/<nome>.md` |
| Figure | `public/media/images/posts/<nome>/` |
| PDF facoltativo | `public/media/docs/<nome>.pdf` |
| Saggio impaginato in anticipo | `src/scientific-articles/<nome>.html` e `<nome>.en.html` |

Il nome usa lettere minuscole, numeri e trattini, e diventa l'indirizzo `articolo-<nome>.html`. Dopo la pubblicazione non va più cambiato.

## Intestazione

```
---
title: Titolo dell'articolo
subtitle: Sottotitolo facoltativo
date: 2026-12-24
category: Saggi
theme: Modelli e conoscenza
tags: Fisica, Modelli
excerpt: Due o tre frasi che presentano l'articolo a chi non lo ha letto.
draft: true
---
```

- `title`, `date`, `category`, `excerpt` e `draft` sono obbligatori.
- `category` è il formato (oggi «Saggi») e `theme` il tema. Un valore nuovo crea da solo la voce corrispondente nei filtri del Blog. Perché l’articolo compaia anche in uno dei sei temi della home, aggiungi il valore alle `rubrics` di `content/themes.json`. Per i temi già in uso consulta l'ultima riga di `npm run check:posts`.
- `date` ordina gli articoli e li raggruppa per anno. Un articolo con data futura compare alla prima build eseguita da quel giorno in poi.
- `pdf: media/docs/<nome>.pdf` aggiunge i collegamenti al PDF; `geometry: <id>` affianca al titolo un modello di `docs/GEOMETRIE.md`.
- Nel file inglese bastano `title`, `subtitle`, `category`, `theme`, `tags` ed `excerpt`: data e stato di bozza vengono dall'originale italiano. Senza traduzione, la pagina inglese lo dichiara e rimanda al testo italiano.
- La traduzione ha gli stessi titoli e le stesse note dell'originale, nello stesso ordine, perché le due pagine condividono gli ancoraggi. Figure, tabelle ed elenchi possono differire. `npm run check:posts` segnala le differenze.

## Che cosa si può scrivere nel testo

| Elemento | Sintassi |
|----------|----------|
| Sezione | `# Titolo` |
| Sottosezione | `### Titolo` |
| Enfasi | `**grassetto**`, `*corsivo*`, `` `codice` `` |
| Collegamento | `[testo](https://esempio.org/)` (solo HTTPS) |
| Elenco puntato | righe che iniziano con `- ` |
| Elenco numerato | righe `1. `, `2. `, … a partire da 1 |
| Citazione | righe che iniziano con `> ` |
| Codice | blocco fra due righe di tre accenti gravi |
| Figura con didascalia | `![Testo alternativo](media/images/posts/<nome>/figura.png "Didascalia")` su una riga a sé |
| Tabella | riga di intestazione, riga `\|---\|---:\|`, poi le righe; `---:` allinea a destra |
| Nota | `[^chiave]` nel testo e, su una riga a sé, `[^chiave]: Testo della nota.` |

Le sezioni compongono l'indice a lato dell'articolo. Le dimensioni delle figure sono lette dal file, così la pagina non si sposta durante il caricamento. Le note sono numerate nell'ordine in cui compaiono e raccolte in fondo.

L'HTML scritto nel Markdown non viene interpretato e appare come testo. Una figura mancante, una nota senza testo o una tabella con righe di lunghezza diversa fermano la build con un messaggio che nomina l'articolo.

## Immagini

1. Salva il file in `public/media/images/posts/<nome>/`. Sono ammessi PNG, JPEG e WebP. Il nome del file usa lettere senza accenti, numeri, trattini e trattini bassi, senza spazi.
2. Nel testo, su una riga a sé, scrivi `![Descrizione per chi non vede l'immagine](media/images/posts/<nome>/figura.png "Didascalia")`.
3. Nel file inglese ripeti la riga con descrizione e didascalia tradotte. Se la figura contiene scritte puoi indicare un secondo file, per esempio `figura-en.png`.

La pagina mostra la figura alla larghezza della colonna, 660 px: un file largo 1600 px basta anche per gli schermi ad alta densità. Il file è pubblicato così com'è, quindi conviene ridurlo prima. `npm run check:posts` avvisa quando un'immagine supera 600 kB o 2400 px di larghezza, e quando conserva la posizione GPS nei metadati, come accade con le fotografie dei telefoni.

Senza didascalia, `![Descrizione](percorso)` lascia l'immagine dentro il paragrafo e la pagina non ne conosce le dimensioni in anticipo: per le figure conviene la forma con didascalia.

## Testi con formule

Le formule fra `$` non vengono composte dal Markdown. Per un saggio con formule o tavole prepara l'HTML in anticipo, per esempio da LaTeX:

```sh
pandoc -f latex -t html --mathml --wrap=none saggio.tex -o src/scientific-articles/<nome>.html
```

Se accanto al Markdown esiste `src/scientific-articles/<nome>.html`, la pagina usa quel file come testo e il Markdown fornisce soltanto l'intestazione. Il file non può contenere `script`, `style`, `iframe`, attributi `style` o gestori di eventi. Versioni diverse di Pandoc producono HTML leggermente diverso: conviene rigenerare un saggio solo quando cambia il sorgente.

## Prima di pubblicare

1. `npm run check:posts` non riporta errori.
2. L'anteprima mostra titolo, estratto, figure e note come previsto, in italiano e in inglese.
3. L'intestazione contiene `draft: false`.
4. `npm test` e la build passano; il segnaposto `DA SCRIVERE` in un articolo pubblicato fa fallire i test.

GitHub mostra anche le bozze, se il repository è pubblico: `draft: true` le esclude dal sito, non le rende private.
