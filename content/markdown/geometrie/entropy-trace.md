# Regolarità di una traccia

## titolo
Regolarità di una traccia

## tema
Cybersecurity e serie temporali

## formula
s(t) = sin(t) + 0.34 sin(3.3t) + 0.07 sin(19t)
v(t) = (s(t), s(t+τ), s(t+2τ)),  τ = 6·7π/179
SampEn(m,r) = −ln[A(m,r) / B(m,r)]

## spiegazione
Tre valori di un segnale, presi a ritardo fisso, diventano le coordinate di un punto: così l’andamento nel tempo prende una forma nello spazio. Un segnale regolare ripassa vicino agli stessi punti, e l’entropia campionaria misura quanto spesso tratti simili restano simili.

## limiti
La serie è una somma sintetica di sinusoidi e nessun valore di entropia campionaria viene calcolato. Lo spessore del tubo e il colore servono soltanto a seguire il percorso.

## dati
180 campioni fra 0 e 7π
Ritardo di sei campioni
Curva disegnata con 601 punti
Coordinate moltiplicate per 1,22

## fonti
[Richman e Moorman, 2000](https://pubmed.ncbi.nlm.nih.gov/10843903/)
[Nel sito: la pubblicazione «Riconoscere il ransomware dai segnali del processore»](ricerca.html#pub-03)

## osservazione
Segui la curva da un estremo colorato all’altro e cerca i tratti che tornano vicini a zone già percorse. Ruota per distinguere i veri ritorni dagli incroci dovuti alla prospettiva.

## lettura
La serie s è una somma di tre sinusoidi; il vettore v raccoglie tre valori separati dal ritardo tau, pari a sei intervalli della griglia originale. L’entropia campionaria è l’opposto del logaritmo naturale del rapporto fra A e B, definiti per dimensione m e tolleranza r.

## legenda
white | curva nello spazio dei ritardi
lit | inizio e fine del tratto rappresentato
bright | campioni di riferimento lungo il percorso
