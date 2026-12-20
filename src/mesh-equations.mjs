// Formule dei modelli, nelle coordinate locali precedenti alla proiezione.
export function meshEquation(id,language='it') {
  const en = language==='en';
  const t = (it,english) => en ? english : it;
  const n = value => '<mn>'+String(value).replace('.',en ? '.' : ',')+'</mn>';
  const v = name => '<mi>'+name+'</mi>';
  const op = text => '<mo>'+text+'</mo>';
  const row = body => '<mrow>'+body+'</mrow>';
  const par = body => row(op('(')+body+op(')'));
  const pow = (base,power) => '<msup>'+row(base)+row(power)+'</msup>';
  const sub = (base,index) => '<msub>'+base+row(index)+'</msub>';
  const frac = (a,b) => '<mfrac>'+row(a)+row(b)+'</mfrac>';
  const sqrt = body => '<msqrt>'+body+'</msqrt>';
  const abs = body => row(op('|')+body+op('|'));
  const square = a => pow(a,n(2));
  const eq = op('='), plus = op('+'), minus = op('−');
  const x = v('x'), y = v('y'), z = v('z'), r = v('r'), u = v('u'), time = v('t');
  const theta = v('θ'), phi = v('φ'), k = v('k'), m = v('m'), d = v('d');
  let formula, description;
  switch (id) {
    case 'basalto': {
      const distance = index => op('‖')+v('p')+minus+sub(v('p'),v(index))+op('‖');
      formula = distance('i')+op('≤')+distance('j');
      description = t('Ogni colonna nasce da una cella di Voronoi. Il punto p è almeno altrettanto vicino al sito i quanto a ogni altro sito j.',
        'Each column starts as a Voronoi cell. Point p is at least as close to site i as to any other site j.');
      break;
    }
    case 'cresta':
      formula = v('h')+eq+sub(v('h'),n(0))+pow(par(n(1)+minus+abs(u)),n(1.68));
      description = t('Profilo di base del versante. La quota scende dal crinale, dove u vale zero, fino ai margini.',
        'Base slope profile. Height falls from the ridge, where u is zero, to either edge.');
      break;
    case 'dune':
      formula = v('G')+par(time)+eq+pow(v('e'),minus+square(par(frac(time,v('s')))));
      description = t('Ogni duna usa una campana gaussiana. La larghezza s cambia ai due lati della cresta.',
        'Each dune uses a Gaussian bell. Its width s changes on either side of the crest.');
      break;
    case 'arco':
      formula = pow(abs(x),n(3.63))+plus+pow(abs(y),n(3.63))+eq+n(1);
      description = t('Una superellisse definisce la sezione della volta prima delle irregolarità della roccia.',
        'A superellipse defines the arch cross section before the rock surface is roughened.');
      break;
    case 'frangente': {
      const sum = '<munderover>'+op('∑')+row(k+eq+n(0))+n(3)+'</munderover>';
      const choose = par('<mfrac linethickness="0">'+n(3)+k+'</mfrac>');
      formula = v('B')+par(time)+eq+sum+choose+pow(par(n(1)+minus+time),n(3)+minus+k)+pow(time,k)+sub(v('P'),k);
      description = t('Quattro punti di controllo P definiscono ogni tratto cubico di Bézier del profilo dell’onda.',
        'Four control points P define each cubic Bézier segment of the wave profile.');
      break;
    }
    case 'costa': {
      const wp = v('℘')+par(v('w'));
      formula = z+eq+sqrt(frac(v('π'),n(2)))+v('ln')+abs(frac(wp+minus+v('e'),wp+plus+v('e')));
      description = t('Quota della superficie di Costa. ℘ è la funzione di Weierstrass sul toro quadrato ed e è il suo valore in ½.',
        'Height on Costa’s surface. ℘ is the Weierstrass function on the square torus and e is its value at ½.');
      break;
    }
    case 'elicoide':
      formula = z+eq+n(.607)+theta;
      description = t('Alla regolazione iniziale la quota lungo l’asse cresce di 0,607 unità per radiante.',
        'At the default pitch, height along the axis increases by 0.607 units per radian.');
      break;
    case 'catenoide':
      formula = r+eq+v('cosh')+par(z);
      description = t('Una catenaria ruota attorno all’asse z. Il raggio minimo vale uno e si trova a quota zero.',
        'A catenary rotates about the z axis. The minimum radius is one at height zero.');
      break;
    case 'trifoglio':
      formula = r+par(time)+eq+n(2)+plus+n(.95)+v('cos')+par(n(3)+time);
      description = t('Il raggio della linea centrale oscilla tre volte mentre il nodo compie due giri attorno all’asse.',
        'The centreline radius oscillates three times as the knot winds twice around the axis.');
      break;
    case 'interferenza':
      formula = v('A')+par(d)+eq+frac(v('cos')+par(n(3.54)+d+minus+phi),sqrt(n(1)+plus+n(.39)+square(d)));
      description = t('Contributo normalizzato di una sorgente a distanza d e fase φ. La superficie somma le due onde con le rispettive ampiezze.',
        'Normalised contribution of a source at distance d and phase φ. The surface adds the two waves with their respective amplitudes.');
      break;
    case 'buca':
      formula = v('V')+eq+n(.57)+op('[')+square(par(square(x)+minus+n(1)))+plus+n(1.2)+square(y)+op(']');
      description = t('Energia potenziale. I minimi si trovano in (−1, 0) e (1, 0). L’origine è un punto di sella.',
        'Potential energy. The minima lie at (−1, 0) and (1, 0). The origin is a saddle point.');
      break;
    case 'membrana':
      formula = z+op('∝')+sub(v('J'),m)+par(sub(v('j'),m+op(',')+n(2))+r)+v('cos')+par(m+theta)+v('cos')+phi;
      description = t('Il secondo zero della funzione di Bessel fissa il bordo. Il modo ha m diametri nodali e un cerchio nodale interno. La fase φ regola l’oscillazione.',
        'The second Bessel zero fixes the rim. The mode has m nodal diameters and one interior nodal circle. Phase φ controls the oscillation.');
      break;
    case 'vortice':
      formula = v('h')+par(r)+eq+n(1.4)+minus+frac(v('D'),n(1)+plus+square(par(r+op('/')+n(1.03))));
      description = t('Profilo radiale prima delle increspature a spirale. D controlla la profondità del centro.',
        'Radial profile before the spiral ripples are added. D controls the depth at the centre.');
      break;
    default: return '';
  }
  return '<div class="mesh-equation"><div class="mesh-formula"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block">'+
    row(formula)+'</math></div><p>'+description+'</p></div>';
}
