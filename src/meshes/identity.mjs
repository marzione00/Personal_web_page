// Le miniature del profilo usano lo stesso buffer di profondità del basalto.
const { sin, cos, exp, PI } = Math;
const tau = 2 * PI;
export const portraitSize = 144;

function scene(yaw, pitch) {
  return { verts: [], faces: [], edges: [], yaw, pitch, stroke: 2.2 };
}

// Sample the surface more finely than its visible grid. Zero skips a line.
function surface(mesh, nx, ny, point, horizontal, vertical) {
  const first = mesh.verts.length,
    stride = nx + 1;
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const a = first + j * stride + i;
      mesh.verts.push(point(i / nx, j / ny));
      if (i < nx && j < ny) mesh.faces.push([a, a + 1, a + stride + 1, a + stride]);
      if (i < nx && horizontal(j)) mesh.edges.push([a, a + 1, horizontal(j)]);
      if (j < ny && vertical(i)) mesh.edges.push([a, a + stride, vertical(i)]);
    }
  }
}

function orbita() {
  const m = scene(0.2, 0.32);
  surface(
    m,
    64,
    32,
    (u, v) => {
      const lat = (v - 0.5) * PI,
        a = u * tau;
      return [cos(a) * cos(lat), sin(a) * cos(lat), sin(lat)];
    },
    j => (j % 4 === 0 ? 2 : 0),
    i => (i % 4 === 0 ? 2 : 0),
  );
  const ring = a => [1.5 * cos(a) * cos(0.48), 1.5 * sin(a), 1.5 * cos(a) * sin(0.48)];
  const start = m.verts.length;
  for (let i = 0; i < 128; i++) {
    m.verts.push(ring((tau * i) / 128));
    m.edges.push([start + i, start + ((i + 1) % 128), 3]);
  }
  const [x, y, z] = ring(-0.58);
  surface(
    m,
    16,
    8,
    (u, v) => {
      const r = 0.119 * sin(PI * v);
      return [x + r * cos(tau * u), y + r * sin(tau * u), z + 0.119 * cos(PI * v)];
    },
    () => 3,
    () => 3,
  );
  return m;
}

function gauss() {
  const m = scene(0.68, 0.46);
  const grid = i => (i === 0 || i === 40 ? 3 : i % 4 === 0 ? 2 : 0);
  surface(
    m,
    40,
    40,
    (u, v) => {
      const x = 2 * u - 1,
        y = 2 * v - 1;
      return [x, y, 1.64 * exp(-3.9 * (x * x + y * y))];
    },
    grid,
    grid,
  );
  return m;
}

// Sezioni ellittiche lungo il profilo dei segmenti anatomici. Ogni riga
// indica il centro (x, y, z) e i due semiassi. Il primo segue la normale
// al profilo, il secondo corre in profondità.
function volume(m, sections, broad = false) {
  // Gli anelli intermedi raccordano le sezioni senza infittire la maglia.
  const rings = [];
  const rows = sections.map(([x, y, z, r, d = r]) => [x, y, z, r, d]);
  for (let j = 0; j < rows.length - 1; j++) {
    const a = rows[j - 1] || rows[j],
      b = rows[j],
      c = rows[j + 1],
      d = rows[j + 2] || c;
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      rings.push(
        b.map(
          (v, i) =>
            v + 0.5 * t * (c[i] - a[i] + t * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + t * (d[i] - a[i] + 3 * (v - c[i])))),
        ),
      );
    }
  }
  rings.push(rows.at(-1));
  surface(
    m,
    16,
    rings.length - 1,
    (u, v) => {
      const i = Math.round(v * (rings.length - 1));
      const [x, y, z, r, d] = rings[i];
      const a = rings[Math.max(0, i - 1)],
        b = rings[Math.min(i + 1, rings.length - 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2];
      const offset = (r * cos(tau * u)) / Math.hypot(dx, dz);
      return [x + dz * offset, y + d * sin(tau * u), z - dx * offset];
    },
    j => (j % 8 === 4 ? 1 : 0),
    k => (k % 8 === 0 ? 3 : k % 4 === 0 ? 2 : broad && k % 2 === 0 ? 1 : 0),
  );
}

function bust(m, tilt) {
  const torso = [
    [0.12, 0.02, 0],
    [0.23, 0.02, 0.35, 0.23],
    [0.4, 0, 0.37, 0.24],
    [0.61, 0, 0.3, 0.19],
    [0.86, 0, 0.32, 0.21],
    [1.12, 0, 0.42, 0.25],
    [1.33, 0, 0.46, 0.25],
    [1.46, 0, 0.49, 0.21],
    [1.54, 0, 0.38, 0.16],
    [1.64, 0, 0.145, 0.135],
    [1.82, 0, 0.125, 0.11],
    [1.86, 0, 0],
  ];
  const head = [
    [1.73, -0.08, 0],
    [1.79, -0.06, 0.124, 0.15],
    [1.93, -0.02, 0.198, 0.21],
    [2.09, 0, 0.215, 0.23],
    [2.2, 0, 0.175, 0.19],
    [2.26, 0, 0.115, 0.13],
    [2.29, 0, 0],
  ];
  for (const profile of [torso, head]) {
    volume(
      m,
      profile.map(([z, y, r, d]) => [(z - 0.36) * sin(tilt), y, 0.36 + (z - 0.36) * cos(tilt), r, d]),
      true,
    );
  }
}

function padmasana() {
  const m = scene(0, 0.12);
  bust(m, 0);
  for (const side of [-1, 1]) {
    const limb = rows =>
      volume(
        m,
        rows.map(([x, ...rest]) => [side * x, ...rest]),
      );
    // Spalle, braccia, avambracci e palmi sulle ginocchia.
    limb([
      [0.34, 0, 1.493, 0],
      [0.453, 0, 1.39, 0.138],
      [0.511, 0, 1.28, 0.134],
      [0.57, -0.04, 1.08, 0.115],
      [0.619, -0.08, 0.9, 0.09],
      [0.72, -0.18, 0.754, 0.1],
      [0.92, -0.31, 0.576, 0.068],
      [1.03, -0.41, 0.525, 0.055],
      [1.14, -0.46, 0.52, 0.058, 0.104],
      [1.255, -0.46, 0.605, 0],
    ]);
    // Ginocchia divaricate, tibie incrociate e piedi sulle cosce opposte.
    limb([
      [0.1, 0.01, 0.32, 0],
      [0.35, -0.04, 0.28, 0.238],
      [0.66, -0.16, 0.22, 0.21],
      [0.94, -0.34, 0.213, 0.193],
      [1.1, -0.45, 0.248, 0.18],
      [1.2, -0.5, 0.25, 0],
    ]);
    const cross = side * 0.07;
    limb([
      [1.2, -0.48, 0.24, 0],
      [1.09, -0.53, 0.2, 0.153],
      [0.85, -0.65, 0.162, 0.147],
      [0.5, -0.74, 0.19, 0.135],
      [0, -0.8 + cross, 0.285 - cross, 0.1],
      [-0.34, -0.6, 0.426, 0.089],
      [-0.47, -0.5, 0.495, 0.118, 0.145],
      [-0.625, -0.384, 0.48, 0.087, 0.13],
      [-0.8, -0.31, 0.406, 0],
    ]);
  }
  return m;
}

function climber() {
  const m = scene(0, 0.02);
  bust(m, 0.22);
  // Appoggio alto a sinistra e gamba distesa in opposizione.
  volume(m, [
    [0.02, 0, 0.31, 0],
    [-0.32, 0, 0.3, 0.224],
    [-0.62, 0.12, 0.476, 0.209],
    [-1.01, 0.22, 0.686, 0.155],
    [-1.137, 0.25, 0.68, 0],
  ]);
  volume(m, [
    [-1.095, 0.24, 0.805, 0],
    [-1.04, 0.23, 0.632, 0.149],
    [-0.957, 0.27, 0.39, 0.148],
    [-0.86, 0.34, 0.06, 0.085],
    [-0.842, 0.396, -0.112, 0.084],
    [-0.825, 0.42, -0.19, 0],
  ]);
  volume(m, [
    [-0.734, 0.38, -0.16, 0],
    [-0.86, 0.38, -0.132, 0.104],
    [-1.09, 0.46, -0.14, 0.073],
    [-1.22, 0.55, -0.155, 0],
  ]);
  volume(m, [
    [0.035, 0, 0.459, 0],
    [0.281, 0, 0.27, 0.221],
    [0.51, 0.012, 0.05, 0.22],
    [0.746, 0.03, -0.345, 0.14],
    [0.875, 0.044, -0.616, 0.15],
    [1.067, 0.095, -1.085, 0.081],
    [1.149, 0.177, -1.257, 0.078],
    [1.12, 0.286, -1.34, 0],
  ]);
  volume(m, [
    [1.026, 0.144, -1.278, 0],
    [1.149, 0.224, -1.292, 0.096],
    [1.345, 0.39, -1.32, 0.08],
    [1.475, 0.44, -1.353, 0],
  ]);
  volume(m, [
    [-0.08, 0, 1.58, 0],
    [-0.245, 0, 1.533, 0.16],
    [-0.563, 0, 1.44, 0.151],
    [-0.931, 0.02, 1.346, 0.103],
    [-1.104, 0.12, 1.568, 0.117],
    [-1.222, 0.32, 1.917, 0.073],
    [-1.272, 0.4, 2.095, 0.104],
    [-1.265, 0.46, 2.23, 0],
  ]);
  volume(m, [
    [0.512, 0, 1.224, 0],
    [0.704, 0, 1.313, 0.156],
    [0.894, 0.03, 1.586, 0.137],
    [1.067, 0.06, 1.882, 0.101],
    [1.203, 0.165, 2.16, 0.111],
    [1.31, 0.306, 2.51, 0.068],
    [1.38, 0.415, 2.672, 0.103],
    [1.404, 0.477, 2.8, 0],
  ]);
  for (const [x, z] of [
    [-1.28, 2.13],
    [1.4, 2.754],
    [-1.122, -0.294],
    [1.366, -1.47],
  ]) {
    volume(m, [
      [x - 0.2, 0.57, z - 0.035, 0],
      [x - 0.048, 0.56, z, 0.089, 0.129],
      [x + 0.094, 0.59, z + 0.027, 0.076],
      [x + 0.212, 0.62, z + 0.057, 0],
    ]);
  }
  return m;
}

export const identities = [
  { id: 'orbita', chapter: 'fisica-geometria', create: orbita },
  { id: 'gauss', chapter: 'statistica', create: gauss },
  { id: 'padmasana', chapter: 'geometria-vissuta', create: padmasana },
  { id: 'climber', chapter: 'appigli-equilibri', create: climber },
];
