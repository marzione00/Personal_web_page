# Grafo probabilistico

## titolo
Grafo probabilistico

## tema
Sicurezza e XAI

## formula
P(s) = Z⁻¹ exp( ∑ᵢ hᵢsᵢ + ∑₍ᵢ,ⱼ₎∈E Jᵢⱼsᵢsⱼ )
sᵢ ∈ {−1, +1}

## spiegazione
In un campo aleatorio di Markov ogni variabile dipende direttamente soltanto dalle vicine nel grafo; tutte le altre la influenzano attraverso di esse. Per questo la struttura del grafo si legge come una spiegazione: dice quali relazioni il modello usa per classificare.

## limiti
La formula è un modello di Ising su un grafo; qui i coefficienti h e J non hanno valori. Gruppi, distanze e colori sono scelti per illustrare la connettività e non derivano da dati.

## dati
Tre comunità di 42 nodi
Sei archi fra comunità

## fonti
[Besag (1974), «Spatial interaction and the statistical analysis of lattice systems», J. R. Stat. Soc. B 36, 192–236](https://doi.org/10.1111/j.2517-6161.1974.tb00999.x)
[Nel sito: la pubblicazione «Riconoscere il ransomware dai segnali del processore»](ricerca.html#pub-03)
[Nel sito: la pubblicazione «Gli asteroidi come banco di prova per un’IA interpretabile»](ricerca.html#pub-10)

## osservazione
Le 126 variabili formano tre gruppi fitti. Trova i sei archi colorati che li uniscono: tolti quelli, i gruppi diventerebbero indipendenti.

## lettura
La probabilità della configurazione s è l’esponenziale della somma dei termini locali h per s e delle interazioni J per le coppie di stati, diviso per la costante di normalizzazione Z; ciascuno stato vale meno uno o più uno.

## legenda
white | connessioni interne alle comunità
lit | collegamenti fra comunità e loro estremi
bright | nodi che rappresentano le variabili
