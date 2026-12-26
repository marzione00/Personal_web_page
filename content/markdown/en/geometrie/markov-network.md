# Probabilistic graph

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Probabilistic graph

## tema
Security and XAI

## formula
P(s) = Z⁻¹ exp( ∑ᵢ hᵢsᵢ + ∑₍ᵢ,ⱼ₎∈E Jᵢⱼsᵢsⱼ )
sᵢ ∈ {−1, +1}

## spiegazione
In a Markov random field each variable depends directly only on its neighbours in the graph; all the others influence it through them. The structure of the graph can therefore be read as an explanation: it says which relations the model uses to classify.

## limiti
The formula is an Ising model on a graph; here the coefficients h and J have no values. Groups, distances and colours are chosen to illustrate connectivity and do not come from data.

## dati
Three communities of 42 nodes
Six edges between communities

## fonti
[Besag (1974), “Spatial interaction and the statistical analysis of lattice systems”, J. R. Stat. Soc. B 36, 192–236](https://doi.org/10.1111/j.2517-6161.1974.tb00999.x)
[On this site: the publication “Recognising ransomware from processor signals”](ricerca.html#pub-03)
[On this site: the publication “Asteroids as a test case for interpretable AI”](ricerca.html#pub-10)

## osservazione
The 126 variables form three dense groups. Find the six coloured edges that join them: without those, the groups would become independent.

## lettura
The probability of configuration s is the exponential of the sum of local h times s terms and J times paired-state interactions, divided by normalisation constant Z; each state is minus one or plus one.

## legenda
white | connections within communities
lit | inter-community connections and their endpoints
bright | nodes representing variables
