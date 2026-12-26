// Quantum mechanics and carbon.
import { Mesh, tau } from './kit.mjs';

// Hopf fibration: every point of a sphere is a circle in space; circles over one latitude weave a torus.
export function fibrazioneDiHopf() {
  const mesh = new Mesh();
  for (const [theta, fibres, radius, inner] of [
    [0.62, 12, 0.034, true],
    [1.12, 16, 0.04, false],
    [1.75, 20, 0.05, false],
  ]) {
    mesh.ink(inner ? 2 : 1, inner);
    for (let k = 0; k < fibres; k++) {
      const phi = (tau * k) / fibres,
        points = [];
      for (let i = 0; i < 64; i++) {
        const psi = (tau * i) / 64,
          a = Math.cos(theta / 2),
          b = Math.sin(theta / 2);
        const x1 = a * Math.cos(psi + phi),
          x2 = a * Math.sin(psi + phi),
          x3 = b * Math.cos(psi),
          x4 = b * Math.sin(psi),
          w = 1 - x4;
        points.push([x1 / w, x3 / w, x2 / w].map(c => c * 1.5));
      }
      mesh.tube(points, radius, 5, { closed: true, long: 0 });
    }
  }
  return mesh.scene(0.5, 0.42);
}

// The double slit: a plane wave meets a wall with two openings; the two circular waves
// overlap, and the far wall records where they reinforce each other.
export function doppiaFenditura() {
  const mesh = new Mesh(),
    k = 9,
    slit = 1.2,
    wallY = -1.6,
    screenY = 3.4,
    half = 3.1;
  const field = (x, y) => {
    if (y < wallY) return 0.1 * Math.cos(k * (y - wallY));
    const r1 = Math.hypot(x - slit, y - wallY) + 0.12,
      r2 = Math.hypot(x + slit, y - wallY) + 0.12;
    return 0.2 * (Math.cos(k * r1) / Math.sqrt(1 + 2.2 * r1) + Math.cos(k * r2) / Math.sqrt(1 + 2.2 * r2));
  };
  mesh.ink(1);
  mesh.patch(
    90,
    126,
    (u, v) => {
      const x = (u - 0.5) * 2 * half,
        y = -3.4 + v * (screenY + 3.4);
      return [x, y, field(x, y)];
    },
    { type: (i, j, d) => (d === 0 ? (j % 2 ? 0 : 1) : i % 6 === 0 ? 1 : 0) },
  );
  // The wall with its two openings.
  mesh.ink().name([half, wallY, 1.05], 'Due aperture', 'Two openings');
  for (const [a, b] of [
    [-half, -slit - 0.14],
    [-slit + 0.14, slit - 0.14],
    [slit + 0.14, half],
  ])
    mesh.box((x, y, z) => [x < 0 ? a : b, wallY + y * 0.06, z < 0 ? -0.25 : 1.05], [3, 1, 2]);
  // The far wall and the bars of the recorded intensity.
  mesh.box((x, y, z) => [x * half, screenY + 0.1 + y * 0.05, z < 0 ? -0.25 : 1.5], [3, 1, 2]);
  mesh.tint().name([0, screenY, 1.35], 'Intensità sullo schermo', 'Intensity on the screen');
  for (let i = 0; i < 71; i++) {
    const x = (i / 70 - 0.5) * 2 * half * 0.97,
      r1 = Math.hypot(x - slit, screenY - wallY),
      r2 = Math.hypot(x + slit, screenY - wallY);
    const intensity = Math.pow(Math.cos((k * (r1 - r2)) / 2), 2) * Math.exp((-x * x) / 12);
    mesh.box(
      (a, b, c) => [x + a * 0.034, screenY - 0.02 + b * 0.04, c < 0 ? -0.2 : -0.2 + 0.15 + 1.35 * intensity],
      [0, 0, 0],
    );
  }
  return mesh.scene(-0.6, 0.5);
}

// A graphene ribbon closed with a half twist. The honeycomb is mirror-symmetric about the
// middle of the ribbon, so the lattice closes on itself after the turn.
export function moebiusGrafenico() {
  const mesh = new Mesh(),
    cells = 30,
    w3 = Math.sqrt(3),
    L = cells * w3,
    R = L / tau,
    rows = [-3, -2.5, -1.5, -1, 0, 0.5, 1.5, 2, 3, 3.5, 4.5, 5];
  const place = (x, y) => {
    const u = (tau * x) / L,
      v = (y - 1) * 0.92;
    return [(R + v * Math.cos(u / 2)) * Math.cos(u), (R + v * Math.cos(u / 2)) * Math.sin(u), v * Math.sin(u / 2)].map(
      c => c * 0.42,
    );
  };
  // The band itself: faces only, to hide the far side of the ribbon.
  mesh.patch(150, 4, (a, b) => place(a * L, 1 + (((b - 0.5) * 8.6) / 0.92) * 0.98), { type: () => 0 });
  const atoms = [];
  for (let c = 0; c < cells; c++)
    for (const y of rows) {
      const shifted = Math.abs((((y % 3) + 3) % 3) - 0.5) < 0.01 || Math.abs((((y % 3) + 3) % 3) - 1.5) < 0.01;
      atoms.push([c * w3 + (shifted ? w3 / 2 : 0), y]);
    }
  const ids = atoms.map(([x, y]) => mesh.v(place(x, y)));
  mesh.ink(1);
  // Bonds: neighbours at distance one, also across the seam, where the ribbon comes back mirrored.
  const images = atoms
    .map(([x, y], k) => [
      [x, y, k],
      [x + L, 2 - y, k],
      [x - L, 2 - y, k],
    ])
    .flat();
  const known = new Set(),
    border = [];
  for (let a = 0; a < atoms.length; a++)
    for (const [x, y, b] of images) {
      if (b <= a && Math.abs(x - atoms[b][0]) < 1e-9) continue;
      const d = Math.hypot(atoms[a][0] - x, atoms[a][1] - y);
      if (Math.abs(d - 1) < 0.02 && !known.has(Math.min(a, b) + '-' + Math.max(a, b))) {
        known.add(Math.min(a, b) + '-' + Math.max(a, b));
        const outer = Math.abs(atoms[a][1] - 1) > 3.9 || Math.abs(y - 1) > 3.9;
        (outer ? border : mesh.edges).push([ids[a], ids[b], outer ? 3 : 2]);
      }
    }
  // After the turn the two sides of the ribbon are one line.
  mesh.tint().name(place(0, 5), 'Un solo bordo', 'A single edge');
  mesh.edges.push(...border);
  return mesh.scene(0.55, 0.5, { stroke: 1.5 });
}

// The Bloch sphere: every point of the surface is a pure state of one qubit. The rod is a state at
// 60 degrees from the pole; its shadow on the equatorial plane and the two arcs give its angles.
export const blochAngles = { theta: Math.PI / 3, phi: 0.9 };
export function sferaDiBloch() {
  const mesh = new Mesh(),
    R = 2.4,
    { theta, phi } = blochAngles;
  const at = (t, p, r = R) => [r * Math.sin(t) * Math.cos(p), r * Math.sin(t) * Math.sin(p), r * Math.cos(t)];
  const curve = (n, point, type) =>
    mesh.line(
      Array.from({ length: n + 1 }, (_, i) => point(i / n)),
      type,
    );
  // Thin wires, so that the far side stays visible through the near one.
  const wire = (n, point, closed) =>
    mesh.tube(
      Array.from({ length: closed ? n : n + 1 }, (_, i) => point(i / n)),
      0.012,
      3,
      { closed, long: 0 },
    );
  for (let i = 0; i < 16; i++) wire(40, t => at(Math.PI * (0.02 + 0.96 * t), (tau * i) / 16), false);
  for (let j = 1; j < 10; j++) if (j !== 5) wire(72, t => at((Math.PI * j) / 10, tau * t), true);
  mesh.ink(1);
  curve(120, t => at(Math.PI / 2, tau * t), 3);
  mesh.ink(1).name(at(0, 0), '|0⟩').name(at(Math.PI, 0), '|1⟩');
  // Axes, with the two states of the computational basis at the poles.
  mesh.line([at(0, 0, R * 1.16), at(Math.PI, 0, R * 1.16)], 2);
  mesh.line([at(Math.PI / 2, 0, R * 1.12), at(Math.PI / 2, Math.PI, R * 1.12)], 2);
  mesh.line([at(Math.PI / 2, Math.PI / 2, R * 1.12), at(Math.PI / 2, -Math.PI / 2, R * 1.12)], 2);
  mesh.sphere(at(0, 0), 0.1, 12, 8, 2);
  mesh.sphere(at(Math.PI, 0), 0.1, 12, 8, 2);
  // The state and its angles.
  const tip = at(theta, phi),
    neck = at(theta, phi, R * 0.86);
  mesh.tint().name(tip, 'Stato', 'State');
  mesh.tube([[0, 0, 0], neck], 0.055, 10, { long: 0 });
  mesh.tube([neck, tip], i => (i ? 0.004 : 0.17), 14, { long: 0 });
  mesh.ink(1);
  mesh.sphere([0, 0, 0], 0.09, 12, 8, 2);
  const foot = at(Math.PI / 2, phi, R * Math.sin(theta));
  mesh.line([[0, 0, 0], foot, tip], 2);
  mesh.tint().name(at(theta / 2, phi, R * 0.42), 'θ = 60°');
  curve(28, t => at(theta * t, phi, R * 0.42), 3);
  mesh.tint().name(at(Math.PI / 2, phi / 2, R * 0.42), 'φ');
  curve(28, t => at(Math.PI / 2, phi * t, R * 0.42), 3);
  return mesh.scene(1.75, 0.3, { air: 0.92 });
}
