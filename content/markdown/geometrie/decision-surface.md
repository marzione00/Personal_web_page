# Superficie di decisione

## titolo
Superficie di decisione

## tema
Intelligenza artificiale

## formula
p(x,y) = 1 / (1 + exp[−(1.2x − 0.5y + 0.45xy)])
Confine di classificazione: p(x,y) = 0.5

## spiegazione
Un classificatore logistico assegna a ogni punto una probabilità fra zero e uno; il confine fra le due classi è la curva dove vale un mezzo. Senza il termine xy il confine sarebbe una retta: lo incurva l’interazione fra le due variabili.

## limiti
La funzione è scritta a mano e non è stata addestrata su dati. Mostra come si legge una regola di decisione e non dice nulla sulle cause del fenomeno classificato.

## dati
Dominio −2,1 ≤ x ≤ 2,1 e −1,7 ≤ y ≤ 1,7
Quota disegnata 2,5 (p − 0,5)
Curve di livello a p = 0,2, 0,5 e 0,8

## fonti
[Hastie, Tibshirani e Friedman (2009), The Elements of Statistical Learning, seconda edizione, § 4.4](https://doi.org/10.1007/978-0-387-84858-7)
[Nel sito: il tema «L’intelligenza artificiale spiegabile»](tema-ia-spiegabile.html)
[Nel sito: l’oggetto «Trucco del kernel»](geometrie.html#oggetto-kernel)

## osservazione
Segui la curva colorata, dove la probabilità vale 0,5: da una parte la superficie sale verso uno, dall’altra scende verso zero. Le curve chiare segnano 0,2 e 0,8.

## lettura
La probabilità è uno diviso per uno più l’esponenziale dell’opposto di uno virgola due x meno zero virgola cinque y più zero virgola quarantacinque x y; il confine rappresentato corrisponde a probabilità un mezzo.

## legenda
white | maglia della funzione decisionale
lit | soglia p = 0.5
bright | curve di livello p = 0.2 e p = 0.8
