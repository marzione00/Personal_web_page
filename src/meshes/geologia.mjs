// A terrain grid follows the valley floor. Its four exposed sides show
// synthetic, folded strata in the same coordinates as the relief.
export const geologyPoster = { path: 'media/images/didattica/geologia.png', width: 880, height: 550 };

export function geologyWorld() {
  const { sin, cos, exp, abs } = Math;
  const verts = [],
    edges = [],
    faces = [];
  const n = 96,
    m = 72,
    stride = n + 1;
  const bell = t => exp(-t * t);
  const channel = y => 0.58 * sin(2.12 * y) + 0.155 * sin(4 * y + 0.48);
  function vertex(i, j) {
    const u = i / n,
      v = j / m,
      y = 4.5 * v - 2.25;
    const x = 6.8 * u - 3.4 + channel(y) * (1 - (2 * u - 1) ** 2);
    const d = x - channel(y);
    const stream = bell(d / 0.32);
    const foothills =
      0.53 * bell((d - 1.42) / 0.76) * bell((y + 0.76) / 0.72) +
      0.62 * bell((d + 1.42) / 1.2) * bell((y + 1.23) / 0.99);
    const ridge =
      (1.83 * bell((x + 1.53 - 0.47 * y) / 1.17) + 1.48 * bell((x - 1.54) / 1.25)) * bell((y - 1.21) / 1.32);
    const rock = 1 + 0.1 * sin(6.7 * x - 2 * y) + 0.064 * cos(7 * y + 3.1 * x) + 0.028 * sin(14 * x - 5 * y);
    return [x, y, 0.12 + 0.17 * v + (foothills + ridge * rock) * (1 - bell(d / 0.87)) + 0.11 * (1 - stream)];
  }
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const p = verts.push(vertex(i, j)) - 1;
      if (i && j) faces.push([p - stride - 1, p - stride, p, p - 1]);
      if (i && j % 3 === 0) edges.push([p - 1, p, j === 0 || j === m ? 3 : 1]);
      const bank = abs(i - n / 2) === 1;
      if (j && (i % 3 === 0 || bank)) edges.push([p - stride, p, bank || i === 0 || i === n ? 3 : 1]);
    }
  const perimeter = [];
  for (let i = 0; i < n; i++) perimeter.push(i);
  for (let j = 0; j < m; j++) perimeter.push(j * stride + n);
  for (let i = n; i > 0; i--) perimeter.push(m * stride + i);
  for (let j = m; j > 0; j--) perimeter.push(j * stride);
  const layers = 6;
  let previous = perimeter;
  for (let k = 1; k <= layers; k++) {
    const row = perimeter.map(index => {
      const [x, y] = verts[index];
      const fold = 0.239 * cos(2.27 * x + 0.94 * y) + 0.078 * sin(3.2 * y - 2 * x);
      const z = k === layers ? -1.2 : -0.06 - 0.175 * k + fold * (1 - k * 0.105);
      return verts.push([x, y, z]) - 1;
    });
    for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length;
      faces.push([previous[i], row[i], row[j], previous[j]]);
      edges.push([row[i], row[j], k === layers || k === 2 || k === 4 ? 3 : 2]);
      if (i % 6 === 0) edges.push([previous[i], row[i], i === 0 || i === n || i === n + m || i === 2 * n + m ? 3 : 1]);
    }
    previous = row;
  }
  // The surface with its stream, then the strata, each with a colour of its own.
  const inks = [
    ['informazione', 1],
    ['spazio', 2],
    ...['sistemi', 'corpo', 'quanti', 'corpo', 'sistemi', 'quanti'].map(hue => [hue, 1]),
  ];
  const top = n * m,
    faceInk = faces.map((_, k) =>
      k < top ? +(abs((k % n) - n / 2 + 0.5) < 1) : 2 + Math.floor((k - top) / perimeter.length),
    );
  return { verts, edges, faces, inks, faceInk, hue: 'informazione', yaw: 0.48, pitch: 0.49 };
}
