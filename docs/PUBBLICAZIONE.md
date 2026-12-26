# Pubblicare Topological Manifolds

I passi per preparare una versione sono in [LINEE_GUIDA.md](LINEE_GUIDA.md), sezione «Pubblicare una versione». Qui si trovano le impostazioni e i controlli dei due siti.

## GitHub Pages

- `Settings → Pages → Build and deployment → Source`: **GitHub Actions**.
- `Settings → Secrets and variables → Actions → Variables`: `SITE_URL=https://marzione00.github.io/Personal_web_page/` e `ENABLE_DEPLOY=true`.

Ogni commit su `main` avvia il workflow **Validate and publish static site**, che costruisce il sito, lo controlla e lo pubblica. Il sito è aggiornato quando il lavoro `deploy` è concluso. La cartella `dist/` non si carica a mano. Senza `CV.pdf` nella radice il workflow si ferma.

## Aruba

Il caricamento è manuale. Lo ZIP si ottiene con `npm run package:aruba` oppure dagli artefatti del workflow su `main`. Salva prima una copia del sito presente, poi segui `LEGGIMI_ARUBA.txt`, contenuto nello ZIP.

## Dopo la pubblicazione

Apri il sito in italiano e in inglese e controlla:

- home, una pagina di tema, `manifold.html` e un articolo;
- CV e PDF del corso Quantum;
- ricerca e filtri;
- un oggetto 3D, sul telefono e sul computer;
- tema chiaro e tema scuro.

## Limiti

Il file `_headers` viene ignorato da GitHub Pages: le protezioni sono nelle pagine. Su Aruba `.htaccess` aggiunge quelle che una pagina non può stabilire da sola: nessun altro sito può mostrare il portale dentro una propria pagina, e il browser non interpreta un file come diverso da ciò che è. Se il server non dispone di `mod_headers` le ignora senza errori. Le bozze sono escluse dal sito ma restano leggibili nel repository pubblico. Non inserirvi chiavi, token o informazioni private.
