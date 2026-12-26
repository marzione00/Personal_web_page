# Circuito per uno stato di Bell

## titolo
Circuito per uno stato di Bell

## tema
Quantum computing

## formula
|00⟩ → (H ⊗ I)|00⟩ → CNOT(H ⊗ I)|00⟩
|Φ⁺⟩ = (|00⟩ + |11⟩) / √2

## spiegazione
Due porte bastano a creare entanglement: la Hadamard mette il primo qubit in sovrapposizione e la X controllata lega il secondo al primo. Nello stato di Bell che ne risulta ciascun qubit, misurato da solo, dà un esito casuale, e i due esiti coincidono sempre.

## limiti
È lo schema di un circuito: non simula le misure e non descrive un dispositivo fisico. Nel disegno le porte sono senza etichetta; la sequenza esatta è nella formula.

## fonti
[Nielsen e Chuang (2010), Quantum Computation and Quantum Information, Cambridge University Press, § 1.3](https://doi.org/10.1017/CBO9780511976667)
[Nel sito: il modulo 3 del corso, sui circuiti](corso-quantum-post-quantum-computing-2026-2027.html#lezione-quantum-2026-2027-modulo-03)
[Nel sito: Ars Computandi Quantica](laboratori.html#mission-ars-computandi-quantica)

## osservazione
Leggi il circuito da sinistra a destra: il blocco sul primo filo è la Hadamard, il tratto colorato unisce il controllo al bersaglio della porta X, i riquadri in fondo sono le misure.

## lettura
Alla coppia di qubit nello stato zero zero si applicano Hadamard al primo qubit e identità al secondo, poi CNOT; il risultato è la somma degli stati zero zero e uno uno, divisa per radice di due.

## legenda
white | fili del circuito, blocco H e riquadri terminali di lettura
lit | controllo, bersaglio X e indicatori terminali
