export function cresta() {
  const verts = [],
    faces = [],
    edges = [];
  const { sin, cos, exp, abs, pow, max } = Math;
  const N = 84,
    M = 24;
  // La riga centrale della maglia segue il filo della cresta.
  const teeth = [
    [0, 0.03],
    [4, 0.56],
    [7, 0.7],
    [10, 1.63],
    [12, 1.38],
    [15, 1.75],
    [17, 1.63],
    [22, 3.3],
    [23, 3.16],
    [25, 3.52],
    [29, 2.44],
    [31, 2.68],
    [35, 2.19],
    [39, 3.07],
    [40, 2.95],
    [44, 4.24],
    [45, 3.78],
    [48, 4.27],
    [50, 5.25],
    [51, 5.06],
    [52, 4.73],
    [54, 4.08],
    [55, 3.77],
    [58, 3.44],
    [61, 2.69],
    [63, 2.94],
    [65, 2.66],
    [69, 1.93],
    [72, 2.1],
    [76, 1.51],
    [79, 0.51],
    [84, 0.07],
  ];
  const bell = u => exp(-u * u);
  const surface = (i, j) => {
    let k = 1;
    while (teeth[k][0] < i) k++;
    const [a, A] = teeth[k - 1],
      [b, B] = teeth[k];
    const x = (i - N * 0.5) * 0.136;
    const r = j / M,
      d = abs(r);
    const t = i / N;
    const top = A + ((B - A) * (i - a)) / (b - a) + 0.063 * sin(12.34 * i) * sin(0.63 * i);
    const ray = 0.84 * sin(x * 2.35) + 0.36 * cos(x * 5 + 0.68) + 0.17 * sin(x * 11 + 1.23);
    const shoulder = 0.63 * bell((x - 1.1) / 1.56) + 0.37 * bell((x + 2.55) / 1.52);
    const slope = pow(1 - d, 1.68);
    const fold =
      sin((x - 0.3 * d) * 4 + sin(x * 2.6)) * 0.47 + sin(7 * x + 1.4 * d) * 0.21 + sin(14.7 * x - 0.9 * d) * 0.13;
    const noise =
      sin(9.8 * x + 7.13 * r) * 0.09 +
      cos(18.47 * x - 23.76 * r) * 0.054 +
      cos(16 * x + 44 * r) * 0.043 +
      sin(25.24 * x - 38.47 * r) * 0.035;
    const base = pow(sin(Math.PI * t), 0.59);
    const X = x + d * (0.54 * sin(x * 0.93 + 1.1) + 0.52 * (t - 0.5)) + 0.041 * sin(2.4 * x + 6 * r);
    const Y =
      (0.27 * sin(1.34 * x) + 0.17 * sin(2.7 * x + 1.1) + 0.07 * sin(5.3 * x)) * (1 - d) +
      r * (2.45 + base * 1.27 + 0.29 * ray);
    const ridge =
      r < 0
        ? 0.43 * bell((x + 3.4) / 0.86) + 0.83 * bell((x + 0.48) / 0.54) + 0.48 * bell((x - 2.37) / 0.54)
        : 0.62 * bell((x + 1.32) / 0.74) + 0.64 * bell((x - 1.61) / 0.86);
    const skirt = base * sin(Math.PI * d) * (0.87 + ridge + 0.6 * shoulder + fold + 0.19 * ray);
    const Z = max(0, top * slope + 0.85 * skirt + noise * base * (1 - d * 0.8) * 1.48);
    return [X, Y, Z];
  };
  for (let j = -M; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const a = verts.push(surface(i, j)) - 1;
      if (i) edges.push([a - 1, a, j === 0 ? 3 : 1]);
      if (j > -M) edges.push([a - N - 1, a, [10, 22, 25, 39, 44, 50, 58, 63, 72].includes(i) ? 2 : 1]);
      if (i && j > -M) faces.push([a - N - 2, a - N - 1, a, a - 1]);
    }
  return { verts, faces, edges, yaw: -0.31, pitch: 0.375, fade: 0.16 };
}

export function arco() {
  const verts = [],
    faces = [],
    edges = [];
  const { sin, cos, abs, PI, pow, min } = Math;
  const tau = 2 * PI;
  // Profilo esterno, intradosso, scarto orizzontale e semispessore della volta.
  const contour = [
    [-3.84, 0, -1.68, 0, 0.23, 1.31],
    [-3.65, 0.65, -1.91, 0.54, 0.12, 1.05],
    [-3.44, 1.3, -2.0, 1.01, 0.02, 0.95],
    [-3.21, 1.47, -1.87, 1.38, -0.06, 0.91],
    [-3.12, 2.1, -1.73, 1.84, -0.04, 0.89],
    [-2.7, 2.58, -1.53, 2.09, 0.09, 0.78],
    [-2.31, 3.34, -1.26, 2.36, 0.21, 0.82],
    [-1.77, 3.35, -1.07, 2.43, 0.29, 0.77],
    [-1.15, 3.73, -0.76, 2.64, 0.34, 0.79],
    [-0.46, 3.85, -0.33, 2.72, 0.44, 0.86],
    [0.21, 3.93, 0.25, 2.79, 0.41, 0.82],
    [0.73, 4.36, 0.67, 2.78, 0.28, 0.95],
    [1.32, 4.25, 1.04, 2.79, 0.17, 1.04],
    [1.83, 4.71, 1.27, 2.66, 0.06, 1.19],
    [2.41, 4.65, 1.66, 2.47, -0.08, 1.11],
    [3.07, 4.24, 1.91, 2.19, -0.14, 1.26],
    [3.27, 3.46, 2.06, 1.94, -0.17, 1.29],
    [3.94, 2.88, 2.07, 1.61, -0.26, 1.18],
    [3.92, 2.23, 2.21, 1.35, -0.33, 1.24],
    [4.24, 1.46, 2.19, 1.02, -0.39, 1.27],
    [4.17, 0.77, 2.09, 0.61, -0.48, 1.19],
    [4.63, 0, 1.84, 0, -0.51, 1.45],
  ];
  // Un anello di vertici per ogni sezione trasversale. Gli indici del bordo si chiudono modulo n.
  function body(n, m, point, outside, highlight) {
    const offset = verts.length;
    const id = (i, j) => offset + i * n + ((j + n) % n);
    for (let i = 0; i <= m; i++)
      for (let j = 0; j < n; j++) {
        const p = point(i, j, (tau * j) / n);
        const a = verts.push(p) - 1,
          b = id(i, j + 1);
        edges.push([a, b, i === 0 || i === m ? 2 : 1]);
        if (i) {
          const d = id(i - 1, j),
            c = id(i - 1, j + 1);
          faces.push(outside ? [d, a, b, c] : [d, c, b, a]);
          edges.push([a, d, highlight(j)]);
        }
      }
    for (const i of [0, m]) {
      const mean = [0, 0, 0];
      for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) mean[k] += verts[id(i, j)][k] / n;
      const center = verts.push(mean) - 1;
      for (let j = 0; j < n; j++) {
        const a = id(i, j),
          b = id(i, j + 1);
        faces.push(outside === (i === 0) ? [center, a, b] : [center, b, a]);
      }
    }
  }
  const rings = (contour.length - 1) * 3;
  body(
    36,
    rings,
    (i, j, a) => {
      const l = min(Math.floor(i / 3), contour.length - 2),
        t = i / 3 - l;
      const [X, Z, x, z, Y, w] = contour[l].map((p, k) => p + (contour[l + 1][k] - p) * t);
      const c = cos(a),
        s = sin(a),
        p = 3.63;
      const w0 = pow(pow(abs(c), p) + pow(abs(s), p), -1 / p);
      const r = 1 + 0.057 * cos(4 * a + i * 0.092) + 0.041 * sin(7 * a - i * 0.251) + 0.013 * sin(13 * a + i * 0.47);
      const v = 0.5 + 0.5 * w0 * c * r;
      const a0 = x + (X - x) * v,
        h = z + (Z - z) * v;
      const k = sin((i * PI) / rings);
      const y = Y + w * w0 * s * r + 0.045 * cos(3 * a + 1.06 * i) + 0.021 * sin(10 * a + 2.64 * i);
      return [
        a0 + 0.035 * sin(6.32 * h + 1.55 * y) + 0.018 * sin(7.7 * y + 0.41 * i),
        y + 0.078 * sin(5.42 * h + 2.12 * y + 0.42 * a0),
        h + k * (0.079 * sin(3.1 * y + 2.25 * a0) + 0.036 * sin(6 * a - 1.42 * i)),
      ];
    },
    true,
    j => (j === 0 || j === 18 ? 3 : j % 6 === 0 ? 2 : 1),
  );
  // Cinque scogli laterali definiscono la scala dell’apertura.
  function stack(x, y, r, h, dx, dy, p) {
    const m = Math.ceil(h * 6) + 3,
      n = 18;
    body(
      n,
      m,
      (i, j, a) => {
        const u = i / m,
          t = u < 0.8 ? u : 0.8 + 0.2 * sin((u - 0.8) * 2.5 * PI);
        const w =
          (1 - 0.51 * pow(u, 0.5) - 0.38 * pow(u, 7)) *
          (1 +
            0.11 * sin(3 * a + p) +
            0.08 * cos(5 * a + 1.3 * t) +
            0.06 * cos(2 * a + p + 0.3 * t) +
            0.058 * sin(10 * u + 3 * a));
        return [
          x + dx * t + r * w * cos(a) + 0.045 * sin(t * 7 + p),
          y + dy * t + 0.83 * r * w * sin(a) + 0.055 * cos(t * 8 - p),
          h * t * (1 + (1 - 0.72 * pow(t, 5)) * (0.069 * sin(a * 2 + p) + 0.028 * cos(5 * a - 2 * u))),
        ];
      },
      false,
      j => (j % 6 === 0 ? 2 : 1),
    );
  }
  stack(-4.84, 1.08, 0.68, 2.02, 0.16, -0.05, 1);
  stack(-5.91, 0.16, 0.48, 0.73, 0.11, 0.08, 4);
  stack(-3.25, -2.16, 0.83, 0.97, 0.16, 0.08, 0.2);
  stack(4.31, -2.93, 0.84, 1.26, -0.21, 0.23, 2.2);
  stack(5.56, -1.77, 0.43, 0.51, -0.08, 0.06, 3);
  return { verts, faces, edges, yaw: -0.31, pitch: 0.225, fade: 0.135 };
}
