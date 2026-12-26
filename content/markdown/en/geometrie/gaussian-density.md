# Gaussian density

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Gaussian density

## tema
Quantitative methods

## formula
f(x) = exp[−½(x−μ)ᵀΣ⁻¹(x−μ)] / (2π√detΣ)
μ = (0,0),  Σ = [[1,0.55],[0.55,1]]

## spiegazione
A Gaussian in two variables is described completely by its means and its covariance matrix. The curves of equal density are ellipses: their elongation says how strongly the two variables are correlated, their orientation in which direction they vary together.

## limiti
This is a theoretical distribution with fixed parameters, and not an estimate obtained from observations. The height is rescaled for the drawing.

## dati
Zero means, unit variances, correlation 0.55
Plotted height 9f − 0.7
Four level ellipses

## fonti
[NIST, e-Handbook of Statistical Methods, § 6.5.4.2, “The Multivariate Normal Distribution”](https://www.itl.nist.gov/div898/handbook/pmc/section5/pmc542.htm)
[On this site: the object “Fisher pseudosphere”](geometrie.html#oggetto-pseudosfera)

## osservazione
Look at the bell from above: the ellipses are tilted along the diagonal, the sign of a positive correlation. From the side you can see the density fall away from the centre.

## lettura
The Gaussian density exponent is minus one half of the quadratic form of the deviation from the mean with the inverse covariance; normalisation is two pi times the square root of the determinant of sigma.

## legenda
white | density grid
bright | three constant-density ellipses
lit | fourth ellipse, selected as a reference
