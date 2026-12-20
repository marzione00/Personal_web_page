# Il ritratto di Marzio De Corato

La **home** e la pagina **Profilo e CV** usano lo stesso ritratto fornito dall’autore. L’originale è incluso nel repository in `public/media/images/homepage-portrait.jpg`. Il nome storico del file è lo stesso nelle due versioni linguistiche. Entrambe le pagine conservano l’inquadratura e le proporzioni originali.

Per correggere una didascalia o un testo alternativo, modifica il campo `homepagePhoto` in `content/profile.json` e le voci corrispondenti in `content/markdown/en/profilo-dati.md`. Le immagini più leggere per la visualizzazione su schermi diversi sono in `public/media/images/derived/`.

Per verificare le fotografie prima della pubblicazione, esegui `npm run verify:photos` dalla radice del progetto. Il controllo confronta dimensione in byte e impronta SHA-256 di ciascun originale con `content/photo-manifest.json`. Quando esistono, controlla anche le copie in `dist/` e `preview/`.
