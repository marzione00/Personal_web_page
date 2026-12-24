// Information theory and the geometry of learning.
import {Mesh, tau, add, sub, mul, cross, unit, random} from './kit.mjs';

// Maxwell's demon as a small robot astride the wall between two chambers of gas. It watches the
// molecules, lifts the shutter for the fast ones and keeps a record of every decision on a tape.
export function demoneDiMaxwell() {
  const mesh = new Mesh(), rnd = random(11), W = 3.3, D = 1.35, H = 2.3, t = .1, gap = .78, seatY = .3, k = 1.5;
  const span = (lo, hi) => lo + (hi - lo) * rnd();
  mesh.box((x, y, z) => [x * (W + .3), y < 0 ? -2.35 : D + .3, z < 0 ? -.22 : 0], [3, 3, 2]);
  // Back wall and the glass edges of the two chambers.
  mesh.patch(22, 6, (u, v) => [(u - .5) * 2 * W, D, v * H], {type: (i, j, d) => d === 0 ? (j === 0 || j === 6 ? 2 : (j % 2 ? 0 : 1)) : (i === 0 || i === 22 ? 2 : (i % 4 ? 0 : 1))});
  for (const s of [-1, 1]) {
    mesh.line([[s * W, -D, 0], [s * t, -D, 0]], 2); mesh.line([[s * W, -D, H], [s * t, -D, H]], 2);
    mesh.line([[s * W, -D, 0], [s * W, -D, H], [s * W, D, H]], 2); mesh.line([[s * W, -D, 0], [s * W, D, 0]], 2);
  }
  // The wall. Its front end is cut by the doorway, so the passage shows against the far chamber.
  const door = {y1: -D + gap, z0: .8, z1: 1.5};
  for (const [y0, y1, z0, z1] of [[door.y1, D, 0, H], [-D, door.y1, 0, door.z0], [-D, door.y1, door.z1, H]]) mesh.box((x, y, z) => [x * t, y < 0 ? y0 : y1, z < 0 ? z0 : z1], [2, 2, 2]);
  // The shutter, lifted, with the rod the demon holds.
  const rodX = -t - .05, rodY = -D + gap / 2, plateTop = door.z1 + .78, grip = [rodX, rodY, 3.02];
  mesh.box((x, y, z) => [rodX + x * .028, rodY + y * (gap / 2 + .04), z < 0 ? door.z1 + .05 : plateTop], [1, 3, 3]);
  mesh.tube([[rodX, rodY, plateTop], [rodX, rodY, grip[2] - .04]], .03, 5, {long: 2, every: 1});
  // The robot, in its own coordinates: origin on top of the wall, front towards -y.
  const at = p => [p[0] * k, seatY + p[1] * k, H + p[2] * k], local = p => [p[0] / k, (p[1] - seatY) / k, (p[2] - H) / k];
  const block = (x0, x1, y0, y1, z0, z1, types) => mesh.box((x, y, z) => at([x < 0 ? x0 : x1, y < 0 ? y0 : y1, z < 0 ? z0 : z1]), types);
  for (const s of [-1, 1]) {
    block(...(s < 0 ? [-.35, -.15] : [.15, .35]), -.12, .12, -.48, .04, [2, 2, 2]);
    block(...(s < 0 ? [-.41, -.13] : [.13, .41]), -.26, .15, -.62, -.48, [2, 2, 2]);
  }
  block(-.38, .38, -.28, .28, 0, .26, [3, 3, 2]);
  block(-.33, .33, -.25, .25, .26, .92, [3, 3, 3]);
  for (let i = 0; i < 3; i++) mesh.line([at([-.19, -.252, .46 + i * .11]), at([.19, -.252, .46 + i * .11])], 3);
  mesh.tube([at([0, 0, .92]), at([0, 0, 1.02])], .09 * k, 8, {long: 1, ring: 1, cap: false});
  block(-.29, .29, -.25, .25, 1.02, 1.52, [3, 3, 3]);
  const eye = [-.03, -.25, 1.26];
  mesh.sphere(at(eye), .17 * k, 16, 7, 2); mesh.sphere(at(add(eye, [-.04, -.13, -.05])), .07 * k, 8, 4, 3);
  for (const s of [-1, 1]) mesh.tube([at([s * .17, 0, 1.52]), at([s * .22, 0, 1.68]), at([s * .32, 0, 1.82])], i => [.07, .045, .006][i] * k, 6, {long: 2, every: 2, cap: false});
  const hand = local(grip);
  mesh.tube([at([-.33, -.05, .8]), at([-.66, -.38, .86]), at(add(hand, [-.02, .05, .02]))], .058 * k, 6, {long: 2, every: 2, ring: 1});
  mesh.sphere(grip, .1 * k, 10, 5, 2);
  mesh.tube([at([.33, -.05, .8]), at([.7, -.2, .62]), at([.95, -.34, 1.08])], .058 * k, 6, {long: 2, every: 2, ring: 1});
  mesh.sphere(at([.95, -.34, 1.08]), .1 * k, 10, 5, 2);
  const tail = []; for (let i = 0; i <= 12; i++) { const s = i / 12; tail.push(at([.1 + .8 * s * s, .28 + .45 * Math.sin(s * 2.4), .12 + .95 * s - .5 * s * s * s])); }
  mesh.tube(tail, i => (i < 10 ? .032 : [.12, .06, .004][i - 10]) * k, 5, {long: 2, every: 1, cap: false});
  // The gas: slow molecules gather on the left, fast ones on the right. The length of the wake is the speed.
  const placed = [];
  const molecule = (p, v, fast) => {
    const d = unit(v);
    mesh.sphere(p, .11, fast ? 10 : 8, fast ? 5 : 4, fast ? 2 : 1);
    mesh.tube([sub(p, mul(d, .1)), sub(p, mul(d, fast ? 1.0 : .26))], i => i ? .004 : .085, 6, {long: fast ? 2 : 1, every: fast ? 1 : 2, cap: false});
    placed.push(p);
  };
  molecule([.05, rodY, 1.15], [1, 0, 0], true);
  molecule([-1.45, rodY + .06, 1.08], [1, -.02, .05], true);
  for (const s of [-1, 1]) for (let made = 0, tries = 0; made < 15 && tries < 6000; tries++) {
    const p = [s * span(t + .35, W - .3), span(-D + .25, D - .3), span(.25, H - .3)];
    if (Math.abs(p[0]) < .95 && Math.abs(p[1] - seatY) < .6 && p[2] > 1.1) continue;
    if (Math.abs(p[0]) < 2.6 && p[1] < door.y1 + .25 && Math.abs(p[2] - 1.15) < .5) continue;
    if (placed.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .56)) continue;
    const fast = s > 0 ? made !== 6 : made === 9, angle = span(0, tau), lift = span(-.45, .45);
    molecule(p, [Math.cos(angle), Math.sin(angle) * .5, lift], fast); made++;
  }
  // Two thermometers: the left chamber cools, the right one warms.
  for (const [s, level] of [[-1, .62], [1, 1.62]]) {
    const x = s * (W - .15), y = -1.62;
    mesh.sphere([x, y, .18], .17, 10, 5, 2);
    mesh.tube([[x, y, .3], [x, y, level]], .07, 8, {long: 3, every: 2, ring: 1});
    mesh.line([[x + .16, y, .34], [x + .16, y, 1.9]], 3);
    for (let i = 0; i < 9; i++) mesh.line([[x + .16, y, .34 + i * .195], [x + (i % 4 ? .24 : .32), y, .34 + i * .195]], 3);
  }
  // The record: one cell of tape for every molecule the demon has judged; the head sits at the foot of the wall.
  const cells = 28, tapeY = -1.98, x0 = -W + .55, length = 2 * W - 1.1, step = length / cells;
  mesh.patch(cells, 1, (u, v) => [x0 + u * length, tapeY + (v - .5) * .36, .012], {type: (i, j, d) => d === 0 ? 2 : 1});
  for (let i = 0; i < cells / 2; i++) if (rnd() < .55) mesh.box((x, y, z) => [x0 + (i + .5) * step + x * step * .3, tapeY + y * .11, z < 0 ? .012 : .13], [2, 2, 2]);
  mesh.box((x, y, z) => [x * .2, tapeY + y * .27, z < 0 ? .17 : .4], [3, 3, 2]);
  for (const s of [-1, 1]) mesh.box((x, y, z) => [x * .2, tapeY + s * .235 + y * .035, z < 0 ? 0 : .17], [2, 2, 2]);
  mesh.tube([[0, tapeY + .27, .3], [0, -D - .12, .3], [0, -D - .03, .05]], .022, 4, {long: 1, every: 1, cap: false});
  return mesh.scene(-.46, .3, {air: .93});
}

// Parabolic dish opening along `axis`, with feed on three struts, yoke and pedestal down to z = 0.
function dish(mesh, apex, axis, radius, depth, weight = 2) {
  const a = unit(axis), side = unit(cross(a, [0, 0, 1])), up = cross(side, a);
  const at = (rho, angle, back = 0) => add(apex, add(mul(a, depth * rho * rho - back), add(mul(side, radius * rho * Math.cos(angle)), mul(up, radius * rho * Math.sin(angle)))));
  mesh.patch(18, 5, (u, v) => at(.05 + .95 * v, tau * u), {loopX: true, type: (i, j, d) => d === 0 ? (j === 5 ? 3 : 1) : (i % 3 === 0 ? weight : 0)});
  const focus = add(apex, mul(a, radius * radius / (4 * depth)));
  for (let k = 0; k < 3; k++) mesh.tube([at(.96, tau * (k / 3) + .52), focus], radius * .022, 4, {long: 2, every: 2, cap: false});
  mesh.sphere(focus, radius * .11, 8, 4, 2);
  const hub = add(apex, mul(a, -radius * .3));
  mesh.tube([apex, hub], i => radius * (i ? .16 : .3), 8, {long: 1, ring: 1});
  mesh.tube([hub, [hub[0], hub[1], hub[2] - radius * .35], [hub[0], hub[1], 0]], i => radius * (i === 2 ? .34 : .14), 8, {long: 1, every: 2, ring: 1});
  return focus;
}

// The capacity of a noisy channel. Below, a link: a transmitter, a wave that picks up noise, a receiver.
// Above, what the receiver can tell apart: each message arrives somewhere inside its own sphere of noise,
// and the number of such spheres that fit in the large one is the number of messages the link can carry.
export function capacitaDelCanale() {
  const mesh = new Mesh(), rnd = random(5), linkY = -1.15, axisZ = 1.25, r = .5, R = 3 * r, centre = [0, .75, 3.35];
  dish(mesh, [-3.55, linkY, axisZ], [1, 0, 0], .95, .3);
  dish(mesh, [3.55, linkY, axisZ], [-1, 0, 0], .95, .3);
  // The wave: clean at the transmitter, more and more disturbed on the way.
  const n = 150, noise = []; let drift = 0;
  for (let i = 0; i <= n; i++) { drift = drift * .72 + (rnd() - .5) * .9; noise.push(drift); }
  mesh.patch(n, 1, (u, v, i) => { const x = -2.55 + u * 5.1, grow = Math.pow(u, 1.6); return [x, linkY + (v - .5) * .3, axisZ + .34 * Math.sin(u * tau * 7) * (1 - .25 * u) + .2 * grow * noise[i]]; }, {type: (i, j, d) => d === 0 ? 3 : (i % 3 === 0 ? 1 : 0)});
  // The large sphere, of radius three times the small one: glass, lines only.
  for (let k = 0; k < 12; k++) { const a = Math.PI * k / 12, ring = []; for (let i = 0; i <= 48; i++) { const b = tau * i / 48; ring.push(add(centre, [R * Math.cos(b) * Math.cos(a), R * Math.cos(b) * Math.sin(a), R * Math.sin(b)])); } mesh.line(ring, 1); }
  for (const lat of [-.9, -.45, 0, .45, .9]) { const ring = []; for (let i = 0; i <= 64; i++) { const b = tau * i / 64; ring.push(add(centre, [R * Math.cos(lat) * Math.cos(b), R * Math.cos(lat) * Math.sin(b), R * Math.sin(lat)])); } mesh.line(ring, lat === 0 ? 2 : 1); }
  // Thirteen spheres of noise: one in the middle, twelve around it, each touching its neighbours.
  const spots = [[0, 0, 0]];
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = [0, 0, 0]; p[i] = a * Math.SQRT2 * r; p[j] = b * Math.SQRT2 * r; spots.push(p); }
  const tilt = p => { const c = Math.cos(.5), s = Math.sin(.5), q = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c], c2 = Math.cos(.35), s2 = Math.sin(.35); return [q[0] * c2 - q[1] * s2, q[0] * s2 + q[1] * c2, q[2]]; };
  const centres = spots.map(p => add(centre, tilt(p)));
  // The one nearest the viewer is left open, to show the word sent and the point received.
  let open = 1; for (let i = 1; i < centres.length; i++) if (centres[i][1] - centres[i][0] * .4 - centres[i][2] * .2 < centres[open][1] - centres[open][0] * .4 - centres[open][2] * .2) open = i;
  centres.forEach((c, i) => {
    if (i !== open) { mesh.sphere(c, r * .985, 14, 7, 1); return; }
    const circle = (normal, type) => { const n = unit(normal), u = unit(cross(n, Math.abs(n[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(n, u), ring = []; for (let s = 0; s <= 40; s++) { const b = tau * s / 40; ring.push(add(c, add(mul(u, r * Math.cos(b)), mul(v, r * Math.sin(b))))); } mesh.line(ring, type); };
    circle([0, 0, 1], 3); circle([1, 0, 0], 3); circle([0, 1, 0], 3); circle([1, 1, 0], 2); circle([1, -1, 0], 2);
    const got = add(c, [-.17, -.26, .19]);
    mesh.sphere(c, .085, 8, 4, 3); mesh.sphere(got, .065, 8, 4, 3); mesh.tube([c, got], .016, 4, {long: 3, every: 1, cap: false});
  });
  // The stand.
  mesh.tube([[centre[0], centre[1], 0], [centre[0], centre[1], .14], [centre[0], centre[1], .2], [centre[0], centre[1], centre[2] - R]], i => [.62, .62, .1, .07][i], 12, {long: 1, every: 2, ring: 1});
  // A hidden face lends its light to the loose lines of the glass, which would otherwise stay too dim.
  const lamp = mesh.faces.length; mesh.faces.push([mesh.v([centre[0], centre[1], .07]), mesh.v([centre[0] + .01, centre[1], .07]), mesh.v([centre[0], centre[1] + .01, .07])]);
  const used = new Uint8Array(mesh.verts.length); for (const face of mesh.faces) for (const id of face) used[id] = 1;
  const parents = Array.from(used, flag => flag ? -1 : lamp);
  return mesh.scene(-.3, .24, {parents, air: .93});
}

// A Huffman tree as a mobile: frequent symbols hang high on short codes, rare ones lower.
// The volume of each leaf is its probability; the plane of branching turns at every level.
export function alberoDiHuffman() {
  const mesh = new Mesh(); let nodes = [.28, .2, .15, .12, .1, .07, .05, .03].map(p => ({p}));
  while (nodes.length > 1) { nodes.sort((a, b) => a.p - b.p); const [a, b] = nodes.splice(0, 2); nodes.push({p: a.p + b.p, kids: [b, a]}); }
  function hang(node, at, depth, spread) {
    if (!node.kids) { const s = .53 * Math.cbrt(node.p / .28); mesh.box((a, b, c) => [at[0] + a * s, at[1] + b * s, at[2] - s + c * s], [3, 3, 3]); return; }
    const axis = depth % 2 ? [0, 1, 0] : [1, 0, 0], drop = 1.05;
    mesh.sphere(at, .1, 8, 4, 2);
    node.kids.forEach((kid, k) => {
      const side = (k ? 1 : -1) * spread, bar = add(at, mul(axis, side)), below = add(bar, [0, 0, -drop]);
      mesh.tube([at, bar, below], .02 + .05 * Math.sqrt(kid.p), 5, {long: 2, every: 2, cap: false});
      hang(kid, below, depth + 1, spread * .62);
    });
  }
  hang(nodes[0], [0, 0, 5.4], 0, 2.5);
  return mesh.scene(.5, .22, {air: .92});
}

// The Hamming cube: the eight words of three bits. The two code words 000 and 111 are as far
// apart as possible, and every other word is one step from exactly one of them.
export function cuboDiHamming() {
  const mesh = new Mesh(), s = 1.7, at = k => [(k & 1 ? s : -s), (k >> 1 & 1 ? s : -s), (k >> 2 & 1 ? s : -s) + 2.1];
  for (let a = 0; a < 8; a++) for (let bit = 0; bit < 3; bit++) { const b = a ^ (1 << bit); if (b < a) continue; const heavy = a === 0 || b === 7; mesh.tube([at(a), at(b)], heavy ? .06 : .02, heavy ? 6 : 4, {long: heavy ? 3 : 1, every: 2, cap: false}); }
  for (let k = 0; k < 8; k++) mesh.sphere(at(k), k === 0 || k === 7 ? .34 : .14, k === 0 || k === 7 ? 16 : 10, k === 0 || k === 7 ? 8 : 5, k === 0 || k === 7 ? 3 : 2);
  return mesh.scene(.52, .36);
}

// The lattice of coalitions: with four variables there are sixteen subsets, the corners of a
// four-dimensional cube. A Shapley value averages over the paths from the empty set to the full one.
export function ipercuboDelleCoalizioni() {
  const mesh = new Mesh(), corner = bits => { const [a, b, c, d] = bits, s = d ? 1.75 : .82; return [(a ? s : -s), (b ? s : -s), (c ? s : -s) + 1.9]; };
  const all = []; for (let k = 0; k < 16; k++) all.push([k & 1, k >> 1 & 1, k >> 2 & 1, k >> 3 & 1]);
  const path = [0, 1, 9, 11, 15], heavy = new Set(path.slice(1).map((b, i) => path[i] + '-' + b));
  for (let a = 0; a < 16; a++) for (let bit = 0; bit < 4; bit++) {
    const b = a ^ (1 << bit); if (b < a) continue;
    const strong = heavy.has(a + '-' + b) || heavy.has(b + '-' + a);
    mesh.tube([corner(all[a]), corner(all[b])], strong ? .055 : .022, strong ? 6 : 4, {long: strong ? 3 : 2, every: 2, cap: false});
  }
  all.forEach((bits, k) => mesh.sphere(corner(bits), path.includes(k) ? .17 : .11, 10, 5, path.includes(k) ? 3 : 2));
  return mesh.scene(.42, .3);
}

// The kernel trick: two classes that no straight line separates on the plane
// are lifted onto a paraboloid, where a plane divides them.
export function truccoDelKernel() {
  const mesh = new Mesh(), next = random(11), lift = r => .42 * r * r, cut = lift(1.25);
  mesh.patch(44, 12, (u, v) => { const r = .02 + 2.45 * v; return [r * Math.cos(tau * u), r * Math.sin(tau * u), lift(r) + .35]; }, {loopX: true, type: (i, j, d) => d === 0 ? (j === 12 ? 3 : (j % 2 ? 0 : 1)) : (i % 2 ? 0 : 1)});
  // The plane of separation, drawn as a frame with a few rulings.
  const s = 2.9, z = cut + .35;
  mesh.line([[-s, -s, z], [s, -s, z], [s, s, z], [-s, s, z], [-s, -s, z]], 3);
  // The floor carrying the original data.
  mesh.patch(8, 8, (u, v) => [(u - .5) * 5.8, (v - .5) * 5.8, -.9], {type: (i, j, d) => (d === 0 ? j : i) % 8 === 0 ? 3 : 0});
  for (let k = 0; k < 46; k++) {
    const inner = k < 18, r = inner ? .15 + .78 * Math.sqrt(next()) : 1.55 + .78 * next(), a = tau * next(), x = r * Math.cos(a), y = r * Math.sin(a);
    if (inner) { mesh.sphere([x, y, -.8], .1, 8, 4, 2); mesh.sphere([x, y, lift(r) + .37], .1, 8, 4, 2); }
    else {
      for (const h of [-.8, lift(r) + .37]) mesh.box((a2, b2, c2) => [x + a2 * .09, y + b2 * .09, h + c2 * .09], [3, 3, 3]);
    }
    if (k % 4 === 0) mesh.line([[x, y, -.7], [x, y, lift(r) + .28]], 3);
  }
  return mesh.scene(.62, .3, {air: .9});
}

// The pseudosphere: the Gaussian family with the Fisher metric has this constant negative curvature.
// A geodesic triangle is drawn on it: its angles add up to less than two right angles.
export function pseudosferaDiFisher() {
  const mesh = new Mesh(), n = 56, m = 30, top = 3.4;
  const at = (u, v, lift = 0) => { const r = 1 / Math.cosh(u) + lift; return [2.6 * r * Math.cos(v), 2.6 * r * Math.sin(v), 2.6 * (u - Math.tanh(u))]; };
  mesh.patch(n, m, (a, b) => at(top * b * b * (.4 + .6 * b) + .0001, tau * a), {loopX: true, type: (i, j, d) => d === 0 ? (j === 0 ? 3 : (j % 2 ? 0 : 1)) : (i % 2 ? 0 : 1)});
  // Geodesics of the half-plane model are half circles; here they are carried onto the surface.
  const geodesic = ([x1, y1], [x2, y2]) => {
    const c = (x1 * x1 + y1 * y1 - x2 * x2 - y2 * y2) / (2 * (x1 - x2)), r = Math.hypot(x1 - c, y1), a1 = Math.atan2(y1, x1 - c), a2 = Math.atan2(y2, x2 - c), pts = [];
    for (let i = 0; i <= 40; i++) { const a = a1 + (a2 - a1) * i / 40; pts.push(at(Math.acosh(Math.max(1.0001, r * Math.sin(a))), c + r * Math.cos(a), .014)); }
    return pts;
  };
  const corners = [[4.15, 1.12], [6.0, 1.3], [5.05, 3.2]];
  corners.forEach((corner, k) => { mesh.tube(geodesic(corner, corners[(k + 1) % 3]), .024, 4, {long: 3}); mesh.sphere(at(Math.acosh(corner[1]), corner[0], .03), .075, 8, 4, 2); });
  return mesh.scene(.35, .38);
}
