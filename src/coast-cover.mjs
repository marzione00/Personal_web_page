import { escapeHtml } from './safety.mjs';

// A square grid mapped to a disk keeps the mesh open along the shoreline.
// Its edge is the same parametric curve sampled by both measuring lines.
function shoreRadius(t) {
  return (
    1 +
    0.115 * Math.cos(3 * t - 0.2) +
    0.095 * Math.sin(4 * t + 0.25) +
    0.078 * Math.cos(7 * t + 1.05) +
    0.044 * Math.sin(11 * t + 0.4) +
    0.034 * Math.cos(17 * t + 1) +
    0.019 * Math.sin(31 * t - 0.9) +
    0.012 * Math.cos(43 * t + 0.8)
  );
}

const peaks = [
  [-0.45, 0.14, 0.53, 0.26, 0.38],
  [-0.17, 0.23, 1.08, 0.28, 0.24],
  [0.08, 0.14, 0.77, 0.24, 0.25],
  [0.25, 0.42, 0.74, 0.19, 0.21],
  [0.49, 0.12, 0.43, 0.2, 0.27],
  [-0.43, -0.23, 0.32, 0.21, 0.23],
  [0.25, -0.36, 0.3, 0.2, 0.17],
];

function terrainPoint(x, y) {
  const u = x * Math.sqrt(1 - (y * y) / 2),
    v = y * Math.sqrt(1 - (x * x) / 2);
  const radius = Math.min(1, Math.hypot(u, v));
  const warp = 1 + (shoreRadius(Math.atan2(v, u)) - 1) * radius ** 2.5;
  const a = u * warp,
    b = v * warp;
  let height = 0.1;
  for (const [cx, cy, h, sx, sy] of peaks) {
    const dx = a - cx,
      dy = b - cy;
    height += h * Math.exp(-(((dx - 0.27 * dy) / sx) ** 2 + ((dy + 0.08 * dx) / sy) ** 2));
  }
  const strata =
    0.9 +
    0.091 * Math.cos(14 * a + 9 * b + 0.5 * Math.sin(7 * b)) +
    0.057 * Math.sin(17 * b - 6 * a) +
    0.037 * Math.sin(32 * b + 9 * a);
  return [1.37 * a, b + 0.1 * a, 0.8 * height * strata * (1 - Math.exp(-9.5 * (1 - radius)))];
}

function shorePoint(t) {
  const r = shoreRadius(t),
    a = Math.cos(t) * r;
  return [1.37 * a, Math.sin(t) * r + 0.1 * a, 0];
}

// Orthographic view from offshore. Depth orders the faces from back to front.
function project([x, y, z]) {
  const right = 0.9978 * x + 0.0664 * y;
  const up = -0.0511 * x + 0.769 * y + 0.637 * z;
  const depth = 0.0424 * x - 0.6367 * y + 0.77 * z;
  return [308 + 188 * right, 199 - 188 * up, depth];
}

const fmt = n => String(Math.round(n * 10) / 10);
const xy = p => fmt(p[0]) + ',' + fmt(p[1]);

function drawCoast() {
  const divisions = 38;
  const grid = Array.from({ length: divisions + 1 }, (_, j) =>
    Array.from({ length: divisions + 1 }, (_, i) =>
      project(terrainPoint((2 * i) / divisions - 1, (2 * j) / divisions - 1)),
    ),
  );
  const faces = [];
  for (let j = 0; j < divisions; j++)
    for (let i = 0; i < divisions; i++) {
      const a = grid[j][i],
        b = grid[j][i + 1],
        c = grid[j + 1][i + 1],
        d = grid[j + 1][i];
      const signedArea = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (signedArea >= 0) continue;
      const depth = (a[2] + b[2] + c[2] + d[2]) / 4;
      const band = Math.max(0, Math.min(3, Math.floor(1.45 + depth + Math.max(0, a[1] - d[1]) * 0.055)));
      faces.push({ depth, band, points: [a, b, c, d].map(xy).join(' ') });
    }
  faces.sort((a, b) => a.depth - b.depth);
  const mesh = faces.map(f => '<polygon class="coast-tone-' + f.band + '" points="' + f.points + '"/>').join('');
  const fine = Array.from({ length: 33 }, (_, i) => project(shorePoint(-2.87 + (2.63 * i) / 32)));
  const coarse = fine.filter((_, i) => i % 8 === 0);
  const endpoints = [fine[0], fine[32]].map(([x, y], i) => {
    const labelX = x + (i ? 10 : -10);
    return (
      '<circle class="coast-end" cx="' +
      fmt(x) +
      '" cy="' +
      fmt(y) +
      '" r="3.6"/>' +
      '<text x="' +
      fmt(labelX) +
      '" y="' +
      fmt(y + 5) +
      '" text-anchor="' +
      (i ? 'start' : 'end') +
      '">' +
      (i ? 'B' : 'A') +
      '</text>'
    );
  });
  return (
    '<g class="coast-mesh">' +
    mesh +
    '</g>' +
    '<polyline class="coast-fine" points="' +
    fine.map(xy).join(' ') +
    '"/>' +
    '<polyline class="coast-coarse" points="' +
    coarse.map(xy).join(' ') +
    '"/>' +
    endpoints.join('')
  );
}

const drawing = drawCoast();

export function coastHeading(post, language) {
  const en = language === 'en',
    segments = en ? 'segments' : 'segmenti';
  const label = en ? 'Schematic coastline from A to B' : 'Costa schematica da A a B';
  const desc = en
    ? 'The dashed line joins five points. The solid line uses those same points and twenty-eight more to follow the inlets between them.'
    : 'La linea tratteggiata unisce cinque punti. La linea continua passa per gli stessi punti e per altri ventotto, seguendo le insenature intermedie.';
  return (
    '<div class="page-head"><div class="shell coast-heading"><div>' +
    '<div class="breadcrumb"><a href="blog.html">Blog</a><span aria-hidden="true">/</span>' +
    escapeHtml(post.category) +
    '</div>' +
    '<h1>' +
    escapeHtml(post.title) +
    '<span class="dot">.</span></h1><p class="lead">' +
    escapeHtml(post.subtitle || post.excerpt || '') +
    '</p></div>' +
    '<figure class="coast-figure"><svg viewBox="0 0 640 370" role="img" aria-labelledby="coast-title coast-desc">' +
    '<title id="coast-title">' +
    label +
    '</title><desc id="coast-desc">' +
    desc +
    '</desc>' +
    drawing +
    '</svg>' +
    '<figcaption><span>' +
    label +
    '</span><span class="coast-key"><i class="coast-dash" aria-hidden="true"></i>4 ' +
    segments +
    '</span><span class="coast-key"><i class="coast-solid" aria-hidden="true"></i>32 ' +
    segments +
    '</span></figcaption></figure></div></div>'
  );
}
