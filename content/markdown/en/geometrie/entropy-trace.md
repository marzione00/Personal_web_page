# Regularity of a trace

<!-- Edit the text below each ## heading; retain field names. -->

## titolo
Regularity of a trace

## tema
Cybersecurity and time series

## formula
s(t) = sin(t) + 0.34 sin(3.3t) + 0.07 sin(19t)
v(t) = (s(t), s(t+τ), s(t+2τ)),  τ = 6·7π/179
SampEn(m,r) = −ln[A(m,r) / B(m,r)]

## spiegazione
Three values of a signal, taken at a fixed delay, become the coordinates of a point: in this way its course over time takes a shape in space. A regular signal passes close to the same points again, and sample entropy measures how often similar stretches remain similar.

## limiti
The series is a synthetic sum of sinusoids, and no sample entropy value is calculated. The thickness of the tube and the colour only help you to follow the path.

## dati
180 samples between 0 and 7π
Delay of six samples
Curve drawn with 601 points
Coordinates multiplied by 1.22

## fonti
[Richman and Moorman, 2000](https://pubmed.ncbi.nlm.nih.gov/10843903/)
[On this site: the publication “Recognising ransomware from processor signals”](ricerca.html#pub-03)

## osservazione
Follow the curve from one coloured end to the other and look for the stretches that return close to areas already crossed. Rotate it to tell true returns from crossings due to perspective.

## lettura
The signal s is the sum of three sinusoids. Vector v combines three values separated by delay tau, equal to six intervals on the original grid. Sample entropy is the negative natural logarithm of the ratio A to B, defined for dimension m and tolerance r.

## legenda
white | curve in delay-coordinate space
lit | start and end of the displayed curve
bright | reference samples along the curve
