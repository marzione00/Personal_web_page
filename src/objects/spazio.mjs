// Space: gravity, curved geometry, instruments, bodies.
import { Mesh, tau, add, rotate } from './kit.mjs';

// The Roche potential of two bodies in a rotating frame, with the five Lagrange points:
// L1, L2 and L3 are passes, L4 and L5 are hilltops.
export function potenzialeDiRoche() {
  const mesh = new Mesh(),
    mu = 0.14,
    k = 2.1;
  const phi = (x, y) => -(1 - mu) / Math.hypot(x + mu, y) - mu / Math.hypot(x - 1 + mu, y) - 0.5 * (x * x + y * y);
  const height = (x, y) => {
    const p = phi(x, y) + 1.2;
    return (p < 0 ? 3.4 * Math.tanh(p / 3.4) : p) * 1.15;
  };
  mesh.patch(
    72,
    72,
    (u, v) => {
      const x = (u - 0.5) * 3.5,
        y = (v - 0.5) * 3.5;
      return [x * k, y * k, height(x, y)];
    },
    { type: (i, j, d) => ((d === 0 ? j : i) % 2 ? 0 : (d === 0 ? j : i) === 0 || (d === 0 ? j : i) === 72 ? 2 : 1) },
  );
  const slope = x => (phi(x + 1e-5, 0) - phi(x - 1e-5, 0)) / 2e-5;
  const root = (a, b) => {
    for (let i = 0; i < 60; i++) {
      const m = (a + b) / 2;
      if (slope(a) * slope(m) <= 0) b = m;
      else a = m;
    }
    return (a + b) / 2;
  };
  const points = [
    [root(0.05, 1 - mu - 0.05), 0],
    [root(1 - mu + 0.05, 1.7), 0],
    [root(-1.7, -mu - 0.05), 0],
    [0.5 - mu, Math.sqrt(3) / 2],
    [0.5 - mu, -Math.sqrt(3) / 2],
  ];
  for (const [n, [x, y]] of points.entries()) {
    const z = height(x, y);
    mesh.ink(n < 3 ? 'sistemi' : 'informazione', 2).name([x * k, y * k, z + 0.86], 'L' + (n + 1));
    mesh.tube(
      [
        [x * k, y * k, z],
        [x * k, y * k, z + 0.75],
      ],
      0.026,
      5,
      { long: 0 },
    );
    mesh.box((a, b, c) => [x * k + a * 0.1, y * k + b * 0.1, z + 0.86 + c * 0.1]);
  }
  return mesh.scene(0.55, 0.62);
}

// Flamm's paraboloid: the space around a mass that does not rotate, with the ring where
// light can circle and an orbit that never closes on itself.
export function paraboloideDiFlamm() {
  const mesh = new Mesh(),
    rs = 0.62,
    far = 6.2 * rs,
    w = r => 2 * Math.sqrt(rs * (r - rs)),
    depth = w(far);
  const at = (r, a, lift = 0) => [r * Math.cos(a), r * Math.sin(a), w(r) - depth + lift];
  mesh.patch(60, 20, (u, v) => at(rs + (far - rs) * v * v, tau * u), {
    loopX: true,
    type: (i, j, d) => (d === 0 ? (j === 20 ? 3 : j === 0 ? 3 : 1) : i % 3 === 0 ? 1 : 0),
  });
  const ring = r => {
    const pts = [];
    for (let i = 0; i < 90; i++) pts.push(at(r, (tau * i) / 90, 0.012));
    return pts;
  };
  mesh.ink('sistemi', 2).name(at(1.5 * rs, -1.2), 'Anello della luce', 'Ring of light');
  mesh.tube(ring(1.5 * rs), 0.024, 4, { closed: true, long: 0 });
  mesh.ink('corpo', 1).name(at(3 * rs, 0.6), 'Ultima orbita stabile', 'Last stable orbit');
  mesh.tube(ring(3 * rs), 0.02, 4, { closed: true, long: 0 });
  const orbit = [];
  for (let i = 0; i <= 900; i++) {
    const a = i * 0.028,
      r = (3.9 * rs) / (1 + 0.3 * Math.cos(0.8 * a));
    orbit.push(at(r, a, 0.03));
  }
  mesh.ink('terra', 2).name(orbit[900], 'Orbita che avanza', 'Orbit that advances');
  mesh.tube(orbit, 0.02, 4, { long: 0 });
  mesh.sphere(add(orbit[900], [0, 0, 0.1]), 0.11, 10, 5, 0);
  return mesh.scene(0.4, 0.55);
}

// A space telescope with a segmented mirror: eighteen hexagons that act as one surface,
// above the layers of the sunshield.
export function telescopioSpaziale() {
  const mesh = new Mesh(),
    size = 0.52,
    tilt = 0.22;
  const frame = (x, z, depth = 0) => rotate([x, depth + 0.06 * (x * x + z * z) * -1, z + 2.9], [1, 0, 0], -tilt);
  mesh.ink('sistemi', 1).name(frame(-1.8, 1.4), 'Diciotto specchi', 'Eighteen mirrors');
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) {
      const s = -q - r;
      if (Math.abs(s) > 2 || (q === 0 && r === 0)) continue;
      const cx = size * 1.5 * q * 1.04,
        cz = size * Math.sqrt(3) * (r + q / 2) * 1.04,
        front = [],
        back = [];
      for (let k = 0; k < 6; k++) {
        const a = (tau * k) / 6,
          x = cx + size * Math.cos(a),
          z = cz + size * Math.sin(a);
        front.push(mesh.v(frame(x, z, 0)));
        back.push(mesh.v(frame(x, z, 0.14)));
      }
      const centre = mesh.v(frame(cx, cz, 0));
      for (let k = 0; k < 6; k++) {
        const l = (k + 1) % 6;
        mesh.faces.push([centre, front[k], front[l]], [front[k], back[k], back[l], front[l]]);
        mesh.edges.push([front[k], front[l], 3], [front[k], back[k], 1], [back[k], back[l], 1]);
        if (k % 2 === 0) mesh.edges.push([centre, front[k], 1]);
      }
    }
  // Secondary mirror on three struts.
  const focus = frame(0, 0, -3.1);
  mesh.ink('avorio', 1).name(focus, 'Specchio secondario', 'Secondary mirror');
  for (const [x, z] of [
    [0, 2.6],
    [-2.2, -1.5],
    [2.2, -1.5],
  ])
    mesh.tube([frame(x, z, 0), focus], 0.03, 4, { long: 2, every: 2, cap: false });
  mesh.sphere(focus, 0.22, 6, 3, 2);
  // Sunshield: five thin kites, each a little smaller than the one below.
  for (let layer = 0; layer < 5; layer++) {
    const k = 1 - layer * 0.045,
      z = -0.75 + layer * 0.2;
    mesh.ink('quanti', layer % 2);
    if (layer === 3) mesh.name([5.4 * k, -0.4, z], 'Cinque schermi dal Sole', 'Five sunshields');
    mesh.patch(
      8,
      4,
      (u, v) => {
        const a = (u - 0.5) * 2,
          b = (v - 0.5) * 2,
          taper = 1 - 0.55 * Math.abs(a);
        return [a * 5.4 * k, b * 2.9 * k * taper - 0.4, z + 0.05 * a * a];
      },
      {
        type: (i, j, d) =>
          d === 0
            ? j === 0 || j === 4
              ? 3
              : layer === 4
                ? 1
                : 0
            : i === 0 || i === 8
              ? 3
              : layer === 4 && i % 2 === 0
                ? 1
                : 0,
      },
    );
  }
  mesh.ink(null, 1).name([0.8, -0.4, -1.35], 'Strumenti', 'Instruments');
  mesh.box((x, y, z) => [x * 0.8, -0.4 + y * 0.7, -1.35 + z * 0.45], [2, 2, 2]);
  return mesh.scene(0.75, 0.3);
}

// A near-Earth asteroid on its ellipse. The Sun sits at a focus, with the circle of the Earth's
// orbit around it; the body is drawn far larger than its orbit would allow.
export function asteroide() {
  const mesh = new Mesh(),
    craters = [
      [0.4, 0.5, 0.34],
      [2.2, -0.3, 0.28],
      [3.6, 0.6, 0.4],
      [5.1, -0.7, 0.3],
      [1.3, -1.0, 0.22],
      [4.4, 0.1, 0.2],
    ];
  const a = 5.2,
    e = 0.62,
    b = a * Math.sqrt(1 - e * e),
    tilt = p => rotate(p, [1, 0.12, 0], 0.24),
    place = angle => tilt([a * Math.cos(angle) + a * e, b * Math.sin(angle), 0]);
  const body = place(4.02);
  mesh.ink('avorio', 0).name(add(body, [0, 0, 1]), 'Asteroide', 'Asteroid');
  mesh.patch(
    48,
    26,
    (u, v) => {
      const s = tau * u,
        t = Math.PI * (v - 0.5) * 0.999;
      let r =
        1 +
        0.16 * Math.sin(2 * s + 1) * Math.cos(t) +
        0.11 * Math.sin(3 * t + s) +
        0.06 * Math.sin(5 * s - 2 * t) +
        0.05 * Math.cos(7 * t + 3 * s);
      for (const [ca, cb, size] of craters) {
        const d = Math.hypot(Math.atan2(Math.sin(s - ca), Math.cos(s - ca)) * Math.cos(t), t - cb) / size;
        if (d < 1.25) r -= 0.09 * (1 - d * d) * (d < 1 ? 1 : -0.5);
      }
      return add(body, [
        1.75 * r * Math.cos(t) * Math.cos(s),
        1.2 * r * Math.cos(t) * Math.sin(s),
        1.05 * r * Math.sin(t),
      ]);
    },
    { loopX: true, type: (i, j, d) => (d === 0 ? (j % 2 ? 0 : 1) : i % 2 ? 0 : 1) },
  );
  const orbit = [];
  for (let i = 0; i < 160; i++) orbit.push(place((tau * i) / 160));
  mesh.ink(null, 2).name(place(0.5), 'La sua ellisse', 'Its ellipse');
  mesh.tube(orbit, 0.026, 5, { closed: true, long: 0 });
  // The focus of the ellipse is the origin: a(1 - e) = 1.98 is the perihelion, inside the Earth's orbit.
  const earth = [];
  for (let i = 0; i < 110; i++) {
    const s = (tau * i) / 110;
    earth.push([2.6 * Math.cos(s), 2.6 * Math.sin(s), 0]);
  }
  const home = [2.6 * Math.cos(1.1), 2.6 * Math.sin(1.1), 0];
  mesh.ink('terra', 1).name(home, 'Terra', 'Earth');
  mesh.tube(earth, 0.02, 4, { closed: true, long: 0 });
  mesh.sphere(home, 0.17, 12, 6, 0);
  mesh.ink('sistemi', 2).name([0, 0, 0.42], 'Sole', 'Sun');
  mesh.sphere([0, 0, 0], 0.42, 18, 9, 0);
  return mesh.scene(0.5, 0.42);
}
