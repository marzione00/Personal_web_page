# Controllo di coerenza del sito 4.0.1

Il 20 dicembre 2026 sono stati confrontati i sorgenti della 4.0.0, le build per GitHub Pages e Aruba Linux, le anteprime offline in italiano e inglese e i due domini pubblici. I dati sugli URL descrivono le risposte osservate durante il controllo.

## Risultati

| Verifica | 4.0.0 | 4.0.1 |
|---|---:|---:|
| Pagine per lingua | 35 | 35 |
| File nello ZIP Aruba | 320 | 241 |
| Copie aggiuntive identiche byte per byte nello ZIP | 35 | 3 |
| Scene 3D distribuite con due nomi | 32 | 0 |
| Figure SVG già incorporate e distribuite anche separatamente | 44 | 0 |
| Anteprime WebP inutilizzate individuate | 3 | 0 |
| Occorrenze in eccesso di ID nelle sezioni di ciascuna anteprima offline | 52 | 0 |
| Foglio di stile comune compresso con gzip, in byte | 23.449 | 22.312 |

I 79 file esclusi dalla distribuzione restano disponibili come sorgenti quando servono a ricostruire il sito. Il catalogo pubblico punta alle 32 scene effettivamente richieste dalle pagine, comprese le quattro viste aggiuntive. Una scena viene identificata dal nome del modello e dall’impronta del contenuto.

Le tre copie dei PDF dei moduli 01, 02 e 03 mantengono validi i percorsi relativi incorporati nelle dispense. Il controllo accetta soltanto i percorsi e le impronte registrati nel [manifest dei materiali](../MATERIALI_MANIFEST.json). Nel PDF originale del modulo 03 manca la destinazione interna `stato-ricorrente`. Per raggiungere le altre dispense è disponibile l’indice del sito. Gli originali sono invariati.

## Navigazione e contenuti

- L’apertura da un collegamento condiviso funziona anche sulle pagine senza una scheda 3D. Alla chiusura il visualizzatore rilascia le superfici di disegno e interrompe le animazioni. Il ritorno all’Atlante tiene conto dei filtri attivi.
- Le tredici maglie comprendono il basalto e le dodici forme della galleria. Cinque modelli ora condividono la definizione geometrica iniziale e quella dei controlli animati. Le anteprime continuano a essere renderizzate dai modelli 3D.
- La ricerca include autori, DOI e ISBN. Le schede distinguono l’anno della conferenza ANNPR 2026 dall’anno bibliografico degli atti 2027. La mappa e i controlli del corso hanno etichette accessibili in entrambe le lingue.
- Nelle anteprime offline gli identificatori di capitoli, figure e temi ripetuti sono distinti per pagina. Restano validi gli indirizzi logici degli articoli. Le immagini condivise vengono incorporate una volta.
- Sono state rimosse regole CSS inutilizzate e consolidate le funzioni comuni dei test nel browser. Il pulsante per copiare i collegamenti alle figure usa lo stesso sfondo della pagina anche quando il browser applica uno stile nativo chiaro.

## Verifiche ripetibili

La suite locale ha superato 399 test. Per ciascun dominio sono state controllate 70 pagine, 7.468 riferimenti locali e 188 riferimenti a immagini. Sono stati verificati i titoli, le destinazioni dei controlli accessibili, la coerenza delle traduzioni, i file editoriali, le sette fotografie originali e il CV.

Il controllo di rilascio verifica la registrazione dei 48 file JavaScript e CSS, i nomi delle scene e le impronte dei file. Il generatore dello ZIP rifiuta file aggiunti, mancanti o modificati dopo la compilazione. Sono stati simulati tutti e tre i casi su copie temporanee. L’archivio estratto è stato confrontato con la build Aruba e verificato tramite CRC.

Il controllo del lettore ritirato include nomi dei file, pagine, testi pubblici, stili, script, regole di caricamento e anteprime. I suoni facoltativi dei comandi sono sintetizzati localmente e restano separati. La verifica riguarda i file distribuiti e lascia intatta la cronologia Git.

Per ripetere i controlli eseguire i comandi descritti nel [README](../../README.md) e in [LEGGIMI_PRIMA_DI_CARICARE.md](../../LEGGIMI_PRIMA_DI_CARICARE.md). La procedura GitHub Actions esegue anche la suite Chromium di `tests/browser-revision.py`, con navigazione ripetuta a 320 pixel e verifica di finestre, stili e superfici di disegno.

## Limiti e pubblicazione

Dei 159 indirizzi HTTPS esterni al dominio Aruba presenti negli attributi `href`, 117 hanno risposto con successo. Altri 30 hanno limitato l’accesso, nove non hanno dato una risposta verificabile e tre hanno restituito i codici 502, 503 e 999. Non sono state osservate risposte 404 o 410. I 42 indirizzi non confermati restano da verificare. Il controllo riguarda la raggiungibilità, senza valutare il contenuto delle pagine esterne.

Prima del rilascio, GitHub Pages serviva la 4.0.0 e il dominio Aruba la 3.32.0, con il vecchio collegamento al lettore in entrambe le lingue. La pubblicazione su GitHub non modifica Aruba. Dopo il backup, usare una cartella pulita e trasferire alla radice il contenuto dello ZIP, inclusi i file nascosti. Conservare eventuali contenuti estranei al sito e integrare le regole personalizzate di `.htaccess`. Verificare la versione in `build-info.json` e la rimozione dei vecchi percorsi in entrambe le lingue.
