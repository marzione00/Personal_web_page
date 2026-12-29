// One relation for each object, with what the model simplifies. Presentation MathML, no library.
const text = { it: 0, en: 1 };
export function objectEquation(id, language = 'it') {
  const lang = text[language] ?? 0,
    t = (it, en) => (lang ? en : it);
  const n = value => '<mn>' + String(value).replace('.', lang ? '.' : ',') + '</mn>',
    v = name => '<mi>' + name + '</mi>',
    op = s => '<mo>' + s + '</mo>',
    word = s => '<mtext>' + s + '</mtext>';
  const row = (...parts) => '<mrow>' + parts.join('') + '</mrow>',
    par = (...parts) => row(op('('), ...parts, op(')'));
  const sup = (a, b) => '<msup>' + row(a) + row(b) + '</msup>',
    sub = (a, b) => '<msub>' + row(a) + row(b) + '</msub>',
    frac = (a, b) => '<mfrac>' + row(a) + row(b) + '</mfrac>',
    root = a => '<msqrt>' + a + '</msqrt>';
  const sum = (low, high = '') =>
    high
      ? '<munderover>' + op('∑') + row(low) + row(high) + '</munderover>'
      : '<munder>' + op('∑') + row(low) + '</munder>';
  const sq = a => sup(a, n(2)),
    eq = op('='),
    plus = op('+'),
    minus = op('−'),
    comma = op(','),
    space = '<mspace width="1em"/>',
    half = frac(n(1), n(2));
  const log2 = sub(op('log'), n(2)),
    r = v('r');
  const cards = {
    roche: [
      row(
        v('Φ'),
        eq,
        minus,
        frac(row(n(1), minus, v('μ')), sub(r, n(1))),
        minus,
        frac(v('μ'), sub(r, n(2))),
        minus,
        half,
        par(sq(v('x')), plus, sq(v('y'))),
      ),
      [
        'Qui il corpo minore ha una frazione di massa μ = 0,14. La quota vicino ai due corpi è compressa, perché il potenziale scenderebbe senza limite. Con questo rapporto di masse nemmeno L4 e L5 sono stabili: lo diventano sotto μ ≈ 0,0385.',
        'The smaller body has mass fraction μ = 0.14. The height near the two bodies is compressed, because the potential would fall without limit. At this mass ratio even L4 and L5 are unstable: they become stable below μ ≈ 0.0385.',
      ],
    ],
    flamm: [
      row(v('w'), par(r), eq, n(2), root(row(sub(r, v('s')), par(r, minus, sub(r, v('s')))))),
      [
        'La superficie riproduce le distanze di un piano equatoriale nello spazio di Schwarzschild; la profondità w serve al disegno. L’anello della luce sta a 1,5 raggi di Schwarzschild, l’ultima orbita circolare stabile a 3. La precessione della traiettoria è illustrativa.',
        'The surface reproduces distances on an equatorial plane in Schwarzschild space; the depth w is an aid to drawing. The light ring lies at 1.5 Schwarzschild radii, the last stable circular orbit at 3. The precession of the path is illustrative.',
      ],
    ],
    telescopio: [
      row(v('θ'), op('≈'), n(1.22), frac(v('λ'), v('D'))),
      [
        'L’angolo più piccolo che uno specchio circolare di diametro D distingue alla lunghezza d’onda λ. Segmentare lo specchio permette di aumentare D. Il modello è schematico e non riproduce le misure di uno strumento reale.',
        'The smallest angle that a circular mirror of diameter D can resolve at wavelength λ. Dividing the mirror into segments allows a larger D. The model is schematic and does not reproduce the dimensions of a real instrument.',
      ],
    ],
    asteroide: [
      row(r, eq, frac(row(v('a'), par(n(1), minus, sq(v('e')))), row(n(1), plus, v('e'), op('cos'), v('φ')))),
      [
        'L’ellisse ha eccentricità e = 0,62 e il Sole occupa un fuoco. Il corpo, il Sole e la Terra sono molto ingranditi rispetto alle orbite; la forma dell’asteroide è inventata.',
        'The ellipse has eccentricity e = 0.62 and the Sun sits at one focus. The body, the Sun and the Earth are greatly enlarged with respect to the orbits; the shape of the asteroid is invented.',
      ],
    ],
    pipeline: [
      row(v('T'), eq, par(v('k'), plus, v('n'), minus, n(1)), v('τ')),
      [
        'Con k stadi e n istruzioni bastano k + n − 1 cicli di durata τ. Qui cinque stadi e sette istruzioni occupano undici cicli invece di trentacinque. Il modello trascura le dipendenze fra istruzioni e i salti, che introducono attese.',
        'With k stages and n instructions, k + n − 1 cycles of duration τ are enough. Here five stages and seven instructions take eleven cycles instead of thirty-five. The model leaves out dependencies between instructions and branches, which introduce stalls.',
      ],
    ],
    memoria: [
      row(
        sub(v('t'), word(t('medio', 'avg'))),
        eq,
        sub(v('t'), word('cache')),
        plus,
        v('m'),
        op('·'),
        sub(v('t'), word(t('memoria', 'memory'))),
      ),
      [
        'Il tempo medio di accesso dipende dalla frazione m di letture che mancano la cache. La formula si applica di livello in livello. Le aree dei piani indicano un ordine e non sono in scala: fra registri e disco le capacità differiscono di molti ordini di grandezza.',
        'The average access time depends on the fraction m of reads that miss in the cache. The formula applies level by level. The areas of the slabs show an order and are not to scale: capacities differ by many orders of magnitude between registers and disk.',
      ],
    ],
    pagine: [
      row(n(48), eq, n(9), plus, n(9), plus, n(9), plus, n(9), plus, n(12)),
      [
        'In un indirizzo virtuale x86-64 a 48 bit quattro gruppi di nove bit scelgono una voce per tabella e gli ultimi dodici la posizione nella pagina da 4 KiB. Ogni tabella ha 512 voci; il disegno ne mostra otto.',
        'In a 48-bit x86-64 virtual address, four groups of nine bits select one entry per table and the last twelve the position within the 4 KiB page. Each table has 512 entries; the drawing shows eight.',
      ],
    ],
    rete: [
      row(sub(par(sup(v('A'), v('k'))), row(v('i'), v('j')))),
      [
        'Se A è la matrice di adiacenza, questo elemento conta i cammini di k passi dal nodo i al nodo j. La rete è casuale e illustrativa: non descrive un’infrastruttura né un attacco reale.',
        'If A is the adjacency matrix, this entry counts the walks of k steps from node i to node j. The network is random and illustrative: it describes neither an actual infrastructure nor an actual attack.',
      ],
    ],
    demone: [
      row(v('E'), op('≥'), sub(v('k'), v('B')), v('T'), op('ln'), n(2)),
      [
        'Principio di Landauer: cancellare un bit dal nastro richiede almeno questa energia, dissipata nell’ambiente. Contando la memoria del demone, il secondo principio della termodinamica resta rispettato. La scia di ogni molecola ne indica la velocità.',
        'Landauer’s principle: erasing one bit of the tape requires at least this energy, dissipated into the environment. Once the demon’s memory is counted, the second law of thermodynamics holds. The wake of each molecule shows its speed.',
      ],
    ],
    canale: [
      row(v('C'), eq, half, log2, par(n(1), plus, frac(v('S'), v('N')))),
      [
        'Capacità in bit per uso di un canale gaussiano con rapporto segnale-rumore S/N. Il raggio grande è tre volte il piccolo, cioè S/N = 8. Il rapporto fra i volumi è 27 e in tre dimensioni le sfere che entrano sono 13: il limite di Shannon si avvicina soltanto con parole molto lunghe.',
        'Capacity in bits per use of a Gaussian channel with signal-to-noise ratio S/N. The large radius is three times the small one, that is S/N = 8. The ratio of the volumes is 27, while in three dimensions 13 spheres fit: Shannon’s limit is approached only with very long words.',
      ],
    ],
    huffman: [
      row(v('H'), op('≤'), v('L'), op('&lt;'), v('H'), plus, n(1)),
      [
        'La lunghezza media L di un codice di Huffman supera l’entropia H di meno di un bit. Per gli otto simboli del modello H ≈ 2,72 e L = 2,75 bit.',
        'The average length L of a Huffman code exceeds the entropy H by less than one bit. For the eight symbols of the model H ≈ 2.72 and L = 2.75 bits.',
      ],
    ],
    hamming: [
      row(
        v('d'),
        par(v('x'), comma, v('y')),
        eq,
        sum(v('i')),
        op('|'),
        sub(v('x'), v('i')),
        minus,
        sub(v('y'), v('i')),
        op('|'),
      ),
      [
        'La distanza conta i bit diversi, cioè gli spigoli da percorrere. Fra 000 e 111 vale tre, quanto basta per correggere un errore. I codici quantistici richiedono una costruzione diversa, perché uno stato ignoto non si può copiare.',
        'The distance counts the bits that differ, that is the edges to walk along. Between 000 and 111 it is three, enough to correct one error. Quantum codes need a different construction, because an unknown state cannot be copied.',
      ],
    ],
    coalizioni: [
      row(
        sub(v('φ'), v('i')),
        eq,
        sum(row(v('S'), op('∌'), v('i'))),
        frac(
          row(op('|'), v('S'), op('|'), op('!'), par(v('n'), minus, op('|'), v('S'), op('|'), minus, n(1)), op('!')),
          row(v('n'), op('!')),
        ),
        op('['),
        v('f'),
        par(v('S'), op('∪'), v('i')),
        minus,
        v('f'),
        par(v('S')),
        op(']'),
      ),
      [
        'Il valore di Shapley della variabile i pesa il suo contributo lungo gli spigoli di una stessa direzione. I cammini completi sono 4! = 24. Il disegno è una proiezione del cubo a quattro dimensioni, nella quale gli spigoli hanno lunghezze diverse.',
        'The Shapley value of variable i weights its contribution along the edges of one direction. There are 4! = 24 complete paths. The drawing is a projection of the four-dimensional cube, in which edges have different lengths.',
      ],
    ],
    kernel: [
      row(v('k'), par(v('x'), comma, v('y')), eq, op('⟨'), v('φ'), par(v('x')), comma, v('φ'), par(v('y')), op('⟩')),
      [
        'Il kernel calcola il prodotto scalare nello spazio di arrivo senza costruire φ. Qui φ aggiunge come quota il quadrato della distanza dal centro. I dati sono sintetici e separabili per costruzione.',
        'The kernel computes the scalar product in the target space without building φ. Here φ adds the squared distance from the centre as height. The data are synthetic and separable by construction.',
      ],
    ],
    pseudosfera: [
      row(v('d'), sq(v('s')), eq, frac(row(v('d'), sq(v('μ')), plus, n(2), v('d'), sq(v('σ'))), sq(v('σ')))),
      [
        'Metrica di Fisher delle gaussiane di media μ e deviazione standard σ: la curvatura vale −1/2 ovunque. La pseudosfera ne rappresenta soltanto una parte, avvolta su sé stessa e a meno di un fattore di scala; nessuna superficie regolare dello spazio la contiene per intero.',
        'Fisher metric of the Gaussians with mean μ and standard deviation σ: the curvature is −1/2 everywhere. The pseudosphere represents only a part of it, wrapped onto itself and up to a scale factor; no smooth surface in space contains the whole.',
      ],
    ],
    daisyworld: [
      row(v('S'), v('L'), par(n(1), minus, v('A')), eq, v('σ'), sup(v('T'), n(4))),
      [
        'Bilancio del modello di Watson e Lovelock: la luce assorbita, ridotta dall’albedo A, eguaglia quella emessa alla temperatura T. S è il flusso di riferimento e L la luminosità relativa. La disposizione delle margherite è illustrativa e non risulta da una simulazione.',
        'Balance of the Watson and Lovelock model: the light absorbed, reduced by the albedo A, equals that emitted at temperature T. S is the reference flux and L the relative luminosity. The arrangement of the daisies is illustrative and does not come from a simulation.',
      ],
    ],
    pianeta: [
      row(sub(v('v'), v('P')), eq, root(frac(row(v('K'), plus, frac(n(4), n(3)), v('G')), v('ρ')))),
      [
        'Velocità delle onde P in un mezzo di densità ρ, con modulo di compressione K e di taglio G. Nel nucleo esterno, liquido, G è nullo e le onde S non passano. I raggi delle superfici sono in scala; la crosta sarebbe più sottile della linea che chiude il globo.',
        'Speed of P waves in a medium of density ρ, with bulk modulus K and shear modulus G. In the liquid outer core G vanishes and S waves do not pass. The radii of the surfaces are to scale; the crust would be thinner than the line that closes the globe.',
      ],
    ],
    lorenz: [
      row(
        op('ẋ'),
        eq,
        v('σ'),
        par(v('y'), minus, v('x')),
        comma,
        space,
        op('ẏ'),
        eq,
        v('x'),
        par(v('ρ'), minus, v('z')),
        minus,
        v('y'),
        comma,
        space,
        op('ż'),
        eq,
        v('x'),
        v('y'),
        minus,
        v('β'),
        v('z'),
      ),
      [
        'Parametri di Lorenz: σ = 10, ρ = 28, β = 8/3. Due partenze vicinissime si separano in poco tempo, e questo limita la previsione. Il tratto disegnato è finito e integrato numericamente.',
        'Lorenz’s parameters: σ = 10, ρ = 28, β = 8/3. Two very close starting points soon separate, and this limits prediction. The stretch drawn is finite and integrated numerically.',
      ],
    ],
    hopf: [
      row(
        op('|'),
        v('ψ'),
        op('⟩'),
        op('↦'),
        op('{'),
        sup(v('e'), row(v('i'), v('γ'))),
        op('|'),
        v('ψ'),
        op('⟩'),
        op('}'),
      ),
      [
        'Gli stati normalizzati di un qubit formano una sfera a tre dimensioni; la fase globale γ descrive ciascun cerchio. Il disegno è una proiezione stereografica e ne mostra 48, presi su tre paralleli della sfera di Bloch.',
        'The normalised states of a qubit form a three-dimensional sphere; the global phase γ traces each circle. The drawing is a stereographic projection and shows 48 of them, taken on three parallels of the Bloch sphere.',
      ],
    ],
    fenditura: [
      row(
        v('I'),
        op('∝'),
        sq(op('cos')),
        par(frac(row(v('π'), op('('), sub(r, n(1)), minus, sub(r, n(2)), op(')')), v('λ'))),
      ),
      [
        'L’intensità dipende dalla differenza dei due percorsi. Nella meccanica quantistica la stessa curva dà la probabilità di arrivo di ogni singola particella. L’ampiezza delle onde e l’inviluppo delle frange sono schematici.',
        'The intensity depends on the difference between the two paths. In quantum mechanics the same curve gives the probability of arrival of each single particle. The amplitude of the waves and the envelope of the fringes are schematic.',
      ],
    ],
    moebius: [
      row(v('χ'), eq, v('V'), minus, v('E'), plus, v('F'), eq, n(360), minus, n(510), plus, n(150), eq, n(0)),
      [
        'La caratteristica di Eulero di un nastro chiuso è zero, con o senza torsione; ciò che cambia è il numero dei bordi, uno solo nel nastro di Möbius. Il modello ha 360 atomi, 510 legami e 150 anelli. La forma è geometrica e non rilassata energeticamente.',
        'The Euler characteristic of a closed ribbon is zero, with or without the twist; what changes is the number of edges, only one in the Möbius ribbon. The model has 360 atoms, 510 bonds and 150 rings. The shape is geometric and not energetically relaxed.',
      ],
    ],
    primi: [
      row(
        v('π'),
        par(v('x')),
        op('∼'),
        '<msubsup>' + op('∫') + n(2) + v('x') + '</msubsup>',
        frac(row(v('d'), v('t')), row(op('ln'), v('t'))),
      ),
      [
        'Fino a 100 i primi sono 25, mentre l’integrale vale circa 29,1: il corrimano passa sopra la scala. Lo scarto, diviso per il conteggio, tende a zero al crescere di x.',
        'Up to 100 there are 25 primes, while the integral is about 29.1: the handrail runs above the stairs. The gap, divided by the count, tends to zero as x grows.',
      ],
    ],
    zeta: [
      row(
        v('ζ'),
        par(half, plus, v('i'), v('t')),
        eq,
        n(0),
        op(':'),
        space,
        v('t'),
        op('≈'),
        n(14.13),
        op(';'),
        n(21.02),
        op(';'),
        n(25.01),
        op(';'),
        n(30.42),
        op(';'),
        n(32.94),
      ),
      [
        'La superficie copre la parte reale da 0 a 1 e la parte immaginaria da 0,2 a 36, calcolate con una serie alternata. Le quote alte sono compresse. Una figura mostra dove cadono i primi zeri e non dimostra nulla sugli altri.',
        'The surface covers the real part from 0 to 1 and the imaginary part from 0.2 to 36, computed with an alternating series. Large heights are compressed. A figure shows where the first zeros fall and proves nothing about the others.',
      ],
    ],
    bronchi: [
      row(
        '<msubsup>' + v('r') + n(0) + n(3) + '</msubsup>',
        eq,
        '<msubsup>' + v('r') + n(1) + n(3) + '</msubsup>',
        plus,
        '<msubsup>' + v('r') + n(2) + n(3) + '</msubsup>',
      ),
      [
        'Legge di Murray: con questa proporzione fra i raggi il trasporto di un fluido costa meno. Il modello la segue all’incirca per otto generazioni e varia angoli e lunghezze a caso. Un albero bronchiale umano ne conta circa ventitré.',
        'Murray’s law: with this proportion among the radii, carrying a fluid costs least. The model follows it approximately for eight generations and varies angles and lengths at random. A human bronchial tree has about twenty-three.',
      ],
    ],
    romanesco: [
      row(v('φ'), eq, v('π'), par(n(3), minus, root(n(5))), op('≈'), n(137.5), op('°')),
      [
        'L’angolo aureo separa due cime successive. La legge è applicata direttamente al disegno; nella pianta la disposizione risulta dalla crescita e dalla regolazione dei geni.',
        'The golden angle separates two successive florets. The rule is applied directly to the drawing; in the plant the arrangement results from growth and gene regulation.',
      ],
    ],
    aggregato: [
      row(v('N'), op('∼'), sup(v('R'), v('D')), comma, space, v('D'), op('≈'), n(2.5)),
      [
        'Il numero di particelle cresce con il raggio secondo un esponente minore di tre. Il valore 2,5 si ricava da simulazioni di aggregati molto più grandi; con 1500 particelle su un reticolo cubico la stima è incerta.',
        'The number of particles grows with the radius with an exponent below three. The value 2.5 comes from simulations of much larger aggregates; with 1500 particles on a cubic lattice the estimate is uncertain.',
      ],
    ],
    conca: [
      row(
        v('E'),
        eq,
        half,
        sq(v('v')),
        plus,
        half,
        sq(v('x')),
        comma,
        space,
        frac(row(v('d'), v('E')), row(v('d'), v('t'))),
        eq,
        minus,
        n(2),
        v('γ'),
        sq(v('v')),
        op('≤'),
        n(0),
      ),
      [
        'Oscillatore di massa e rigidezza unitarie con smorzamento γ = 0,105. L’energia è una funzione di Lyapunov: si arresta per un istante quando la velocità è nulla e altrimenti diminuisce.',
        'Oscillator of unit mass and stiffness with damping γ = 0.105. The energy is a Lyapunov function: it pauses for an instant when the velocity is zero and otherwise decreases.',
      ],
    ],
    livelli: [
      row(v('T'), eq, frac(row(v('N'), op('·'), word('CPI')), v('f'))),
      [
        'Il tempo di esecuzione dipende dal numero N di istruzioni, dai cicli che ciascuna richiede in media (CPI) e dalla frequenza f del processore. I sei livelli ordinano le viste del laboratorio: in un calcolatore reale non sono strati fisici sovrapposti, e un’istruzione raggiunge i dispositivi soltanto quando il programma lo chiede.',
        'The execution time depends on the number N of instructions, on the average cycles each one takes (CPI) and on the clock frequency f. The six levels order the views of the laboratory: in a real computer they are not physical layers, and an instruction reaches the devices only when the program asks for it.',
      ],
    ],
    contagio: [
      row(
        v('R'),
        eq,
        frac(v('β'), v('δ')),
        op('<'),
        n(1),
        space,
        op('⇒'),
        space,
        op('⟨'),
        v('N'),
        op('⟩'),
        eq,
        frac(n(1), row(n(1), minus, v('R'))),
      ),
      [
        'Il ritmo del contagio è β, quello delle scoperte δ. In una popolazione illimitata il numero medio N di macchine colpite è finito soltanto per R minore di uno. Il disegno mostra una sola catena, estratta con R = 0,75 e più lunga della media di quattro macchine; in una rete, inoltre, i vicini già colpiti la accorciano.',
        'The rate of contagion is β, that of discovery δ. In an unlimited population the mean number N of machines struck is finite only for R below one. The drawing shows a single chain, drawn with R = 0.75 and longer than the average of four machines; on a network, moreover, neighbours already struck make it shorter.',
      ],
    ],
    attenzione: [
      row(
        sub(v('α'), row(v('i'), v('j'))),
        eq,
        frac(
          sup(v('e'), row(sub(v('q'), v('i')), op('·'), sub(v('k'), v('j')), op('/'), root(v('d')))),
          row(
            sum(row(v('l'), op('≤'), v('i'))),
            sup(v('e'), row(sub(v('q'), v('i')), op('·'), sub(v('k'), v('l')), op('/'), root(v('d')))),
          ),
        ),
        comma,
        space,
        v('j'),
        op('≤'),
        v('i'),
      ),
      [
        'Il peso con cui la parola i legge la parola j, nel primo strato e nella prima testa del modello di Ars Inferendi, dove d = 16. La somma di ogni riga è uno. Il modello conosce ventisei simboli e poche frasi, e le altre tre teste distribuiscono i pesi in modo diverso.',
        'The weight with which word i reads word j, in the first layer and the first head of the model of Ars Inferendi, where d = 16. Each row adds up to one. The model knows twenty-six symbols and a few sentences, and the other three heads share out their weights differently.',
      ],
    ],
    laghi: [
      row(sup(v('N'), op('′')), eq, v('r'), v('N'), par(n(1), minus, frac(v('N'), v('K'))), minus, v('h')),
      [
        'Qui r = 0,6 l’anno, K = 600 e h = 80 pesci l’anno. Gli equilibri sono 200, instabile, e 400, stabile. I dati sono quelli dell’esempio svolto a lezione e non descrivono laghi reali; quando la popolazione arriva a zero la pesca si ferma.',
        'Here r = 0.6 per year, K = 600 and h = 80 fish per year. The equilibria are 200, unstable, and 400, stable. The data are those of the example worked in the lectures and do not describe real lakes; when the stock reaches zero, fishing stops.',
      ],
    ],
    regolatore: [
      row(op('cos'), v('θ'), eq, frac(v('g'), row(sq(v('ω')), v('L')))),
      [
        'L’angolo θ dei bracci a regime, per una velocità angolare ω e una distanza L fra il perno e le sfere, se la massa dei bracci e del collare è trascurabile; sotto la velocità √(g/L) le sfere restano chiuse. Un regolatore di questo tipo riduce lo scarto dalla velocità voluta e ne lascia un residuo.',
        'The steady angle θ of the arms, for an angular speed ω and a distance L between the pivot and the balls, when the mass of the arms and of the collar is negligible; below the speed √(g/L) the balls stay closed. A governor of this kind reduces the deviation from the desired speed and leaves a residue.',
      ],
    ],
    terreno: [
      row(
        v('z'),
        par(v('x'), comma, v('y')),
        eq,
        frac(
          row(sum(v('i')), frac(sub(v('z'), v('i')), sup(sub(v('d'), v('i')), n(2)))),
          row(sum(v('i')), frac(n(1), sup(sub(v('d'), v('i')), n(2)))),
        ),
      ),
      [
        'Ogni quota misurata pesa con l’inverso del quadrato della sua distanza d. I dati sono simulati e l’altezza è amplificata. Questa interpolazione non fornisce l’incertezza della stima, che richiede un modello statistico come il kriging.',
        'Each measured elevation is weighted by the inverse square of its distance d. The data are simulated and the height is exaggerated. This interpolation gives no uncertainty for the estimate, which needs a statistical model such as kriging.',
      ],
    ],
    bloch: [
      row(
        op('|'),
        v('ψ'),
        op('⟩'),
        eq,
        op('cos'),
        frac(v('θ'), n(2)),
        op('|'),
        n(0),
        op('⟩'),
        plus,
        sup(v('e'), row(v('i'), v('φ'))),
        op('sin'),
        frac(v('θ'), n(2)),
        op('|'),
        n(1),
        op('⟩'),
      ),
      [
        'Qui θ = 60°, quindi una misura nella base computazionale dà 0 con probabilità cos²(θ/2) = 0,75; l’angolo φ non la modifica. La sfera descrive un solo qubit: gli stati di due qubit intrecciati non hanno una rappresentazione di questo tipo.',
        'Here θ = 60°, so a measurement in the computational basis gives 0 with probability cos²(θ/2) = 0.75; the angle φ does not change it. The sphere describes a single qubit: entangled states of two qubits have no picture of this kind.',
      ],
    ],
    respiro: [
      row(v('z'), par(v('t')), eq, v('A'), frac(row(n(1), minus, op('cos'), par(v('π'), v('t'))), n(2))),
      [
        'La salita di un’inspirazione, con t da 0 a 1; nell’espirazione la curva è percorsa al contrario. La lunghezza dei tratti serve al disegno e non misura i tempi. Le figure sono sagome con uno spessore, non modelli anatomici.',
        'The rise of one breath in, with t from 0 to 1; a breath out follows the curve backwards. The length of each stretch serves the drawing and does not measure time. The figures are silhouettes given a thickness, not anatomical models.',
      ],
    ],
    lowe: [
      row(
        n(4),
        word('. '),
        v('E'),
        op('→'),
        v('A'),
        word(': '),
        sub(row(op('{'), v('N'), op(','), sup(v('N'), op('′')), op('}')), v('K')),
      ),
      [
        'Roger Needham e Michael Schroeder pubblicarono il protocollo nel 1978. Il quarto messaggio, cifrato con la chiave K di A, contiene i due numeri e tace il nome di chi li ha composti: A lo attribuisce a E, mentre viene da B. Gavin Lowe se ne accorse nel 1995 e vi aggiunse il nome di B, che A confronta con quello atteso. Il disegno mostra soltanto l’ordine dei messaggi.',
        'Roger Needham and Michael Schroeder published the protocol in 1978. The fourth message, encrypted with the key K of A, contains the two numbers and does not name whoever composed them: A attributes it to E, while it comes from B. Gavin Lowe noticed this in 1995 and added the name of B, which A compares with the one expected. The drawing shows only the order of the messages.',
      ],
    ],
    fuso: [
      row(...[1, 6, 4, 8, 7, 5, 3, 2].flatMap((k, i) => (i ? [op('>'), sub(v('ℓ'), n(k))] : [sub(v('ℓ'), n(k))]))),
      [
        'Le larghezze degli orli, dalla maggiore alla minore, nell’ordine che Platone assegna loro (Repubblica, X, 616e): prima le stelle fisse, poi Venere, Marte, la Luna, il Sole, Mercurio, Giove e Saturno. Il testo tace le misure; le proporzioni del disegno rispettano soltanto l’ordine.',
        'The breadths of the rims, from the widest to the narrowest, in the order that Plato gives them (Republic, X, 616e): first the fixed stars, then Venus, Mars, the Moon, the Sun, Mercury, Jupiter and Saturn. The text is silent on the measures; the proportions of the drawing keep only the order.',
      ],
    ],
  };
  const card = cards[id.slice('oggetto-'.length)];
  if (!card) throw Error('Formula mancante: ' + id);
  return (
    '<div class="mesh-equation"><div class="mesh-formula"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block">' +
    card[0] +
    '</math></div><p>' +
    card[1][lang] +
    '</p></div>'
  );
}
