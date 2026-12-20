import {basalto} from './basalto.mjs';
import {cresta, arco} from './natura.mjs';
import {costa} from './costa.mjs';

// Le superfici regolari condividono la stessa griglia di quadrilateri.
// Sulla cucitura di un modello periodico si riusano i vertici della prima fila.
export function createMeshes() {
  const {sin, cos, cosh, sqrt, exp, PI, hypot} = Math;
  const tau = 2*PI, sq = x => x*x;

  function patch(n, m, fn, yaw, pitch, {loopX=false, loopY=false, col=1}={}) {
    const verts = [], faces = [], edges = [];
    const w = loopX ? n : n+1, h = loopY ? m : m+1;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        verts.push(fn(i/n, j/m));
        const a = j*w+i, b = j*w+(i+1)%w;
        const c = ((j+1)%h)*w+(i+1)%w, d = ((j+1)%h)*w+i;
        if (i<n && j<m) faces.push([a,b,c,d]);
        if (i<n) edges.push([a,b,!loopY && (j===0 || j===m) ? 3 : 1]);
        if (j<m && (i%col===0 || i===n)) {
          edges.push([a,d,!loopX && (i===0 || i===n) ? 3 : 1]);
        }
      }
    }
    return {verts,faces,edges,yaw,pitch};
  }

  function dune() {
    const mesh = patch(55,40,(u,v) => {
      const x = (u-.5)*11.8, w = (v-.5)*8.4;
      const y = w+.76*sin(.67*x+.17*w)+.30*sin(.65*x+.84*w)+.06*x;
      const crest = (t,d,s) => exp(-sq(t/(t<0 ? d : s)));
      const r1 = 2.48*crest(w,.57,1.58)*exp(-sq((x-.72)/3.2));
      const r2 = 1.30*crest(w+2.52,.38,1.16)*exp(-sq((x-2.36)/2.74));
      const r3 = 2.16*crest(w-2.52,.50,1.30)*exp(-sq((x+2.87)/2.05));
      const r4 = 1.18*crest(w+2.28,.6,1.2)*exp(-sq((x+2.59)/1.9));
      return [x,y,(r1+r2+r3+r4+.05*sin(x+y))*1.18];
    },.48,.42);
    mesh.fade = .19;
    return mesh;
  }

  function frangente() {
    // Sezione cubica di Bézier. L'onda si ripiega verso la riva, con la cavità aperta.
    const chain = [
      [[3.36,.02],[2.65,.24],[2.2,-.34],[.74,-.31]],
      [[.74,-.31],[-.83,-.27],[-1.42,.84],[-1.24,2.01]],
      [[-1.24,2.01],[-1.05,3.8],[.99,4.38],[1.27,1.70]]
    ];
    return patch(48,34,(u,v) => {
      const x = (u-.5)*8.4, t = v*3, k = Math.min(2,Math.floor(t)), p = t-k, q = 1-p;
      const [a,b,c,d] = chain[k];
      const val = i => a[i]*q*q*q + 3*b[i]*p*q*q + 3*c[i]*p*p*q + d[i]*p*p*p;
      const envelope = .64+.36*exp(-sq((x+.85)/3.3)), lift = .87+.13*cos(1.48*x+3*v);
      const y = val(0)*envelope + (3.36-5.3*v)*(1-envelope);
      return [x, -y+.22*sin(.79*x-1.6*v)+.07*sin(2.4*x+4*v),
        val(1)*envelope*lift+.085*cos(1.8*x-v*5)+.095*cos(.6*x+v*3)];
    },-1.11,.26);
  }

  function elicoide() {
    return patch(24,78,(u,v) => {
      const s = (u-.5)*5.5, t = (v-.5)*PI*3.23;
      const x = s*cos(t), y = s*sin(t), z = .607*t, a = 1.03;
      return [x*cos(a)+z*sin(a), y, -x*sin(a)+z*cos(a)];
    },-.78,.23);
  }

  function catenoide() {
    return patch(52,30,(u,v) => {
      const t = tau*u, s = (v-.5)*3.2;
      const x = cosh(s)*cos(t), y = cosh(s)*sin(t), z = s, a = .87;
      return [x*cos(a)+z*sin(a), y, -x*sin(a)+z*cos(a)];
    },.17,.25,{loopX:true});
  }

  function trifoglio() {
    const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    const unit = a => {
      const d = hypot(...a);
      return a.map(v => v/d);
    };
    return patch(132,18,(u,v) => {
      const t = u*tau, p = v*tau, a = 2+cos(3*t)*.95, d = -2.85*sin(3*t);
      const C = [a*cos(2*t), a*sin(2*t), .95*sin(3*t)];
      const T = unit([d*cos(2*t)-2*a*sin(2*t), d*sin(2*t)+2*a*cos(2*t), 2.85*cos(3*t)]);
      const N = unit(cross(T,[0,0,1])), B = cross(T,N);
      return C.map((x,i) => x+.43*(N[i]*cos(p)+B[i]*sin(p)));
    },.52,.83,{loopX:true,loopY:true});
  }

  function interferenza() {
    const ripple = d => cos(3.54*d)/sqrt(1+.39*d*d);
    return patch(70,48,(u,v) => {
      const x = 10*(u-.5), y = 7*(v-.5);
      return [x,y,1.42*(ripple(hypot(x-1.98,y))+ripple(hypot(x+1.98,y)))];
    },.33,.67);
  }

  function buca() {
    return patch(52,32,(u,v) => {
      const x = 3.12*(u-.5), y = (v-.5)*2.18;
      return [x,y,.57*(sq(x*x-1)+1.2*sq(y))];
    },-.31,.54);
  }

  function membrana() {
    // J_2, modo con due diametri e un cerchio nodale interno.
    function J2(z) {
      let a = z*z/8, ans = a;
      for (let i = 1; i <= 26; i++) {
        a *= -z*z/(4*i*(i+2));
        ans += a;
      }
      return ans;
    }
    const mesh = patch(64,27,(u,v) => {
      const t = tau*u, r = (1+v*27)/28;
      return [r*cos(t), r*sin(t), .86*J2(8.417244140399865*r)*cos(2*t)];
    },.39,.45,{loopX:true});
    for (const face of mesh.faces) face.reverse();
    const k = mesh.verts.push([0,0,0])-1;
    for (let i = 0; i < 64; i++) {
      mesh.faces.push([k,i,(i+1)%64]);
      mesh.edges.push([k,i,1]);
      mesh.edges[i*2][2] = 1;
    }
    return mesh;
  }

  function vortice(depth=3.85) {
    // Una depressione con nucleo regolare e due increspature a spirale.
    // Le maglie sono più fitte nella zona ripida intorno al centro.
    const n = 88, rings = 40;
    const mesh = patch(n,rings-1,(u,v) => {
      const t = (1+v*(rings-1))/rings, phi = tau*u;
      const r = 4.8*t*(.46+.54*t);
      const angle = phi - 3.8*t;
      const h = 1.4 - depth/(1+sq(r/1.03));
      const crest = .36*sq(r/3.15)*exp(1-sq(r/3.15));
      return [r*cos(angle),r*sin(angle),h+crest*(sin(2*phi)+.25*sin(4*phi+.8))];
    },.34,.42,{loopX:true,col:2});
    for (const face of mesh.faces) face.reverse();
    const k = mesh.verts.push([0,0,1.4-depth])-1;
    for (let i=0; i<n; i++) {
      mesh.faces.push([k,i,(i+1)%n]);
      if (i%2===0) mesh.edges.push([k,i,1]);
    }
    for (const edge of mesh.edges) {
      if (edge[0]<n && edge[1]<n) edge[2] = 1;
    }
    return mesh;
  }

  // Solo le sezioni longitudinali del rilievo restano visibili nel divisore.
  function profili() {
    const verts = [], edges = [], faces = [], nx = 136, ny = 9;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i/nx, v = j/ny, x = (u-.5)*12, y = (v-.5)*2;
        const z = .93*exp(-sq((x-.98+.54*y)/1.52)-sq((y-.18)/1.37))
          + .49*exp(-sq((x+1.83+y*.33)/1.11)-sq((y+.05)/1.2))
          + .28*exp(-sq((x-3.3-.22*y)/1.1)-sq((y-.24)/.78))
          + .051*sin(4*x-1.6*y)*sin(2*x+y);
        const a = verts.push([x,y,z*Math.pow(sin(PI*u),.6)])-1;
        if (i) edges.push([a-1,a,1]);
        if (i && j) faces.push([a-nx-2,a-nx-1,a,a-1]);
      }
    }
    return {verts,faces,edges,yaw:-.108,pitch:.28,profiles:true};
  }

  const models = {basalto, cresta, dune, arco, frangente, costa, elicoide, catenoide,
    trifoglio, interferenza, buca, membrana, vortice, profili};
  function makeMesh(id,parameter) {
    if (!Object.prototype.hasOwnProperty.call(models,id)) throw new RangeError('Modello 3D sconosciuto');
    return models[id](parameter);
  }
  return {ids:Object.keys(models), makeMesh};
}
