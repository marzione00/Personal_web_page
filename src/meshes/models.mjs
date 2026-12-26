import { basalto } from './basalto.mjs';
import { cresta, arco } from './natura.mjs';
import { costa } from './costa.mjs';

// Le superfici regolari condividono la stessa griglia di quadrilateri.
// Sulla cucitura di un modello periodico si riusano i vertici della prima fila.
export function createMeshes() {
  const { sin, cos, cosh, sqrt, exp, PI, hypot } = Math;
  const tau = 2 * PI,
    sq = x => x * x;

  function patch(n, m, fn, yaw, pitch, { loopX = false, loopY = false, col = 1 } = {}) {
    const verts = [],
      faces = [],
      edges = [];
    const w = loopX ? n : n + 1,
      h = loopY ? m : m + 1;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        verts.push(fn(i / n, j / m));
        const a = j * w + i,
          b = j * w + ((i + 1) % w);
        const c = ((j + 1) % h) * w + ((i + 1) % w),
          d = ((j + 1) % h) * w + i;
        if (i < n && j < m) faces.push([a, b, c, d]);
        if (i < n) edges.push([a, b, !loopY && (j === 0 || j === m) ? 3 : 1]);
        if (j < m && (i % col === 0 || i === n)) {
          edges.push([a, d, !loopX && (i === 0 || i === n) ? 3 : 1]);
        }
      }
    }
    return { verts, faces, edges, yaw, pitch };
  }

  function dune() {
    const mesh = patch(
      55,
      40,
      (u, v) => {
        const x = (u - 0.5) * 11.8,
          w = (v - 0.5) * 8.4;
        const y = w + 0.76 * sin(0.67 * x + 0.17 * w) + 0.3 * sin(0.65 * x + 0.84 * w) + 0.06 * x;
        const crest = (t, d, s) => exp(-sq(t / (t < 0 ? d : s)));
        const r1 = 2.48 * crest(w, 0.57, 1.58) * exp(-sq((x - 0.72) / 3.2));
        const r2 = 1.3 * crest(w + 2.52, 0.38, 1.16) * exp(-sq((x - 2.36) / 2.74));
        const r3 = 2.16 * crest(w - 2.52, 0.5, 1.3) * exp(-sq((x + 2.87) / 2.05));
        const r4 = 1.18 * crest(w + 2.28, 0.6, 1.2) * exp(-sq((x + 2.59) / 1.9));
        return [x, y, (r1 + r2 + r3 + r4 + 0.05 * sin(x + y)) * 1.18];
      },
      0.48,
      0.42,
    );
    mesh.fade = 0.19;
    return mesh;
  }

  function frangente() {
    // Sezione cubica di Bézier. L'onda si ripiega verso la riva, con la cavità aperta.
    const chain = [
      [
        [3.36, 0.02],
        [2.65, 0.24],
        [2.2, -0.34],
        [0.74, -0.31],
      ],
      [
        [0.74, -0.31],
        [-0.83, -0.27],
        [-1.42, 0.84],
        [-1.24, 2.01],
      ],
      [
        [-1.24, 2.01],
        [-1.05, 3.8],
        [0.99, 4.38],
        [1.27, 1.7],
      ],
    ];
    return patch(
      48,
      34,
      (u, v) => {
        const x = (u - 0.5) * 8.4,
          t = v * 3,
          k = Math.min(2, Math.floor(t)),
          p = t - k,
          q = 1 - p;
        const [a, b, c, d] = chain[k];
        const val = i => a[i] * q * q * q + 3 * b[i] * p * q * q + 3 * c[i] * p * p * q + d[i] * p * p * p;
        const envelope = 0.64 + 0.36 * exp(-sq((x + 0.85) / 3.3)),
          lift = 0.87 + 0.13 * cos(1.48 * x + 3 * v);
        const y = val(0) * envelope + (3.36 - 5.3 * v) * (1 - envelope);
        return [
          x,
          -y + 0.22 * sin(0.79 * x - 1.6 * v) + 0.07 * sin(2.4 * x + 4 * v),
          val(1) * envelope * lift + 0.085 * cos(1.8 * x - v * 5) + 0.095 * cos(0.6 * x + v * 3),
        ];
      },
      -1.11,
      0.26,
    );
  }

  function elicoide(pitch = 1) {
    return patch(
      24,
      78,
      (u, v) => {
        const s = (u - 0.5) * 5.5,
          t = (v - 0.5) * PI * 3.23;
        const x = s * cos(t),
          y = s * sin(t),
          z = 0.607 * t * pitch,
          a = 1.03;
        return [x * cos(a) + z * sin(a), y, -x * sin(a) + z * cos(a)];
      },
      -0.78,
      0.23,
    );
  }

  // Famiglia associata C cos(α) + H sin(α), con H_u = C_v e H_v = −C_u.
  // Al variare di α si apre la cucitura fra i due bordi dell'elicoide.
  function catenoide(alpha = 0) {
    const c = cos(alpha),
      s = sin(alpha),
      ca = cos(0.87),
      sa = sin(0.87);
    return patch(
      52,
      30,
      (i, j) => {
        const u = tau * i,
          v = (j - 0.5) * 3.2;
        const x = c * cosh(v) * cos(u) + s * Math.sinh(v) * sin(u);
        const y = c * cosh(v) * sin(u) - s * Math.sinh(v) * cos(u);
        const z = c * v + s * (u - PI);
        return [x * ca + z * sa, y, -x * sa + z * ca];
      },
      0.17,
      0.25,
      { loopX: alpha === 0 },
    );
  }

  function trifoglio(radius = 1) {
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = a => {
      const d = hypot(...a);
      return a.map(v => v / d);
    };
    const frames = Array.from({ length: 132 }, (_, i) => {
      const t = (i / 132) * tau,
        a = 2 + cos(3 * t) * 0.95,
        d = -2.85 * sin(3 * t);
      const C = [a * cos(2 * t), a * sin(2 * t), 0.95 * sin(3 * t)];
      const T = unit([d * cos(2 * t) - 2 * a * sin(2 * t), d * sin(2 * t) + 2 * a * cos(2 * t), 2.85 * cos(3 * t)]);
      const N = unit(cross(T, [0, 0, 1])),
        B = cross(T, N);
      return { C, N, B };
    });
    return patch(
      frames.length,
      18,
      (u, v) => {
        const { C, N, B } = frames[Math.round(u * frames.length)],
          p = v * tau;
        return C.map((x, i) => x + 0.43 * radius * (N[i] * cos(p) + B[i] * sin(p)));
      },
      0.52,
      0.83,
      { loopX: true, loopY: true },
    );
  }

  function interferenza(amplitude = 1, phase = 0, base) {
    const ripple = d => cos(3.54 * d - phase) / sqrt(1 + 0.39 * d * d);
    const point = (x, y) => [x, y, 1.42 * (ripple(hypot(x - 1.98, y)) + amplitude * ripple(hypot(x + 1.98, y)))];
    if (base) return { ...base, verts: base.verts.map(([x, y]) => point(x, y)) };
    return patch(70, 48, (u, v) => point(10 * (u - 0.5), 7 * (v - 0.5)), 0.33, 0.67);
  }

  function buca() {
    return patch(
      52,
      32,
      (u, v) => {
        const x = 3.12 * (u - 0.5),
          y = (v - 0.5) * 2.18;
        return [x, y, 0.57 * (sq(x * x - 1) + 1.2 * sq(y))];
      },
      -0.31,
      0.54,
    );
  }

  // Modo (m,2) di una membrana con bordo fisso. Secondo zero positivo di J_m.
  // La serie di Bessel si valuta una sola volta per anello, centro compreso.
  function membrana(m = 2, phase = 0, base) {
    const zeros = [
      5.520078110286311, 7.015586669815619, 8.417244140399865, 9.76102312998167, 11.06470948850118, 12.33860419746694,
      13.58929017054122,
    ];
    const amplitude = 0.86 * Math.cos(phase);
    const rings = Array.from({ length: 29 }, (_, i) => {
      if (i === 28) return 0;
      const z = (zeros[m] * i) / 28;
      let term = 1;
      for (let k = 1; k <= m; k++) term *= z / (2 * k);
      let sum = term;
      for (let k = 1; k <= 36; k++) {
        term *= (-z * z) / (4 * k * (m + k));
        sum += term;
      }
      return amplitude * sum;
    });
    const point = (x, y, ring, angle) => [x, y, rings[ring] * cos(m * angle)];
    const n = 64;
    if (base) {
      const verts = base.verts.map(([x, y], i) =>
        i === base.verts.length - 1 ? [0, 0, rings[0]] : point(x, y, 1 + Math.floor(i / n), (tau * (i % n)) / n),
      );
      return { ...base, verts };
    }
    const mesh = patch(
      n,
      27,
      (u, v) => {
        const t = tau * u,
          ring = 1 + Math.round(v * 27),
          r = ring / 28;
        return point(r * cos(t), r * sin(t), ring, t);
      },
      0.39,
      0.45,
      { loopX: true },
    );
    for (const face of mesh.faces) face.reverse();
    const k = mesh.verts.push([0, 0, rings[0]]) - 1;
    for (let i = 0; i < n; i++) {
      mesh.faces.push([k, i, (i + 1) % n]);
      mesh.edges.push([k, i, 1]);
      mesh.edges[i * 2][2] = 1;
    }
    return mesh;
  }

  function vortice(depth = 3.85) {
    // Una depressione con nucleo regolare e due increspature a spirale.
    // Le maglie sono più fitte nella zona ripida intorno al centro.
    const n = 88,
      rings = 40;
    const mesh = patch(
      n,
      rings - 1,
      (u, v) => {
        const t = (1 + v * (rings - 1)) / rings,
          phi = tau * u;
        const r = 4.8 * t * (0.46 + 0.54 * t);
        const angle = phi - 3.8 * t;
        const h = 1.4 - depth / (1 + sq(r / 1.03));
        const crest = 0.36 * sq(r / 3.15) * exp(1 - sq(r / 3.15));
        return [r * cos(angle), r * sin(angle), h + crest * (sin(2 * phi) + 0.25 * sin(4 * phi + 0.8))];
      },
      0.34,
      0.42,
      { loopX: true, col: 2 },
    );
    for (const face of mesh.faces) face.reverse();
    const k = mesh.verts.push([0, 0, 1.4 - depth]) - 1;
    for (let i = 0; i < n; i++) {
      mesh.faces.push([k, i, (i + 1) % n]);
      if (i % 2 === 0) mesh.edges.push([k, i, 1]);
    }
    for (const edge of mesh.edges) {
      if (edge[0] < n && edge[1] < n) edge[2] = 1;
    }
    return mesh;
  }

  // Solo le sezioni longitudinali del rilievo restano visibili nel divisore.
  function profili() {
    const verts = [],
      edges = [],
      faces = [],
      nx = 136,
      ny = 9;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / ny,
          x = (u - 0.5) * 12,
          y = (v - 0.5) * 2;
        const z =
          0.93 * exp(-sq((x - 0.98 + 0.54 * y) / 1.52) - sq((y - 0.18) / 1.37)) +
          0.49 * exp(-sq((x + 1.83 + y * 0.33) / 1.11) - sq((y + 0.05) / 1.2)) +
          0.28 * exp(-sq((x - 3.3 - 0.22 * y) / 1.1) - sq((y - 0.24) / 0.78)) +
          0.051 * sin(4 * x - 1.6 * y) * sin(2 * x + y);
        const a = verts.push([x, y, z * Math.pow(sin(PI * u), 0.6)]) - 1;
        if (i) edges.push([a - 1, a, 1]);
        if (i && j) faces.push([a - nx - 2, a - nx - 1, a, a - 1]);
      }
    }
    return { verts, faces, edges, yaw: -0.108, pitch: 0.28, profiles: true };
  }

  const models = {
    basalto,
    cresta,
    dune,
    arco,
    frangente,
    costa,
    elicoide,
    catenoide,
    trifoglio,
    interferenza,
    buca,
    membrana,
    vortice,
    profili,
  };
  // Nature, mathematics and physics, each with the colour of the theme that is nearest to it.
  const hues = {};
  for (const [hue, ids] of [
    ['terra', ['basalto', 'cresta', 'dune', 'arco', 'frangente']],
    ['informazione', ['costa', 'elicoide', 'catenoide', 'trifoglio', 'profili']],
    ['quanti', ['interferenza', 'buca', 'membrana', 'vortice']],
  ])
    for (const id of ids) hues[id] = hue;
  // Snow above the rock, foam on the wave, crests and troughs of the waves, the two wells below the barrier.
  const bands = {
    cresta: { share: 0.62, below: 'terra', above: 'avorio' },
    frangente: { share: 0.86, below: 'terra', above: 'avorio' },
    dune: { share: 0.5, below: 'corpo', above: 'sistemi' },
    interferenza: { at: 0, below: 'quanti', above: 'sistemi' },
    membrana: { at: 0, below: 'quanti', above: 'sistemi' },
    buca: { share: 0.3, below: 'terra', above: 'quanti' },
    vortice: { share: 0.55, below: 'terra', above: 'quanti' },
  };
  function makeMesh(id, parameter, phase, reference) {
    if (!Object.prototype.hasOwnProperty.call(models, id)) throw new RangeError('Modello 3D sconosciuto');
    const scene = models[id](parameter, phase, reference),
      range = bands[id];
    // Where the height has a meaning, a face takes the colour of its height, from 0 at the foot to 1 at the top.
    if (range) {
      const heights = scene.verts.map(p => p[2]),
        low = heights.reduce((a, b) => Math.min(a, b)),
        high = heights.reduce((a, b) => Math.max(a, b)),
        level = range.at === undefined ? low + range.share * (high - low) : range.at;
      scene.inks = [
        [range.below, 1],
        [range.above, 1],
      ];
      scene.faceInk = scene.faces.map(
        face => +(face.reduce((sum, i) => sum + scene.verts[i][2], 0) / face.length > level),
      );
    }
    return { floor: false, hue: hues[id], inks: [[null, 1]], ...scene };
  }
  return { ids: Object.keys(models), makeMesh };
}
