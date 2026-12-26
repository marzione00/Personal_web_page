# Execution paths

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Execution paths

## tema
Cybersecurity

## formula
G = (V, E)
Aᵢⱼ = 1 if there is an edge i → j, otherwise 0

## spiegazione
A program can be described as a graph: the nodes are blocks of instructions executed in a row, the edges the possible jumps from one to another. Every execution is a path from entry to exit, and the sequence of blocks it crosses is a trace of the behaviour of the software.

## limiti
The graph is built for illustration and does not come from malware. The matrix A records only which transitions exist, without probabilities. It has no loops, which are common in real programs.

## dati
Ten blocks and eleven directed edges

## fonti
[Allen (1970), “Control flow analysis”, SIGPLAN Notices 5 (7), 1–19](https://doi.org/10.1145/800028.808479)
[Essay: Striking the Nerves of the System](articolo-colpire-i-nervi-del-sistema.html)
[On this site: the publication “Stability of explanations in software-trace classification”](ricerca.html#pub-09)

## osservazione
Start from the entry block and follow the coloured arrows to the exit. At the fork the program can take three routes, which join again further on.

## lettura
Graph G contains vertices V and edges E; an adjacency-matrix entry is one when an edge connects vertex i to vertex j, and zero otherwise.

## legenda
white | blocks and alternative paths
lit | selected path, entry and exit
