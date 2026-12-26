// Small construction kit for new line models, in the scene format of the site:
// {verts:[[x,y,z]], faces:[[a,b,c(,d)]], edges:[[a,b,type]], yaw, pitch}. Edge types: 1 fine, 2 medium, 3 contour.
export const tau = 2 * Math.PI;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const rotate = (v, axis, angle) => {
  const k = unit(axis),
    c = Math.cos(angle),
    s = Math.sin(angle);
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
};
export function random(seed) {
  let state = seed >>> 0;
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
}

// The view of the drawings of Ars Programmandi: x comes down to the left, y down to the right, z goes up.
export const isometric = [0.75 * Math.PI, Math.atan(Math.SQRT1_2)];

export class Mesh {
  constructor() {
    this.verts = [];
    this.faces = [];
    this.edges = [];
    this.inks = [];
    this.names = [];
    this.marks = [];
    this.ink();
  }
  // What is added from here on is white, at one of the levels of src/drawing/solid.mjs.
  ink(level = 0, tinted = false) {
    let index = this.inks.findIndex(([t, l]) => t === tinted && l === level);
    if (index < 0) index = this.inks.push([tinted, level]) - 1;
    this.marks.push([index, this.faces.length, this.edges.length]);
    return this;
  }
  // The same in the colour of the theme: the part to look at.
  tint(level = 2) {
    return this.ink(level, true);
  }
  // The name of a part, in both languages, in the colour of the part.
  name(at, it, en = it) {
    this.names.push({ at, it, en, ink: this.marks.at(-1)[0] });
    return this;
  }
  v(p) {
    return this.verts.push(p) - 1;
  }
  // Regular grid: n by m cells, optional wrap; `type(i, j, direction)` gives the edge type or 0 for no line.
  patch(n, m, fn, { loopX = false, loopY = false, type = () => 1, flip = false } = {}) {
    const w = loopX ? n : n + 1,
      h = loopY ? m : m + 1,
      base = this.verts.length,
      id = (i, j) => base + (j % h) * w + (i % w);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.verts.push(fn(i / n, j / m, i, j));
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        if (i < n && j < m)
          this.faces.push(
            flip
              ? [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]
              : [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)],
          );
        if (i < n) {
          const t = type(i, j, 0);
          if (t) this.edges.push([id(i, j), id(i + 1, j), t]);
        }
        if (j < m) {
          const t = type(i, j, 1);
          if (t) this.edges.push([id(i, j), id(i, j + 1), t]);
        }
      }
    return id;
  }
  // Tube along a polyline, with parallel-transported frames. `radius` may be a function of the index.
  tube(points, radius, sides = 6, { closed = false, long = 1, ring = 0, every = 1, cap = true } = {}) {
    const count = points.length,
      r = typeof radius === 'function' ? radius : () => radius;
    let normal = null;
    const rings = [];
    for (let i = 0; i < count; i++) {
      const before = points[closed ? (i - 1 + count) % count : Math.max(0, i - 1)],
        after = points[closed ? (i + 1) % count : Math.min(count - 1, i + 1)];
      const tangent = unit(sub(after, before));
      if (!normal) normal = unit(cross(tangent, Math.abs(tangent[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      normal = unit(sub(normal, mul(tangent, dot(normal, tangent))));
      const binormal = cross(tangent, normal),
        ids = [];
      for (let k = 0; k < sides; k++) {
        const a = (tau * k) / sides;
        ids.push(this.v(add(points[i], add(mul(normal, r(i) * Math.cos(a)), mul(binormal, r(i) * Math.sin(a))))));
      }
      rings.push(ids);
    }
    const last = closed ? count : count - 1;
    for (let i = 0; i < last; i++) {
      const a = rings[i],
        b = rings[(i + 1) % count];
      for (let k = 0; k < sides; k++) {
        const l = (k + 1) % sides;
        this.faces.push([a[k], a[l], b[l], b[k]]);
        if (long && k % every === 0) this.edges.push([a[k], b[k], long]);
      }
    }
    if (ring)
      for (let i = 0; i < count; i++)
        if (i % ring === 0 || i === count - 1)
          for (let k = 0; k < sides; k++)
            this.edges.push([rings[i][k], rings[i][(k + 1) % sides], typeof ring === 'number' ? 1 : 1]);
    if (cap && !closed)
      for (const [ids, at] of [
        [rings[0], points[0]],
        [rings[count - 1], points[count - 1]],
      ]) {
        const c = this.v(at);
        for (let k = 0; k < sides; k++) this.faces.push([c, ids[k], ids[(k + 1) % sides]]);
      }
    return rings;
  }
  sphere(centre, radius, n = 10, m = 6, type = 1) {
    return this.patch(
      n,
      m,
      (u, v) => {
        const a = tau * u,
          b = Math.PI * (v - 0.5) * 0.999;
        return add(centre, [
          radius * Math.cos(b) * Math.cos(a),
          radius * Math.cos(b) * Math.sin(a),
          radius * Math.sin(b),
        ]);
      },
      { loopX: true, type: () => type },
    );
  }
  // Box from eight corners given as a function of (±1, ±1, ±1).
  box(corner, types = [2, 2, 2]) {
    const ids = [];
    for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) ids.push(this.v(corner(x, y, z)));
    for (const f of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
      [0, 4, 6, 2],
      [1, 3, 7, 5],
    ])
      this.faces.push(f.map(k => ids[k]));
    for (const [a, b, axis] of [
      [0, 1, 0],
      [2, 3, 0],
      [4, 5, 0],
      [6, 7, 0],
      [0, 2, 1],
      [1, 3, 1],
      [4, 6, 1],
      [5, 7, 1],
      [0, 4, 2],
      [1, 5, 2],
      [2, 6, 2],
      [3, 7, 2],
    ])
      if (types[axis]) this.edges.push([ids[a], ids[b], types[axis]]);
    return ids;
  }
  line(points, type = 3) {
    const ids = points.map(p => this.v(p));
    for (let i = 1; i < ids.length; i++) this.edges.push([ids[i - 1], ids[i], type]);
    return ids;
  }
  scene(yaw, pitch, extra = {}) {
    return {
      verts: this.verts,
      faces: this.faces,
      edges: this.edges,
      inks: this.inks,
      marks: this.marks,
      names: this.names,
      yaw,
      pitch,
      ...extra,
    };
  }
}
