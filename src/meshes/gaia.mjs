// An imaginary world with raised continents, two inclined orbits and moons.
// Rendered at build time with the same depth buffer as the other site meshes.
export const gaiaPoster = { path: 'media/images/didattica/gaia.png', width: 880, height: 550 };

export function gaiaWorld() {
  const { PI, sin, cos, max } = Math,
    tau = 2 * PI;
  // Sea, land, the two orbits and their bodies.
  const inks = [
      ['terra', 0],
      ['informazione', 1],
      ['avorio', 1],
    ],
    faceInk = [],
    marks = [[0, 0, 0]];
  const scene = { verts: [], edges: [], faces: [], inks, faceInk, marks, hue: 'terra', floor: false, yaw: 0, pitch: 0 };
  const { verts, edges, faces } = scene;
  function incline([x, y, z], a) {
    return [x * cos(a) - z * sin(a), y, x * sin(a) + z * cos(a)];
  }
  function terrain(x, y, z) {
    return (
      sin(4 * x - 2 * y + 2 * z) +
      0.8 * cos(6 * z + 3 * y - 1) +
      0.72 * sin(8 * y - 5 * x) * cos(3 * z) +
      0.37 * cos(14 * x + 12 * z) * sin(11 * y - 4) +
      0.2 * sin(26 * z + 8 * x - 24 * y) -
      0.18
    );
  }
  function globe(center, r, n, relief) {
    const first = verts.length,
      levels = [];
    for (let j = 0; j <= n / 2; j++) {
      const phi = (tau * j) / n - PI / 2;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          x = cos(phi) * cos(a),
          y = cos(phi) * sin(a),
          z = sin(phi);
        const h = relief ? terrain(cos(phi) * cos(a - 0.41), cos(phi) * sin(a - 0.41), z) : 0;
        const point = incline([x, y, z], -0.28);
        verts.push(point.map((p, k) => center[k] + p * r * (1 + max(h, 0) * 0.057)));
        levels.push(h);
      }
    }
    const level = i => levels[i - first];
    function edge(a, b, k) {
      const style = !relief ? 2 : level(a) + level(b) > 0 ? (k % 2 ? 0 : 2) : k % 4 ? 0 : 1;
      if (style) edges.push([a, b, style]);
    }
    // Interpolate the coastline across each triangle instead of snapping it to the grid.
    function coast(a, b, c) {
      const line = [];
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        if (level(p) > 0 === level(q) > 0) continue;
        const t = level(p) / (level(p) - level(q));
        line.push(verts.push(verts[p].map((x, k) => x + t * (verts[q][k] - x))) - 1);
      }
      if (line.length === 2) edges.push([line[0], line[1], 3]);
    }
    for (let j = 0; j < n / 2; j++)
      for (let i = 0; i < n; i++) {
        const a = first + j * n + i,
          b = first + j * n + ((i + 1) % n);
        if (j === 0) faces.push([a, b + n, a + n]);
        else if (j === n / 2 - 1) faces.push([a, b, a + n]);
        else faces.push([a, b, b + n, a + n]);
        faceInk.push(relief ? +(level(a) + level(b) + level(a + n) + level(b + n) > 0) : 2);
        if (relief) {
          coast(a, b, b + n);
          coast(a, b + n, a + n);
        }
        if (j > 0) edge(a, b, j);
        edge(a, a + n, i);
      }
  }
  globe([0, 0, 0], 1, 144, true);
  marks.push([2, 0, edges.length]);
  for (const [radius, tilt, angle, phase, size] of [
    [1.83, 0.34, 0.36, 0.19, 0.143],
    [1.53, 0.4, -0.245, 3.17, 0.094],
  ]) {
    const orbit = a => incline([radius * cos(a), radius * sin(a) * cos(tilt), radius * sin(a) * sin(tilt)], angle);
    const start = verts.length;
    for (let i = 0; i < 256; i++) {
      verts.push(orbit((i * tau) / 256));
      edges.push([start + i, start + ((i + 1) % 256), 3]);
    }
    globe(orbit(phase), size, 20, false);
  }
  return scene;
}
