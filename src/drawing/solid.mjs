// The drawing of every three-dimensional figure of the site, by the rules of Ars Programmandi: parallel projection,
// opaque faces with one tone for each orientation, sharp outlines, and colour where it means something.
// `solidFrame` turns a scene and a view into triangles and lines in pixels. Two painters read the same frame:
// `paintSolid` here, without a graphics card, and the WebGL one in solid-gl.js.
//
// A scene has {verts, faces, edges, yaw, pitch, hue}. Edge types: 1 fine, 2 medium, 3 contour, 4 outline only.
// `inks` lists colours with their level, and `marks` says from which face and edge each is used: [ink, face, edge].
// `faceInk` gives instead the ink of each face, where it depends on the shape.
// Level 0 is the body, 1 a part with a colour of its own, 2 a part at work, which is lit, 3 a painted part.

export const pageTone = [12, 11, 9];
const ground = [20, 18, 14];
// The values of --theme in src/hues.css, and the ivory of the text.
export const inkColours = {
  sistemi: [242, 182, 72],
  informazione: [127, 224, 138],
  quanti: [167, 139, 250],
  terra: [90, 209, 230],
  spazio: [111, 157, 255],
  corpo: [255, 122, 104],
  avorio: [243, 236, 219],
};
// How much of its colour a face takes in the shade and in full light, then a fine, a medium and a contour line.
const levels = [
  { shade: 0.12, light: 0.4, lines: [0.34, 0.62, 0.82] },
  { shade: 0.26, light: 0.86, lines: [0.62, 0.9, 1] },
  { shade: 0.5, light: 1, lines: [0.85, 1, 1] },
  { shade: 0.6, light: 1, lines: [0.7, 0.8, 0.9] },
];
const mix = (colour, k) => ground.map((c, i) => c + (colour[i] - c) * k);
// A face in the shade keeps its hue: the weaker channels fall faster than the strong one, so it never turns grey.
const dye = (colour, k) => colour.map(c => 255 * k * (c / 255) ** (1.9 - 0.9 * k) + 9 * (1 - k));

// The marks of a scene spread over its faces (1) or its edges (2).
const spreads = new WeakMap();
function spread({ marks, faces, edges }, k) {
  const list = k === 1 ? faces : edges;
  let found = spreads.get(list);
  if (found) return found;
  found = new Uint8Array(list.length);
  marks?.forEach((mark, i) => found.fill(mark[0], mark[k], marks[i + 1]?.[k] ?? list.length));
  spreads.set(list, found);
  return found;
}

// A line of a surface has the colour of the face it lies on.
function shared({ verts, faces, edges, faceInk }) {
  const corners = new Uint8Array(verts.length);
  faces.forEach((face, n) => face.forEach(i => (corners[i] = faceInk[n])));
  return edges.map(([a]) => corners[a]);
}

// Each side with the faces it belongs to. Found once for each scene, as the faces never change.
const joined = new WeakMap();
function sides({ faces, verts }) {
  let found = joined.get(faces);
  if (found) return found;
  // Corners in the same place are one corner: the seam of a closed surface is not a border.
  const list = new Map(),
    count = verts.length,
    places = new Map(),
    one = verts.map((p, i) => {
      const key = p.map(x => Math.round(x * 1e4)).join();
      if (!places.has(key)) places.set(key, i);
      return places.get(key);
    });
  faces.forEach((face, n) =>
    face.forEach((a, k) => {
      const b = face[(k + 1) % face.length],
        [low, high] = [one[a], one[b]].sort((x, y) => x - y),
        id = low * count + high,
        side = list.get(id);
      if (side) side.push(n);
      else list.set(id, [a, b, n]);
    }),
  );
  found = [...list.values()];
  joined.set(faces, found);
  return found;
}

// Mode 0 draws faces and lines, 1 leaves out the fine lines of the surfaces, 2 shows what the faces hide.
export function solidFrame(scene, w, h, yaw, pitch, style = 0, zoom = 1) {
  const { verts, faces, edges } = scene,
    count = verts.length,
    base = inkColours[scene.hue] || inkColours.informazione,
    inks = (scene.inks || [[null, 0]]).map(([name, level]) => ({
      colour: name ? inkColours[name] : base,
      ...levels[level],
      level,
    }));
  const faceInk = scene.faceInk || spread(scene, 1),
    edgeInk = scene.faceInk && !scene.marks ? shared(scene) : spread(scene, 2);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const X = new Float32Array(count),
    Y = new Float32Array(count),
    Z = new Float32Array(count);
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity,
    far = Infinity,
    near = -Infinity;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = verts[i],
      r = sy * x - cy * y,
      u = cy * x + sy * y,
      v = sp * r - cp * z,
      d = cp * r + sp * z;
    X[i] = u;
    Y[i] = v;
    Z[i] = d;
    left = Math.min(left, u);
    right = Math.max(right, u);
    top = Math.min(top, v);
    bottom = Math.max(bottom, v);
    far = Math.min(far, d);
    near = Math.max(near, d);
  }
  const air = scene.air || 0.9,
    scale = zoom * Math.min((w * 0.95 * air) / (right - left || 1), (h * 0.92 * air) / (bottom - top || 1)),
    x0 = (left + right) / 2,
    y0 = (top + bottom) / 2,
    range = Math.max(1, scale * (near - far));
  for (let i = 0; i < count; i++) {
    X[i] = w / 2 + (X[i] - x0) * scale;
    Y[i] = h / 2 + (Y[i] - y0) * scale;
    Z[i] = (Z[i] - far) * scale + 1;
  }
  // Where a point of the scene falls in the picture, for the names of its parts.
  const place = ([x, y, z]) => {
    const r = sy * x - cy * y;
    return [
      w / 2 + (cy * x + sy * y - x0) * scale,
      h / 2 + (sp * r - cp * z - y0) * scale,
      (cp * r + sp * z - far) * scale + 1,
    ];
  };

  // One tone for each face: the top is the brightest, the side that looks to the right comes next.
  const facing = new Int8Array(faces.length),
    paint = new Float32Array(faces.length * 3);
  faces.forEach((face, n) => {
    // The two diagonals of a quad, or two sides of a triangle.
    const four = face.length > 3,
      [a, b, c, d] = four ? [face[0], face[2], face[1], face[3]] : [face[0], face[1], face[0], face[2]];
    const p = verts[a],
      q = verts[b],
      r = verts[c],
      s = verts[d],
      u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
      v = [s[0] - r[0], s[1] - r[1], s[2] - r[2]];
    let nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nz = u[0] * v[1] - u[1] * v[0];
    const length = Math.hypot(nx, ny, nz) || 1,
      towards = (cp * (sy * nx - cy * ny) + sp * nz) / length,
      turn = towards < 0 ? -1 : 1;
    facing[n] = turn;
    nx *= turn / length;
    ny *= turn / length;
    nz *= turn / length;
    const across = cy * nx + sy * ny,
      light = Math.min(1, Math.max(0, 0.4 + 0.44 * nz + 0.24 * across + 0.06 * Math.abs(towards))) ** 1.6,
      ink = inks[faceInk[n]];
    paint.set(dye(ink.colour, ink.shade + (ink.light - ink.shade) * light), n * 3);
  });

  const full = Math.min(2.7, Math.max(0.8, Math.min(w, h * 1.6) / 720)) * (scene.stroke || 1),
    halves = [0.42, 0.6, 0.78];
  // Line record, twelve numbers: both ends with their depth, half width, depth bias, colour, glow.
  const sheets = [[], [], [], []];
  function draw(a, b, type, ink) {
    const flat = (X[b] - X[a]) ** 2 + (Y[b] - Y[a]) ** 2;
    if (flat < 0.0005) return;
    const { colour, lines, level } = inks[ink],
      slope = Math.abs(Z[b] - Z[a]) / Math.sqrt(flat);
    sheets[level === 2 ? 3 : type - 1].push(
      X[a],
      Y[a],
      Z[a],
      X[b],
      Y[b],
      Z[b],
      halves[type - 1] * full * (level === 2 ? 1.25 : 1),
      Math.min(4, 1 + 0.6 * slope),
      ...mix(colour, lines[type - 1]),
      level === 2 ? 1 : 0,
    );
  }
  const bordered = sides(scene);
  if (style !== 2)
    for (const side of bordered) {
      const [a, b, n, m] = side;
      // The outline: a border, or the line between a face that is seen and one that turns away.
      const outline = m === undefined || side.length > 4 || facing[n] !== facing[m];
      if (outline) draw(a, b, 3, faceInk[n]);
    }
  edges.forEach(([a, b, type], n) => {
    if (type > 3 || (style === 1 && type === 1 && faces.length)) return;
    draw(a, b, type, edgeInk[n]);
  });
  const frame = {
    w,
    h,
    style,
    X,
    Y,
    Z,
    faces: style === 2 ? [] : faces,
    paint,
    ink: sheets.flat(),
    grid: [],
    depth: range + 2,
    place,
  };
  // What stands on the ground stands on a board with its grid, as the parts of a computer do.
  if (scene.floor !== false) floor(scene, frame, place, base, full);
  return frame;
}
function floor({ verts }, frame, place, base, full) {
  let x1 = Infinity,
    x2 = -Infinity,
    y1 = Infinity,
    y2 = -Infinity,
    low = Infinity;
  for (const [x, y, z] of verts) {
    x1 = Math.min(x1, x);
    x2 = Math.max(x2, x);
    y1 = Math.min(y1, y);
    y2 = Math.max(y2, y);
    low = Math.min(low, z);
  }
  const step = Math.max(x2 - x1, y2 - y1) / 9,
    cx = (x1 + x2) / 2,
    cy = (y1 + y2) / 2,
    n = Math.ceil((x2 - x1) / step / 2 + 0.8),
    m = Math.ceil((y2 - y1) / step / 2 + 0.8),
    colour = mix(base, 0.17);
  for (const [along, reach, across] of [
    [0, n, m],
    [1, m, n],
  ])
    for (let k = -reach; k <= reach; k++) {
      const ends = [-across, across].map(t =>
        place(along ? [cx + t * step, cy + k * step, low] : [cx + k * step, cy + t * step, low]),
      );
      const rim = Math.abs(k) === reach;
      frame.grid.push(...ends[0], ...ends[1], (rim ? 0.6 : 0.42) * full, 3, ...(rim ? mix(base, 0.32) : colour), 0);
    }
}

// Reference painter. It draws the pictures of the atlas and stands in where WebGL is missing.
export function paintSolid(frame) {
  const { w, h, X, Y, Z, paint } = frame,
    size = w * h,
    depth = new Float32Array(size),
    colour = new Float32Array(size * 3);
  for (let i = 0; i < colour.length; i++) colour[i] = pageTone[i % 3];
  function triangle(a, b, c, n) {
    const xa = X[a],
      ya = Y[a],
      u = X[b] - xa,
      v = Y[b] - ya,
      f = X[c] - xa,
      g = Y[c] - ya,
      det = u * g - f * v;
    if (!(Math.abs(det) >= 0.00001)) return;
    const x1 = Math.max(0, Math.ceil(Math.min(xa, X[b], X[c]))),
      x2 = Math.min(w - 1, Math.floor(Math.max(xa, X[b], X[c]))),
      y1 = Math.max(0, Math.ceil(Math.min(ya, Y[b], Y[c]))),
      y2 = Math.min(h - 1, Math.floor(Math.max(ya, Y[b], Y[c])));
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) {
        const m = x - xa,
          k = y - ya,
          p = (m * g - f * k) / det,
          q = (u * k - v * m) / det;
        if (p < -0.00001 || q < -0.00001 || p + q > 1.00001) continue;
        const z = Z[a] + (Z[b] - Z[a]) * p + (Z[c] - Z[a]) * q,
          i = y * w + x;
        if (z <= depth[i]) continue;
        depth[i] = z;
        colour[3 * i] = paint[3 * n];
        colour[3 * i + 1] = paint[3 * n + 1];
        colour[3 * i + 2] = paint[3 * n + 2];
      }
  }
  function lines(list, glow) {
    for (let r = 0; r < list.length; r += 12) {
      const [xa, ya, za, xb, yb, zb, half, bias, red, green, blue, shine] = list.slice(r, r + 12);
      if (glow && !shine) continue;
      const dx = xb - xa,
        dy = yb - ya,
        dz = zb - za,
        norm = dx * dx + dy * dy,
        reach = Math.ceil(half + 0.52),
        left = Math.max(0, Math.ceil(Math.min(xa, xb) - reach)),
        right = Math.min(w - 1, Math.floor(Math.max(xa, xb) + reach)),
        y1 = Math.max(0, Math.ceil(Math.min(ya, yb) - reach)),
        y2 = Math.min(h - 1, Math.floor(Math.max(ya, yb) + reach));
      // On each row only the points of the strip around the line are visited.
      const slope = dy ? dx / dy : 0,
        wide = dy ? ((half + 0.52) * Math.sqrt(norm)) / Math.abs(dy) : Infinity;
      for (let y = y1; y <= y2; y++) {
        const middle = xa + slope * (y - ya),
          x1 = Math.max(left, Math.ceil(middle - wide)),
          x2 = Math.min(right, Math.floor(middle + wide));
        for (let x = x1; x <= x2; x++) {
          const m = x - xa,
            k = y - ya,
            q = Math.max(0, Math.min(1, (dx * m + dy * k) / norm)),
            distance = Math.hypot(m - dx * q, k - dy * q);
          let cover = Math.min(1, half + 0.5 - distance, half * 2);
          if (cover <= 0) continue;
          const i = y * w + x;
          if (depth[i] > za + dz * q + bias) continue;
          if (glow) {
            glow[3 * i] = Math.max(glow[3 * i], cover * red);
            glow[3 * i + 1] = Math.max(glow[3 * i + 1], cover * green);
            glow[3 * i + 2] = Math.max(glow[3 * i + 2], cover * blue);
          } else {
            colour[3 * i] += (red - colour[3 * i]) * cover;
            colour[3 * i + 1] += (green - colour[3 * i + 1]) * cover;
            colour[3 * i + 2] += (blue - colour[3 * i + 2]) * cover;
          }
        }
      }
    }
  }
  frame.faces.forEach(([a, b, c, d], n) => {
    triangle(a, b, c, n);
    if (d !== undefined) triangle(a, c, d, n);
  });
  lines(frame.grid);
  lines(frame.ink);
  const shining = frame.ink.some((k, i) => i % 12 === 11 && k),
    glow = shining && new Float32Array(size * 3);
  if (glow) {
    lines(frame.ink, glow);
    blur(glow, w, h, Math.max(1, Math.round(w / 200)), frame.ink);
  }
  const pixels = new Uint8ClampedArray(4 * size);
  for (let i = 0; i < size; i++) {
    for (let c = 0; c < 3; c++) pixels[4 * i + c] = colour[3 * i + c] + (glow ? 0.75 * glow[3 * i + c] : 0);
    pixels[4 * i + 3] = 255;
  }
  return pixels;
}
// Three box filters on three channels, first along the rows, then along the columns, where the lit lines are.
function blur(buffer, w, h, radius, ink) {
  const n = 2 * radius + 1,
    copy = new Float32Array(buffer.length),
    margin = 3 * n;
  let [x1, x2, y1, y2] = [w, 0, h, 0];
  for (let r = 0; r < ink.length; r += 12)
    if (ink[r + 11])
      for (const k of [r, r + 3]) {
        x1 = Math.min(x1, ink[k] - margin);
        x2 = Math.max(x2, ink[k] + margin);
        y1 = Math.min(y1, ink[k + 1] - margin);
        y2 = Math.max(y2, ink[k + 1] + margin);
      }
  x1 = Math.max(0, Math.floor(x1));
  x2 = Math.min(w, Math.ceil(x2));
  y1 = Math.max(0, Math.floor(y1));
  y2 = Math.min(h, Math.ceil(y2));
  const sweep = (from, to, start, step, length) => {
    const last = start + (length - 1) * step,
      ahead = (radius + 1) * step,
      behind = radius * step;
    let sum = 0;
    for (let k = start - behind; k < start + ahead; k += step) sum += from[Math.min(last, Math.max(start, k))];
    for (let k = start; k <= last; k += step) {
      to[k] = sum / n;
      sum += from[k + ahead > last ? last : k + ahead] - from[k - behind < start ? start : k - behind];
    }
  };
  if (x1 >= x2 || y1 >= y2) return;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = y1; y < y2; y++) for (let c = 0; c < 3; c++) sweep(buffer, copy, 3 * (y * w + x1) + c, 3, x2 - x1);
    for (let x = x1; x < x2; x++) for (let c = 0; c < 3; c++) sweep(copy, buffer, 3 * (y1 * w + x) + c, 3 * w, y2 - y1);
  }
}
