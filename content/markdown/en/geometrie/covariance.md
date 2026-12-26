# Covariance ellipsoid

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Covariance ellipsoid

## tema
Quantitative finance

## formula
(x−μ)ᵀΣ⁻¹(x−μ) = 1
Σ = TTᵀ,  T = [[1.6,0.5,0.1],[0,0.85,0.24],[0,0,0.65]]

## spiegazione
A covariance matrix has a shape: the ellipsoid of the points at Mahalanobis distance one from the centre. Its axes are the principal directions, along which the variables are uncorrelated, and the length of each semi-axis is the standard deviation in that direction.

## limiti
The level drawn corresponds to a Mahalanobis distance of one: it is neither a 95% confidence region nor an efficient frontier of portfolios. The matrix is synthetic.

## fonti
[NIST, e-Handbook of Statistical Methods, § 6.5.4.2, “The Multivariate Normal Distribution”](https://www.itl.nist.gov/div898/handbook/pmc/section5/pmc542.htm)
[On this site: the “Gaussian density” model](geometrie.html#gaussian-density)
[On this site: the course on Advanced Calculus and Stochastic Processes](corso-advanced-calculus-2026-2027.html)

## osservazione
Compare the three axes: the longest, coloured, is the direction of greatest dispersion. Rotating the figure separates the true length of the semi-axes from their projection on the screen.

## lettura
The surface contains points whose quadratic form of deviation from the mean, using inverse covariance, equals one; covariance is matrix T times its transpose.

## legenda
white | ellipsoid grid
bright | two principal directions
lit | direction of greatest dispersion and reference section
