# Ellissoide di covarianza

## titolo
Ellissoide di covarianza

## tema
Finanza quantitativa

## formula
(x−μ)ᵀΣ⁻¹(x−μ) = 1
Σ = TTᵀ,  T = [[1.6,0.5,0.1],[0,0.85,0.24],[0,0,0.65]]

## spiegazione
Una matrice di covarianza ha una forma: l’ellissoide dei punti a distanza di Mahalanobis uno dal centro. Gli assi sono le direzioni principali, lungo le quali le variabili sono scorrelate, e la lunghezza di ciascun semiasse è la deviazione standard in quella direzione.

## limiti
Il livello disegnato corrisponde a una distanza di Mahalanobis pari a uno: non è una regione di confidenza al 95% né una frontiera efficiente di portafogli. La matrice è sintetica.

## fonti
[NIST, e-Handbook of Statistical Methods, § 6.5.4.2, «The Multivariate Normal Distribution»](https://www.itl.nist.gov/div898/handbook/pmc/section5/pmc542.htm)
[Nel sito: il modello «Densità gaussiana»](geometrie.html#gaussian-density)
[Nel sito: il corso di Advanced Calculus and Stochastic Processes](corso-advanced-calculus-2026-2027.html)

## osservazione
Confronta i tre assi: il più lungo, colorato, è la direzione di massima dispersione. Ruotando la figura si distingue la lunghezza vera dei semiassi dalla loro proiezione sullo schermo.

## lettura
La superficie raccoglie i punti per i quali la forma quadratica dello scarto dalla media, calcolata con l’inversa della covarianza, vale uno; la covarianza è il prodotto della matrice T per la sua trasposta.

## legenda
white | maglia dell’ellissoide
bright | due direzioni principali
lit | direzione di massima dispersione e sezione di riferimento
