// The flat finish of the cliff: dark rock, the top of each column in the colour of its theme, and a gap of even
// width where a column stands before another. The still picture, the viewer and the live canvas of the home share it.

// The themes in the order of the menu, with the values of --theme in src/hues.css, then the rock.
export const cliffTints = [
  [231, 179, 90],
  [115, 206, 149],
  [199, 146, 222],
  [88, 199, 205],
  [147, 186, 246],
  [245, 147, 124],
];
export const cliffRock = [217, 206, 184];
// The gap as a share of the width of the picture, and the light on a side that faces right or the viewer.
export const cliffGap = 0.0018;
export const cliffLight = [0.19, -0.1, 0.035];

/** Triangles with their colour, the normal of a side (none for a top) and the site of the column. */
export function cliffFaces({ verts, columns }) {
  const list = [];
  for (const { start, sides: n, theme, site } of columns) {
    const at = i => verts[start + i];
    for (let k = 0; k < n; k++) {
      const next = (k + 1) % n,
        [a, b, c, d] = [at(k), at(next), at(n + next), at(n + k)],
        length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        normal = [(b[1] - a[1]) / length, (a[0] - b[0]) / length];
      list.push({ points: [a, b, c], colour: cliffRock, normal, site });
      list.push({ points: [a, c, d], colour: cliffRock, normal, site });
      if (k > 0 && k < n - 1) list.push({ points: [at(n), d, c], colour: cliffTints[theme], normal: null, site });
    }
  }
  return list;
}

export function cliffRaster(scene, paper, w, h, yaw, pitch, zoom = 1, drag = false) {
  const fine = drag ? 1 : 2,
    W = w * fine,
    H = h * fine;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const view = ([x, y, z]) => {
    const r = sy * x - cy * y;
    return [cy * x + sy * y, sp * r - cp * z, cp * r + sp * z];
  };
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (const p of scene.verts) {
    const [u, v] = view(p);
    left = Math.min(left, u);
    right = Math.max(right, u);
    top = Math.min(top, v);
    bottom = Math.max(bottom, v);
  }
  const scale = zoom * Math.min((W * 0.952) / (right - left), (H * 0.908) / (bottom - top)),
    place = p => {
      const [u, v, d] = view(p);
      return [W / 2 + (u - (left + right) / 2) * scale, H / 2 + (v - (top + bottom) / 2) * scale, d];
    };
  // Of two cells of a Voronoi diagram the one whose site is nearer to the viewer always stands in front.
  const depth = new Float32Array(W * H).fill(-Infinity),
    front = new Float32Array(W * H).fill(-Infinity),
    paint = new Uint16Array(W * H),
    palette = [paper];
  for (const { points, normal, colour, site } of cliffFaces(scene)) {
    const [a, b, c] = points.map(place),
      u = b[0] - a[0],
      v = b[1] - a[1],
      f = c[0] - a[0],
      g = c[1] - a[1],
      det = u * g - f * v;
    if (Math.abs(det) < 1e-6) continue;
    const light = normal
      ? cliffLight[0] +
        cliffLight[1] * (cy * normal[0] + sy * normal[1]) +
        cliffLight[2] * (sy * normal[0] - cy * normal[1])
      : 1;
    const tint = palette.push(colour.map((k, i) => paper[i] + (k - paper[i]) * light)) - 1,
      near = sy * site[0] - cy * site[1];
    const x1 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
      x2 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], c[0])));
    const y1 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
      y2 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) {
        const m = x - a[0],
          n = y - a[1],
          p = (m * g - f * n) / det,
          q = (u * n - v * m) / det;
        if (p < -1e-6 || q < -1e-6 || p + q > 1 + 1e-6) continue;
        const z = a[2] + (b[2] - a[2]) * p + (c[2] - a[2]) * q,
          i = y * W + x;
        if (z <= depth[i]) continue;
        depth[i] = z;
        paint[i] = tint;
        front[i] = near;
      }
  }
  // A point close to a nearer column belongs to the gap.
  const reach = Math.max(1, cliffGap * W),
    around = [];
  for (let k = 0; k < 16; k++) {
    const r = k % 2 ? reach / 2 : reach;
    around.push([Math.round(r * Math.cos((k * Math.PI) / 8)), Math.round(r * Math.sin((k * Math.PI) / 8))]);
  }
  const edge = Math.ceil(reach),
    offsets = around.map(([x, y]) => y * W + x);
  const ink = (x, y) => {
    const i = y * W + x;
    if (!paint[i] || x < edge || y < edge || x >= W - edge || y >= H - edge) return paint[i];
    const own = front[i] + 1e-6;
    for (let k = 0; k < 16; k++) if (front[i + offsets[k]] > own) return 0;
    return paint[i];
  };
  const pixels = new Uint8ClampedArray(4 * w * h),
    samples = fine * fine;
  for (let y = 0, j = 0; y < h; y++)
    for (let x = 0; x < w; x++, j += 4) {
      let red = 0,
        green = 0,
        blue = 0;
      for (let n = 0; n < samples; n++) {
        const colour = palette[ink(x * fine + (n % fine), y * fine + ((n / fine) | 0))];
        red += colour[0];
        green += colour[1];
        blue += colour[2];
      }
      pixels[j] = red / samples;
      pixels[j + 1] = green / samples;
      pixels[j + 2] = blue / samples;
      pixels[j + 3] = 255;
    }
  return pixels;
}
