# Traiettorie stocastiche

## titolo
Traiettorie stocastiche

## tema
Finanza quantitativa

## formula
dSₜ = μSₜ dt + σSₜ dWₜ
Sₜ = S₀ exp[(μ − σ²/2)t + σWₜ]

## spiegazione
Nel moto browniano geometrico il prezzo cresce a un tasso medio e a ogni istante riceve una scossa casuale proporzionale al suo valore. Ne segue che il prezzo resta positivo e che l’incertezza si allarga col tempo; su questa ipotesi poggia la formula di Black e Scholes.

## limiti
Sono traiettorie sintetiche con seme fissato, e non dati di mercato o previsioni. La distanza laterale fra le curve serve a distinguerle e non misura alcuna grandezza economica.

## dati
Dodici traiettorie
S₀ = 1, μ = 0,07, σ = 0,32
Coefficiente della componente comune 0,55, da cui una correlazione di circa 0,30 fra gli incrementi di traiettorie diverse

## fonti
[Black e Scholes (1973), «The Pricing of Options and Corporate Liabilities», J. Political Economy 81, 637–654](https://doi.org/10.1086/260062)
[Nel sito: il corso di Advanced Calculus and Stochastic Processes](corso-advanced-calculus-2026-2027.html)

## osservazione
Segui la traiettoria ambra e confrontala con le altre undici: partono dallo stesso valore e si aprono a ventaglio. Dove salgono o scendono insieme agisce la componente comune.

## lettura
La variazione di S contiene un termine di deriva mu S per dt e un termine casuale sigma S per dW; la soluzione moltiplica il valore iniziale per l’esponenziale di mu meno metà sigma al quadrato, per t, più sigma W.

## legenda
blue | insieme delle traiettorie, con toni dal blu al verde
amber | una realizzazione scelta come riferimento
pale | estremi finali delle altre traiettorie
