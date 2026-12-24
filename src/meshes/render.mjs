// Proiezione ortografica. Prima si disegnano le facce e la loro profondità,
// poi gli spigoli visibili. Durante il trascinamento il client riduce la risoluzione.
// The colour of the page and the distance from it to a fully lit line. The same numbers stand in
// src/objects/stage.mjs; tests/palette.test.mjs compares both with the stylesheet.
export const sheet = [12, 11, 9],
  span = [126, 210, 158];
export function raster(scene, w, h, yaw, pitch, style = 0, zoom = 1, drag = false) {
  const size = w * h,
    { verts, faces, edges } = scene,
    count = verts.length;
  const rock = !!scene.columns,
    profiles = !!scene.profiles;
  const X = new Float32Array(count),
    Y = new Float32Array(count),
    Z = new Float32Array(count);
  const depth = new Float32Array(size),
    ink = new Float32Array(size);
  const lit = new Float32Array(count),
    adjacent = new Uint8Array(count),
    height = new Float32Array(count);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  let near = -Infinity,
    far = Infinity,
    zhi = -Infinity,
    zlo = Infinity;
  for (let i = 0; i < count; i++) {
    const pt = verts[i],
      x = pt[0],
      y = pt[1],
      z = pt[2],
      rr = sy * x - cy * y;
    const u = (X[i] = cy * x + sy * y),
      v = (Y[i] = sp * rr - cp * z),
      d = (Z[i] = cp * rr + sp * z);
    left = Math.min(left, u);
    right = Math.max(right, u);
    top = Math.min(top, v);
    bottom = Math.max(bottom, v);
    near = Math.max(near, d);
    far = Math.min(far, d);
    zhi = Math.max(zhi, z);
    zlo = Math.min(zlo, z);
  }
  const scale = zoom * Math.min((w * 0.952) / (right - left), (h * 0.908) / (bottom - top));
  const x0 = (left + right) * 0.5,
    y0 = (bottom + top) * 0.5;
  const range = Math.max(0.001, scale * (near - far));
  const fade = rock ? Math.min(0.95, zhi * 0.32) : (zhi - zlo) * scene.fade;
  for (let i = 0; i < count; i++) {
    X[i] = w * 0.5 + (X[i] - x0) * scale;
    Y[i] = h * 0.5 + (Y[i] - y0) * scale;
    Z[i] = (Z[i] - far) * scale + 1;
    const a = !fade ? 1 : Math.min(1, Math.max(0, (verts[i][2] - zlo) / fade));
    const distance = (Z[i] - 1) / range;
    height[i] =
      (0.015 + 0.985 * a * (1.56 - 0.56 * a)) * (rock || profiles ? 0.59 + 0.41 * distance : 0.58 + 0.42 * distance);
  }

  // Interpolazione baricentrica di profondità e luce per ogni triangolo.
  function triangle(i, j, k, color) {
    const xa = X[i],
      ya = Y[i],
      za = Z[i],
      xb = X[j],
      yb = Y[j],
      xc = X[k],
      yc = Y[k];
    const u = xb - xa,
      v = yb - ya,
      f = xc - xa,
      g = yc - ya,
      det = u * g - f * v;
    if (Math.abs(det) < 0.00001 || (rock && det > 0)) return;
    const x1 = Math.max(0, Math.ceil(Math.min(xa, xb, xc)));
    const x2 = Math.min(w - 1, Math.floor(Math.max(xa, xb, xc)));
    const y1 = Math.max(0, Math.ceil(Math.min(ya, yb, yc)));
    const y2 = Math.min(h - 1, Math.floor(Math.max(ya, yb, yc)));
    const ia = 1 / det,
      zi = Z[j] - za,
      zj = Z[k] - za,
      hi = height[j] - height[i],
      hj = height[k] - height[i];
    for (let yy = y1; yy <= y2; yy++) {
      for (let xx = x1; xx <= x2; xx++) {
        const m = xx - xa,
          n = yy - ya,
          p = (m * g - f * n) * ia,
          q = (u * n - v * m) * ia;
        if (p < -0.00001 || q < -0.00001 || p + q > 1.00001) continue;
        const z = za + zi * p + zj * q,
          idx = yy * w + xx;
        if (z > depth[idx]) {
          depth[idx] = z;
          ink[idx] = color * (height[i] + hi * p + hj * q);
        }
      }
    }
  }

  for (const face of faces) {
    const a = face[0],
      b = face[1],
      c = face[2],
      d = face[3];
    const x = X[b] - X[a],
      y = Y[b] - Y[a],
      z = Z[b] - Z[a];
    const u = X[c] - X[a],
      v = Y[c] - Y[a],
      s = Z[c] - Z[a];
    const nz = y * u - x * v,
      nx = z * v - y * s,
      ny = x * s - z * u;
    const len = Math.sqrt(nz * nz + nx * nx + ny * ny) || 1;
    // Le colonne sono solidi chiusi. Le superfici aperte si illuminano su entrambi i lati.
    const light = Math.max(
      0,
      rock || profiles
        ? (-0.52 * nx - 0.823 * ny + 0.19 * nz) / len
        : ((-0.52 * nx - 0.785 * ny + 0.336 * nz) / len) * (nz < 0 ? -1 : 1),
    );
    const value =
      rock || profiles
        ? 0.3 + 0.67 * light + 0.1 * Math.max(0, nz / len)
        : 0.43 + 0.53 * light + 0.09 * Math.abs(nz / len);
    for (const id of face) {
      lit[id] += value;
      adjacent[id]++;
    }
    let color = rock ? 0.021 + 0.18 * light : 0.025 + 0.157 * light;
    if (style === 1) color = rock ? 0.06 + 0.46 * light : 0.07 + 0.49 * light;
    if (style === 2) color = 0.007;
    if (profiles) color = 0.008;
    triangle(a, b, c, color);
    if (d !== undefined) triangle(a, c, d, color);
  }

  // Maglia (0), superficie (1), trasparente (2), soli spigoli principali (3).
  if (style !== 1) {
    const full =
      scene.stroke ||
      (rock || profiles
        ? Math.min(2.4, Math.max(0.67, w / 920))
        : Math.min(2.6, Math.max(0.78, Math.min(w, h * 1.6) / 730)));
    const widths = profiles ? [0, 0.62] : rock ? [0, 0.4, 0.72, 0.9] : [0, 0.46, 0.68, 0.88];
    function brightness(i, type) {
      if (type === 3) return (rock ? 0.97 : 0.88) * height[i] + 0.2 * lit[i];
      if (type === 2) return 1.13 * lit[i];
      return (rock || profiles ? 0.69 : 0.81) * lit[i];
    }
    for (let i = 0; i < count; i++) lit[i] = (0.18 + (0.82 * lit[i]) / (adjacent[i] || 1)) * height[i];
    for (const line of edges) {
      const a = line[0],
        b = line[1],
        type = line[2];
      if (style === 3 && type === 1) continue;
      const xa = X[a],
        ya = Y[a],
        dx = X[b] - xa,
        dy = Y[b] - ya,
        dz = Z[b] - Z[a];
      const norm = dx * dx + dy * dy;
      if (norm < 0.0005) continue;
      const half = widths[type] * full,
        radius = half + 0.52,
        ext = Math.ceil(radius);
      const bias = profiles ? 3.5 : Math.min(3.2, 0.72 + (0.58 * Math.abs(dz)) / Math.sqrt(norm));
      const la = brightness(a, type),
        lb = brightness(b, type);
      const x1 = Math.max(0, Math.ceil(Math.min(xa, X[b]) - ext));
      const x2 = Math.min(w - 1, Math.floor(Math.max(xa, X[b]) + ext));
      const y1 = Math.max(0, Math.ceil(Math.min(ya, Y[b]) - ext));
      const y2 = Math.min(h - 1, Math.floor(Math.max(ya, Y[b]) + ext));
      const normInv = 1 / norm;
      // Copertura subpixel dalla distanza al segmento, incluse le estremità.
      for (let j = y1; j <= y2; j++) {
        for (let k = x1; k <= x2; k++) {
          const x = k - xa,
            y = j - ya,
            q = Math.max(0, Math.min(1, (dx * x + dy * y) * normInv));
          const u = x - dx * q,
            v = y - dy * q,
            dist = u * u + v * v;
          if (dist > radius * radius) continue;
          const idx = j * w + k,
            hidden = depth[idx] > Z[a] + dz * q + bias;
          if (hidden && style !== 2) continue;
          const alpha = Math.min(1, half + 0.5 - Math.sqrt(dist), half * 2);
          const light = (la + (lb - la) * q) * (hidden ? 0.42 : 1);
          ink[idx] = Math.max(ink[idx], alpha * light);
        }
      }
    }
  }
  const pixels = new Uint8ClampedArray(4 * size);
  for (let i = 0, j = 0; i < size; i++, j += 4) {
    const k = ink[i];
    pixels[j] = sheet[0] + k * span[0];
    pixels[j + 1] = sheet[1] + k * span[1];
    pixels[j + 2] = sheet[2] + k * span[2];
    pixels[j + 3] = 255;
  }
  return pixels;
}
