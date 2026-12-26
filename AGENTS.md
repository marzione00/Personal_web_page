# Topological Manifolds

Prima di ogni modifica leggi [docs/LINEE_GUIDA.md](docs/LINEE_GUIDA.md) e seguila: indica dove va ogni cosa, le regole di codice, aspetto, 3D e test, e i passi per pubblicare. Se un intervento cambia una di queste regole, aggiorna la guida nello stesso commit.

Per ogni rilascio del sito prepara anche lo ZIP completo per Aruba Hosting Linux con `npm run package:aruba`. Verifica il pacchetto estratto, i percorsi IT ed EN, la ricerca e i collegamenti ai PDF. Mantieni i materiali di lavoro privati fuori dai sorgenti pubblici e dagli archivi di distribuzione.

Le nuove illustrazioni del sito devono usare oggetti 3D renderizzati con il disegno comune di `src/drawing/`. Fanno eccezione i diagrammi, con le penne di `src/figures.css`, le figure umane e i quattro simboli della home, sagome 2D dal modello del corpo di Vinyāsa Vidyā (`tools/body-figures.py`). Non introdurre immagini generate con IA o un lettore musicale.

Il codice in `src`, `scripts` e `tests` segue lo stile di Prettier: esegui `npm run format` prima di ogni commit. I sorgenti restano leggibili, perché la build toglie commenti e spazi (`scripts/compact.mjs`). Nei test non fissare il numero di corsi, moduli, pubblicazioni, articoli, oggetti o temi: ricavalo dai contenuti.
