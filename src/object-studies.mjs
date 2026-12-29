import { atlasTags } from './atlas-controls.mjs';
import { objectHue } from './objects/index.mjs';
import { objectEquation } from './object-equations.mjs';
import { escapeHtml as e } from './safety.mjs';

// The objects of the atlas ordered by theme. Generators: src/objects. Pictures: tools/render-pictures.py.
export const objectGroups = [
  {
    key: 'sistemi',
    discipline: 'sistemi',
    it: 'Architettura dei sistemi',
    en: 'Computer systems',
    intro: {
      it: 'Il percorso di un’istruzione, di un dato e di un indirizzo all’interno di un calcolatore.',
      en: 'The path of an instruction, a piece of data and an address inside a computer.',
    },
  },
  {
    key: 'informazione',
    discipline: 'informazione',
    it: 'Teoria dell’informazione e apprendimento',
    en: 'Information theory and learning',
    intro: {
      it: 'Entropia, codifica e limiti della trasmissione, poi la geometria dei metodi che apprendono dai dati.',
      en: 'Entropy, coding and the limits of transmission, then the geometry of methods that learn from data.',
    },
  },
  {
    key: 'quantistica',
    discipline: 'quantum',
    it: 'Quantistica e carbonio',
    en: 'Quantum physics and carbon',
    intro: {
      it: 'Stati, interferenza e topologia di un nastro di atomi.',
      en: 'States, interference and the topology of a ribbon of atoms.',
    },
  },
  {
    key: 'terra',
    discipline: 'terra',
    it: 'Gaia e il sistema Terra',
    en: 'Gaia and the Earth system',
    intro: {
      it: 'Il pianeta come sistema che si regola, come corpo a strati e come atmosfera.',
      en: 'The planet as a self-regulating system, a layered body and an atmosphere.',
    },
  },
  {
    key: 'saggi',
    discipline: 'matematica',
    it: 'Dai saggi',
    en: 'From the essays',
    intro: {
      it: 'Sei figure dei saggi del sito, costruite in tre dimensioni.',
      en: 'Six figures from the essays on this site, built in three dimensions.',
    },
  },
  {
    key: 'spazio',
    discipline: 'spazio',
    it: 'Spazio',
    en: 'Space',
    intro: {
      it: 'Potenziali, geometrie curve, strumenti e corpi celesti.',
      en: 'Potentials, curved geometries, instruments and celestial bodies.',
    },
  },
  {
    key: 'corpo',
    discipline: 'matematica',
    it: 'Corpo e respiro',
    en: 'Body and breath',
    intro: {
      it: 'Una sequenza di āsana come curva chiusa nello spazio.',
      en: 'A sequence of āsanas as a closed curve in space.',
    },
  },
];

const essays = {
  ia: 'articolo-il-pessimo-rapporto-fra-l-ia-e-il-pensiero-umano.html',
  rami: 'articolo-la-liberta-dei-rami.html',
  equilibrio: 'articolo-lequilibrio-sul-tappetino.html',
  solarwinds: 'articolo-solarwinds-e-la-vulnerabilita-degli-stati-digitali.html',
};
const course = 'corso-quantum-post-quantum-computing-2026-2027.html#lezione-quantum-2026-2027-modulo-';
function object(key, group, family, href, it, en) {
  const theme = objectGroups.find(g => g.key === group);
  const copy = ([name, description, related], language) => ({ name, description, related, group: theme[language] });
  return { id: 'oggetto-' + key, group, family, href, it: copy(it, 'it'), en: copy(en, 'en') };
}

export const objectCatalog = [
  object(
    'pipeline',
    'sistemi',
    'machine',
    'laboratori.html#mission-sistemi-lab',
    [
      'Pipeline a cinque stadi',
      'Ogni istruzione avanza di uno stadio per ciclo di clock, perciò cinque istruzioni sono in lavorazione nello stesso istante. Ogni riga è un’istruzione, ogni colonna un ciclo, e gli stadi si succedono lungo la riga; sono colorati i blocchi del quinto ciclo.',
      'SistemiLab',
    ],
    [
      'Five-stage pipeline',
      'Each instruction advances one stage per clock cycle, so five instructions are in progress at the same time. Each row is an instruction, each column a cycle, and the stages follow one another along the row; the blocks of the fifth cycle are coloured.',
      'SistemiLab',
    ],
  ),
  object(
    'memoria',
    'sistemi',
    'machine',
    'laboratori.html#mission-sistemi-lab',
    [
      'Gerarchia di memoria',
      'Dai registri in cima al disco alla base, ogni livello è più capiente e più lento. La linea accesa è un dato che nessuna cache possiede: sale dalla memoria principale fino ai registri.',
      'SistemiLab',
    ],
    [
      'Memory hierarchy',
      'From the registers at the top to the disk at the base, each level is larger and slower. The lit line is a value that no cache holds: it comes up from main memory to the registers.',
      'SistemiLab',
    ],
  ),
  object(
    'pagine',
    'sistemi',
    'machine',
    'laboratori.html#mission-sistemi-lab',
    [
      'Tabelle delle pagine',
      'Quattro porzioni dell’indirizzo virtuale scelgono una voce in quattro tabelle successive. L’ultima voce indica un solo riquadro della memoria fisica, la parete in fondo.',
      'SistemiLab',
    ],
    [
      'Page tables',
      'Four slices of the virtual address select one entry in each of four successive tables. The last entry points to a single frame of physical memory, the wall at the end.',
      'SistemiLab',
    ],
  ),
  object(
    'rete',
    'sistemi',
    'graph',
    essays.solarwinds + '#capitolo-1',
    [
      'Rete su tre strati',
      'Dispositivi, servizi e dati occupano tre piani collegati. Il percorso acceso parte da un dispositivo esposto, attraversa due servizi e raggiunge i dati.',
      'Il saggio su SolarWinds',
    ],
    [
      'Three-layer network',
      'Devices, services and data lie on three connected planes. The lit path starts at an exposed device, crosses two services and reaches the data.',
      'The essay on SolarWinds',
    ],
  ),
  object(
    'livelli',
    'sistemi',
    'machine',
    'laboratori.html#mission-ars-programmandi',
    [
      'I sei livelli di un programma',
      'Dal testo alla macchina: il programma, il processore, la memoria, il sistema operativo, i dispositivi e la scheda madre. La linea accesa è un’istruzione, che parte dalla sua riga di testo e attraversa tutti gli altri livelli.',
      'Ars Programmandi',
    ],
    [
      'The six levels of a program',
      'From the text to the machine: the program, the processor, the memory, the operating system, the devices and the motherboard. The lit line is one instruction, which starts from its line of text and crosses all the other levels.',
      'Ars Programmandi',
    ],
  ),
  object(
    'contagio',
    'sistemi',
    'graph',
    'laboratori.html#mission-ars-cybernetica',
    [
      'Contagio in una rete di macchine',
      'Una macchina colpita ne raggiunge altre finché non viene scoperta. Le colonne scendono di un gradino a ogni passaggio, dalla prima macchina all’ultima; sotto la soglia la catena si interrompe da sola, e gran parte della rete non viene mai raggiunta.',
      'Ars Cybernetica',
    ],
    [
      'Contagion on a network of machines',
      'An infected machine reaches others until it is found out. The columns come down one step at each passage, from the first machine to the last; below the threshold the chain breaks off by itself, and most of the network is never reached.',
      'Ars Cybernetica',
    ],
  ),
  object(
    'lowe',
    'sistemi',
    'graph',
    'laboratori.html#mission-ars-cyberspatii',
    [
      'L’attacco di Lowe in sei messaggi',
      'Tre colonne, tre partecipanti; il tempo scende. A crede di parlare con E, e a ragione; B crede di parlare con A, e si sbaglia. La linea accesa è il numero segreto di B: parte da lui, passa per le mani di E, è aperto da A senza sospetto, e torna a B come prova di un’identità falsa.',
      'Ars Cyberspatii Custodiendi',
    ],
    [
      'Lowe’s attack in six messages',
      'Three columns, three participants; time runs downwards. A believes it is talking to E, and rightly; B believes it is talking to A, and is wrong. The lit line is B’s secret number: it leaves him, passes through the hands of E, is opened by an unsuspecting A, and returns to B as the proof of a false identity.',
      'Ars Cyberspatii Custodiendi',
    ],
  ),
  object(
    'demone',
    'informazione',
    'machine',
    'tema-epistemologia.html',
    [
      'Demone di Maxwell',
      'Un piccolo automa a cavallo della parete osserva le molecole, alza la saracinesca per le veloci e annota ogni decisione su un nastro. Le lente restano a sinistra, le veloci si raccolgono a destra e i due termometri si allontanano.',
      'L’epistemologia della ricerca',
    ],
    [
      'Maxwell’s demon',
      'A small automaton astride the wall watches the molecules, lifts the shutter for the fast ones and records every decision on a tape. The slow ones stay on the left, the fast ones gather on the right and the two thermometers drift apart.',
      'The epistemology of research',
    ],
  ),
  object(
    'canale',
    'informazione',
    'machine',
    'cv.html#fondamenti-ia',
    [
      'Capacità di un canale con rumore',
      'Un’antenna trasmette, l’onda raccoglie rumore, una seconda antenna riceve. In alto, ogni sfera piccola contiene le posizioni in cui può arrivare una stessa parola: quante sfere entrano in quella grande, tanti messaggi si distinguono.',
      'Entropia, codifica e limiti della trasmissione',
    ],
    [
      'Capacity of a noisy channel',
      'One antenna transmits, the wave picks up noise, a second antenna receives. Above, each small sphere holds the positions where a given word may arrive: the number of spheres that fit in the large one is the number of messages that can be told apart.',
      'Entropy, coding and the limits of transmission',
    ],
  ),
  object(
    'huffman',
    'informazione',
    'graph',
    'cv.html#fondamenti-ia',
    [
      'Albero di Huffman sospeso',
      'Un codice ottimo disegnato come una scultura appesa. I simboli frequenti pendono in alto con parole corte, i rari più in basso. Il volume di ogni cubo è proporzionale alla probabilità del simbolo.',
      'Entropia, codifica e limiti della trasmissione',
    ],
    [
      'Hanging Huffman tree',
      'An optimal code drawn as a hanging sculpture. Frequent symbols hang high on short words, rare ones lower down. The volume of each cube is proportional to the probability of its symbol.',
      'Entropy, coding and the limits of transmission',
    ],
  ),
  object(
    'hamming',
    'informazione',
    'state',
    course + '07',
    [
      'Cubo di Hamming',
      'Gli otto vertici sono le parole di tre bit. Le due parole di codice, 000 e 111, occupano vertici opposti; ogni altra parola dista un passo da una sola delle due, e un errore singolo si corregge.',
      'La correzione degli errori nel corso',
    ],
    [
      'Hamming cube',
      'The eight vertices are the words of three bits. The two code words, 000 and 111, sit at opposite corners; every other word is one step from exactly one of them, so a single error can be corrected.',
      'Error correction in the course',
    ],
  ),
  object(
    'coalizioni',
    'informazione',
    'graph',
    'tema-ia-spiegabile.html',
    [
      'Ipercubo delle coalizioni',
      'Con quattro variabili i sottoinsiemi sono sedici, i vertici di un cubo a quattro dimensioni. Il valore di Shapley è una media sui cammini che vanno dall’insieme vuoto a quello completo; uno è acceso.',
      'L’intelligenza artificiale spiegabile',
    ],
    [
      'Hypercube of coalitions',
      'Four variables have sixteen subsets, the vertices of a four-dimensional cube. A Shapley value is an average over the paths from the empty set to the full one; one of them is lit.',
      'Explainable artificial intelligence',
    ],
  ),
  object(
    'kernel',
    'informazione',
    'surface',
    'geometrie.html#decision-surface',
    [
      'Trucco del kernel',
      'Due classi che nessuna retta separa sul piano vengono sollevate su un paraboloide. A quella quota un piano orizzontale le divide.',
      'La superficie di decisione',
    ],
    [
      'Kernel trick',
      'Two classes that no straight line separates on the plane are lifted onto a paraboloid. At that height a horizontal plane divides them.',
      'The decision surface',
    ],
  ),
  object(
    'pseudosfera',
    'informazione',
    'surface',
    'geometrie.html#gaussian-density',
    [
      'Pseudosfera di Fisher',
      'Una superficie a curvatura negativa costante. La famiglia delle gaussiane, misurata con l’informazione di Fisher, ha localmente questa geometria. Nel triangolo tracciato la somma degli angoli resta sotto i 180 gradi.',
      'La campana gaussiana',
    ],
    [
      'Fisher pseudosphere',
      'A surface of constant negative curvature. The family of Gaussians, measured with Fisher information, locally has this geometry. The angles of the triangle drawn on it add up to less than 180 degrees.',
      'The Gaussian bell',
    ],
  ),
  object(
    'attenzione',
    'informazione',
    'state',
    'laboratori.html#mission-ars-inferendi',
    [
      'L’attenzione di un piccolo GPT',
      'Le righe sono le parole di «il cane del vicino», precedute dal segno di inizio; l’altezza di un blocco è il peso con cui una parola ne legge un’altra. La riga accesa è quella di «vicino», che affida a «cane» il 96% della propria attenzione: da lì il modello ricava che il verbo è al singolare.',
      'Ars Inferendi',
    ],
    [
      'The attention of a small GPT',
      'The rows are the words of “il cane del vicino”, the neighbour’s dog, after the start mark; the height of a block is the weight with which one word reads another. The lit row belongs to “vicino”, which gives 96% of its attention to “cane”: there the model finds that the verb is singular.',
      'Ars Inferendi',
    ],
  ),
  object(
    'laghi',
    'informazione',
    'surface',
    'laboratori.html#mission-ars-modellandi',
    [
      'Due laghi e una quota di pesca',
      'L’altezza è il numero dei pesci, un asse è il tempo e l’altro la popolazione iniziale. I due laghi possono sostenere 600 pesci e ne perdono 80 l’anno. Quello che parte da 250 si avvicina a 400; quello che parte da 150 si svuota in meno di cinque anni. La soglia che li separa è a 200.',
      'Ars Modellandi',
    ],
    [
      'Two lakes and one fishing quota',
      'The height is the number of fish, one axis is time and the other the initial stock. Both lakes can support 600 fish and lose 80 a year. The one that starts at 250 approaches 400; the one that starts at 150 is empty in less than five years. The threshold between them is 200.',
      'Ars Modellandi',
    ],
  ),
  object(
    'hopf',
    'quantistica',
    'state',
    'geometrie.html#bloch-sphere',
    [
      'Fibrazione di Hopf',
      'A ogni punto della sfera di Bloch corrisponde un cerchio di stati che differiscono per una fase globale. Proiettati nello spazio, i cerchi si allacciano a due a due e avvolgono tre tori, uno dentro l’altro.',
      'La sfera di Bloch',
    ],
    [
      'Hopf fibration',
      'Each point of the Bloch sphere corresponds to a circle of states that differ by a global phase. Projected into space, the circles are linked in pairs and wrap three tori, one inside another.',
      'The Bloch sphere',
    ],
  ),
  object(
    'fenditura',
    'quantistica',
    'field',
    course + '01',
    [
      'Doppia fenditura',
      'Un’onda piana incontra una parete con due aperture. Le due onde circolari si sovrappongono e sulla parete di fondo le barre crescono dove si rinforzano.',
      'I fondamenti fisici nel corso',
    ],
    [
      'Double slit',
      'A plane wave meets a wall with two openings. The two circular waves overlap, and on the far wall the bars rise where they reinforce each other.',
      'Physical foundations in the course',
    ],
  ),
  object(
    'moebius',
    'quantistica',
    'material',
    'ricerca.html#pub-15',
    [
      'Nastro di Möbius grafenico',
      'Un nastro di grafene chiuso con mezzo giro. Il reticolo a nido d’ape è simmetrico rispetto alla linea mediana e perciò combacia con sé stesso dopo la torsione.',
      'Gli invarianti topologici dei nastri',
    ],
    [
      'Graphene Möbius ribbon',
      'A graphene ribbon closed with a half twist. The honeycomb lattice is symmetric about its midline and therefore matches itself after the turn.',
      'Topological invariants of the ribbons',
    ],
  ),
  object(
    'bloch',
    'quantistica',
    'state',
    'laboratori.html#mission-ars-computandi-quantica',
    [
      'Stato di un qubit sulla sfera di Bloch',
      'Ogni punto della sfera è uno stato puro di un qubit; ai poli stanno |0⟩ e |1⟩. La freccia indica uno stato a 60 gradi dal polo superiore, e i due archi ne misurano gli angoli.',
      'Ars Computandi Quantica',
    ],
    [
      'State of a qubit on the Bloch sphere',
      'Every point of the sphere is a pure state of one qubit, with |0⟩ and |1⟩ at the poles. The arrow marks a state at 60 degrees from the upper pole, and the two arcs measure its angles.',
      'Ars Computandi Quantica',
    ],
  ),
  object(
    'daisyworld',
    'terra',
    'surface',
    'didattica.html#gaia',
    [
      'Daisyworld',
      'Margherite chiare dove il pianeta è caldo, scure dove è freddo. Le prime riflettono la luce, le seconde la assorbono, e insieme tengono la temperatura entro l’intervallo in cui vivono.',
      'L’atlante GAIA',
    ],
    [
      'Daisyworld',
      'Pale daisies where the planet is warm, dark ones where it is cold. The former reflect light, the latter absorb it, and together they hold the temperature within the range in which they live.',
      'The GAIA atlas',
    ],
  ),
  object(
    'regolatore',
    'terra',
    'machine',
    'laboratori.html#mission-ars-cybernetica',
    [
      'Il regolatore di Watt',
      'L’asse gira con la macchina a vapore. Quando la velocità cresce le sfere si aprono, il collare sale e la leva chiude la valvola del vapore; quando la velocità diminuisce la valvola si riapre. La macchina corregge così sé stessa. Maxwell ne studiò la stabilità nel 1868, e da governor, regolatore, Norbert Wiener risalì al greco kybernḗtēs, timoniere, per dare un nome alla cibernetica.',
      'Ars Cybernetica',
    ],
    [
      'Watt’s governor',
      'The spindle turns with the steam engine. When the speed grows the balls open, the collar rises and the lever closes the steam valve; when the speed falls the valve opens again. In this way the engine corrects itself. Maxwell studied its stability in 1868, and from the word governor Norbert Wiener went back to the Greek kybernḗtēs, helmsman, to give cybernetics its name.',
      'Ars Cybernetica',
    ],
  ),
  object(
    'pianeta',
    'terra',
    'surface',
    'didattica.html#geologia-r',
    [
      'La Terra in sezione',
      'Un quarto del pianeta è rimosso. Le linee segnano le profondità alle quali cambia la velocità delle onde sismiche: 660 chilometri, il confine fra mantello e nucleo, il nucleo interno.',
      'Geologia e R',
    ],
    [
      'The Earth in section',
      'A quarter of the planet is removed. The lines mark the depths at which the speed of seismic waves changes: 660 kilometres, the boundary between mantle and core, the inner core.',
      'Geology and R',
    ],
  ),
  object(
    'lorenz',
    'terra',
    'curve',
    'geometrie.html#entropy-trace',
    [
      'Attrattore di Lorenz',
      'La traiettoria di un modello minimo di convezione atmosferica. Gira attorno a due lobi e passa dall’uno all’altro senza tornare su un punto già visitato.',
      'La traccia di entropia',
    ],
    [
      'Lorenz attractor',
      'The trajectory of a minimal model of atmospheric convection. It winds around two lobes and moves from one to the other without returning to a point already visited.',
      'The entropy trace',
    ],
  ),
  object(
    'terreno',
    'terra',
    'surface',
    'laboratori.html#mission-geostat-lab',
    [
      'Dai campioni alla superficie',
      'Dodici quote simulate, segnate dagli spilli, e la superficie stimata a partire da esse. L’angolo aperto mostra le sole misure; altrove la superficie passa per ogni spillo.',
      'GeoStat Lab',
    ],
    [
      'From samples to a surface',
      'Twelve simulated elevations, marked by the pins, and the surface estimated from them. The open corner shows the measurements alone; elsewhere the surface passes through every pin.',
      'GeoStat Lab',
    ],
  ),
  object(
    'primi',
    'saggi',
    'graph',
    essays.ia + '#pensiero-annuncio',
    [
      'Scala dei numeri primi',
      'Una scala a chiocciola con un gradino per ogni numero fino a 100. Il piano si alza soltanto sui numeri primi: venticinque alzate in cinque giri. Il corrimano segue il logaritmo integrale, che ne stima il conteggio.',
      'Quanti primi fino a cento',
    ],
    [
      'Staircase of the primes',
      'A spiral staircase with one tread for each number up to 100. The level rises only at prime numbers: twenty-five risers in five turns. The handrail follows the logarithmic integral, which estimates their count.',
      'How many primes up to one hundred',
    ],
  ),
  object(
    'zeta',
    'saggi',
    'surface',
    essays.ia + '#capitolo-5',
    [
      'Paesaggio della funzione zeta',
      'Il modulo della funzione zeta sopra la striscia critica. La linea centrale è la retta critica; i cinque pozzi segnati sono i primi zeri, da 14,13 a 32,94.',
      'La ragione di quella radice',
    ],
    [
      'Landscape of the zeta function',
      'The modulus of the zeta function above the critical strip. The central line is the critical line; the five marked wells are the first zeros, from 14.13 to 32.94.',
      'The reason for that square root',
    ],
  ),
  object(
    'bronchi',
    'saggi',
    'fractal',
    essays.rami + '#capitolo-4',
    [
      'Albero bronchiale',
      'Ogni biforcazione ruota di circa un quarto di giro rispetto alla precedente. In questo modo i rami si distribuiscono nel volume del torace.',
      'Come un bronco raggiunge la terza dimensione',
    ],
    [
      'Bronchial tree',
      'Each fork is turned by about a quarter turn with respect to the previous one. In this way the branches spread through the volume of the chest.',
      'How a bronchus reaches the third dimension',
    ],
  ),
  object(
    'romanesco',
    'saggi',
    'fractal',
    essays.rami + '#capitolo-3',
    [
      'Broccolo romanesco',
      'Centonovanta cime disposte su un cono secondo l’angolo aureo. Ciascuna porta a sua volta un avvolgimento a spirale; osservando dall’alto si contano le famiglie di spirali.',
      'Da una gemma alla chioma del faggio',
    ],
    [
      'Romanesco',
      'One hundred and ninety florets arranged on a cone by the golden angle. Each carries a spiral of its own; from above you can count the families of spirals.',
      'From a bud to the crown of the beech',
    ],
  ),
  object(
    'aggregato',
    'saggi',
    'fractal',
    essays.rami + '#capitolo-6',
    [
      'Aggregato per diffusione',
      'Millecinquecento particelle vagano a caso e si fissano al primo contatto. I rami esterni intercettano le nuove arrivate e lasciano vuote le insenature.',
      'Da dove vengono i sei bracci di una stella di neve',
    ],
    [
      'Diffusion-limited aggregate',
      'Fifteen hundred particles wander at random and stick at the first contact. The outer branches intercept the newcomers and leave the inlets empty.',
      'Where the six arms of a snow star come from',
    ],
  ),
  object(
    'conca',
    'saggi',
    'surface',
    essays.equilibrio + '#capitolo-9',
    [
      'Conca dell’energia',
      'L’energia totale di un oscillatore smorzato sopra il piano di posizione e velocità. La traiettoria scende a spirale fino alla quiete e la sua quota non risale mai.',
      'La mappa degli stati',
    ],
    [
      'Bowl of energy',
      'The total energy of a damped oscillator above the plane of position and velocity. The trajectory spirals down to rest and its height never increases.',
      'The map of states',
    ],
  ),
  object(
    'roche',
    'spazio',
    'surface',
    'ricerca.html#pub-10',
    [
      'Potenziale di Roche',
      'Il potenziale di due corpi visto dal riferimento che ruota con loro. Le cinque aste segnano i punti di Lagrange: tre valichi sulla retta che unisce i corpi, due sommità ai vertici dei triangoli equilateri.',
      'Lo studio sugli asteroidi pericolosi',
    ],
    [
      'Roche potential',
      'The potential of two bodies seen from the frame that rotates with them. The five rods mark the Lagrange points: three passes along the line joining the bodies, two summits at the vertices of the equilateral triangles.',
      'The study on hazardous asteroids',
    ],
  ),
  object(
    'flamm',
    'spazio',
    'surface',
    'manifold.html',
    [
      'Paraboloide di Flamm',
      'La geometria dello spazio attorno a una massa che non ruota. Sulla superficie corrono l’anello in cui la luce può orbitare, l’ultima orbita circolare stabile e una traiettoria che avanza a ogni giro senza richiudersi.',
      'Uno sguardo alla topologia',
    ],
    [
      'Flamm’s paraboloid',
      'The geometry of space around a mass that does not rotate. The surface carries the ring in which light can orbit, the last stable circular orbit and a path that advances at every turn without closing.',
      'An introduction to topology',
    ],
  ),
  object(
    'telescopio',
    'spazio',
    'machine',
    'cv.html#esperienza',
    [
      'Telescopio a specchio segmentato',
      'Diciotto esagoni lavorano come una sola superficie riflettente. Tre aste reggono lo specchio secondario; sotto, cinque strati separano gli strumenti dal calore del Sole.',
      'L’esperienza nell’optoelettronica',
    ],
    [
      'Segmented-mirror telescope',
      'Eighteen hexagons work as a single reflecting surface. Three struts hold the secondary mirror; below, five layers shield the instruments from the heat of the Sun.',
      'My work in optoelectronics',
    ],
  ),
  object(
    'asteroide',
    'spazio',
    'curve',
    'ricerca.html#pub-10',
    [
      'Asteroide e la sua orbita',
      'Un corpo irregolare percorre un’ellisse che ha il Sole in un fuoco. Nel punto più vicino passa all’interno dell’orbita terrestre, il cerchio bianco.',
      'Lo studio sugli asteroidi pericolosi',
    ],
    [
      'An asteroid and its orbit',
      'An irregular body follows an ellipse with the Sun at one focus. At its closest it passes inside the Earth’s orbit, the white circle.',
      'The study on hazardous asteroids',
    ],
  ),
  object(
    'respiro',
    'corpo',
    'curve',
    'cv.html#percorso-vinyasa',
    [
      'La corona del respiro',
      'Un giro del primo saluto al sole. La corona sale a ogni inspirazione e scende a ogni espirazione, e ogni figura sta dove finisce il suo movimento. Le cinque onde sono i respiri tenuti nel cane a testa in giù.',
      'Il percorso nel Vinyasa',
    ],
    [
      'The crown of the breath',
      'One round of the first sun salutation. The crown rises with every breath in and falls with every breath out, and each figure stands where its movement ends. The five ripples are the breaths held in the downward-facing dog.',
      'My path through Vinyasa',
    ],
  ),
  object(
    'fuso',
    'corpo',
    'curve',
    'laboratori.html#mission-ars-fabulandi',
    [
      'Il fuso di Necessità',
      'Otto fusaioli incastrati come ciotole, attraversati da un’asta che regge il cielo. Il primo porta le stelle fisse, l’ottavo la Luna, e ogni orlo ha una larghezza diversa. Su ciascuno sta una Sirena che canta una sola nota; le otto note formano un accordo. Un quarto è tolto per mostrarne l’interno.',
      'Ars Fabulandi et Philosophandi',
    ],
    [
      'The spindle of Necessity',
      'Eight whorls nested like bowls, crossed by a shaft that holds up the sky. The first carries the fixed stars, the eighth the Moon, and every rim has its own breadth. On each stands a Siren who sings a single note; the eight notes make one chord. A quarter is removed to show the inside.',
      'Ars Fabulandi et Philosophandi',
    ],
  ),
];
export const objectImage = id => 'media/images/oggetti/' + id.slice('oggetto-'.length) + '.webp';

/** The picture of an object, which opens the 3D viewer. */
export function objectFigure(model, lang) {
  const { name, description } = model[lang],
    image = objectImage(model.id);
  return `<a class="mesh-figure" data-object-mesh="${model.id}" href="${image}" aria-haspopup="dialog" aria-label="${e(name)} · ${lang === 'en' ? 'Explore in 3D' : 'Esplora in 3D'}">
          <img src="${image}" width="1440" height="960" alt="${e(description)}" loading="lazy" decoding="async">
          <span class="mesh-caption"><strong>${e(name)}</strong><span>3D ↗</span></span></a>`;
}

export function objectCollection(data) {
  const lang = data.language === 'en' ? 'en' : 'it',
    en = lang === 'en';
  const card = model => {
    const { description, related } = model[lang],
      { discipline } = objectGroups.find(g => g.key === model.group);
    return `<article id="${model.id}" data-hue="${objectHue(model.id.slice(8))}" class="mesh-study object-study" ${atlasTags(model.id, discipline, model.family)}>
        ${objectFigure(model, lang)}
        <p>${e(description)}</p>
        <details>
          <summary>${en ? 'Model and equation' : 'Modello e formula'}</summary>
          ${objectEquation(model.id, lang)}
          <a class="text-link" href="${e(model.href)}">${e(related)} ↗</a>
        </details>
      </article>`;
  };
  return `<section class="mesh-collection object-collection" id="oggetti" aria-labelledby="oggetti-title">
      <div class="object-opening">
        <h2 id="oggetti-title">${en ? 'Objects by theme' : 'Oggetti per tema'}</h2>
        <p>${
          en
            ? 'These objects are built from the themes of teaching, research and the essays. Open one to turn it, change its rendering or place two side by side; each card states what the model shows and where it simplifies.'
            : 'Questi oggetti sono costruiti a partire dai temi della didattica, della ricerca e dei saggi. Aprine uno per ruotarlo, cambiarne la resa o accostarne due; ogni scheda dichiara che cosa mostra il modello e dove semplifica.'
        }</p>
        <nav aria-label="${en ? 'Themes of the objects' : 'Temi degli oggetti'}">${objectGroups
          .map(g => `<a href="geometrie.html#oggetti-${g.key}">${e(g[lang])} ↓</a>`)
          .join('')}</nav>
      </div>
      ${objectGroups
        .map(
          g => `<section class="mesh-group" id="oggetti-${g.key}">
              <h3>${e(g[lang])}</h3>
              <p class="object-intro">${e(g.intro[lang])}</p>
              <div class="object-studies">${objectCatalog
                .filter(m => m.group === g.key)
                .map(card)
                .join('')}</div>
            </section>`,
        )
        .join('')}
    </section>`;
}
