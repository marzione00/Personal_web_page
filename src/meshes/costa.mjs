// Superficie di Costa. Sul toro quadrato di periodi 1 e i si escludono
// i tre punti 0, 1/2, i/2. Le circonferenze nel piano dei parametri
// troncano l'estremità piana e le due estremità catenoidali.
export function costa(N = 12) {
  const { PI: p, sin, cos, sinh, cosh, exp, sqrt, log, hypot, floor, round } = Math;
  // Zeta e ℘ di Weierstrass, espansione di Fourier nel quadrato ridotto.
  function elliptic(u, v) {
    const m = round(u),
      n = round(v),
      x = p * (u - m),
      y = p * (v - n);
    const a = sin(x) * cosh(y),
      b = cos(x) * sinh(y),
      s = a * a + b * b,
      t = p / s;
    let zr = p * u + t * sin(x) * cos(x),
      zi = p * (v - 2 * n) - t * sinh(y) * cosh(y);
    let wr = -p + t * t * (a * a - b * b),
      wi = -2 * t * t * a * b;
    for (let k = 1; k <= 12; k++) {
      const h = 2 * k,
        d = (4 * p) / (exp(2 * p * k) - 1);
      zr += d * sin(h * x) * cosh(h * y);
      zi += d * cos(h * x) * sinh(h * y);
      wr -= p * h * d * cos(h * x) * cosh(h * y);
      wi += p * h * d * sin(h * x) * sinh(h * y);
    }
    return [zr, zi, wr, wi];
  }
  const e = elliptic(0.5, 0)[2],
    c = p / (2 * e);
  // Integrale reale dei dati f = ℘(z), g = sqrt(8π) e / ℘'(z).
  function immersion(u, v) {
    const [xr, xi, wr, wi] = elliptic(u, v);
    const [ar, ai] = elliptic(u + 0.5, v),
      [br, bi] = elliptic(u, v + 0.5);
    return [
      -xr + c * (ar - br - p / 2 + 2 * e * u),
      xi + c * (ai - bi - p / 2 + 2 * e * v),
      sqrt(p / 2) * log(hypot(wr - e, wi) / hypot(wr + e, wi)),
    ];
  }
  const verts = [],
    faces = [],
    edges = [],
    lookup = new Map(),
    types = new Map();
  function vertex(u, v) {
    const key = [u, v].map(t => (round(t * 1e9) + 1e9) % 1e9).join(',');
    if (lookup.has(key)) return lookup.get(key);
    const id = verts.push([u, v]) - 1;
    lookup.set(key, id);
    return id;
  }
  function quad(...f) {
    faces.push(f);
    for (let i = 0; i < 4; i++) {
      const a = f[i],
        b = f[(i + 1) % 4],
        key = Math.min(a, b) * 65536 + Math.max(a, b);
      if (types.has(key)) types.get(key)[2] = 1;
      else {
        const line = [a, b, 3];
        types.set(key, line);
        edges.push(line);
      }
    }
  }
  const count = N * 4;
  function square(k) {
    const t = ((k % N) * 2) / N - 1;
    return [
      [1, t],
      [-t, 1],
      [-1, -t],
      [t, -1],
    ][floor(k / N)];
  }
  // Tre corone che si estendono dal taglio circolare ai lati del
  // quadrato. Gli indici coincidono sulle giunzioni, anche dopo un periodo.
  for (const [u, v, r, ratio] of [
    [0, 0, 0.106, 0.75],
    [0.5, 0, 0.038, 1.25],
    [0, 0.5, 0.038, 1.25],
  ]) {
    const steps = round(ratio * N);
    let prev;
    for (let j = 0; j <= steps; j++) {
      const ring = [],
        t = j / steps;
      for (let k = 0; k < count; k++) {
        const [x, y] = square(k),
          d = hypot(x, y),
          ang = (k / count - 0.125) * 2 * p;
        const radial = r * Math.pow((0.25 * d) / r, t);
        const a = ang + (Math.atan(((k % N) * 2) / N - 1) - ((k % N) / N - 0.5) * p * 0.5) * t * t;
        ring.push(vertex(u + cos(a) * radial, v + sin(a) * radial));
      }
      if (prev)
        for (let k = 0; k < count; k++) {
          const l = (k + 1) % count;
          quad(prev[k], ring[k], ring[l], prev[l]);
        }
      prev = ring;
    }
  }
  let prev;
  for (let j = 0; j <= N; j++) {
    const row = [];
    for (let i = 0; i <= N; i++) row.push(vertex(0.25 + (0.5 * i) / N, 0.25 + (0.5 * j) / N));
    if (prev) for (let i = 0; i < N; i++) quad(prev[i], prev[i + 1], row[i + 1], row[i]);
    prev = row;
  }

  // Rilassamento della griglia nel dominio periodico, a bordi fissati.
  const adj = verts.map(() => []),
    fixed = new Set();
  for (const [a, b, t] of edges) {
    adj[a].push(b);
    adj[b].push(a);
    if (t === 3) {
      fixed.add(a);
      fixed.add(b);
    }
  }
  for (let k = 0; k < 12; k++) {
    const temp = verts.map((P, i) =>
      fixed.has(i)
        ? P
        : P.map((x, j) => {
            let d = 0;
            for (const n of adj[i]) {
              const dx = verts[n][j] - x;
              d += dx - round(dx);
            }
            return x + (0.8 * d) / adj[i].length;
          }),
    );
    for (let i = 0; i < verts.length; i++) verts[i] = temp[i];
  }
  for (let i = 0; i < verts.length; i++) verts[i] = immersion(...verts[i]);
  return { verts, faces, edges, yaw: 0.84, pitch: 0.667 };
}
