// The solids of the still plates: the carbon lattices, the potential with two valleys and the three manifolds.
import { Mesh, add, mul, tau } from '../objects/kit.mjs';

const mid = points => mul(points.reduce(add), 1 / points.length);

// Atoms as small cubes, bonds as rods, rings as faces that hide what lies behind. `layers` colours two sheets.
export function lattice({ points, edges, faces, layers = [] }, view, thick = 0.02) {
  const mesh = new Mesh(),
    colours = ['informazione', 'terra'],
    sheet = i => colours[layers[i] || 0];
  for (const ring of faces) {
    const corners = ring.map(i => points[i]),
      centre = mid(corners),
      first = corners.map(p => mesh.ink(sheet(ring[0]), 0).v(p)),
      c = mesh.v(centre);
    first.forEach((a, k) => mesh.faces.push([c, a, first[(k + 1) % first.length]]));
  }
  for (const [a, b] of edges) mesh.ink(sheet(a), 1).tube([points[a], points[b]], thick, 6, { long: 0, cap: false });
  points.forEach((p, i) => {
    mesh.ink(layers.length ? sheet(i) : 'avorio', layers.length ? 2 : 1);
    mesh.box((x, y, z) => add(p, [x * thick * 1.7, y * thick * 1.7, z * thick * 1.7]));
  });
  // A layer has too many inks for its marks to be told apart by hand: equal neighbours are joined.
  mesh.marks = mesh.marks.filter(([ink], i) => ink !== mesh.marks[i - 1]?.[0]);
  return mesh.scene(...view, { floor: false, hue: 'informazione' });
}

// The honeycomb, flat or rolled into a tube of seven cells.
export function honeycomb(rolled) {
  const period = 7 * Math.sqrt(3),
    ids = new Map(),
    points = [],
    edges = new Map(),
    faces = [];
  for (let q = -9; q < 10; q++)
    for (let r = -5; r < 6; r++) {
      const cx = Math.sqrt(3) * (q + r / 2),
        cy = 1.5 * r;
      if (Math.abs(cy) > 4 || (rolled ? cx < 0 || cx >= period : Math.abs(cx) > 5)) continue;
      const ring = Array.from({ length: 6 }, (_, k) => {
        const t = Math.PI / 6 + (k * Math.PI) / 3,
          x = cx + Math.cos(t),
          y = cy + Math.sin(t),
          a = (x / period) * tau,
          R = period / tau;
        const p = rolled ? [y / 3, (R * Math.sin(a)) / 3, (R * Math.cos(a)) / 3] : [x / 3, y / 3, 0],
          key = p.map(v => Math.round(v * 1e4) + 0).join();
        if (!ids.has(key)) ids.set(key, points.push(p) - 1);
        return ids.get(key);
      });
      faces.push(ring);
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % 6];
        edges.set(Math.min(a, b) + '-' + Math.max(a, b), [a, b]);
      });
    }
  return { points, edges: [...edges.values()], faces };
}

// The cells of the schwarzite P688 inside a box of the given number of repeats.
export function schwarziteCells({ atoms, edges, faces, rings }, repeats) {
  const ids = new Map(),
    points = [];
  atoms.forEach((p, i) => {
    if (p.every((v, k) => Math.abs(1.5 * v) < repeats[k] / 2)) ids.set(i, points.push(mul(p, 1.95)) - 1);
  });
  const keep = list => list.filter(f => f.every(i => ids.has(i))).map(f => f.map(i => ids.get(i)));
  return { points, edges: keep(edges), faces: keep([...faces, ...rings]) };
}

// V(x, y) = (x² - 1)² / 4 + y² / 2: two valleys and the pass between them, with the lines of equal energy below.
export function twoValleys() {
  const mesh = new Mesh(),
    V = (x, y) => 0.25 * (x * x - 1) ** 2 + 0.5 * y * y;
  mesh.ink('terra', 1).patch(64, 40, (u, v) => [3.1 * (u - 0.5), 2 * (v - 0.5), V(3.1 * (u - 0.5), 2 * (v - 0.5))], {
    type: (i, j, d) => ((d ? i : j) % 4 ? 0 : 1),
  });
  mesh.ink('informazione', 1);
  for (const energy of [0.045, 0.1, 0.17, 0.24, 0.35, 0.48])
    for (const side of [-1, 1]) {
      let line = [];
      for (let k = 0; k <= 240; k++) {
        const x = 3.1 * (k / 240 - 0.5),
          rest = 2 * (energy - 0.25 * (x * x - 1) ** 2);
        const y = Math.sqrt(Math.max(0, rest));
        if (rest > 0 && y < 1) line.push([x, side * y, -0.35]);
        else {
          if (line.length > 1) mesh.line(line, 2);
          line = [];
        }
      }
      if (line.length > 1) mesh.line(line, 2);
    }
  for (const [x, colour] of [
    [-1, 'informazione'],
    [1, 'informazione'],
    [0, 'sistemi'],
  ])
    mesh.ink(colour, 2).sphere([x, 0, V(x, 0) + 0.06], 0.06, 14, 8, 0);
  return mesh.scene(-0.25, 0.78, { floor: false, hue: 'terra' });
}

// Three surfaces, each with a region that looks like a piece of the plane.
export const manifolds = {
  mobius: [
    (u, v) => {
      const a = tau * u,
        r = 1 + 0.42 * (v - 0.5) * 2 * Math.cos(a / 2);
      return [r * Math.cos(a), r * Math.sin(a), 0.42 * (v - 0.5) * 2 * Math.sin(a / 2)];
    },
    [72, 8],
    [0.6, 0.72, 0.25, 0.75],
    [0.5, 0.75],
  ],
  sphere: [
    (u, v) => {
      const a = tau * u,
        b = Math.PI * (v - 0.5) * 0.999;
      return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
    },
    [48, 24],
    [0.75, 0.88, 0.5, 0.75],
    [0.6, 0.45],
  ],
  torus: [
    (u, v) => {
      const a = tau * u,
        b = tau * v,
        r = 1 + 0.42 * Math.cos(b);
      return [r * Math.cos(a), r * Math.sin(a), 0.42 * Math.sin(b)];
    },
    [72, 28],
    [0.68, 0.8, 0.05, 0.27],
    [0.5, 0.75],
  ],
};
export function manifold(id) {
  const [point, [n, m], [u1, u2, v1, v2], view] = manifolds[id],
    mesh = new Mesh();
  mesh.patch(n, m, point);
  const faceInk = mesh.faces.map((_, k) => {
    const u = ((k % n) + 0.5) / n,
      v = (Math.floor(k / n) + 0.5) / m;
    return +(u > u1 && u < u2 && v > v1 && v < v2);
  });
  const scene = mesh.scene(...view, { floor: false, hue: 'informazione' });
  return {
    ...scene,
    marks: undefined,
    inks: [
      [null, 0],
      ['sistemi', 2],
    ],
    faceInk,
  };
}
