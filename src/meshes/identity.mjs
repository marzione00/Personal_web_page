// Le miniature del profilo usano lo stesso buffer di profondità del basalto.
const {sin, cos, exp, PI} = Math;
const tau = 2*PI;
export const portraitSize = 144;

function scene(yaw, pitch) {
  return {verts:[], faces:[], edges:[], yaw, pitch, stroke:2.2};
}

// Sample the surface more finely than its visible grid. Zero skips a line.
function surface(mesh, nx, ny, point, horizontal, vertical) {
  const first = mesh.verts.length, stride = nx+1;
  for (let j=0; j<=ny; j++) {
    for (let i=0; i<=nx; i++) {
      const a = first+j*stride+i;
      mesh.verts.push(point(i/nx,j/ny));
      if (i<nx && j<ny) mesh.faces.push([a,a+1,a+stride+1,a+stride]);
      if (i<nx && horizontal(j)) mesh.edges.push([a,a+1,horizontal(j)]);
      if (j<ny && vertical(i)) mesh.edges.push([a,a+stride,vertical(i)]);
    }
  }
}

function orbita() {
  const m = scene(.2,.32);
  surface(m,64,32,(u,v)=>{
    const lat = (v-.5)*PI, a = u*tau;
    return [cos(a)*cos(lat),sin(a)*cos(lat),sin(lat)];
  }, j=>j%4===0 ? 2 : 0, i=>i%4===0 ? 2 : 0);
  const ring = a => [1.50*cos(a)*cos(.48),1.50*sin(a),1.50*cos(a)*sin(.48)];
  const start = m.verts.length;
  for (let i=0; i<128; i++) {
    m.verts.push(ring(tau*i/128));
    m.edges.push([start+i,start+(i+1)%128,3]);
  }
  const [x,y,z] = ring(-.58);
  surface(m,16,8,(u,v)=>{
    const r = .119*sin(PI*v);
    return [x+r*cos(tau*u),y+r*sin(tau*u),z+.119*cos(PI*v)];
  }, ()=>3, ()=>3);
  return m;
}

function gauss() {
  const m = scene(.68,.46);
  const grid = i=>i===0 || i===40 ? 3 : i%4===0 ? 2 : 0;
  surface(m,40,40,(u,v)=>{
    const x = 2*u-1, y = 2*v-1;
    return [x,y,1.64*exp(-3.9*(x*x+y*y))];
  },grid,grid);
  return m;
}

// Sezioni ellittiche lungo il profilo dei segmenti anatomici. Ogni riga
// indica il centro (x, y, z) e i due semiassi. Il primo segue la normale
// al profilo, il secondo corre in profondità.
function volume(m, sections, broad=false) {
  // Gli anelli intermedi raccordano le sezioni senza infittire la maglia.
  const rings = [];
  const rows = sections.map(([x,y,z,r,d=r])=>[x,y,z,r,d]);
  for (let j=0; j<rows.length-1; j++) {
    const a=rows[j-1] || rows[j], b=rows[j], c=rows[j+1], d=rows[j+2] || c;
    for (let k=0; k<4; k++) {
      const t=k/4;
      rings.push(b.map((v,i)=>v+.5*t*(c[i]-a[i]+t*(2*a[i]-5*v+4*c[i]-d[i]+t*(d[i]-a[i]+3*(v-c[i]))))));
    }
  }
  rings.push(rows.at(-1));
  surface(m,16,rings.length-1,(u,v)=>{
    const i = Math.round(v*(rings.length-1));
    const [x,y,z,r,d] = rings[i];
    const a = rings[Math.max(0,i-1)], b = rings[Math.min(i+1,rings.length-1)];
    const dx = b[0]-a[0], dz = b[2]-a[2];
    const offset = r*cos(tau*u)/Math.hypot(dx,dz);
    return [x+dz*offset,y+d*sin(tau*u),z-dx*offset];
  }, j=>j%8===4 ? 1 : 0, k=>k%8===0 ? 3 : k%4===0 ? 2 : broad && k%2===0 ? 1 : 0);
}

function bust(m, tilt) {
  const torso = [
    [.12,.02,0], [.23,.02,.35,.23], [.40,0,.37,.24], [.61,0,.30,.19],
    [.86,0,.32,.21], [1.12,0,.42,.25], [1.33,0,.46,.25],
    [1.46,0,.49,.21], [1.54,0,.38,.16], [1.64,0,.145,.135],
    [1.82,0,.125,.11], [1.86,0,0]
  ];
  const head = [
    [1.73,-.08,0], [1.79,-.06,.124,.15], [1.93,-.02,.198,.21],
    [2.09,0,.215,.23], [2.2,0,.175,.19], [2.26,0,.115,.13], [2.29,0,0]
  ];
  for (const profile of [torso,head]) {
    volume(m,profile.map(([z,y,r,d])=>[(z-.36)*sin(tilt),y,.36+(z-.36)*cos(tilt),r,d]),true);
  }
}

function padmasana() {
  const m = scene(0,.12);
  bust(m,0);
  for (const side of [-1,1]) {
    const limb = rows=>volume(m,rows.map(([x,...rest])=>[side*x,...rest]));
    // Spalle, braccia, avambracci e palmi sulle ginocchia.
    limb([[.34,0,1.493,0],[.453,0,1.39,.138],[.511,0,1.28,.134],
      [.57,-.04,1.08,.115],[.619,-.08,.90,.09],[.72,-.18,.754,.10],
      [.92,-.31,.576,.068],[1.03,-.41,.525,.055],[1.14,-.46,.52,.058,.104],
      [1.255,-.46,.605,0]]);
    // Ginocchia divaricate, tibie incrociate e piedi sulle cosce opposte.
    limb([[.10,.01,.32,0],[.35,-.04,.28,.238],[.66,-.16,.22,.21],
      [.94,-.34,.213,.193],[1.10,-.45,.248,.18],[1.20,-.5,.25,0]]);
    const cross = side*.07;
    limb([[1.2,-.48,.24,0],[1.09,-.53,.20,.153],[.85,-.65,.162,.147],
      [.5,-.74,.19,.135],[0,-.8+cross,.285-cross,.1],
      [-.34,-.6,.426,.089],[-.47,-.5,.495,.118,.145],
      [-.625,-.384,.48,.087,.13],[-.80,-.31,.406,0]]);
  }
  return m;
}

function climber() {
  const m = scene(0,.02);
  bust(m,.22);
  // Appoggio alto a sinistra e gamba distesa in opposizione.
  volume(m,[[.02,0,.31,0],[-.32,0,.3,.224],[-.62,.12,.476,.209],
    [-1.01,.22,.686,.155],[-1.137,.25,.68,0]]);
  volume(m,[[-1.095,.24,.805,0],[-1.04,.23,.632,.149],[-.957,.27,.39,.148],
    [-.86,.34,.06,.085],[-.842,.396,-.112,.084],[-.825,.42,-.19,0]]);
  volume(m,[[-.734,.38,-.16,0],[-.86,.38,-.132,.104],[-1.09,.46,-.14,.073],[-1.22,.55,-.155,0]]);
  volume(m,[[.035,0,.459,0],[.281,0,.27,.221],[.51,.012,.05,.22],
    [.746,.03,-.345,.14],[.875,.044,-.616,.15],[1.067,.095,-1.085,.081],
    [1.149,.177,-1.257,.078],[1.12,.286,-1.34,0]]);
  volume(m,[[1.026,.144,-1.278,0],[1.149,.224,-1.292,.096],
    [1.345,.39,-1.32,.08],[1.475,.44,-1.353,0]]);
  volume(m,[[-.08,0,1.58,0],[-.245,0,1.533,.16],[-.563,0,1.44,.151],
    [-.931,.02,1.346,.103],[-1.104,.12,1.568,.117],[-1.222,.32,1.917,.073],
    [-1.272,.4,2.095,.104],[-1.265,.46,2.23,0]]);
  volume(m,[[.512,0,1.224,0],[.704,0,1.313,.156],[.894,.03,1.586,.137],
    [1.067,.06,1.882,.101],[1.203,.165,2.16,.111],[1.31,.306,2.51,.068],
    [1.38,.415,2.672,.103],[1.404,.477,2.80,0]]);
  for (const [x,z] of [[-1.28,2.13],[1.40,2.754],[-1.122,-.294],[1.366,-1.47]]) {
    volume(m,[[x-.20,.57,z-.035,0],[x-.048,.56,z,.089,.129],[x+.094,.59,z+.027,.076],[x+.212,.62,z+.057,0]]);
  }
  return m;
}

export const identities = [
  {id:'orbita', chapter:'fisica-geometria', create:orbita},
  {id:'gauss', chapter:'statistica', create:gauss},
  {id:'padmasana', chapter:'geometria-vissuta', create:padmasana},
  {id:'climber', chapter:'appigli-equilibri', create:climber}
];
