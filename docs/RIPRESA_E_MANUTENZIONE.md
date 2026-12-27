# Riprendere il progetto e contenuti da preservare

Le regole di sviluppo sono in [LINEE_GUIDA.md](LINEE_GUIDA.md), la procedura per GitHub e Aruba in [PUBBLICAZIONE.md](PUBBLICAZIONE.md).

## Riprendere il progetto

Il ramo `main` su GitHub è l’unica base corrente. Parti sempre da lì, anche quando possiedi uno ZIP più vecchio: articoli e testi possono essere stati modificati dal sito di GitHub o da Pages CMS. Conserva una copia delle fotografie originali approvate e del CV.

Il CV approvato è `CV.pdf`, nella radice. La build ne verifica l’identità e lo copia senza ricodificarlo. Per aggiornarlo si sostituisce quel file.

## Contenuti da preservare

- Il saggio «Colpire i nervi del sistema» con sette figure, PDF originale e traduzione inglese.
- Le tre epigrafi complete, in italiano e in inglese.
- I moduli del corso Quantum, con le ancore degli argomenti e i PDF della prima edizione ai loro indirizzi.
- La formazione yogica, compreso il Teacher Training del 2026 con Alessandra Martin.
- La fotografia originale della homepage e le altre quattro foto personali approvate, protette da un’impronta.
- I 28 modelli didattici e il repertorio di 120 formule.
- Gli indirizzi `manifold.html` e `Personal_web_page`, che restano per compatibilità.

## Grafo degli attacchi informatici

Dati e cartografia sono in `content/cyber-network.json`, le spiegazioni in `content/markdown/cyber-network.md` e nella cartella inglese. Lo disegna `src/cyber-network.mjs` e lo comanda `src/cyber-network.js`. Le pagine usano questo solo componente, senza copie.
