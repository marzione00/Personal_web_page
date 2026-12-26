# Densità gaussiana

## titolo
Densità gaussiana

## tema
Metodi quantitativi

## formula
f(x) = exp[−½(x−μ)ᵀΣ⁻¹(x−μ)] / (2π√detΣ)
μ = (0,0),  Σ = [[1,0.55],[0.55,1]]

## spiegazione
Una gaussiana a due variabili è descritta per intero dalle medie e dalla matrice di covarianza. Le curve di uguale densità sono ellissi: l’allungamento dice quanto le due variabili sono correlate, l’orientazione in quale verso variano insieme.

## limiti
È una distribuzione teorica con parametri fissati, e non una stima ricavata da osservazioni. L’altezza è riscalata per il disegno.

## dati
Medie nulle, varianze unitarie, correlazione 0,55
Quota disegnata 9f − 0,7
Quattro ellissi di livello

## fonti
[NIST, e-Handbook of Statistical Methods, § 6.5.4.2, «The Multivariate Normal Distribution»](https://www.itl.nist.gov/div898/handbook/pmc/section5/pmc542.htm)
[Nel sito: l’oggetto «Pseudosfera di Fisher»](geometrie.html#oggetto-pseudosfera)

## osservazione
Guarda la campana dall’alto: le ellissi sono inclinate lungo la diagonale, segno di una correlazione positiva. Di lato si vede come la densità scende allontanandosi dal centro.

## lettura
La densità gaussiana usa nell’esponente meno metà della forma quadratica dello scarto dalla media con l’inversa della covarianza; la normalizzazione è due pi greco per la radice del determinante di sigma.

## legenda
white | maglia della densità
bright | tre ellissi a densità costante
lit | quarta ellisse, scelta come riferimento
