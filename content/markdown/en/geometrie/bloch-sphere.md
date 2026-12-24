# Bloch sphere

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Bloch sphere

## tema
Quantum computing

## formula
|ψ⟩ = cos(θ/2)|0⟩ + exp(iφ) sin(θ/2)|1⟩
r = (sinθ cosφ, sinθ sinφ, cosθ)

## spiegazione
The state of a qubit is written with two complex numbers; once normalisation and the global phase are removed, two angles remain, just enough to locate a point on a sphere. The poles are |0⟩ and |1⟩, and every other point is a superposition of the two.

## limiti
Rotating the figure changes the viewpoint and applies no gate to the qubit. Mixed states lie inside the sphere, and for two or more qubits no representation this simple exists.

## fonti
[Nielsen and Chuang (2010), Quantum Computation and Quantum Information, Cambridge University Press, § 1.2](https://doi.org/10.1017/CBO9780511976667)
[On this site: module 2 of the course, on the mathematical foundations](corso-quantum-post-quantum-computing-2026-2027.html#lezione-quantum-2026-2027-modulo-02)
[On this site: the object “Hopf fibration”](geometrie.html#oggetto-hopf)

## osservazione
Follow the amber arrow from the centre to the surface and read the two arcs: θ measures the distance from the |0⟩ pole, φ the position along the parallel.

## lettura
The state is cosine of half theta times state zero plus the exponential of i phi times sine of half theta times state one; the vector coordinates are sine theta cosine phi, sine theta sine phi, and cosine theta.

## legenda
amber | state vector and θ, φ arcs
blue | sphere meridians
mint | sphere parallels
pale | reference axes
