# Topological Manifolds · GitHub 3.33.0

Estrai l’archivio alla radice del repository, includendo `.github/`. La cartella `public/` contiene i documenti, le fotografie originali, l’audio e i modelli. Il generatore crea le pagine italiane e inglesi in `dist/`.

Per aggiornare una copia della 3.32.0 consulta la voce `removedSourceFiles` di `RELEASE_MANIFEST.json`. Se carichi i sorgenti dall’interfaccia web di GitHub, elimina anche i file elencati in quella voce. Confronta le tue eventuali modifiche locali prima di sostituirle.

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

Per ogni versione prepara anche lo ZIP Aruba con `npm run package:aruba` su Linux o macOS. Il comando usa Python 3.9 o successivo e imposta il dominio di produzione. Distribuisci il file `reports/Topological_Manifolds_v3.33.0_ARUBA_LINUX_DEPLOY.zip` insieme alla versione aggiornata. Conserva i sorgenti su GitHub e trasferisci ad Aruba il contenuto dello ZIP seguendo le istruzioni incluse.

## Percorsi da provare

- Nella **home** apri profilo e CV, pubblicazioni e contatti. I collegamenti restano disponibili anche con JavaScript disattivato.
- Nella **ricerca** prova «corsi», «email», «curriculum» e «Marzio De Corato» sia nella finestra rapida sia nella pagina completa.
- **Didattica → Laboratori.** Scegli una galassia per esplorare lo stato di un qubit, i dati di un terreno oppure il percorso di una lettura attraverso la cache.
- **Blog → La libertà dei rami.** Le due spezzate fra A e B misurano il medesimo tratto di costa schematica.
- **Musica.** Avvia *Descending Fields*, sposta il cursore e metti in pausa. Il reticolo segue la posizione del lettore.
- **Profilo e CV.** La schwarzite P688 accompagna la formazione in fisica. Nella galleria degli asana un disegno individua i due appoggi di Viśvāmitrāsana.
