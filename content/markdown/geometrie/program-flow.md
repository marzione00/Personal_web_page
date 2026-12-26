# Percorsi di esecuzione

## titolo
Percorsi di esecuzione

## tema
Cybersecurity

## formula
G = (V, E)
Aᵢⱼ = 1 se esiste un arco i → j, altrimenti 0

## spiegazione
Un programma si può descrivere come un grafo: i nodi sono blocchi di istruzioni eseguite in fila, gli archi i salti possibili dall’uno all’altro. Ogni esecuzione è un cammino dall’ingresso all’uscita, e la sequenza dei blocchi attraversati è una traccia del comportamento del software.

## limiti
Il grafo è costruito a scopo illustrativo e non deriva da un malware. La matrice A registra soltanto quali passaggi esistono, senza probabilità. Mancano i cicli, frequenti nei programmi reali.

## dati
Dieci blocchi e undici archi orientati

## fonti
[Allen (1970), «Control flow analysis», SIGPLAN Notices 5 (7), 1–19](https://doi.org/10.1145/800028.808479)
[Saggio: Colpire i nervi del sistema](articolo-colpire-i-nervi-del-sistema.html)
[Nel sito: la pubblicazione «Stabilità delle spiegazioni nella classificazione delle tracce di software»](ricerca.html#pub-09)

## osservazione
Parti dal blocco d’ingresso e segui le frecce colorate fino all’uscita. Alla diramazione il programma può prendere tre strade, che più avanti tornano a riunirsi.

## lettura
Il grafo G comprende vertici V e archi E; la matrice di adiacenza ha elemento uno quando un arco collega il vertice i al vertice j, e zero negli altri casi.

## legenda
white | blocchi e percorsi alternativi
lit | percorso scelto, ingresso e uscita
