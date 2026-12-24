// Formule dei modelli, nelle coordinate locali precedenti alla proiezione.
export function meshEquation(id, language = 'it') {
  const en = language === 'en';
  const t = (it, english) => (en ? english : it);
  const n = value => '<mn>' + String(value).replace('.', en ? '.' : ',') + '</mn>';
  const v = name => '<mi>' + name + '</mi>';
  const op = text => '<mo>' + text + '</mo>';
  const row = body => '<mrow>' + body + '</mrow>';
  const par = body => row(op('(') + body + op(')'));
  const pow = (base, power) => '<msup>' + row(base) + row(power) + '</msup>';
  const sub = (base, index) => '<msub>' + base + row(index) + '</msub>';
  const frac = (a, b) => '<mfrac>' + row(a) + row(b) + '</mfrac>';
  const sqrt = body => '<msqrt>' + body + '</msqrt>';
  const abs = body => row(op('|') + body + op('|'));
  const square = a => pow(a, n(2));
  const eq = op('='),
    plus = op('+'),
    minus = op('−');
  const x = v('x'),
    y = v('y'),
    z = v('z'),
    r = v('r'),
    u = v('u'),
    time = v('t');
  const theta = v('θ'),
    phi = v('φ'),
    k = v('k'),
    m = v('m'),
    d = v('d');
  let formula, description;
  switch (id) {
    case 'basalto': {
      const distance = index => op('‖') + v('p') + minus + sub(v('p'), v(index)) + op('‖');
      formula = distance('i') + op('≤') + distance('j');
      description = t(
        'Ogni colonna nasce da una cella di Voronoi. Il punto p è almeno altrettanto vicino al sito i quanto a ogni altro sito j.',
        'Each column starts as a Voronoi cell. Point p is at least as close to site i as to any other site j.',
      );
      break;
    }
    case 'cresta':
      formula = v('h') + eq + sub(v('h'), n(0)) + pow(par(n(1) + minus + abs(u)), n(1.68));
      description = t(
        'Profilo di base del versante prima di aggiungere pieghe e irregolarità. La coordinata u vale zero sul crinale e ±1 ai margini.',
        'Base slope profile before folds and roughness are added. The coordinate u is zero at the ridge and ±1 at the edges.',
      );
      break;
    case 'dune':
      formula = v('G') + par(time) + eq + pow(v('e'), minus + square(par(frac(time, v('s')))));
      description = t(
        'Ogni duna usa una campana gaussiana. La larghezza s cambia ai due lati della cresta.',
        'Each dune uses a Gaussian bell. Its width s changes on either side of the crest.',
      );
      break;
    case 'arco':
      formula = pow(abs(x), n(3.63)) + plus + pow(abs(y), n(3.63)) + eq + n(1);
      description = t(
        'Una superellisse definisce la sezione della volta in coordinate normalizzate. La scala orizzontale agisce sia sull’arco sia sugli scogli.',
        'A superellipse defines the arch cross section in normalised coordinates. Horizontal scaling affects both the arch and the rocks.',
      );
      break;
    case 'frangente': {
      const sum = '<munderover>' + op('∑') + row(k + eq + n(0)) + n(3) + '</munderover>';
      const choose = par('<mfrac linethickness="0">' + n(3) + k + '</mfrac>');
      formula =
        v('B') +
        par(time) +
        eq +
        sum +
        choose +
        pow(par(n(1) + minus + time), n(3) + minus + k) +
        pow(time, k) +
        sub(v('P'), k);
      description = t(
        'Quattro punti di controllo P definiscono ogni tratto cubico di Bézier del profilo dell’onda.',
        'Four control points P define each cubic Bézier segment of the wave profile.',
      );
      break;
    }
    case 'costa': {
      const wp = v('℘') + par(v('w'));
      formula = z + eq + sqrt(frac(v('π'), n(2))) + v('ln') + abs(frac(wp + minus + v('e'), wp + plus + v('e')));
      description = t(
        'La quota dipende dalla funzione di Weierstrass ℘ sul toro quadrato, con e = ℘(½). Aumentando le suddivisioni si infittisce la maglia.',
        'Height depends on the Weierstrass function ℘ on a square torus, with e = ℘(½). Increasing the subdivisions refines the mesh.',
      );
      break;
    }
    case 'elicoide':
      formula = z + eq + n(0.607) + v('p') + theta;
      description = t(
        'La quota z cresce con l’angolo θ in radianti. Il passo relativo p vale 1 al 100% e ½ al 50%.',
        'Height z increases with angle θ in radians. Relative pitch p is 1 at 100% and ½ at 50%.',
      );
      break;
    case 'catenoide':
      formula = r + eq + v('cosh') + par(z);
      description = t(
        'La formula descrive il profilo iniziale a 0°. Il raggio minimo vale uno. Aprendo la cucitura si percorre la famiglia associata di superfici minime.',
        'This profile describes the initial surface at 0°, with minimum radius one. Opening the seam traces the associated family of minimal surfaces.',
      );
      break;
    case 'trifoglio':
      formula = r + par(time) + eq + n(2) + plus + n(0.95) + v('cos') + par(n(3) + time);
      description = t(
        'La distanza della linea centrale dall’asse oscilla tre volte in due giri. Il cursore modifica il raggio del tubo attorno a questa linea.',
        'The distance from the centreline to the axis oscillates three times in two turns. The slider changes the tube radius around this line.',
      );
      break;
    case 'interferenza':
      formula =
        v('A') +
        par(d + op(',') + phi) +
        eq +
        frac(v('cos') + par(n(3.54) + d + minus + phi), sqrt(n(1) + plus + n(0.39) + square(d)));
      description = t(
        'Onda normalizzata a distanza d e fase φ. Le sorgenti sono in fase. Al 100% hanno la stessa ampiezza, allo 0% resta solo la prima.',
        'Normalised wave at distance d and phase φ. The sources are in phase. At 100% their amplitudes are equal, at 0% only the first remains.',
      );
      break;
    case 'buca':
      formula =
        v('V') + eq + n(0.57) + op('[') + square(par(square(x) + minus + n(1))) + plus + n(1.2) + square(y) + op(']');
      description = t(
        'Energia potenziale con minimi in (−1, 0) e (1, 0). Il punto di contatto della sfera segue la traiettoria lungo y = 0 e passa per la sella all’origine.',
        'Potential energy with minima at (−1, 0) and (1, 0). The sphere’s contact point follows a path along y = 0 through the saddle at the origin.',
      );
      break;
    case 'membrana':
      formula =
        z +
        eq +
        n(0.86) +
        sub(v('J'), m) +
        par(sub(v('j'), m + op(',') + n(2)) + r) +
        v('cos') +
        par(m + theta) +
        v('cos') +
        phi;
      description = t(
        'Il secondo zero positivo della funzione di Bessel fissa il bordo. Il modo ha m diametri nodali e un cerchio nodale interno. La fase φ regola l’oscillazione.',
        'The second positive Bessel zero fixes the rim. The mode has m nodal diameters and one interior nodal circle. Phase φ controls the oscillation.',
      );
      break;
    case 'vortice':
      formula = v('h') + par(r) + eq + n(1.4) + minus + frac(v('D'), n(1) + plus + square(par(r + op('/') + n(1.03))));
      description = t(
        'Profilo radiale prima delle increspature a spirale. D misura l’abbassamento del centro rispetto alla quota di riferimento 1,4.',
        'Radial profile before the spiral ripples are added. D measures the central drop from the reference height of 1.4.',
      );
      break;
    default:
      return '';
  }
  return (
    '<div class="mesh-equation"><div class="mesh-formula"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block">' +
    row(formula) +
    '</math></div><p>' +
    description +
    '</p></div>'
  );
}
