# Decision surface

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Decision surface

## tema
Artificial intelligence

## formula
p(x,y) = 1 / (1 + exp[−(1.2x − 0.5y + 0.45xy)])
Classification boundary: p(x,y) = 0.5

## spiegazione
A logistic classifier assigns every point a probability between zero and one; the boundary between the two classes is the curve where it equals one half. Without the xy term the boundary would be a straight line: the interaction between the two variables is what bends it.

## limiti
The function is written by hand and has not been trained on data. It shows how to read a decision rule and says nothing about the causes of the phenomenon being classified.

## dati
Domain −2.1 ≤ x ≤ 2.1 and −1.7 ≤ y ≤ 1.7
Plotted height 2.5 (p − 0.5)
Level curves at p = 0.2, 0.5 and 0.8

## fonti
[Hastie, Tibshirani and Friedman (2009), The Elements of Statistical Learning, second edition, § 4.4](https://doi.org/10.1007/978-0-387-84858-7)
[On this site: the theme of explainable artificial intelligence](tema-ia-spiegabile.html)
[On this site: the object “Kernel trick”](geometrie.html#oggetto-kernel)

## osservazione
Follow the coloured curve, where the probability is 0.5: on one side the surface rises towards one, on the other it falls towards zero. The pale curves mark 0.2 and 0.8.

## lettura
Probability is one divided by one plus the exponential of the negative of one point two x minus zero point five y plus zero point four five x y; the displayed boundary corresponds to probability one half.

## legenda
white | decision-function grid
lit | threshold p = 0.5
bright | level curves p = 0.2 and p = 0.8
