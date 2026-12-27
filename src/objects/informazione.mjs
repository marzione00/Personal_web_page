// Information theory and the geometry of learning.
import { Mesh, tau, add, sub, mul, cross, unit, random } from './kit.mjs';

// Maxwell's demon as a small robot astride the wall between two chambers of gas. It watches the
// molecules, lifts the shutter for the fast ones and keeps a record of every decision on a tape.
export function demoneDiMaxwell() {
  const mesh = new Mesh(),
    rnd = random(11),
    W = 3.3,
    D = 1.35,
    H = 2.3,
    t = 0.1,
    gap = 0.78,
    seatY = 0.3,
    k = 1.5;
  const span = (lo, hi) => lo + (hi - lo) * rnd();
  mesh.box((x, y, z) => [x * (W + 0.3), y < 0 ? -2.35 : D + 0.3, z < 0 ? -0.22 : 0], [3, 3, 2]);
  // Back wall and the glass edges of the two chambers.
  mesh.patch(22, 6, (u, v) => [(u - 0.5) * 2 * W, D, v * H], {
    type: (i, j, d) => (d === 0 ? (j % 2 ? 0 : 1) : i % 4 ? 0 : 1),
  });
  for (const s of [-1, 1]) {
    mesh.line(
      [
        [s * W, -D, 0],
        [s * t, -D, 0],
      ],
      2,
    );
    mesh.line(
      [
        [s * W, -D, H],
        [s * t, -D, H],
      ],
      2,
    );
    mesh.line(
      [
        [s * W, -D, 0],
        [s * W, -D, H],
        [s * W, D, H],
      ],
      2,
    );
    mesh.line(
      [
        [s * W, -D, 0],
        [s * W, D, 0],
      ],
      2,
    );
  }
  // The wall. Its front end is cut by the doorway, so the passage shows against the far chamber.
  const door = { y1: -D + gap, z0: 0.8, z1: 1.5 };
  for (const [y0, y1, z0, z1] of [
    [door.y1, D, 0, H],
    [-D, door.y1, 0, door.z0],
    [-D, door.y1, door.z1, H],
  ])
    mesh.box((x, y, z) => [x * t, y < 0 ? y0 : y1, z < 0 ? z0 : z1], [2, 2, 2]);
  mesh.ink(1);
  // The shutter, lifted, with the rod the demon holds.
  const rodX = -t - 0.05,
    rodY = -D + gap / 2,
    plateTop = door.z1 + 0.78,
    grip = [rodX, rodY, 3.02];
  mesh.box((x, y, z) => [rodX + x * 0.028, rodY + y * (gap / 2 + 0.04), z < 0 ? door.z1 + 0.05 : plateTop], [1, 3, 3]);
  mesh.tube(
    [
      [rodX, rodY, plateTop],
      [rodX, rodY, grip[2] - 0.04],
    ],
    0.03,
    5,
    { long: 2, every: 1 },
  );
  mesh.name([rodX, rodY, plateTop], 'Saracinesca', 'Shutter');
  mesh.ink(1);
  // The robot, in its own coordinates: origin on top of the wall, front towards -y.
  const at = p => [p[0] * k, seatY + p[1] * k, H + p[2] * k],
    local = p => [p[0] / k, (p[1] - seatY) / k, (p[2] - H) / k];
  const block = (x0, x1, y0, y1, z0, z1, types) =>
    mesh.box((x, y, z) => at([x < 0 ? x0 : x1, y < 0 ? y0 : y1, z < 0 ? z0 : z1]), types);
  for (const s of [-1, 1]) {
    block(...(s < 0 ? [-0.35, -0.15] : [0.15, 0.35]), -0.12, 0.12, -0.48, 0.04, [2, 2, 2]);
    block(...(s < 0 ? [-0.41, -0.13] : [0.13, 0.41]), -0.26, 0.15, -0.62, -0.48, [2, 2, 2]);
  }
  block(-0.38, 0.38, -0.28, 0.28, 0, 0.26, [3, 3, 2]);
  block(-0.33, 0.33, -0.25, 0.25, 0.26, 0.92, [3, 3, 3]);
  for (let i = 0; i < 3; i++) mesh.line([at([-0.19, -0.252, 0.46 + i * 0.11]), at([0.19, -0.252, 0.46 + i * 0.11])], 3);
  mesh.tube([at([0, 0, 0.92]), at([0, 0, 1.02])], 0.09 * k, 8, { long: 1, ring: 1, cap: false });
  block(-0.29, 0.29, -0.25, 0.25, 1.02, 1.52, [3, 3, 3]);
  const eye = [-0.03, -0.25, 1.26];
  mesh.name(at([0.29, 0, 1.4]), 'Demone', 'Demon').tint();
  mesh.sphere(at(eye), 0.17 * k, 16, 7, 2);
  mesh.sphere(at(add(eye, [-0.04, -0.13, -0.05])), 0.07 * k, 8, 4, 3);
  mesh.ink(1);
  for (const s of [-1, 1])
    mesh.tube(
      [at([s * 0.17, 0, 1.52]), at([s * 0.22, 0, 1.68]), at([s * 0.32, 0, 1.82])],
      i => [0.07, 0.045, 0.006][i] * k,
      6,
      { long: 2, every: 2, cap: false },
    );
  const hand = local(grip);
  mesh.tube([at([-0.33, -0.05, 0.8]), at([-0.66, -0.38, 0.86]), at(add(hand, [-0.02, 0.05, 0.02]))], 0.058 * k, 6, {
    long: 2,
    every: 2,
    ring: 1,
  });
  mesh.sphere(grip, 0.1 * k, 10, 5, 2);
  mesh.tube([at([0.33, -0.05, 0.8]), at([0.7, -0.2, 0.62]), at([0.95, -0.34, 1.08])], 0.058 * k, 6, {
    long: 2,
    every: 2,
    ring: 1,
  });
  mesh.sphere(at([0.95, -0.34, 1.08]), 0.1 * k, 10, 5, 2);
  const tail = [];
  for (let i = 0; i <= 12; i++) {
    const s = i / 12;
    tail.push(at([0.1 + 0.8 * s * s, 0.28 + 0.45 * Math.sin(s * 2.4), 0.12 + 0.95 * s - 0.5 * s * s * s]));
  }
  mesh.tube(tail, i => (i < 10 ? 0.032 : [0.12, 0.06, 0.004][i - 10]) * k, 5, { long: 2, every: 1, cap: false });
  // The gas: slow molecules gather on the left, fast ones on the right. The length of the wake is the speed.
  const placed = [];
  const molecule = (p, v, fast) => {
    const d = unit(v);
    mesh.ink(1, fast);
    mesh.sphere(p, 0.11, fast ? 10 : 8, fast ? 5 : 4, fast ? 2 : 1);
    mesh.tube([sub(p, mul(d, 0.1)), sub(p, mul(d, fast ? 1.0 : 0.26))], i => (i ? 0.004 : 0.085), 6, {
      long: fast ? 2 : 1,
      every: fast ? 1 : 2,
      cap: false,
    });
    placed.push(p);
  };
  molecule([0.05, rodY, 1.15], [1, 0, 0], true);
  molecule([-1.45, rodY + 0.06, 1.08], [1, -0.02, 0.05], true);
  for (const s of [-1, 1])
    for (let made = 0, tries = 0; made < 15 && tries < 6000; tries++) {
      const p = [s * span(t + 0.35, W - 0.3), span(-D + 0.25, D - 0.3), span(0.25, H - 0.3)];
      if (Math.abs(p[0]) < 0.95 && Math.abs(p[1] - seatY) < 0.6 && p[2] > 1.1) continue;
      if (Math.abs(p[0]) < 2.6 && p[1] < door.y1 + 0.25 && Math.abs(p[2] - 1.15) < 0.5) continue;
      if (placed.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.56)) continue;
      const fast = s > 0 ? made !== 6 : made === 9,
        angle = span(0, tau),
        lift = span(-0.45, 0.45);
      molecule(p, [Math.cos(angle), Math.sin(angle) * 0.5, lift], fast);
      made++;
    }
  // Two thermometers: the left chamber cools, the right one warms.
  for (const [s, level] of [
    [-1, 0.62],
    [1, 1.62],
  ]) {
    const x = s * (W - 0.15),
      y = -1.62;
    mesh
      .ink(2, s > 0)
      .name([x, y, level], ...(s < 0 ? ['Lente: freddo', 'Slow: cold'] : ['Veloci: caldo', 'Fast: hot']));
    mesh.sphere([x, y, 0.18], 0.17, 10, 5, 2);
    mesh.tube(
      [
        [x, y, 0.3],
        [x, y, level],
      ],
      0.07,
      8,
      { long: 3, every: 2, ring: 1 },
    );
    mesh.line(
      [
        [x + 0.16, y, 0.34],
        [x + 0.16, y, 1.9],
      ],
      3,
    );
    for (let i = 0; i < 9; i++)
      mesh.line(
        [
          [x + 0.16, y, 0.34 + i * 0.195],
          [x + (i % 4 ? 0.24 : 0.32), y, 0.34 + i * 0.195],
        ],
        3,
      );
  }
  // The record: one cell of tape for every molecule the demon has judged; the head sits at the foot of the wall.
  mesh.ink(1);
  const cells = 28,
    tapeY = -1.98,
    x0 = -W + 0.55,
    length = 2 * W - 1.1,
    step = length / cells;
  mesh.patch(cells, 1, (u, v) => [x0 + u * length, tapeY + (v - 0.5) * 0.36, 0.012], {
    type: (i, j, d) => (d === 0 ? 2 : 1),
  });
  for (let i = 0; i < cells / 2; i++)
    if (rnd() < 0.55)
      mesh.box(
        (x, y, z) => [x0 + (i + 0.5) * step + x * step * 0.3, tapeY + y * 0.11, z < 0 ? 0.012 : 0.13],
        [2, 2, 2],
      );
  mesh.name([0, tapeY, 0.4], 'Nastro delle decisioni', 'Tape of the decisions');
  mesh.box((x, y, z) => [x * 0.2, tapeY + y * 0.27, z < 0 ? 0.17 : 0.4], [3, 3, 2]);
  for (const s of [-1, 1]) mesh.box((x, y, z) => [x * 0.2, tapeY + s * 0.235 + y * 0.035, z < 0 ? 0 : 0.17], [2, 2, 2]);
  mesh.tube(
    [
      [0, tapeY + 0.27, 0.3],
      [0, -D - 0.12, 0.3],
      [0, -D - 0.03, 0.05],
    ],
    0.022,
    4,
    { long: 1, every: 1, cap: false },
  );
  return mesh.scene(-0.62, 0.42);
}

// Parabolic dish opening along `axis`, with feed on three struts, yoke and pedestal down to z = 0.
function dish(mesh, apex, axis, radius, depth, weight = 2) {
  const a = unit(axis),
    side = unit(cross(a, [0, 0, 1])),
    up = cross(side, a);
  const at = (rho, angle, back = 0) =>
    add(
      apex,
      add(
        mul(a, depth * rho * rho - back),
        add(mul(side, radius * rho * Math.cos(angle)), mul(up, radius * rho * Math.sin(angle))),
      ),
    );
  mesh.patch(18, 5, (u, v) => at(0.05 + 0.95 * v, tau * u), {
    loopX: true,
    type: (i, j, d) => (d === 0 ? (j === 5 ? 3 : 1) : i % 3 === 0 ? weight : 0),
  });
  const focus = add(apex, mul(a, (radius * radius) / (4 * depth)));
  for (let k = 0; k < 3; k++)
    mesh.tube([at(0.96, tau * (k / 3) + 0.52), focus], radius * 0.022, 4, { long: 2, every: 2, cap: false });
  mesh.sphere(focus, radius * 0.11, 8, 4, 2);
  const hub = add(apex, mul(a, -radius * 0.3));
  mesh.tube([apex, hub], i => radius * (i ? 0.16 : 0.3), 8, { long: 1, ring: 1 });
  mesh.tube(
    [hub, [hub[0], hub[1], hub[2] - radius * 0.35], [hub[0], hub[1], 0]],
    i => radius * (i === 2 ? 0.34 : 0.14),
    8,
    { long: 1, every: 2, ring: 1 },
  );
  return focus;
}

// The capacity of a noisy channel. Below, a link: a transmitter, a wave that picks up noise, a receiver.
// Above, what the receiver can tell apart: each message arrives somewhere inside its own sphere of noise,
// and the number of such spheres that fit in the large one is the number of messages the link can carry.
export function capacitaDelCanale() {
  const mesh = new Mesh(),
    rnd = random(5),
    linkY = -1.15,
    axisZ = 1.25,
    r = 0.5,
    R = 3 * r,
    centre = [0, 0.75, 3.35];
  mesh.ink(1).name([-3.55, linkY, axisZ + 0.95], 'Trasmettitore', 'Transmitter');
  dish(mesh, [-3.55, linkY, axisZ], [1, 0, 0], 0.95, 0.3);
  mesh.ink(1).name([3.55, linkY, axisZ + 0.95], 'Ricevitore', 'Receiver');
  dish(mesh, [3.55, linkY, axisZ], [-1, 0, 0], 0.95, 0.3);
  mesh.tint().name([0.4, linkY, axisZ], 'Onda con rumore', 'Wave with noise');
  // The wave: clean at the transmitter, more and more disturbed on the way.
  const n = 150,
    noise = [];
  let drift = 0;
  for (let i = 0; i <= n; i++) {
    drift = drift * 0.72 + (rnd() - 0.5) * 0.9;
    noise.push(drift);
  }
  mesh.patch(
    n,
    1,
    (u, v, i) => {
      const x = -2.55 + u * 5.1,
        grow = Math.pow(u, 1.6);
      return [
        x,
        linkY + (v - 0.5) * 0.3,
        axisZ + 0.34 * Math.sin(u * tau * 7) * (1 - 0.25 * u) + 0.2 * grow * noise[i],
      ];
    },
    { type: (i, j, d) => (d === 0 ? 3 : i % 3 === 0 ? 1 : 0) },
  );
  mesh.ink(1);
  // The large sphere, of radius three times the small one: glass, lines only.
  for (let k = 0; k < 12; k++) {
    const a = (Math.PI * k) / 12,
      ring = [];
    for (let i = 0; i <= 48; i++) {
      const b = (tau * i) / 48;
      ring.push(add(centre, [R * Math.cos(b) * Math.cos(a), R * Math.cos(b) * Math.sin(a), R * Math.sin(b)]));
    }
    mesh.line(ring, 1);
  }
  for (const lat of [-0.9, -0.45, 0, 0.45, 0.9]) {
    const ring = [];
    for (let i = 0; i <= 64; i++) {
      const b = (tau * i) / 64;
      ring.push(add(centre, [R * Math.cos(lat) * Math.cos(b), R * Math.cos(lat) * Math.sin(b), R * Math.sin(lat)]));
    }
    mesh.line(ring, lat === 0 ? 2 : 1);
  }
  // Thirteen spheres of noise: one in the middle, twelve around it, each touching its neighbours.
  const spots = [[0, 0, 0]];
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [1, 2],
  ])
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const p = [0, 0, 0];
        p[i] = a * Math.SQRT2 * r;
        p[j] = b * Math.SQRT2 * r;
        spots.push(p);
      }
  const tilt = p => {
    const c = Math.cos(0.5),
      s = Math.sin(0.5),
      q = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c],
      c2 = Math.cos(0.35),
      s2 = Math.sin(0.35);
    return [q[0] * c2 - q[1] * s2, q[0] * s2 + q[1] * c2, q[2]];
  };
  const centres = spots.map(p => add(centre, tilt(p)));
  // The one nearest the viewer is left open, to show the word sent and the point received.
  let open = 1;
  for (let i = 1; i < centres.length; i++)
    if (
      centres[i][1] - centres[i][0] * 0.4 - centres[i][2] * 0.2 <
      centres[open][1] - centres[open][0] * 0.4 - centres[open][2] * 0.2
    )
      open = i;
  mesh.ink();
  centres.forEach((c, i) => {
    if (i !== open) {
      mesh.sphere(c, r * 0.985, 14, 7, 1);
      return;
    }
    const circle = (normal, type) => {
      const n = unit(normal),
        u = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])),
        v = cross(n, u),
        ring = [];
      for (let s = 0; s <= 40; s++) {
        const b = (tau * s) / 40;
        ring.push(add(c, add(mul(u, r * Math.cos(b)), mul(v, r * Math.sin(b)))));
      }
      mesh.line(ring, type);
    };
    mesh.ink(1).name(add(c, [0, 0, r]), 'Rumore attorno a una parola', 'Noise around a word');
    circle([0, 0, 1], 3);
    circle([1, 0, 0], 3);
    circle([0, 1, 0], 3);
    circle([1, 1, 0], 2);
    circle([1, -1, 0], 2);
    const got = add(c, [-0.17, -0.26, 0.19]);
    mesh.tint().sphere(c, 0.085, 8, 4, 0);
    mesh.ink(2).sphere(got, 0.065, 8, 4, 0);
    mesh.line([c, got], 3);
    mesh.ink();
  });
  // The stand.
  mesh.tube(
    [
      [centre[0], centre[1], 0],
      [centre[0], centre[1], 0.14],
      [centre[0], centre[1], 0.2],
      [centre[0], centre[1], centre[2] - R],
    ],
    i => [0.62, 0.62, 0.1, 0.07][i],
    12,
    { long: 1, every: 2, ring: 1 },
  );
  return mesh.scene(-0.3, 0.3);
}

// A Huffman tree as a mobile: frequent symbols hang high on short codes, rare ones lower.
// The volume of each leaf is its probability; the plane of branching turns at every level.
export function alberoDiHuffman() {
  const mesh = new Mesh();
  let nodes = [0.28, 0.2, 0.15, 0.12, 0.1, 0.07, 0.05, 0.03].map(p => ({ p }));
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.p - b.p);
    const [a, b] = nodes.splice(0, 2);
    nodes.push({ p: a.p + b.p, kids: [b, a] });
  }
  function hang(node, at, depth, spread, code = '') {
    if (!node.kids) {
      const s = 0.53 * Math.cbrt(node.p / 0.28);
      // The most frequent symbols have the shortest code words.
      mesh.ink(code.length < 3 ? 2 : 1, code.length < 3).name([at[0], at[1], at[2] - s], code);
      mesh.box((a, b, c) => [at[0] + a * s, at[1] + b * s, at[2] - s + c * s], [3, 3, 3]);
      return;
    }
    const axis = depth % 2 ? [0, 1, 0] : [1, 0, 0],
      drop = 1.05;
    mesh.ink().sphere(at, 0.1, 8, 4, 0);
    node.kids.forEach((kid, k) => {
      const side = (k ? 1 : -1) * spread,
        bar = add(at, mul(axis, side)),
        below = add(bar, [0, 0, -drop]);
      mesh.ink();
      mesh.tube([at, bar, below], 0.02 + 0.05 * Math.sqrt(kid.p), 5, { long: 2, every: 2, cap: false });
      hang(kid, below, depth + 1, spread * 0.62, code + k);
    });
  }
  hang(nodes[0], [0, 0, 5.4], 0, 2.5);
  return mesh.scene(0.5, 0.3);
}

// The Hamming cube: the eight words of three bits. The two code words 000 and 111 are as far
// apart as possible, and every other word is one step from exactly one of them.
export function cuboDiHamming() {
  const mesh = new Mesh(),
    s = 1.7,
    at = k => [k & 1 ? s : -s, (k >> 1) & 1 ? s : -s, ((k >> 2) & 1 ? s : -s) + 2.1];
  for (let a = 0; a < 8; a++)
    for (let bit = 0; bit < 3; bit++) {
      const b = a ^ (1 << bit);
      if (b < a) continue;
      const heavy = a === 0 || b === 7;
      mesh.ink(+heavy, a === 0);
      mesh.tube([at(a), at(b)], heavy ? 0.06 : 0.02, heavy ? 6 : 4, { long: heavy ? 3 : 1, every: 2, cap: false });
    }
  // Each word takes the colour of the code word it is corrected to.
  for (let k = 0; k < 8; k++) {
    const ones = (k & 1) + ((k >> 1) & 1) + ((k >> 2) & 1),
      code = k === 0 || k === 7,
      half = code ? 0.32 : 0.17;
    mesh.ink(code ? 2 : 1, ones < 2);
    mesh.box((a, b, c) => add(at(k), [a * half, b * half, c * half]));
    mesh.name(add(at(k), [0, 0, half]), k.toString(2).padStart(3, '0'));
  }
  return mesh.scene(0.52, 0.36);
}

// The lattice of coalitions: with four variables there are sixteen subsets, the corners of a
// four-dimensional cube. A Shapley value averages over the paths from the empty set to the full one.
export function ipercuboDelleCoalizioni() {
  const mesh = new Mesh(),
    corner = bits => {
      const [a, b, c, d] = bits,
        s = d ? 1.75 : 0.82;
      return [a ? s : -s, b ? s : -s, (c ? s : -s) + 1.9];
    };
  const all = [];
  for (let k = 0; k < 16; k++) all.push([k & 1, (k >> 1) & 1, (k >> 2) & 1, (k >> 3) & 1]);
  const path = [0, 1, 9, 11, 15],
    heavy = new Set(path.slice(1).map((b, i) => path[i] + '-' + b));
  for (let a = 0; a < 16; a++)
    for (let bit = 0; bit < 4; bit++) {
      const b = a ^ (1 << bit);
      if (b < a) continue;
      const strong = heavy.has(a + '-' + b) || heavy.has(b + '-' + a);
      mesh.ink(strong ? 2 : 0, strong);
      mesh.tube([corner(all[a]), corner(all[b])], strong ? 0.055 : 0.022, strong ? 6 : 4, {
        long: strong ? 3 : 2,
        every: 2,
        cap: false,
      });
    }
  all.forEach((bits, k) => {
    const half = path.includes(k) ? 0.16 : 0.1;
    mesh.ink(path.includes(k) ? 2 : 1, path.includes(k));
    mesh.box((a, b, c) => add(corner(bits), [a * half, b * half, c * half]));
  });
  mesh
    .name(corner(all[0]), 'Insieme vuoto', 'Empty set')
    .name(corner(all[15]), 'Tutte le variabili', 'All the variables');
  return mesh.scene(0.42, 0.3);
}

// The kernel trick: two classes that no straight line separates on the plane
// are lifted onto a paraboloid, where a plane divides them.
export function truccoDelKernel() {
  const mesh = new Mesh(),
    next = random(11),
    lift = r => 0.42 * r * r,
    cut = lift(1.25);
  mesh.patch(
    44,
    12,
    (u, v) => {
      const r = 0.02 + 2.45 * v;
      return [r * Math.cos(tau * u), r * Math.sin(tau * u), lift(r) + 0.35];
    },
    { loopX: true, type: (i, j, d) => (d === 0 ? (j === 12 ? 3 : j % 2 ? 0 : 1) : i % 2 ? 0 : 1) },
  );
  mesh.ink(1).name([2.9, 2.9, cut + 0.35], 'Piano che separa', 'Separating plane');
  // The plane of separation, drawn as a frame with a few rulings.
  const s = 2.9,
    z = cut + 0.35;
  mesh.line(
    [
      [-s, -s, z],
      [s, -s, z],
      [s, s, z],
      [-s, s, z],
      [-s, -s, z],
    ],
    3,
  );
  // The floor carrying the original data.
  mesh.ink();
  mesh.patch(8, 8, (u, v) => [(u - 0.5) * 5.8, (v - 0.5) * 5.8, -0.9], {
    type: (i, j, d) => ((d === 0 ? j : i) % 8 === 0 ? 3 : 0),
  });
  for (let k = 0; k < 46; k++) {
    const inner = k < 18,
      r = inner ? 0.15 + 0.78 * Math.sqrt(next()) : 1.55 + 0.78 * next(),
      a = tau * next(),
      x = r * Math.cos(a),
      y = r * Math.sin(a);
    for (const h of [-0.8, lift(r) + 0.37]) {
      mesh.ink(h < 0 ? 1 : 2, inner);
      if (k === 0 && h > 0) mesh.name([x, y, h], 'Prima classe', 'First class');
      if (k === 45 && h > 0) mesh.name([x, y, h], 'Seconda classe', 'Second class');
      mesh.box((a, b, c) => [x + a * 0.09, y + b * 0.09, h + c * 0.09]);
    }
    mesh.ink(0, inner);
    if (k % 4 === 0)
      mesh.line(
        [
          [x, y, -0.7],
          [x, y, lift(r) + 0.28],
        ],
        3,
      );
  }
  return mesh.scene(0.62, 0.36);
}

// The pseudosphere: the Gaussian family with the Fisher metric has this constant negative curvature.
// A geodesic triangle is drawn on it: its angles add up to less than two right angles.
export function pseudosferaDiFisher() {
  const mesh = new Mesh(),
    n = 56,
    m = 30,
    top = 3.4;
  const at = (u, v, lift = 0) => {
    const r = 1 / Math.cosh(u) + lift;
    return [2.6 * r * Math.cos(v), 2.6 * r * Math.sin(v), 2.6 * (u - Math.tanh(u))];
  };
  mesh.patch(n, m, (a, b) => at(top * b * b * (0.4 + 0.6 * b) + 0.0001, tau * a), {
    loopX: true,
    type: (i, j, d) => (d === 0 ? (j === 0 ? 3 : j % 2 ? 0 : 1) : i % 2 ? 0 : 1),
  });
  // Geodesics of the half-plane model are half circles; here they are carried onto the surface.
  const geodesic = ([x1, y1], [x2, y2]) => {
    const c = (x1 * x1 + y1 * y1 - x2 * x2 - y2 * y2) / (2 * (x1 - x2)),
      r = Math.hypot(x1 - c, y1),
      a1 = Math.atan2(y1, x1 - c),
      a2 = Math.atan2(y2, x2 - c),
      pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = a1 + ((a2 - a1) * i) / 40;
      pts.push(at(Math.acosh(Math.max(1.0001, r * Math.sin(a))), c + r * Math.cos(a), 0.014));
    }
    return pts;
  };
  const corners = [
    [4.15, 1.12],
    [6.0, 1.3],
    [5.05, 3.2],
  ];
  mesh.tint().name(at(Math.acosh(3.2), 5.05, 0.03), 'Triangolo: meno di 180°', 'Triangle: less than 180°');
  corners.forEach((corner, k) => {
    mesh.tube(geodesic(corner, corners[(k + 1) % 3]), 0.03, 4, { long: 0 });
    mesh.sphere(at(Math.acosh(corner[1]), corner[0], 0.03), 0.075, 8, 4, 0);
  });
  return mesh.scene(0.35, 0.38);
}

// What each word of «il cane del vicino» reads, in the first head of the first layer of the small GPT of
// Ars Inferendi: rows are the words that read, columns the words they read, from the start mark on.
export const readingWeights = [
  [1],
  [0.0156, 0.9844],
  [0.2395, 0.6778, 0.0827],
  [0.6463, 0.0107, 0.0044, 0.3386],
  [0.0018, 0.0044, 0.9621, 0.0288, 0.0029],
];

// The attention of a small language model. The height of a block is the weight of a word; the cells beyond the
// diagonal belong to words that have still to come, and stay closed.
export function attenzione() {
  const mesh = new Mesh(),
    n = readingWeights.length,
    side = 1.05,
    tall = 2.1,
    at = k => (k - (n - 1) / 2) * side;
  mesh.box((x, y, z) => [(x * (n + 0.35) * side) / 2, (y * (n + 0.35) * side) / 2, z < 0 ? -0.2 : 0], [3, 3, 2]);
  readingWeights.forEach((row, j) => {
    for (let i = 0; i < n; i++) {
      const open = i <= j,
        last = j === n - 1,
        x = at(i),
        y = -at(j);
      if (open) {
        mesh.ink(last ? 2 : 1, last);
        mesh.box((a, b, c) => [x + a * 0.4, y + b * 0.4, c < 0 ? 0 : 0.05 + tall * row[i]], [2, 2, 2]);
      } else {
        // A closed cell: its outline and the bar across it.
        mesh.ink();
        const corner = (a, b) => [x + a * 0.4, y + b * 0.4, 0.01];
        mesh.line([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), corner(-1, -1)], 2);
        mesh.line([corner(-1, -1), corner(1, 1)], 2);
      }
    }
  });
  mesh.tint().name([at(2), -at(4), tall * 0.96], '«vicino» legge «cane»: 96%', '“vicino” reads “cane”: 96%');
  mesh.ink(1).name([at(1), -at(2), tall * 0.68], 'Che cosa leggono le altre parole', 'What the other words read');
  mesh.ink().name([at(4), -at(0), 0.02], 'Parole successive: chiuse', 'Later words: closed');
  return mesh.scene(-0.72, 0.62);
}

// Two lakes with one quota, from the lectures of Ars Modellandi: N' = 0.6 N (1 - N/600) - 80. Time runs along the
// object, the initial stock across it, the height is the stock. 200 fish is the threshold, 400 the stable level.
export function lakeStock(start, years) {
  if (start === 200) return 200;
  const ratio = ((start - 400) / (start - 200)) * Math.exp(-0.2 * years);
  // Below the threshold the stock reaches zero when the ratio falls to two, and stays there.
  return start < 200 && ratio <= 2 ? 0 : (400 - 200 * ratio) / (1 - ratio);
}
export function dueLaghi() {
  const mesh = new Mesh(),
    years = 12,
    most = 600,
    at = (t, start, lift = 0) => [
      (t / years - 0.5) * 6.4,
      (start / most - 0.5) * 4.6,
      (lakeStock(start, t) / most) * 2.7 + lift,
    ],
    track = start => Array.from({ length: 97 }, (_, i) => at((i / 96) * years, start, 0.05));
  mesh.patch(48, 60, (u, v) => at(u * years, v * most), {
    type: (i, j, d) =>
      d === 0 ? (j === 0 || j === 60 ? 3 : j % 5 === 0 ? 1 : 0) : i % 48 === 0 ? 3 : i % 4 === 0 ? 1 : 0,
  });
  mesh.ink(2).name(at(years * 0.8, 200), 'Soglia: 200 pesci', 'Threshold: 200 fish');
  mesh.tube(track(200), 0.028, 5, { long: 0 });
  mesh.tint().name(at(years * 0.45, 250), '250 pesci: la popolazione cresce', '250 fish: the stock recovers');
  mesh.tube(track(250), 0.05, 6, { long: 0 });
  mesh.name(at(years * 0.3, 150), '150 pesci: il lago si svuota', '150 fish: the lake runs empty');
  mesh.tube(track(150), 0.05, 6, { long: 0 });
  return mesh.scene(-0.72, 0.62);
}
