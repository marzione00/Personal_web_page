# Stochastic paths

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Stochastic paths

## tema
Quantitative finance

## formula
dSₜ = μSₜ dt + σSₜ dWₜ
Sₜ = S₀ exp[(μ − σ²/2)t + σWₜ]

## spiegazione
In geometric Brownian motion the price grows at an average rate and at every instant receives a random shock proportional to its value. It follows that the price stays positive and that uncertainty widens over time; the Black–Scholes formula rests on this assumption.

## limiti
These are synthetic paths with a fixed seed, and not market data or forecasts. The lateral distance between the curves serves to tell them apart and measures no economic quantity.

## dati
Twelve paths
S₀ = 1, μ = 0.07, σ = 0.32
Coefficient of the common component 0.55, which gives a correlation of about 0.30 between the increments of different paths

## fonti
[Black and Scholes (1973), “The Pricing of Options and Corporate Liabilities”, J. Political Economy 81, 637–654](https://doi.org/10.1086/260062)
[On this site: the course on Advanced Calculus and Stochastic Processes](corso-advanced-calculus-2026-2027.html)

## osservazione
Follow the amber path and compare it with the other eleven: they start from the same value and fan out. Where they rise or fall together, the common component is at work.

## lettura
The change in S contains drift mu S times dt and a random term sigma S times dW; the solution multiplies the initial value by the exponential of mu minus half sigma squared, times t, plus sigma W.

## legenda
blue | path ensemble, shaded from blue to green
amber | one realisation selected as a reference
pale | final endpoints of the other paths
