// The Earth as a system.
import { Mesh, tau, add, mul, cross, unit } from './kit.mjs';

// Daisyworld: pale daisies where the planet is warm, dark ones where it is cold.
// By reflecting or absorbing light they hold the temperature within the range in which they live.
export function daisyworld() {
  const mesh = new Mesh(),
    R = 2.5,
    golden = Math.PI * (3 - Math.sqrt(5)),
    total = 230;
  mesh.patch(
    36,
    18,
    (u, v) => {
      const a = tau * u,
        b = Math.PI * (v - 0.5) * 0.999;
      return [R * Math.cos(b) * Math.cos(a), R * Math.cos(b) * Math.sin(a), R * Math.sin(b)];
    },
    { loopX: true, type: (i, j, d) => (d === 0 ? (j % 3 === 0 ? 1 : 0) : i % 3 === 0 ? 1 : 0) },
  );
  for (let k = 0; k < total; k++) {
    const z = 1 - (2 * (k + 0.5)) / total,
      lat = Math.asin(z),
      a = k * golden,
      pale = Math.abs(lat) < 0.62 + 0.12 * Math.sin(5 * a);
    if (Math.abs(lat) > 1.25) continue;
    const normal = [Math.cos(lat) * Math.cos(a), Math.cos(lat) * Math.sin(a), z],
      east = unit(cross([0, 0, 1], normal)),
      north = cross(normal, east),
      size = pale ? 0.2 : 0.17;
    const centre = mesh.v(mul(normal, R + (pale ? 0.05 : 0.12))),
      rim = [];
    for (let p = 0; p < 8; p++) {
      const t = (tau * p) / 8,
        r = size * (pale ? (p % 2 ? 0.62 : 1) : 1);
      rim.push(mesh.v(add(mul(normal, R + 0.02), add(mul(east, r * Math.cos(t)), mul(north, r * Math.sin(t))))));
    }
    for (let p = 0; p < 8; p++) {
      const q = (p + 1) % 8;
      mesh.faces.push([centre, rim[p], rim[q]]);
      mesh.edges.push([rim[p], rim[q], pale ? 3 : 1]);
      if (!pale) mesh.edges.push([centre, rim[p], 2]);
    }
  }
  return mesh.scene(0.5, 0.3);
}

// The Earth in section, with the radii at which the speed of seismic waves changes: 660 km down,
// the core-mantle boundary and the inner core. One quarter is removed to show the layers.
export function pianetaInSezione() {
  const mesh = new Mesh(),
    R = 2.6,
    cut = Math.PI / 2,
    shells = [1, 0.896, 0.546, 0.192];
  const ball = (r, from, to, n, types) =>
    mesh.patch(
      n,
      18,
      (u, v) => {
        const a = from + (to - from) * u,
          b = Math.PI * (v - 0.5) * 0.999;
        return [r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b)];
      },
      { type: types },
    );
  ball(R, cut, tau, 42, (i, j, d) => (d === 0 ? (j % 2 ? 0 : 1) : i === 0 || i === 42 ? 3 : i % 2 ? 0 : 1));
  mesh.sphere([0, 0, 0], R * shells[3], 20, 10, 2);
  // The two flat faces of the cut, with the boundaries between the layers.
  for (const a of [0, cut]) {
    const dir = [Math.cos(a), Math.sin(a), 0];
    mesh.patch(
      14,
      24,
      (u, v) => {
        const r = R * (shells[3] * 0.98 + (1 - shells[3] * 0.98) * u),
          b = Math.PI * (v - 0.5);
        return add(mul(dir, r * Math.cos(b)), [0, 0, r * Math.sin(b)]);
      },
      { type: (i, j, d) => 0 },
    );
    for (const [k, s] of shells.entries()) {
      if (k === 3) continue;
      const arc = [];
      for (let i = 0; i <= 48; i++) {
        const b = Math.PI * (i / 48 - 0.5);
        arc.push(add(mul(dir, R * s * Math.cos(b)), [0, 0, R * s * Math.sin(b)]));
      }
      mesh.line(
        arc.map(p => add(p, mul(a ? [-1, 0, 0] : [0, -1, 0], -0.004))),
        3,
      );
    }
  }
  mesh.line(
    [
      [0, 0, -R],
      [0, 0, R],
    ],
    3,
  );
  return mesh.scene(1.92, 0.34);
}

// The Lorenz attractor: one trajectory, never repeating, wound on two lobes.
export function attrattoreDiLorenz() {
  const mesh = new Mesh(),
    f = ([x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z];
  let state = [1, 1, 20];
  const dt = 0.0085,
    points = [];
  const step = s => {
    const k1 = f(s),
      k2 = f(add(s, mul(k1, dt / 2))),
      k3 = f(add(s, mul(k2, dt / 2))),
      k4 = f(add(s, mul(k3, dt)));
    return add(s, mul(add(add(k1, mul(k2, 2)), add(mul(k3, 2), k4)), dt / 6));
  };
  for (let i = 0; i < 400; i++) state = step(state);
  for (let i = 0; i < 2900; i++) {
    state = step(state);
    points.push([state[0] * 0.13, state[1] * 0.13, (state[2] - 24) * 0.13]);
  }
  mesh.tube(points, 0.034, 4, { long: 2, every: 2, cap: true });
  return mesh.scene(0.75, 0.2);
}
