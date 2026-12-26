// The cliff. Z is up; each column is a straight prism on the Voronoi cell of its site, with a level top.
// Six groups of columns, from left to right, stand for the six themes in the order of the menu.
export function basalto() {
  const verts = [],
    faces = [],
    edges = [],
    sites = [],
    columns = [];
  let seed = 4323;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rnd = amplitude => (2 * random() - 1) * amplitude;
  const heights = [
    0.72, 1.4, 1.68, 1.04, 1.13, 1.32, 1.42, 1.93, 2.89, 2.21, 2.21, 1.76, 1.45, 1.76, 2.37, 1.63, 0.77, 1.23, 1.85,
    3.2, 3.67, 3.45, 3.43, 3.6, 3.45, 3.61, 2.12, 1.56, 1.23, 1.25, 1.84, 2.77, 3.51, 3.72, 4.58, 4.88, 4.25, 2.08,
    1.99, 1.95, 3.68, 4.82, 4.2,
  ];
  const yaw = 0.285;

  // The half-planes nearer to this site than to each of the others, cut one at a time, anticlockwise.
  function cell(x, y) {
    let poly = [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ];
    for (const [a, b] of sites) {
      const dx = a - x,
        dy = b - y,
        h = (dx * dx + dy * dy) / 2;
      if (h < 1e-8 || h > 3.5) continue;
      const ring = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i],
          q = poly[(i + 1) % poly.length];
        const u = p[0] * dx + p[1] * dy - h,
          v = q[0] * dx + q[1] * dy - h;
        if (u <= 0) ring.push(p);
        if (u > 0 !== v > 0) ring.push([0, 1].map(k => p[k] + (u / (u - v)) * (q[k] - p[k])));
      }
      poly = ring;
    }
    // A side too short to be seen becomes a corner.
    while (poly.length > 4) {
      const i = poly.findIndex((p, i) => {
        const q = poly[(i + 1) % poly.length];
        return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 0.05;
      });
      if (i < 0) break;
      const j = (i + 1) % poly.length;
      poly[i] = [0, 1].map(k => (poly[i][k] + poly[j][k]) / 2);
      poly.splice(j, 1);
    }
    return poly;
  }

  for (let j = -8; j <= 8; j++)
    for (let i = -11; i <= 11; i++) sites.push([i + (j % 2 === 0 ? 0 : 0.5) + rnd(0.158), j * 0.8660254 + rnd(0.158)]);

  for (const [x, y] of sites) {
    const t = y - 0.56 * Math.sin(0.8 * x + 0.85) + 0.055 * x;
    if ((x / 5.75) ** 2 + (t / 2.09) ** 2 > 1.01) continue;
    const top = heights[columns.length],
      rim = cell(x, y).map(p => [x + 0.955 * p[0], y + 0.955 * p[1]]),
      n = rim.length,
      start = verts.length;
    for (const z of [0, top]) for (const p of rim) verts.push([...p, z]);
    const floor = verts.push([x, y, 0]) - 1,
      crown = verts.push([x, y, top]) - 1;
    for (let k = 0; k < n; k++) {
      const a = start + k,
        b = start + ((k + 1) % n);
      faces.push([a, b, b + n, a + n], [floor, b, a], [crown, a + n, b + n]);
      edges.push([a, b, 2], [a + n, b + n, 3], [a, a + n, 2]);
    }
    columns.push({ sides: n, site: [x, y] });
  }
  const across = ({ site: [x, y] }) => Math.cos(yaw) * x + Math.sin(yaw) * y,
    order = columns.map(across).sort((a, b) => a - b);
  // Dark rock, and the top of each column painted in the colour of its theme.
  const hues = ['sistemi', 'informazione', 'quanti', 'terra', 'spazio', 'corpo'],
    inks = [['avorio', 0], ...hues.map(hue => [hue, 3])],
    faceInk = [],
    // The theme of the column that each face belongs to, for the names on the home.
    faceTheme = [];
  for (const c of columns) {
    c.theme = Math.floor((order.indexOf(across(c)) * 6) / columns.length);
    for (let k = 0; k < c.sides; k++) {
      faceInk.push(0, 0, 1 + c.theme);
      faceTheme.push(c.theme, c.theme, c.theme);
    }
  }
  return { verts, faces, edges, columns, inks, marks: [[0, 0, 0]], faceInk, faceTheme, yaw, pitch: 0.36, air: 1 };
}
