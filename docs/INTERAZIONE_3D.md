# Visualizzatore leggero — Topological Manifolds

## Comportamento

Prima dell’interazione si caricano solo le anteprime. Con puntatore fine, dopo 300 ms sulla figura si caricano il visualizzatore e il modello selezionato. Il movimento del puntatore orienta la figura, senza rotazioni permanenti. Il clic (o il tocco su mobile) apre una finestra nativa con modello, formula, spiegazione, limiti e fonti. Sono disponibili trascinamento, pinch/zoom, frecce, ripristino e rotazione facoltativa.

L’uscita del puntatore, l’uscita dalla viewport e la scheda nascosta fermano il lavoro non necessario. Un solo contesto WebGL è condiviso da tutti i modelli della pagina; la cache conserva al massimo cinque modelli. La preferenza `prefers-reduced-motion`, la scelta locale di disattivare l’hover e `saveData` impediscono l’animazione automatica. Il trascinamento resta volontario. Non c’è un’animazione continua all’apertura della pagina.

Senza WebGL la finestra mantiene immagine e contenuti. Senza JavaScript i collegamenti portano alle schede native dell’atlante. Esc chiude la finestra e il focus torna al controllo originario. La formula non dipende da una libreria esterna.

## Peso

La pagina iniziale non scarica i modelli al caricamento: è verificato nelle prove del browser. Ogni file ha nel nome l’impronta del contenuto e il controllo SRI. `tests/geometry-explorer.test.mjs` limita il peso complessivo delle scene e delle anteprime. Il movimento è disegnato a circa 30 fotogrammi al secondo; la resa dipende dal dispositivo.

## Componenti

- `tools/generate-explorer.py`: costruzione matematica delle mesh.
- `src/drawing/`: il disegno comune a tutti i solidi del sito, senza librerie esterne.
- `public/assets/geometry-viewer.js`: lettura e controllo delle scene, orientamento, zoom.
- `tools/render-pictures.py`: immagini statiche, calcolate con lo stesso disegno.
- `src/geometry-loader.js`: caricamento differito, finestra, input e accessibilità.
- `src/geometry.mjs`: schede, catalogo, associazioni e template.
- `content/markdown/geometrie/`: tutti i testi e le formule modificabili.

## Riferimenti tecnici

MDN, WebGL best practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices

W3C, Animation from interactions: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions

W3C, prefers-reduced-motion: https://www.w3.org/WAI/WCAG22/Techniques/css/C39.html
