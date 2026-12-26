# Lattice and basis

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Lattice and basis

## tema
Post-quantum computing

## formula
Λ(B) = {n₁b₁ + n₂b₂ + n₃b₃ : n₁,n₂,n₃ ∈ ℤ}

## spiegazione
A lattice is the set of points obtained by adding integer multiples of the vectors of a basis. The same lattice admits very different bases, and with an unfavourable one finding the point closest to a target is a hard problem: part of post-quantum cryptography rests on it.

## limiti
The model has three dimensions and few points; cryptographic schemes use lattices with hundreds of dimensions and additional algebraic structure. The figure does not represent the parameters of ML-KEM.

## fonti
[NIST — ML-KEM](https://www.nist.gov/publications/module-lattice-based-key-encapsulation-mechanism-standard)
[On this site: module 7 of the course, which compares quantum key distribution with post-quantum cryptography](corso-quantum-post-quantum-computing-2026-2027.html#lezione-quantum-2026-2027-modulo-07)

## osservazione
Find the three coloured arrows of the basis and the cell of the same colour they define. Every other point is reached by repeating those three steps a whole number of times.

## lettura
The lattice is the set of all combinations of the three basis vectors with integer coefficients.

## legenda
bright | lattice points
white | connections between neighbouring points
tint | edges of the selected cell
lit | three basis vectors
