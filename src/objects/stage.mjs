// The stage of the theme objects: mild perspective, lines weighted by depth, satin faces, a lit
// floor with the shadow and the reflection of the object, a halo behind it and a little bloom.
// `stageFrame` turns a scene and a camera into triangles and lines in pixels. Two painters read
// the same frame: `paintStage` here, without a graphics card, and the WebGL one in stage-gl.js.
// The quality does not depend on whether the object is moving.

// The colour of the page, then for each theme what a lit line, its hottest point and the halo add to it.
export const pageTone = [12, 11, 9],
  tones = {
    informazione: { line: [126, 210, 158], hot: [53, 15, 40], halo: [72, 170, 114] },
    spazio: { line: [154, 191, 246], hot: [40, 24, 0], halo: [109, 150, 213] },
    sistemi: { line: [232, 185, 107], hot: [5, 27, 63], halo: [195, 142, 45] },
    quanti: { line: [201, 153, 226], hot: [19, 41, 9], halo: [163, 109, 189] },
    terra: { line: [104, 203, 210], hot: [63, 18, 16], halo: [35, 163, 172] },
    corpo: { line: [243, 155, 135], hot: [0, 40, 50], halo: [208, 109, 88] },
  };

// Line record, ten numbers: x, y, z, light at both ends, half width, depth bias.

// Edges between faces that meet at an angle, or at the border of a surface. Found once for each scene.
const creased = new WeakMap();
function creases({ verts, faces }) {
  let found = creased.get(faces);
  if (found) return found;
  const n = verts.length,
    sides = new Map(),
    key = (a, b) => Math.min(a, b) * n + Math.max(a, b);
  for (const face of faces) {
    const [p, q, r] = [0, 1, 2].map(k => verts[face[k]]),
      u = [0, 1, 2].map(k => q[k] - p[k]),
      v = [0, 1, 2].map(k => r[k] - p[k]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      length = Math.hypot(...normal) || 1;
    face.forEach((a, k) => {
      const id = key(a, face[(k + 1) % face.length]);
      if (!sides.has(id)) sides.set(id, []);
      sides.get(id).push(normal.map(x => x / length));
    });
  }
  found = new Set();
  for (const [id, normals] of sides)
    if (normals.length !== 2 || Math.abs(normals[0].reduce((sum, x, k) => sum + x * normals[1][k], 0)) < 0.72)
      found.add(id);
  creased.set(faces, found);
  return found;
}

export function stageFrame(scene, w, h, yaw, pitch, style = 0, zoom = 1) {
  const { verts, faces, edges, parents } = scene,
    count = verts.length,
    stage = scene.stage || 'plinth';
  const air = scene.air || 0.8,
    lift = scene.lift === undefined ? 0.06 : scene.lift;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const view = (x, y, z) => {
    const r = sy * x - cy * y;
    return [cy * x + sy * y, sp * r - cp * z, cp * r + sp * z];
  };

  // Bounds of the object in its own coordinates, then as the camera sees it.
  let zlo = Infinity,
    zhi = -Infinity,
    xlo = Infinity,
    xhi = -Infinity,
    ylo = Infinity,
    yhi = -Infinity;
  let near = -Infinity,
    far = Infinity,
    ul = Infinity,
    ur = -Infinity,
    vt = Infinity,
    vb = -Infinity;
  const X = new Float32Array(count),
    Y = new Float32Array(count),
    Z = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const p = verts[i],
      [u, v, d] = view(p[0], p[1], p[2]);
    xlo = Math.min(xlo, p[0]);
    xhi = Math.max(xhi, p[0]);
    ylo = Math.min(ylo, p[1]);
    yhi = Math.max(yhi, p[1]);
    zlo = Math.min(zlo, p[2]);
    zhi = Math.max(zhi, p[2]);
    X[i] = u;
    Y[i] = v;
    Z[i] = d;
    ul = Math.min(ul, u);
    ur = Math.max(ur, u);
    vt = Math.min(vt, v);
    vb = Math.max(vb, v);
    near = Math.max(near, d);
    far = Math.min(far, d);
  }
  const cx = (xlo + xhi) / 2,
    cyw = (ylo + yhi) / 2,
    spanXY = Math.hypot(xhi - xlo, yhi - ylo) / 2,
    spanZ = zhi - zlo;
  const ground = stage === 'plinth' ? zlo - 0.16 * Math.max(spanZ, spanXY * 0.5) : zlo;

  // What is nearer grows, what is farther shrinks.
  const uc = (ul + ur) / 2,
    vc = (vt + vb) / 2,
    dc = (near + far) / 2,
    reach = Math.max(0.001, Math.hypot(ur - ul, vb - vt, near - far) / 2);
  const lens = d => 1 / Math.max(0.4, 1 - (0.24 * (d - dc)) / reach / 2.2);
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (let i = 0; i < count; i++) {
    const s = lens(Z[i]);
    X[i] = (X[i] - uc) * s;
    Y[i] = (Y[i] - vc) * s;
    left = Math.min(left, X[i]);
    right = Math.max(right, X[i]);
    top = Math.min(top, Y[i]);
    bottom = Math.max(bottom, Y[i]);
  }
  const scale = zoom * Math.min((w * 0.952 * air) / (right - left), (h * 0.908 * air) / (bottom - top));
  const x0 = (left + right) / 2,
    y0 = (top + bottom) / 2,
    sink = h * (0.5 - lift);
  const at = (x, y, z) => {
    const [u, v, d] = view(x, y, z),
      s = lens(d);
    return [w / 2 + ((u - uc) * s - x0) * scale, sink + ((v - vc) * s - y0) * scale, (d - far) * scale + 1];
  };
  const range = Math.max(0.001, scale * (near - far)),
    distance = new Float32Array(count),
    height = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    X[i] = w / 2 + (X[i] - x0) * scale;
    Y[i] = sink + (Y[i] - y0) * scale;
    Z[i] = (Z[i] - far) * scale + 1;
    distance[i] = Math.min(1, Math.max(0, (Z[i] - 1) / range));
    height[i] = 0.4 + 0.6 * Math.pow(distance[i], 0.85); // the far side sinks into the dark
  }

  // Light on the faces, shared among their corners.
  const lit = new Float32Array(count),
    rim = new Float32Array(count),
    shade = new Float32Array(count),
    adjacent = new Uint16Array(count);
  const faceLight = parents ? new Float32Array(faces.length * 3) : null;
  faces.forEach((face, n) => {
    const [a, b, c] = face,
      x = X[b] - X[a],
      y = Y[b] - Y[a],
      z = Z[b] - Z[a],
      u = X[c] - X[a],
      v = Y[c] - Y[a],
      s = Z[c] - Z[a];
    const nz = y * u - x * v,
      nx = z * v - y * s,
      ny = x * s - z * u,
      len = Math.sqrt(nz * nz + nx * nx + ny * ny) || 1;
    const light = Math.max(0, ((-0.52 * nx - 0.785 * ny + 0.336 * nz) / len) * (nz < 0 ? -1 : 1)),
      facing = Math.abs(nz) / len;
    const value = 0.43 + 0.53 * light + 0.09 * facing,
      grazing = Math.max(0, 1 - facing);
    for (const id of face) {
      lit[id] += value;
      rim[id] += grazing;
      shade[id] += light;
      adjacent[id]++;
    }
    if (faceLight) {
      faceLight[n * 3] = value;
      faceLight[n * 3 + 1] = grazing;
      faceLight[n * 3 + 2] = light;
    }
  });
  // A vertex without faces can borrow the light of the face it lies on.
  if (parents)
    for (let i = 0; i < count; i++)
      if (parents[i] >= 0) {
        const f = parents[i] * 3;
        lit[i] = faceLight[f];
        rim[i] = faceLight[f + 1];
        shade[i] = faceLight[f + 2];
        adjacent[i] = 1;
      }
  const tone = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const n = adjacent[i] || 1;
    rim[i] /= n;
    shade[i] /= n;
    const edge = Math.pow(Math.max(0, rim[i]), 2.2);
    tone[i] =
      style === 2
        ? 0.007
        : height[i] * (style === 1 ? 0.05 + 0.5 * shade[i] + 0.34 * edge : 0.028 + 0.19 * shade[i] + 0.3 * edge);
    lit[i] = (0.18 + (0.82 * lit[i]) / n) * height[i];
  }

  const full = scene.stroke || Math.min(2.6, Math.max(0.78, Math.min(w, h * 1.6) / 730)),
    widths = [0, 0.46, 0.68, 0.88];
  const pack = (list, a, b, la, lb, half, bias) => list.push(a[0], a[1], a[2], la, b[0], b[1], b[2], lb, half, bias);
  const brightness = (i, type) =>
    type === 3 ? 0.88 * height[i] + 0.2 * lit[i] : type === 2 ? 1.13 * lit[i] : 0.81 * lit[i];
  const ink = [],
    sharp = style === 1 ? creases(scene) : null;
  for (const [a, b, type] of edges) {
    // The surface view keeps the sharp edges, softened, and the lines that belong to no surface.
    const loose = !adjacent[a] && !adjacent[b],
      strength = !sharp || loose ? 1 : sharp.has(Math.min(a, b) * count + Math.max(a, b)) ? 0.85 : 0;
    if (!strength) continue;
    const flat = (X[b] - X[a]) ** 2 + (Y[b] - Y[a]) ** 2;
    if (flat < 0.0005) continue;
    const half = widths[type] * full * (0.72 + (0.62 * (distance[a] + distance[b])) / 2);
    pack(
      ink,
      [X[a], Y[a], Z[a]],
      [X[b], Y[b], Z[b]],
      strength * brightness(a, type),
      strength * brightness(b, type),
      half,
      Math.min(3.2, 0.72 + (0.58 * Math.abs(Z[b] - Z[a])) / Math.sqrt(flat)),
    );
  }

  const frame = {
    w,
    h,
    style,
    lift,
    colours: tones[scene.hue] || tones.informazione,
    X,
    Y,
    Z,
    tone,
    faces,
    ink,
    pool: [],
    grid: [],
    stars: [],
    shadow: null,
    mirror: [],
    depth: range + 2,
  };
  if (stage === 'space') {
    let seed = 20261224;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    // As many stars as in the still picture, whatever the size of the canvas.
    for (let n = 0; n < 266; n++) {
      const x = random() * w,
        y = random() * h,
        level = 0.05 + 0.22 * random() ** 3,
        r = 0.55 + 0.9 * random();
      pack(frame.stars, [x, y, 0], [x + 0.01, y + 0.7, 0], level, level, r * full * 0.45, 0);
    }
    return frame;
  }
  // The floor: a pool of light, a grid, the shadow along the light and the mirrored lines.
  const radius = spanXY * 2.05,
    rings = 14,
    sectors = 56,
    step = radius / 7,
    pieces = 28;
  const level = r => {
    const t = Math.min(1, r / radius);
    return 0.105 * (1 - t * t * (3 - 2 * t));
  };
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sectors; j++) {
      const r1 = (radius * i) / rings,
        r2 = (radius * (i + 1)) / rings,
        a1 = (2 * Math.PI * j) / sectors,
        a2 = (2 * Math.PI * (j + 1)) / sectors;
      const p = [
        [r1, a1],
        [r2, a1],
        [r2, a2],
        [r1, a2],
      ].map(([r, a]) => {
        const q = at(cx + r * Math.cos(a), cyw + r * Math.sin(a), ground);
        return [q[0], q[1], level(r)];
      });
      for (const k of [0, 1, 2, 0, 2, 3]) frame.pool.push(...p[k]);
    }
  for (let n = -9; n <= 9; n++)
    for (const along of [0, 1])
      for (let k = 0; k < pieces; k++) {
        const ends = [k, k + 1].map(i => {
          const t = radius * ((2.5 * i) / pieces - 1.25);
          return along ? [cx + n * step, cyw + t] : [cx + t, cyw + n * step];
        });
        const glow = ends.map(([x, y]) => {
          const t = Math.min(1, Math.hypot(x - cx, y - cyw) / (radius * 1.12));
          return 0.36 * (1 - t) * (1 - t);
        });
        if (glow[0] + glow[1] > 0)
          pack(
            frame.grid,
            at(ends[0][0], ends[0][1], ground),
            at(ends[1][0], ends[1][1], ground),
            glow[0],
            glow[1],
            0.42 * full,
            4,
          );
      }
  frame.shadow = new Float32Array(count * 2);
  const mirrored = [],
    below = [],
    gloss = 0.352 * (stage === 'contact' ? 0.55 : 1);
  verts.forEach((p, i) => {
    const t = p[2] - ground,
      q = at(p[0] + 0.42 * t, p[1] - 0.3 * t, ground);
    frame.shadow[2 * i] = q[0];
    frame.shadow[2 * i + 1] = q[1];
    mirrored.push(at(p[0], p[1], 2 * ground - p[2]));
    below.push(Math.exp(-t / (0.55 * Math.max(spanZ, 0.001))));
  });
  for (const [a, b, type] of edges) {
    const s = (type === 1 ? 0.55 : 1) * gloss;
    pack(
      frame.mirror,
      mirrored[a],
      mirrored[b],
      s * below[a] * lit[a],
      s * below[b] * lit[b],
      widths[type] * full * 0.8,
      2,
    );
  }
  return frame;
}

// Reference painter. It draws the pictures of the atlas and stands in where WebGL is missing.
export function paintStage(frame) {
  const { w, h, X, Y, Z } = frame,
    { line, hot: hottest, halo: around } = frame.colours,
    size = w * h,
    plane = () => new Float32Array(size);
  const depth = plane(),
    surface = plane(),
    ink = plane(),
    floor = plane(),
    mask = plane(),
    mirror = plane();
  function triangle(xa, ya, za, va, xb, yb, zb, vb, xc, yc, zc, vc, target, test) {
    const u = xb - xa,
      v = yb - ya,
      f = xc - xa,
      g = yc - ya,
      det = u * g - f * v;
    if (!(Math.abs(det) >= 0.00001)) return;
    const x1 = Math.max(0, Math.ceil(Math.min(xa, xb, xc))),
      x2 = Math.min(w - 1, Math.floor(Math.max(xa, xb, xc)));
    const y1 = Math.max(0, Math.ceil(Math.min(ya, yb, yc))),
      y2 = Math.min(h - 1, Math.floor(Math.max(ya, yb, yc)));
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) {
        const m = x - xa,
          n = y - ya,
          p = (m * g - f * n) / det,
          q = (u * n - v * m) / det;
        if (p < -0.00001 || q < -0.00001 || p + q > 1.00001) continue;
        const i = y * w + x,
          value = va + (vb - va) * p + (vc - va) * q;
        if (!test) {
          target[i] = Math.max(target[i], value);
          continue;
        }
        const z = za + (zb - za) * p + (zc - za) * q;
        if (z > depth[i]) {
          depth[i] = z;
          target[i] = value;
        }
      }
  }
  function lines(list, target, hide) {
    for (let r = 0; r < list.length; r += 10) {
      const xa = list[r],
        ya = list[r + 1],
        za = list[r + 2],
        la = list[r + 3],
        dx = list[r + 4] - xa,
        dy = list[r + 5] - ya,
        dz = list[r + 6] - za,
        dl = list[r + 7] - la,
        half = list[r + 8],
        bias = list[r + 9];
      const norm = dx * dx + dy * dy,
        radius = half + 0.52,
        ext = Math.ceil(radius);
      if (!(norm >= 0.0001)) continue;
      const x1 = Math.max(0, Math.ceil(Math.min(xa, xa + dx) - ext)),
        x2 = Math.min(w - 1, Math.floor(Math.max(xa, xa + dx) + ext));
      const y1 = Math.max(0, Math.ceil(Math.min(ya, ya + dy) - ext)),
        y2 = Math.min(h - 1, Math.floor(Math.max(ya, ya + dy) + ext));
      for (let j = y1; j <= y2; j++)
        for (let k = x1; k <= x2; k++) {
          const x = k - xa,
            y = j - ya,
            q = Math.max(0, Math.min(1, (dx * x + dy * y) / norm)),
            u = x - dx * q,
            v = y - dy * q,
            dist = u * u + v * v;
          if (dist > radius * radius) continue;
          const i = j * w + k;
          let light = la + dl * q;
          if (hide && depth[i] > za + dz * q + bias) {
            if (frame.style !== 2) continue;
            light *= 0.42;
          }
          target[i] = Math.max(target[i], Math.min(1, half + 0.5 - Math.sqrt(dist), half * 2) * light);
        }
    }
  }
  function blur(buffer, radius, passes) {
    const temp = plane(),
      r = Math.max(1, Math.round(radius)),
      n = 2 * r + 1;
    const sweep = (from, to, line, step, length, stride) => {
      const get = i => from[line * stride + Math.min(length - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += get(i);
      for (let i = 0; i < length; i++) {
        to[line * stride + i * step] = sum / n;
        sum += get(i + r + 1) - get(i - r);
      }
    };
    for (let pass = 0; pass < passes; pass++) {
      for (let y = 0; y < h; y++) sweep(buffer, temp, y, 1, w, w);
      for (let x = 0; x < w; x++) sweep(temp, buffer, x, w, h, 1);
    }
  }
  for (const [a, b, c, d] of frame.faces) {
    triangle(
      X[a],
      Y[a],
      Z[a],
      frame.tone[a],
      X[b],
      Y[b],
      Z[b],
      frame.tone[b],
      X[c],
      Y[c],
      Z[c],
      frame.tone[c],
      surface,
      true,
    );
    if (d !== undefined)
      triangle(
        X[a],
        Y[a],
        Z[a],
        frame.tone[a],
        X[c],
        Y[c],
        Z[c],
        frame.tone[c],
        X[d],
        Y[d],
        Z[d],
        frame.tone[d],
        surface,
        true,
      );
  }
  lines(frame.ink, ink, true);
  if (frame.shadow) {
    const p = frame.pool,
      s = frame.shadow,
      grid = plane();
    for (let i = 0; i < p.length; i += 9)
      triangle(
        p[i],
        p[i + 1],
        0,
        p[i + 2],
        p[i + 3],
        p[i + 4],
        0,
        p[i + 5],
        p[i + 6],
        p[i + 7],
        0,
        p[i + 8],
        floor,
        false,
      );
    lines(frame.grid, grid, true);
    for (const [a, b, c, d] of frame.faces)
      for (const [k, l] of d === undefined
        ? [[b, c]]
        : [
            [b, c],
            [c, d],
          ])
        triangle(s[2 * a], s[2 * a + 1], 0, 1, s[2 * k], s[2 * k + 1], 0, 1, s[2 * l], s[2 * l + 1], 0, 1, mask, false);
    blur(mask, w / 110, 3);
    for (let i = 0; i < size; i++) floor[i] = (floor[i] + grid[i]) * (1 - 0.85 * Math.min(1, mask[i] * 1.15));
    lines(frame.mirror, mirror, false);
    blur(mirror, w / 900, 1);
  } else lines(frame.stars, floor, false);
  const glow = ink.map(k => Math.max(0, k - 0.42) * 1.6),
    halo = depth.map(z => (z > 0 ? 1 : 0));
  blur(glow, w / 170, 3);
  blur(halo, w / 26, 2);

  // The object covers the floor; towards the borders the picture returns to the colour of the page.
  const pixels = new Uint8ClampedArray(4 * size),
    centreY = h * (0.5 - frame.lift * 0.6);
  for (let y = 0, i = 0, j = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++, j += 4) {
      const edge = Math.min(1, Math.min(x, w - 1 - x) / (w * 0.1)) * Math.min(1, Math.min(y, h - 1 - y) / (h * 0.1)),
        nx = (x - w / 2) / (w * 0.46),
        ny = (y - centreY) / (h * 0.46);
      const covered = depth[i] > 0,
        behind = covered
          ? 0
          : (0.034 * Math.exp(-(nx * nx + ny * ny) * 1.9) + 0.075 * halo[i] + floor[i] + mirror[i]) *
            edge *
            edge *
            (3 - 2 * edge);
      const k = Math.max(covered ? surface[i] : 0, ink[i]) + 0.55 * glow[i] * (covered ? 0.55 : 1),
        hot = Math.max(0, k - 0.82) * 1.4,
        base = Math.min(1, k);
      for (let c = 0; c < 3; c++) pixels[j + c] = pageTone[c] + base * line[c] + hot * hottest[c] + behind * around[c];
      pixels[j + 3] = 255;
    }
  return pixels;
}
