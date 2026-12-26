# Circuit for a Bell state

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Circuit for a Bell state

## tema
Quantum computing

## formula
|00⟩ → (H ⊗ I)|00⟩ → CNOT(H ⊗ I)|00⟩
|Φ⁺⟩ = (|00⟩ + |11⟩) / √2

## spiegazione
Two gates are enough to create entanglement: the Hadamard puts the first qubit into superposition and the controlled X ties the second to the first. In the resulting Bell state each qubit, measured on its own, gives a random outcome, and the two outcomes always coincide.

## limiti
This is a circuit diagram: it does not simulate the measurements and does not describe a physical device. The gates in the drawing carry no labels; the exact sequence is in the formula.

## fonti
[Nielsen and Chuang (2010), Quantum Computation and Quantum Information, Cambridge University Press, § 1.3](https://doi.org/10.1017/CBO9780511976667)
[On this site: module 3 of the course, on circuits](corso-quantum-post-quantum-computing-2026-2027.html#lezione-quantum-2026-2027-modulo-03)
[On this site: Ars Computandi Quantica](laboratori.html#mission-ars-computandi-quantica)

## osservazione
Read the circuit from left to right: the block on the first wire is the Hadamard, the coloured line joins the control to the target of the X gate, and the boxes at the end are the measurements.

## lettura
Apply Hadamard to the first qubit and identity to the second in state zero zero, followed by CNOT; the result is the sum of states zero zero and one one, divided by the square root of two.

## legenda
white | circuit wires, H block and terminal readout boxes
lit | control, X target and terminal indicators
