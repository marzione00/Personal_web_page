# Topological Manifolds · GitHub 4.13.1

Estrai l’archivio alla radice del repository, includendo `.github/`. La cartella `public/` contiene i documenti, le fotografie originali e i modelli. Il generatore crea le pagine italiane e inglesi in `dist/`.

Per aggiornare una copia della versione precedente consulta la voce `removedSourceFiles` di `RELEASE_MANIFEST.json`. Se carichi i sorgenti dall’interfaccia web di GitHub, elimina anche i file elencati in quella voce. Confronta le tue eventuali modifiche locali prima di sostituirle.

## Build e verifica

Con Node.js 22 o successivo:

```sh
npm test
SITE_URL=https://marzione00.github.io/Personal_web_page/ npm run build:release
npm run verify:photos
npm run check
npm run check:editorial
npm run check:release
```

Le impostazioni per GitHub Pages e il comando per i test Chromium sono nel [README](README.md). Per modificare i contenuti consulta la [guida editoriale](COME_MODIFICARE_I_TESTI.md).

## Aruba Hosting Linux

Per ogni versione prepara anche lo ZIP Aruba con `npm run package:aruba` su Linux o macOS. Il comando usa Python 3.9 o successivo e imposta il dominio di produzione. Distribuisci il file `reports/Topological_Manifolds_v4.13.1_ARUBA_LINUX_DEPLOY.zip` insieme alla versione aggiornata. Conserva i sorgenti su GitHub e trasferisci ad Aruba il contenuto dello ZIP seguendo le istruzioni incluse.

## Percorsi da provare

- Nella **home** passa il puntatore sui sei temi: la cascata cambia formule. Apri un tema e ruota l’oggetto sul banco, passa al successivo, scorri «Percorso», «Oggetti» e «Tutti i contenuti». Con JavaScript disattivato oggetti ed elenchi compaiono tutti, uno dopo l’altro.
- In fondo a un **saggio**, a un **corso** o a un’**area di ricerca** il riquadro «Tema» riporta al banco.
- Nella **ricerca** prova «corsi», «email», «curriculum» e «Marzio De Corato» sia nella finestra rapida sia nella pagina completa.
- **Barra in alto.** Sotto ogni tema si trovano i suoi laboratori: aprine uno, passa a una sua pagina interna, torna indietro con la freccia ed esci con «Torna al sito». Prova poi l’etichetta colorata del tema. Sul telefono lo stesso elenco si apre dal pulsante del menu.
- **Didattica → Artes.** Lo scaffale in testa porta al pannello di ciascuno. I laboratori sono raggruppati per tema. Apri l’oggetto 3D di un pannello e ruotalo, prova un esperimento e, in Ars Computandi Quantica, GeoStat Lab e SistemiLab, apri «Prova qui».
- Nel **Blog** scegli un tema dal menu: l’elenco e il conteggio si aggiornano, e gli anni senza articoli scompaiono. Per aggiungere un articolo segui [docs/BLOG.md](docs/BLOG.md).
- **Pagina 404.** Apri un indirizzo inesistente, anche dentro `en/`: la pagina conserva stile, menu e ricerca.
- **Blog → La libertà dei rami.** Le due spezzate fra A e B misurano il medesimo tratto di costa schematica.
- **Profilo e CV.** La schwarzite P688 accompagna la formazione in fisica. Le foto della pratica si aprono con la sola didascalia. Cerca «Vinyasa», apri le tre pose e prova a ruotarle.
