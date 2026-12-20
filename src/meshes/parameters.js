// Parametri in unità del modello o in percentuale rispetto alla vista iniziale.
function meshParameter(id, lang='it') {
  function range(it,en,min,max,step,value,unit='',motion={}) {
    return {label:lang === 'en' ? en : it,min,max,step,value,unit,...motion};
  }
  switch (id) {
    case 'basalto': return range('Altezza delle colonne','Column height',50,150,1,100,'%');
    case 'cresta': return range('Scala verticale','Vertical scale',25,175,1,100,'%');
    case 'dune': return range('Inclinazione delle dune','Dune tilt',-30,30,1,0,'°');
    case 'arco': return range('Larghezza dell’arco','Arch width',60,145,1,100,'%');
    case 'frangente': return range('Sporgenza della cresta','Crest overhang',-40,40,1,0,'%');
    case 'costa': return range('Suddivisioni per quadrante','Subdivisions per quadrant',4,20,2,12);
    case 'elicoide': return range('Passo dell’elicoide','Helicoid pitch',30,170,1,100,'%');
    case 'catenoide': return range('Catenoide → elicoide','Catenoid → helicoid',0,90,1,0,'°');
    case 'trifoglio': return range('Raggio del tubo','Tube radius',35,135,1,100,'%');
    case 'interferenza': return range('Ampiezza della seconda sorgente','Second source amplitude',
      0,100,1,100,'%',{vibrate:true,duration:2.4});
    case 'buca': return range('Tempo nel ciclo','Time in cycle',0,100,.1,0,'%',{loop:true,duration:7});
    case 'membrana': return range('Diametri nodali','Nodal diameters',0,6,1,2,'',{vibrate:true,duration:2.4});
    case 'vortice': return range('Profondità del vortice','Vortex depth',1.25,5.25,.05,3.85);
    default: return null;
  }
}

// La famiglia associata è C cos(α) + H sin(α), con H_u = C_v e H_v = −C_u.
// Al primo grado di apertura la cucitura diventa una coppia di bordi liberi.
function associatedCatenoid(alpha, base) {
  const {sin,cos,sinh,cosh,PI} = Math;
  const c = cos(alpha), s = sin(alpha), ca = cos(.87), sa = sin(.87);
  const verts = [], faces = [], edges = [];
  const n = 52, m = 30;
  for (let j = 0; j <= m; j++) {
    const v = (j/m-.5)*3.2;
    for (let i = 0; i <= n; i++) {
      const u = 2*PI*i/n;
      const x = c*cosh(v)*cos(u) + s*sinh(v)*sin(u);
      const y = c*cosh(v)*sin(u) - s*sinh(v)*cos(u);
      const z = c*v + s*(u-PI);
      const a = verts.push([x*ca+z*sa,y,-x*sa+z*ca])-1;
      if (i) edges.push([a-1,a,j===0 || j===m ? 3 : 1]);
      if (j) edges.push([a-n-1,a,i===0 || i===n ? 3 : 1]);
      if (i && j) faces.push([a-n-2,a-n-1,a,a-1]);
    }
  }
  return {...base,verts,faces,edges};
}

// Modo (m,2) di una membrana con bordo fisso. Secondo zero positivo di J_m.
// La serie di Bessel si valuta una sola volta per anello, centro compreso.
function vibratingMembrane(base, m, phase) {
  const zeros = [5.520078110286311,7.015586669815619,8.417244140399865,
    9.76102312998167,11.06470948850118,12.33860419746694,13.58929017054122];
  const amplitude = .86*Math.cos(phase);
  const rings = Array.from({length:29}, (_,i) => {
    if (i===28) return 0;
    const z = zeros[m]*i/28;
    let term = 1;
    for (let k=1; k<=m; k++) term *= z/(2*k);
    let sum = term;
    for (let k=1; k<=36; k++) {
      term *= -z*z/(4*k*(m+k));
      sum += term;
    }
    return amplitude*sum;
  });
  const verts = base.verts.map(([x,y],i) => {
    const ring = i===base.verts.length-1 ? 0 : 1+Math.floor(i/64);
    return [x,y,rings[ring]*Math.cos(m*2*Math.PI*(i%64)/64)];
  });
  return {...base,verts};
}

// V(x,0) = .57 (x²−1)². Per massa unitaria e ampiezza A > √2, l'energia
// supera la sella. La sostituzione x=A cos(θ) regolarizza i punti di inversione.
// Si tabula il tempo lungo mezza orbita e si usa la simmetria per il ritorno.
const wellPosition = (() => {
  const A = 1.5, steps = 512, times = [0];
  for (let i=0; i<steps; i++) {
    const x = A*Math.cos(Math.PI*(i+.5)/steps);
    times.push(times[i]+1/Math.sqrt(1.14*(A*A+x*x-2)));
  }
  return fraction => {
    const t = 2*Math.min(fraction,1-fraction)*times[steps];
    let i = 1;
    while (times[i]<t) i++;
    const k = i-1+(t-times[i-1])/(times[i]-times[i-1]);
    return A*Math.cos(Math.PI*k/steps);
  };
})();

function particleOnWell(base, fraction) {
  const x = wellPosition(fraction), z = .57*(x*x-1)**2;
  const verts = base.verts.slice(), faces = base.faces.slice(), edges = base.edges.slice();
  const radius = .084, n = 16, m = 10;
  // La normale al potenziale evita che la sfera affondi sui tratti ripidi.
  // Il polo inferiore coincide sempre con il punto della traiettoria.
  const slope = 2.28*x*(x*x-1), norm = Math.hypot(1,slope);
  const point = (u,v,h) => [x+(u-slope*h)/norm,v,z+(slope*u+h)/norm];
  const north = verts.push(point(0,0,2*radius))-1;
  for (let j=1; j<m; j++) {
    const angle = Math.PI*j/m, r = radius*Math.sin(angle);
    const start = verts.length;
    for (let i=0; i<n; i++) {
      const t = 2*Math.PI*i/n;
      const a = verts.push(point(r*Math.cos(t),r*Math.sin(t),radius*(1+Math.cos(angle))))-1;
      const b = start+(i+1)%n;
      faces.push(j===1 ? [north,a,b] : [a-n,a,b,b-n]);
      edges.push([a,b,3],[j===1 ? north : a-n,a,3]);
    }
  }
  const south = verts.push([x,0,z])-1;
  for (let i=0; i<n; i++) {
    const a = south-n+i, b = south-n+(i+1)%n;
    faces.push([south,b,a]);
    edges.push([a,south,3]);
  }
  return {...base,verts,faces,edges};
}

// La fase è una frazione di periodo. La geometria di riferimento, se fornita
// dal pannello, rimane immutata anche dopo più cicli di animazione.
function makeParametricMesh(id, value, phase=0, reference) {
  const spec = meshParameter(id);
  if (!spec) return makeMesh(id);
  const {sin,cos,PI} = Math;
  const t = Number.isFinite(phase) ? 2*PI*(phase%1) : 0;
  const p = Number.isFinite(value) ? Math.min(spec.max,Math.max(spec.min,value)) : spec.value;
  if (id==='costa') return makeMesh(id,2*Math.round(p/2));
  if (id==='vortice') return makeMesh(id,p);
  const base = reference || makeMesh(id);
  if (id==='buca') return particleOnWell(base,p/100);
  if (p===spec.value && (!spec.vibrate || !t)) return base;
  if (id==='catenoide') return associatedCatenoid(p*PI/180,base);
  if (id==='membrana') return vibratingMembrane(base,Math.round(p),t);
  const factor = p/100;
  const verts = base.verts.map(([x,y,z],i) => {
    switch (id) {
      case 'basalto':
      case 'cresta': return [x,y,z*factor];
      case 'arco': return [x*factor,y,z];
      case 'dune': return [x,y+z*Math.tan(p*PI/180),z];
      case 'frangente': return [x,y-factor*z*z/4,z];
      case 'elicoide': {
        // Si cambia soltanto la componente parallela all'asse inclinato.
        const s = sin(1.03), c = cos(1.03), d = (x*s+z*c)*(factor-1);
        return [x+d*s,y,z+d*c];
      }
      case 'trifoglio': {
        const a = 2*PI*(i%132)/132, r = 2+.95*cos(3*a);
        const center = [r*cos(2*a),r*sin(2*a),.95*sin(3*a)];
        return [x,y,z].map((v,j) => center[j]+factor*(v-center[j]));
      }
      case 'interferenza': {
        const wave = d => cos(3.54*d-t)/Math.sqrt(1+.39*d*d);
        return [x,y,1.42*(wave(Math.hypot(x-1.98,y))+factor*wave(Math.hypot(x+1.98,y)))];
      }
    }
  });
  return {...base,verts};
}
