// Objects that come from the figures of the essays.
import { Mesh, tau, add, mul, cross, unit, rotate, random } from './kit.mjs';

// The staircase of the primes: one tread per integer up to 100, one rise at every prime.
// The handrail follows the logarithmic integral Li(x), the smooth estimate of the count.
export function scalaDeiPrimi() {
  const mesh = new Mesh(),
    perTurn = 20,
    rise = 0.33,
    inner = 0.5,
    outer = 2.05,
    slab = 0.07;
  const prime = n => {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  };
  let count = 0;
  const rail = [];
  let li = 0;
  const logIntegral = [0, 0, 0];
  for (let x = 2; x < 100; x++) {
    for (let k = 0; k < 20; k++) {
      const t = x + (k + 0.5) / 20;
      li += 1 / Math.log(t) / 20;
    }
    logIntegral.push(li);
  }
  for (let n = 1; n <= 100; n++) {
    if (prime(n)) count++;
    const a0 = (tau * (n - 1)) / perTurn,
      a1 = (tau * n) / perTurn,
      top = count * rise;
    mesh.ink(prime(n) ? 'sistemi' : null, prime(n) ? 1 : 0);
    const ids = mesh.box(
      (x, y, z) => {
        const a = x < 0 ? a0 : a1,
          r = y < 0 ? inner : outer;
        return [r * Math.cos(a), r * Math.sin(a), top + (z < 0 ? -slab : 0)];
      },
      [prime(n) ? 3 : 1, 2, 1],
    );
    if (prime(n)) {
      if (n === 97)
        mesh.name(
          [outer * Math.cos(a1), outer * Math.sin(a1), top],
          '97, il venticinquesimo primo',
          '97, the twenty-fifth prime',
        );
      // the riser that lifts this tread above the previous one
      mesh.box(
        (x, y, z) => {
          const r = y < 0 ? inner : outer;
          return [r * Math.cos(a0 + 0.004 * x), r * Math.sin(a0 + 0.004 * x), top - slab - (z < 0 ? rise - slab : 0)];
        },
        [0, 2, 2],
      );
    }
    rail.push([(outer + 0.04) * Math.cos(a1), (outer + 0.04) * Math.sin(a1), logIntegral[n] * rise + 0.02]);
  }
  mesh.ink('terra', 2).name(rail[44], 'Li(x)');
  mesh.tube(rail, 0.035, 5, { long: 0 });
  mesh.ink();
  // Central newel.
  mesh.patch(18, 1, (u, v) => [inner * Math.cos(tau * u), inner * Math.sin(tau * u), v * (count * rise + 0.4) - 0.1], {
    loopX: true,
    type: (i, j, d) => (d === 0 ? 2 : i % 3 === 0 ? 1 : 0),
  });
  return mesh.scene(0.9, 0.5);
}

function zeta(sigma, t) {
  const n = 64,
    d = [1 / n];
  let term = 1 / n;
  for (let j = 0; j < n; j++) {
    term *= (4 * (n + j) * (n - j)) / ((2 * j + 1) * (2 * j + 2));
    d.push(d[j] + term);
  }
  let re = 0,
    im = 0;
  for (let k = 0; k < n; k++) {
    const weight = ((k % 2 ? -1 : 1) * (d[k] - d[n])) / d[n],
      magnitude = Math.pow(k + 1, -sigma),
      phase = -t * Math.log(k + 1);
    re -= weight * magnitude * Math.cos(phase);
    im -= weight * magnitude * Math.sin(phase);
  }
  const m = Math.pow(2, 1 - sigma),
    a = 1 - m * Math.cos(t * Math.LN2),
    b = m * Math.sin(t * Math.LN2),
    q = a * a + b * b;
  return [(re * a + im * b) / q, (im * a - re * b) / q];
}

// The landscape of |zeta| over the critical strip: the first five zeros are wells on the middle line.
export function paesaggioZeta() {
  const mesh = new Mesh(),
    n = 20,
    m = 210,
    top = 36,
    width = 5.2,
    length = 15;
  const height = (sigma, t) => 2.5 * Math.tanh(Math.hypot(...zeta(sigma, t)) / 2.3);
  mesh.patch(n, m, (u, v) => [(u - 0.5) * width, (v - 0.5) * length, height(u, 0.2 + v * (top - 0.2))], {
    type: (i, j, d) => (d === 1 ? (i % 2 ? 0 : 1) : j % 3 === 0 ? 1 : 0),
  });
  mesh.ink('avorio', 1).name([0, 0.5 * length, height(0.5, top) + 0.02], 'Retta critica', 'Critical line');
  mesh.line(
    Array.from({ length: m + 1 }, (_, j) => [
      0,
      (j / m - 0.5) * length,
      height(0.5, 0.2 + (j / m) * (top - 0.2)) + 0.012,
    ]),
    3,
  );
  mesh
    .ink('sistemi', 2)
    .name([0, ((14.134725 - 0.2) / (top - 0.2) - 0.5) * length, 1.62], 'Primo zero: 14,13', 'First zero: 14.13');
  for (const zero of [14.134725, 21.02204, 25.010858, 30.424876, 32.935062]) {
    const y = ((zero - 0.2) / (top - 0.2) - 0.5) * length;
    mesh.tube(
      [
        [0, y, 0],
        [0, y, 1.5],
      ],
      0.028,
      5,
      { long: 0 },
    );
    mesh.box((a, b, c) => [a * 0.11, y + b * 0.11, 1.62 + c * 0.11]);
  }
  return mesh.scene(-0.62, 0.52);
}

// A bronchial tree: each fork turns the plane of branching by a quarter turn, so the tree fills space.
export function alberoBronchiale() {
  const mesh = new Mesh(),
    next = random(77);
  function branch(start, direction, planeNormal, length, radius, depth) {
    const steps = depth === 0 ? 7 : 4,
      points = [];
    for (let i = 0; i <= steps; i++) points.push(add(start, mul(direction, (length * i) / steps)));
    // The large airways, the branches, the tips where the air is exchanged.
    mesh.ink(depth < 7 ? null : 'terra', depth < 3 || depth === 7 ? 1 : 0);
    if (depth === 0) mesh.name(points[2], 'Trachea');
    mesh.tube(points, i => radius * (1 - (0.14 * i) / steps), 8, {
      long: 0,
      cap: depth >= 7,
    });
    if (depth >= 7) return;
    const end = points[steps],
      wide = 0.52 + 0.16 * next(),
      narrow = 0.34 + 0.1 * next(),
      turned = cross(direction, planeNormal);
    for (const [angle, scale] of [
      [wide, 0.78],
      [-narrow, 0.86],
    ]) {
      const heading = unit(add(rotate(direction, planeNormal, angle), [0, 0, -0.06]));
      branch(
        end,
        heading,
        unit(rotate(turned, heading, (next() - 0.5) * 0.5)),
        length * scale * (0.92 + 0.16 * next()),
        radius * scale * 0.97,
        depth + 1,
      );
    }
  }
  branch([0, 0, 6.2], [0, 0, -1], [0, 1, 0], 2.0, 0.46, 0);
  return mesh.scene(0.42, 0.2);
}

// Romanesco: florets on a cone at the golden angle, each a cone carrying its own spiral.
export function broccoloRomanesco() {
  const mesh = new Mesh(),
    golden = Math.PI * (3 - Math.sqrt(5)),
    total = 190,
    H = 3.4,
    R = 2.25;
  // The body under the florets hides what lies behind.
  mesh.patch(
    24,
    6,
    (u, v) => {
      const t = 0.04 + 0.96 * v;
      return [
        R * 0.93 * Math.pow(t, 0.8) * Math.cos(tau * u),
        R * 0.93 * Math.pow(t, 0.8) * Math.sin(tau * u),
        H * (1 - t * t * 0.55 - t * 0.45) - 0.05,
      ];
    },
    { loopX: true, type: () => 0 },
  );
  for (let k = total; k >= 1; k--) {
    const t = Math.sqrt(k / total),
      angle = k * golden,
      r = R * Math.pow(t, 0.8),
      z = H * (1 - t * t * 0.55 - t * 0.45);
    const centre = [r * Math.cos(angle), r * Math.sin(angle), z],
      outward = unit([Math.cos(angle) * 0.78, Math.sin(angle) * 0.78, 0.62]);
    const size = 0.09 + 0.46 * Math.pow(t, 1.3),
      side = unit(cross(outward, [0, 0, 1])),
      up = cross(side, outward),
      sides = 10,
      rings = 5;
    // One spiral in every thirteen has a colour of its own.
    mesh.ink(k % 13 ? null : 'sistemi', k % 13 ? k % 2 : 2);
    mesh.patch(
      sides,
      rings,
      (u, v) => {
        const a = tau * u + v * 2.6,
          w = size * 0.56 * (1 - v) * (1 + 0.1 * Math.cos(5 * a)),
          h = size * 1.55 * Math.pow(v, 0.85);
        return add(
          centre,
          add(mul(outward, h - size * 0.15), add(mul(side, w * Math.cos(a)), mul(up, w * Math.sin(a)))),
        );
      },
      { loopX: true, type: (i, j, d) => (d === 1 && i % 2 ? 1 : 0) },
    );
  }
  mesh.name([0, 0, H], 'Una spirale su tredici', 'One spiral in thirteen');
  return mesh.scene(0.5, 0.5);
}

// Diffusion-limited aggregation in space: every particle wanders until it touches the cluster.
export function aggregatoDLA() {
  const mesh = new Mesh(),
    next = random(2026),
    occupied = new Map([['0,0,0', 0]]),
    cells = [[0, 0, 0]];
  const moves = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  let reach = 1;
  while (cells.length < 1500) {
    const a = tau * next(),
      z = 2 * next() - 1,
      s = Math.sqrt(1 - z * z),
      launch = reach + 4;
    let p = [Math.round(launch * s * Math.cos(a)), Math.round(launch * s * Math.sin(a)), Math.round(launch * z)];
    for (let step = 0; step < 60000; step++) {
      const move = moves[Math.floor(next() * 6)],
        q = add(p, move);
      if (Math.hypot(...q) > launch + 10) break;
      if (occupied.has(q.join())) {
        occupied.set(p.join(), cells.length);
        cells.push(p);
        reach = Math.max(reach, Math.hypot(...p));
        break;
      }
      p = q;
    }
  }
  const half = 0.47,
    scale = 0.15;
  // The colour is the order of arrival: the first five hundred, the next, the last.
  const ages = [
    ['sistemi', 'Primi arrivi', 'First to arrive'],
    ['corpo', 'Secondi arrivi', 'Second to arrive'],
    ['quanti', 'Ultimi arrivi', 'Last to arrive'],
  ];
  for (const [n, [x, y, z]] of cells.entries()) {
    const [colour, it, en] = ages[Math.floor(n / 500)];
    mesh.ink(colour, 1);
    if (n % 500 === (n ? 499 : 0)) mesh.name([x * scale, y * scale, z * scale], it, en);
    const free = moves.map(m => !occupied.has([x + m[0], y + m[1], z + m[2]].join()));
    if (!free.some(Boolean)) continue;
    mesh.box((a, b, c) => [(x + a * half) * scale, (y + b * half) * scale, (z + c * half) * scale], [1, 1, 1]);
  }
  return mesh.scene(0.6, 0.42);
}

// The bowl of total energy over the plane of position and velocity, with a damped
// trajectory spiralling down to rest: the altimeter of the essay on balance.
export function concaDellEnergia() {
  const mesh = new Mesh(),
    level = r => 0.36 * r * r;
  mesh.patch(
    48,
    14,
    (u, v) => {
      const r = 0.02 + 2.5 * v;
      return [r * Math.cos(tau * u), r * Math.sin(tau * u), level(r)];
    },
    { loopX: true, type: (i, j, d) => (d === 0 ? (j === 14 ? 3 : 1) : i % 4 === 0 ? 1 : 0) },
  );
  // x'' = -x - 2γx', released from rest: the state is (x, v) and the energy never rises.
  const damping = 0.105,
    omega = Math.sqrt(1 - damping * damping),
    path = [];
  for (let i = 0; i <= 520; i++) {
    const t = i * 0.05,
      a = 2.35 * Math.exp(-damping * t);
    const x = a * (Math.cos(omega * t) + (damping / omega) * Math.sin(omega * t)),
      v = (-a / omega) * Math.sin(omega * t);
    path.push([x, v, level(Math.hypot(x, v)) + 0.05]);
  }
  mesh.ink('sistemi', 2).name(path[60], 'Traiettoria smorzata', 'Damped trajectory');
  mesh.tube(path, 0.035, 5, { long: 0 });
  mesh.ink('terra', 2).name(path[0], 'Partenza', 'Start');
  mesh.sphere([path[0][0], path[0][1], path[0][2] + 0.16], 0.17, 12, 6, 0);
  return mesh.scene(0.55, 0.56);
}
