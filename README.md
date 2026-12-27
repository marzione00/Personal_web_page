# Topological Manifolds

Sito personale di **Marzio De Corato**, dedicato alla ricerca, alla didattica e alla scrittura. Il progetto raccoglie pubblicazioni, materiali universitari e approfondimenti scientifici, attraverso i quali seguire un percorso che dalla fisica computazionale e dalle nanostrutture di carbonio si estende alla sicurezza informatica, all’intelligenza artificiale spiegabile e ai metodi quantitativi.

**[Visita il sito](https://marzione00.github.io/Personal_web_page/)** · [English version](https://marzione00.github.io/Personal_web_page/en/) · [ORCID](https://orcid.org/0000-0003-1966-6657)

## Contenuti

- **Sei temi** — la home apre Spazio, Sistemi e sicurezza, Informazione e apprendimento, Quanti e materia, Terra e Gaia, Corpo e forme. Ogni tema ha un [banco](docs/TEMI.md) con oggetti 3D, un percorso di lettura e i contenuti collegati.
- **Ricerca** — [mappa delle pubblicazioni](https://marzione00.github.io/Personal_web_page/ricerca.html#mappa-ricerca), cronologia, schede dei lavori ed esportazione in BibTeX e RIS.
- **[Didattica](https://marzione00.github.io/Personal_web_page/didattica.html)** — corsi e materiali in italiano e inglese, le lezioni di [Quantum e post-quantum computing](https://marzione00.github.io/Personal_web_page/corso-quantum-post-quantum-computing-2026-2027.html) e di [Advanced Calculus and Stochastic Processes](https://marzione00.github.io/Personal_web_page/corso-advanced-calculus-2026-2027.html), [Geologia e R](https://marzione00.github.io/Personal_web_page/corso-matematica-i-informatica-2026-27.html#geologia-r), [GAIA e Uni.ON](https://marzione00.github.io/Personal_web_page/didattica.html#gaia) e i [moduli di Artes](https://marzione00.github.io/Personal_web_page/laboratori.html).
- **Atlante delle forme** — [Geometrie a maglia](https://marzione00.github.io/Personal_web_page/geometrie.html#maglie) da ruotare e confrontare, [oggetti per tema](https://marzione00.github.io/Personal_web_page/geometrie.html#oggetti), dal potenziale di Roche al demone di Maxwell, modelli didattici con formule e riferimenti e un grafo interattivo degli attacchi informatici.
- **Scrittura e percorso personale** — saggi, profilo accademico, curriculum, letture e viaggi.

Il sito è disponibile in italiano e inglese.

## Progetto e tecnologie

La home presenta i sei temi e, più in basso, una falesia di 43 colonne di basalto bianche, raccolte secondo i temi. Seleziona **Esplora in 3D** per ruotarla, cambiare la resa o affiancarle una delle dodici forme della galleria. Nel confronto puoi sincronizzare le viste, sovrapporre le superfici e condividere la prospettiva con un link. Le schede dell’Atlante includono equazioni e letture collegate. Nei Laboratori la sfera di Bloch, la superficie interpolata di GeoStat e lo schema CPU–cache–RAM accompagnano i rispettivi esperimenti. Le nanostrutture di carbonio si trovano nell’Atlante e nella sezione di fisica. I controlli di aspetto ed effetti sonori permettono di regolare l’esperienza anche con movimento ridotto.

Il sito è statico: un generatore **Node.js** combina contenuti Markdown e metadati JSON con componenti **HTML, CSS e JavaScript**. I modelli didattici utilizzano **WebGL** con un’alternativa Canvas 2D. Le [geometrie a maglia](docs/GEOMETRIE.md) usano un motore 3D in JavaScript condiviso fra la build e il browser. Le anteprime PNG sono renderizzate dai vertici e dalle facce degli stessi oggetti interattivi, senza immagini IA né servizi esterni. La pubblicazione avviene su **GitHub Pages** tramite GitHub Actions.

## Avvio locale

Sono richiesti **Node.js 22 o successivo** e **npm**. La build del sito utilizza i moduli integrati di Node.js e può essere eseguita senza installare pacchetti npm aggiuntivi.

```bash
git clone https://github.com/marzione00/Personal_web_page.git
cd Personal_web_page
npm run build
npm run serve
```

L’anteprima è disponibile all’indirizzo **http://127.0.0.1:4173**. Il comando di build genera le pagine italiane e inglesi nella cartella `dist/`.

## Struttura della repository

| Percorso | Contenuto |
| --- | --- |
| [content/](content/) | Testi Markdown e metadati JSON del sito. |
| [src/](src/) | Componenti, generatore delle pagine, stili e interazioni. |
| [public/](public/) | Fotografie, documenti e scene geometriche. |
| [scripts/](scripts/) | Comandi di build, verifica e anteprima locale. |
| [tests/](tests/) | Test automatici del generatore e delle interazioni. |
| [tools/](tools/) | Strumenti per la generazione degli asset. |
| [source-materials/](source-materials/) | Materiali di origine e dati dei modelli. |
| [docs/](docs/) | Documentazione tecnica e rapporti di verifica. |

Le regole per far crescere il sito in modo ordinato sono nelle [linee guida per lo sviluppo](docs/LINEE_GUIDA.md).

## Aggiornare i contenuti

I testi italiani si modificano in [content/markdown/](content/markdown/); le traduzioni sono in [content/markdown/en/](content/markdown/en/). I file JSON in `content/` conservano identificativi, date, riferimenti bibliografici e collegamenti alle risorse. Il curriculum viene aggiornato sostituendo [CV.pdf](CV.pdf) nella radice della repository.

Le istruzioni per modificare una pagina, aggiungere un articolo o aggiornare i materiali sono raccolte in [Come modificare i testi](COME_MODIFICARE_I_TESTI.md).

Per il Blog, `npm run new:post -- "Titolo"` crea la bozza di un articolo e `npm run check:posts` ne controlla lo stato. La procedura completa è in [docs/BLOG.md](docs/BLOG.md).

## Verifiche

Dopo la build, i controlli principali si eseguono con:

```bash
npm test
npm run check
npm run check:release
npm run check:editorial
npm run security:audit
npm run check:format
```

Il workflow include inoltre la verifica delle fotografie originali e test del browser con Playwright. Per eseguire questi ultimi in locale occorrono le dipendenze Python e Chromium indicate nel [workflow di validazione](.github/workflows/validate-deploy.yml); il comando è `npm run test:browser`.

## Pubblicazione

In **Settings → Pages**, selezionare **GitHub Actions** come origine. In **Settings → Secrets and variables → Actions → Variables**, configurare:

| Variabile | Valore |
| --- | --- |
| `SITE_URL` | `https://marzione00.github.io/Personal_web_page/` |
| `ENABLE_DEPLOY` | `true` |

Il workflow valida il progetto e pubblica il contenuto di `dist/` per gli aggiornamenti del branch `main`, dopo il superamento dei controlli. Per generare localmente la stessa build destinata alla pubblicazione:

```bash
SITE_URL=https://marzione00.github.io/Personal_web_page/ npm run build:release
```

## Pacchetto per Aruba Hosting Linux

Ogni aggiornamento di `main` che supera le verifiche produce anche lo ZIP per [www.mdctopologicalmanifolds.it](https://www.mdctopologicalmanifolds.it/). Apri la scheda **Actions**, seleziona l’esecuzione di **Validate and publish static site** e scarica il file che termina in `_ARUBA_LINUX_DEPLOY.zip` dagli artefatti. La pubblicazione su GitHub Pages continua a usare il proprio indirizzo.

Per generare lo stesso pacchetto in locale su Linux o macOS servono Node.js 22 o successivo, npm e Python 3.9 o successivo.

```bash
npm run package:aruba
```

Il comando rigenera `dist/` per il dominio Aruba e controlla i collegamenti, i file editoriali, gli URL canonici, la sitemap, i feed e l’integrità dello ZIP. L’archivio in `reports/` contiene il sito statico con `index.html` alla radice. Segui `LEGGIMI_ARUBA.txt` per il trasferimento. Verifica eventuali regole personalizzate in `.htaccess` e conserva una copia del sito precedente. Il caricamento su Aruba resta manuale.

Per sostituire una versione precedente su Aruba salva prima un backup. Usa una cartella pubblica pulita, conservando le configurazioni e gli eventuali contenuti estranei al sito. Le istruzioni complete sono in `LEGGIMI_ARUBA.txt` nello ZIP.

## Documentazione

- [Linee guida per lo sviluppo](docs/LINEE_GUIDA.md)
- [Blog: come aggiungere un articolo](docs/BLOG.md)
- [Temi, banco, caratteri e colori](docs/TEMI.md)
- [Catalogo delle geometrie](docs/GEOMETRIE.md)
- [Costruzione dei modelli di carbonio](source-materials/carbon/README.md)
- [Dati e costruzione della schwarzite](source-materials/schwarzite/README.md)
- [Integrazione dei laboratori didattici](docs/INTEGRAZIONE_LABORATORI.md)
- [Sicurezza e perimetro dei controlli](SECURITY.md)
- [Cronologia delle modifiche](CHANGELOG.md)

## Licenza e attribuzioni

Testi editoriali e fotografie originali sono distribuiti secondo i termini indicati in [LICENSE.md](LICENSE.md). Pubblicazioni, materiali didattici e contributi di terzi mantengono le rispettive attribuzioni e condizioni d’uso; il codice è escluso dalla licenza dei contenuti.

## Saggi illustrati

Il blog comprende **L’equilibrio sul tappetino** (in inglese **Balance on the Mat**), un percorso sulla stabilità di Lyapunov con 44 diagrammi SVG integrati nel tema del sito, formule accessibili, glossario e PDF. Le istruzioni di manutenzione sono in [docs/storico/EQUILIBRIO_v3.22.0.md](docs/storico/EQUILIBRIO_v3.22.0.md). Per rigenerare l’edizione inglese, usa `python scripts/import-equilibrium.py --language en` dopo aver aggiornato `equilibrio-en.tex` o `etichette-en.tsv` in `docs/sources/equilibrio/`. La build usa i file già generati.
