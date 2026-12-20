// Falesia. Z verso l'alto, una cella di Voronoi per ciascuna colonna.
export function basalto() {
  const {sin, cos} = Math;
  const sq = x => x * x;
  const G = (x, y, a, b) => Math.exp(-sq(x/a) - sq(y/b));
  const verts = [], faces = [], edges = [], sites = [], columns = [];
  let seed = 4323;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rnd = amplitude => (2 * random() - 1) * amplitude;

  // Intersezione dei semipiani. Ogni cella è orientata in senso antiorario.
  function cell(x, y) {
    let poly = [[-2,-2], [2,-2], [2,2], [-2,2]];
    for (const [a,b] of sites) {
      const dx = a-x, dy = b-y, h = (dx*dx + dy*dy) / 2;
      if (h < 1e-8 || h > 3.5) continue;
      const ring = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i+1) % poly.length];
        const u = p[0]*dx + p[1]*dy - h, v = q[0]*dx + q[1]*dy - h;
        if (u <= 0) ring.push(p);
        if ((u > 0) !== (v > 0)) {
          ring.push([p[0] + u/(u-v)*(q[0]-p[0]), p[1] + u/(u-v)*(q[1]-p[1])]);
        }
      }
      poly = ring;
    }
    // Smussi nei punti quasi equidistanti da quattro siti.
    while (poly.length > 4) {
      const i = poly.findIndex((p, i) => {
        const q = poly[(i+1) % poly.length];
        return sq(p[0]-q[0]) + sq(p[1]-q[1]) < .021;
      });
      if (i < 0) break;
      const j = (i+1) % poly.length, p = poly[i], q = poly[j];
      poly[i] = [(p[0]+q[0])/2, (p[1]+q[1])/2];
      poly.splice(j, 1);
    }
    return poly;
  }

  for (let j = -8; j <= 8; j++) {
    for (let i = -11; i <= 11; i++) {
      sites.push([i + (j%2 === 0 ? 0 : .5) + rnd(.158), j*.8660254 + rnd(.158)]);
    }
  }

  for (const [x,y] of sites) {
    const t = y - .56*sin(.8*x+.85) + .055*x;
    if (sq(x/5.75) + sq(t/2.09) > 1.01) continue;
    const h = Math.max(.56, .69
      + 4.32*G(x-1.42,t-.65,2.1,1.56) + 2.36*G(x+1.86,t-.25,2.02,1.59)
      + .6*G(x+3.99,t+.04,1.6,.98) + .59*G(x-3.85,t-.5,1.8,1.3) + rnd(.35));
    const rim = cell(x,y), n = rim.length, div = 2, steps = div*2;
    const r0 = .954 + rnd(.012), p = rnd(3.14), q = rnd(3.14);
    const tiltX = rnd(.175), tiltY = rnd(.17);
    const start = verts.length, firstFace = faces.length;
    const lookup = new Map();

    function storePoint(a, b, z) {
      // Deformazione comune lungo gli spigoli al variare della quota.
      let u = x+a, v = y+b;
      u += .085*z + .055*sin(z*1.5+v) + .038*sin(v*1.67+u*.88) + .09*z*Math.tanh(u*.55);
      v += .04*sin(1.3*u+z) + .035*z;
      const pt = [u,v,z], key = pt.map(t => Math.round(t*1e6)).join('/');
      if (!lookup.has(key)) lookup.set(key, verts.push(pt)-1);
      return lookup.get(key);
    }
    function top(a,b) {
      return h + tiltX*a + tiltY*b + .026*sin(4*a+p)*cos(5*b+q) - .028*(a*a+b*b);
    }
    function lip(a,b) {
      const s = r0*(.934 + .025*sin(4*a+q)*cos(5*b+p));
      return [a*s,b*s];
    }

    // Il seme di Falesia riserva un campione per vertice prima delle fratture.
    for (let k = 0; k < n; k++) random();
    const levels = Math.max(3, Math.round(h/.164));
    const cracks = new Set();
    for (let c = 5+Math.floor(random()*5); c < levels-2; c += 6+Math.floor(random()*5)) {
      cracks.add(c);
    }
    let previous, first;
    for (let row = 0; row <= levels+1; row++) {
      const cap = row === levels+1, joint = cracks.has(row);
      const ring = [], z = cap ? h : row/levels*(h-.078);
      for (let k = 0; k < n; k++) {
        const A = rim[k], B = rim[(k+1)%n];
        for (let l = 0; l < steps; l++) {
          const m = l/steps, a = A[0]*(1-m)+B[0]*m, b = A[1]*(1-m)+B[1]*m;
          const rs = r0*(.984+.011*sin(3.4*z+q)+.007*cos(6*z+p+4*a-3*b)-(joint ? .062 : 0));
          const [u,v] = cap ? lip(a,b) : [a*rs,b*rs];
          const Z = cap ? top(u,v) : z + (z/(h-.078))*(top(u,v)-h)
            + sin(row*Math.PI/levels)*(.033*sin(2.3*z+3*a+q)+.021*cos(1.42*z+5*b+p));
          ring.push(storePoint(u,v,Z));
        }
      }
      for (let k = 0; k < ring.length; k++) {
        const l = (k+1)%ring.length;
        edges.push([ring[k],ring[l],cap ? 3 : joint ? 2 : 1]);
        if (previous) {
          faces.push([previous[k],previous[l],ring[l],ring[k]]);
          edges.push([previous[k],ring[k],k%steps === 0 ? 2 : 1]);
        }
      }
      if (first == null) first = ring;
      previous = ring;
    }

    const bottom = storePoint(0,0,0);
    for (let i = 0; i < first.length; i++) {
      faces.push([bottom, first[(i+1)%first.length], first[i]]);
    }
    // La maglia della sommità è saldata ai fianchi e ai due settori vicini.
    for (let k = 0; k < n; k++) {
      const A = rim[k], B = rim[(k+1)%n], C = rim[(k+n-1)%n], grid = [];
      for (let b = 0; b <= div; b++) {
        const row = [];
        grid.push(row);
        for (let a = 0; a <= div; a++) {
          const u = a/div, v = b/div;
          const pt = [0,1].map(m => A[m]*(1-u)*(1-v)
            + .5*(A[m]+B[m])*u*(1-v) + .5*(A[m]+C[m])*(1-u)*v);
          const [lx,ly] = lip(...pt), id = storePoint(lx,ly,top(lx,ly));
          row.push(id);
          if (b && a) {
            faces.push([grid[b-1][a-1],grid[b-1][a],id,row[a-1]]);
            edges.push([row[a-1],id,1]);
            if (a < div) edges.push([grid[b-1][a],id,1]);
          }
        }
      }
    }
    columns.push({start, count:verts.length-start, firstFace, faces:faces.length-firstFace});
  }
  return {verts, faces, edges, columns, yaw:.285, pitch:.34};
}
