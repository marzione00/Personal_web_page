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
    mesh.ink(1, !pale);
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
  const spot = lat => [R * Math.cos(lat) * Math.sin(0.5), -R * Math.cos(lat) * Math.cos(0.5), R * Math.sin(lat)];
  mesh.ink(1).name(spot(0.1), 'Margherite chiare: riflettono', 'Pale daisies: they reflect');
  mesh.tint(1).name(spot(1), 'Margherite scure: assorbono', 'Dark daisies: they absorb');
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
  mesh.ink(1);
  ball(R, cut, tau, 42, (i, j, d) => (d === 0 ? (j % 2 ? 0 : 1) : i === 0 || i === 42 ? 3 : i % 2 ? 0 : 1));
  const layers = [
    [1, false, 'Mantello superiore', 'Upper mantle'],
    [0, false, 'Mantello inferiore', 'Lower mantle'],
    [1, true, 'Nucleo esterno', 'Outer core'],
    [2, true, 'Nucleo interno', 'Inner core'],
  ];
  mesh.tint().sphere([0, 0, 0], R * shells[3], 20, 10, 0);
  mesh.name([0, 0, 0], layers[3][2], layers[3][3]);
  // The two flat faces of the cut, one band for each layer.
  for (const a of [0, cut]) {
    const dir = [Math.cos(a), Math.sin(a), 0];
    layers.forEach(([level, tinted, it, en], k) => {
      const inner = R * (shells[k + 1] || 0),
        outer = R * shells[k];
      mesh.ink(level, tinted);
      mesh.patch(
        1,
        36,
        (u, v) => {
          const r = inner + (outer - inner) * u,
            b = Math.PI * (v - 0.5);
          return add(mul(dir, r * Math.cos(b)), [0, 0, r * Math.sin(b)]);
        },
        { type: () => 0 },
      );
      const lat = [0.9, 0.35, -0.5][k],
        r = (inner + outer) / 2;
      if (k < 3 && (k % 2 ? a : !a)) mesh.name(add(mul(dir, r * Math.cos(lat)), [0, 0, r * Math.sin(lat)]), it, en);
    });
  }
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
  // One colour for each lobe: a passage from one to the other changes it.
  let from = 0;
  for (let i = 1; i <= points.length; i++)
    if (i === points.length || points[i][0] > 0 !== points[from][0] > 0) {
      mesh.ink(1, points[from][0] > 0);
      mesh.tube(points.slice(from, i + 1), 0.036, 4, { long: 0 });
      from = i;
    }
  mesh.name([1.1, 1.1, 0.35], 'Un verso della convezione', 'One sense of the convection');
  mesh.ink(1).name([-1.1, -1.1, 0.35], 'Il verso opposto', 'The opposite sense');
  return mesh.scene(0.75, 0.2);
}

// Twelve simulated elevations [x, y, z] on the vertices of a grid with step 1/8.
export const simulatedElevations = [
  [-0.875, -0.5, 0.19],
  [-0.5, -0.875, 0.27],
  [0.25, -0.75, 0.41],
  [0.75, -0.375, 0.32],
  [-0.625, 0, 0.68],
  [-0.25, 0.25, 0.96],
  [0.125, -0.25, 0.74],
  [0.625, 0.125, 0.56],
  [-0.75, 0.625, 0.36],
  [0, 0.75, 0.48],
  [0.5, 0.75, 0.85],
  [0.875, 0.5, 0.61],
];
// Weights fall with the square of the distance, so the estimate honours every sample exactly.
export function estimatedElevation(x, y) {
  let total = 0,
    weights = 0;
  for (const [a, b, z] of simulatedElevations) {
    const square = (a - x) ** 2 + (b - y) ** 2;
    if (!square) return z;
    total += z / square;
    weights += 1 / square;
  }
  return total / weights;
}

// From scattered measurements to a surface. The front corner is left open: only the pins with
// the measured heights are there; elsewhere the estimated surface passes through every pin.
export function terrenoStimato() {
  const mesh = new Mesh(),
    n = 48,
    size = 3,
    tall = 1.9,
    open = (x, y) => x > 0 && y < 0;
  const at = (x, y, z) => [x * size, y * size, z * tall];
  const ids = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = -1 + (2 * i) / n,
        y = -1 + (2 * j) / n;
      ids.push(open(x, y) ? -1 : mesh.v(at(x, y, estimatedElevation(x, y))));
    }
  const id = (i, j) => ids[j * (n + 1) + i],
    mid = n / 2,
    rim = (i, j, k, l) => {
      const same = (a, b, value) => a === value && b === value;
      return (
        same(i, k, 0) ||
        same(i, k, n) ||
        same(j, l, 0) ||
        same(j, l, n) ||
        (same(i, k, mid) && Math.max(j, l) <= mid) ||
        (same(j, l, mid) && Math.min(i, k) >= mid)
      );
    };
  const edge = (i, j, k, l, fine) => {
    const a = id(i, j),
      b = id(k, l);
    if (a >= 0 && b >= 0 && (rim(i, j, k, l) || fine)) mesh.edges.push([a, b, rim(i, j, k, l) ? 3 : 1]);
  };
  mesh.ink(1);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      if (i < n && j < n) {
        const face = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
        if (face.every(k => k >= 0)) mesh.faces.push(face);
      }
      if (i < n) edge(i, j, i + 1, j, j % 2 === 0);
      if (j < n) edge(i, j, i, j + 1, i % 2 === 0);
    }
  mesh.ink();
  for (let k = 0; k <= 8; k++) {
    const p = -1 + k / 4,
      type = k % 8 ? 1 : 2;
    mesh.line([at(-1, p, 0), at(1, p, 0)], type);
    mesh.line([at(p, -1, 0), at(p, 1, 0)], type);
  }
  mesh.tint().name(at(0.25, -0.75, 0.41), 'Quota misurata', 'Measured height');
  for (const [x, y, z] of simulatedElevations) {
    mesh.line([at(x, y, 0), at(x, y, z)], 2);
    mesh.box((a, b, c) => add(at(x, y, z), [a * 0.08, b * 0.08, c * 0.08]));
  }
  mesh.ink(1).name(at(-0.25, 0.25, 0.96), 'Superficie stimata', 'Estimated surface');
  return mesh.scene(0.5, 0.46);
}

// Watt's governor. The spindle turns with the engine: the balls open, the collar rises, and the lever closes the
// steam valve. When the engine slows down the balls fall and the valve opens again.
export function regolatoreDiWatt() {
  const mesh = new Mesh(),
    pivot = 4.2,
    arm = 2.35,
    open = 0.86,
    facing = -0.2,
    ballHeight = pivot - arm * Math.cos(open),
    reach = arm * Math.sin(open),
    collar = pivot - 2 * (arm * 0.5) * Math.cos(open),
    fulcrum = 1.75,
    valveY = 2.75,
    pipe = 0.75;
  const along = (r, z, side) => [side * r * Math.cos(facing), side * r * Math.sin(facing), z];
  const drum = (x, y, r, from, to, n = 40) => {
    mesh.patch(n, 1, (u, v) => [x + r * Math.cos(tau * u), y + r * Math.sin(tau * u), from + (to - from) * v], {
      loopX: true,
      type: (i, j, d) => (d === 0 ? 2 : 0),
    });
    for (const z of [from, to]) {
      const centre = mesh.v([x, y, z]),
        rim = Array.from({ length: n }, (_, k) =>
          mesh.v([x + r * Math.cos((tau * k) / n), y + r * Math.sin((tau * k) / n), z]),
        );
      rim.forEach((a, k) => mesh.faces.push(z === to ? [centre, a, rim[(k + 1) % n]] : [centre, rim[(k + 1) % n], a]));
    }
  };
  // The bed, and the toothed wheel that takes its motion from the engine.
  mesh.box((x, y, z) => [x * 2.2, y < 0 ? -1.7 : 3.55, z < 0 ? -0.22 : 0], [3, 3, 2]);
  drum(0, 0, 0.62, 0, 0.3);
  mesh.ink(1);
  drum(0, 0, 0.98, 0.42, 0.62, 48);
  for (let k = 0; k < 24; k++) {
    const a = (tau * k) / 24,
      out = [Math.cos(a), Math.sin(a), 0],
      side = [-out[1], out[0], 0];
    mesh.box((x, y, z) => add(add(mul(out, 1.03 + x * 0.07), mul(side, y * 0.06)), [0, 0, 0.52 + z * 0.1]), [1, 1, 1]);
  }
  mesh.ink();
  mesh.tube(
    [
      [0, 0, 0.3],
      [0, 0, pivot + 0.35],
    ],
    0.085,
    14,
    { long: 0 },
  );
  mesh.box((x, y, z) =>
    add(along(x * 0.26, pivot + z * 0.1, 1), [-y * 0.1 * Math.sin(facing), y * 0.1 * Math.cos(facing), 0]),
  );
  mesh.sphere([0, 0, pivot + 0.45], 0.14, 16, 10, 0);
  // The two arms, the lower links and the collar they lift.
  for (const side of [-1, 1]) {
    mesh.ink();
    mesh.tube([along(0.12, pivot, side), along(reach, ballHeight, side)], 0.055, 10, { long: 0 });
    mesh.tube([along(reach * 0.52, pivot - arm * 0.5 * Math.cos(open), side), along(0.26, collar, side)], 0.042, 10, {
      long: 0,
    });
    mesh.tint().sphere(along(reach, ballHeight, side), 0.44, 28, 16, 0);
  }
  mesh.ink(1);
  drum(0, 0, 0.27, collar - 0.2, collar - 0.08, 28);
  drum(0, 0, 0.27, collar + 0.08, collar + 0.2, 28);
  mesh.ink();
  drum(0, 0, 0.17, collar - 0.08, collar + 0.08, 28);
  // The path of the balls.
  mesh.line(
    Array.from({ length: 73 }, (_, k) => [
      reach * Math.cos((tau * k) / 72),
      reach * Math.sin((tau * k) / 72),
      ballHeight,
    ]),
    1,
  );
  // The lever on its column, from the collar to the rod of the valve.
  const slope = (y, z = collar) => [0, y, z - (y - fulcrum) * 0.12];
  mesh.ink();
  mesh.box((x, y, z) => [x * 0.1, fulcrum + y * 0.1, z < 0 ? 0 : collar - 0.06], [2, 2, 2]);
  mesh.ink(1).tube([slope(0.2), slope(valveY)], 0.05, 10, { long: 0 });
  mesh.ink().tube([slope(valveY), [0, valveY, pipe]], 0.035, 10, { long: 0 });
  // The steam pipe, open at the valve.
  for (const side of [-1, 1]) {
    mesh.ink();
    mesh.patch(
      32,
      1,
      (u, v) => [side * (0.52 + 1.4 * v), valveY + 0.42 * Math.cos(tau * u), pipe + 0.42 * Math.sin(tau * u)],
      { loopX: true, type: (i, j, d) => (d === 0 ? 2 : 0), flip: side < 0 },
    );
    mesh.box((x, y, z) => [side * 1.5 + x * 0.12, valveY + y * 0.2, z < 0 ? 0 : pipe - 0.36], [2, 2, 2]);
  }
  mesh.tint();
  const tilt = 0.75,
    disc = Array.from({ length: 32 }, (_, k) => {
      const c = 0.4 * Math.cos((tau * k) / 32),
        s = 0.4 * Math.sin((tau * k) / 32);
      return mesh.v([c * Math.sin(tilt), valveY + c * Math.cos(tilt), pipe + s]);
    }),
    hub = mesh.v([0, valveY, pipe]);
  disc.forEach((a, k) => {
    const b = disc[(k + 1) % 32];
    mesh.faces.push([hub, a, b]);
    mesh.edges.push([a, b, 3]);
  });
  mesh.name([0, valveY, pipe], 'Valvola del vapore', 'Steam valve');
  mesh.name(along(reach, ballHeight, -1), 'Sfere: si aprono con la velocità', 'Balls: they open with speed');
  mesh.ink(1).name([0, 0, collar + 0.1], 'Collare: sale con le sfere', 'Collar: it rises with the balls');
  return mesh.scene(2.72, 0.4);
}
