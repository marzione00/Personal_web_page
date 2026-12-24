/** Orthographic teaching figures. Native selects choose precomputed states even with JavaScript disabled. */
const pi = Math.PI;
const tau = 2 * pi;
const number = n => Number(n.toFixed(1));
const point = p => p.map(number).join(',');
const line = points => 'M' + points.map(point).join('L');
const poly = points => '<path d="' + line(points) + 'Z"/>';
const label = (x, y, value, anchor = 'middle') =>
  '<text x="' + number(x) + '" y="' + number(y) + '" text-anchor="' + anchor + '">' + value + '</text>';

function arrow(a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  const ux = dx / length,
    uy = dy / length;
  const tip = [
    [b[0] - 6 * ux + 2.6 * uy, b[1] - 6 * uy - 2.6 * ux],
    b,
    [b[0] - 6 * ux - 2.6 * uy, b[1] - 6 * uy + 2.6 * ux],
  ];
  return '<path class="lab-vector" d="' + line([a, b]) + line(tip) + '"/>';
}

function instrument(theme, title, description, art, control, options, id = theme) {
  const choices = options.map(([key, name]) => '<option value="' + key + '">' + name + '</option>').join('');
  const notes = options
    .map(([key, , note]) => '<span class="lab-model-state state-' + key + '">' + note + '</span>')
    .join('');
  return (
    '<figure class="lab-model" data-lab-model="' +
    theme +
    '">' +
    '<svg viewBox="0 0 400 244" role="img" aria-labelledby="' +
    id +
    '-model-title ' +
    id +
    '-model-desc">' +
    '<title id="' +
    id +
    '-model-title">' +
    title +
    '</title><desc id="' +
    id +
    '-model-desc">' +
    description +
    '</desc>' +
    art +
    '</svg>' +
    '<figcaption><label for="' +
    id +
    '-model-choice">' +
    control +
    '</label><select id="' +
    id +
    '-model-choice" aria-describedby="' +
    id +
    '-model-note">' +
    choices +
    '</select>' +
    '<p id="' +
    id +
    '-model-note" class="lab-model-note" aria-live="polite">' +
    notes +
    '</p></figcaption></figure>'
  );
}

// Orthographic projection on an orthonormal image plane. The third component measures depth toward the eye.
const elevation = 0.22,
  azimuth = 0.62;
function blochPoint(theta, phi) {
  const x = Math.sin(theta) * Math.cos(phi),
    y = Math.sin(theta) * Math.sin(phi),
    z = Math.cos(theta);
  const horizontal = x * Math.cos(azimuth) + y * Math.sin(azimuth);
  return [
    200 + 93 * (x * Math.sin(azimuth) - y * Math.cos(azimuth)),
    121 + 93 * (horizontal * Math.sin(elevation) - z * Math.cos(elevation)),
    horizontal * Math.cos(elevation) + z * Math.sin(elevation),
  ];
}

function sphereMesh() {
  const front = [],
    rear = [];
  function curve(n, position) {
    let a = position(0),
      part = [a.slice(0, 2)],
      visible = a[2] >= 0;
    for (let i = 1; i <= n; i++) {
      const b = position(i / n),
        next = b[2] >= 0;
      if (next !== visible) {
        const t = a[2] / (a[2] - b[2]);
        const cross = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        part.push(cross);
        (visible ? front : rear).push(line(part));
        part = [cross];
        visible = next;
      }
      part.push(b.slice(0, 2));
      a = b;
    }
    (visible ? front : rear).push(line(part));
  }
  for (let i = 1; i < 10; i++) curve(44, t => blochPoint((pi * i) / 10, tau * t));
  for (let i = 0; i < 20; i++) curve(24, t => blochPoint(pi * t, (tau * i) / 20));
  return (
    '<path class="lab-mesh-rear" d="' +
    rear.join('') +
    '"/><path class="lab-mesh-line" d="' +
    front.join('') +
    '"/>' +
    '<circle class="lab-mesh-outline" cx="200" cy="121" r="93"/>'
  );
}

function quantumModel(en) {
  const states = [
    [
      'oblique',
      en ? 'Superposition' : 'Sovrapposizione',
      en
        ? 'The two possible measurement outcomes have different probabilities.'
        : 'I due possibili esiti della misura hanno probabilità diverse.',
      pi / 3,
      -0.35,
    ],
    [
      'zero',
      '|0⟩',
      en
        ? 'A measurement in the computational basis gives 0 with certainty.'
        : 'Una misura nella base computazionale dà 0 con certezza.',
      0,
      0,
    ],
    [
      'plus',
      '|+⟩',
      en
        ? 'The vector lies on the equator. Measuring in the computational basis gives 0 or 1 with equal probability.'
        : 'Il vettore giace sull’equatore. Nella base computazionale, 0 e 1 sono equiprobabili.',
      pi / 2,
      0,
    ],
    [
      'one',
      '|1⟩',
      en
        ? 'A measurement in the computational basis gives 1 with certainty.'
        : 'Una misura nella base computazionale dà 1 con certezza.',
      pi,
      0,
    ],
  ];
  const art =
    sphereMesh() +
    states
      .map(([key, , , theta, phi]) => {
        const end = blochPoint(theta, phi).slice(0, 2);
        return '<g class="lab-model-state state-' + key + '">' + arrow([200, 121], end) + '</g>';
      })
      .join('') +
    '<circle class="lab-sample" cx="200" cy="121" r="2"/>' +
    '<g class="lab-instrument-label">' +
    label(200, 21, '|0⟩') +
    label(200, 232, '|1⟩') +
    '</g>';
  return instrument(
    'quantum',
    en ? 'Bloch sphere' : 'Sfera di Bloch',
    en
      ? 'The arrow runs from the centre to a pure state on the sphere.'
      : 'La freccia congiunge il centro a uno stato puro sulla superficie della sfera.',
    art,
    en ? 'Qubit state' : 'Stato del qubit',
    states,
  );
}

// The synthetic observations lie on grid vertices; inverse-square-distance interpolation honours every sample exactly.
const measurements = [
  [-0.875, -0.5, 0.19],
  [-0.5, -0.875, 0.27],
  [0.25, -0.75, 0.41],
  [0.75, -0.375, 0.32],
  [-0.625, 0, 0.68],
  [-0.25, 0.25, 0.96],
  [0.125, -0.25, 0.74],
  [0.625, 0.125, 0.56],
  [-0.75, 0.625, 0.36],
  [0, 0.75, 0.48],
  [0.5, 0.75, 0.85],
  [0.875, 0.5, 0.61],
];
function estimate(x, y) {
  let total = 0,
    weights = 0;
  for (const [a, b, z] of measurements) {
    const square = (a - x) ** 2 + (b - y) ** 2;
    if (!square) return z;
    total += z / square;
    weights += 1 / square;
  }
  return total / weights;
}
const terrainPoint = (x, y, z) => [200 + 98 * x + 58 * y, 164 + 23 * x - 44 * y - 102 * z];
const sampleMarker = ([x, y, z]) => {
  const [a, b] = terrainPoint(x, y, z);
  return '<circle class="lab-sample" cx="' + number(a) + '" cy="' + number(b) + '" r="2.7"/>';
};
function terrainMesh() {
  const items = [];
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const x = -1 + i / 8,
        y = -1 + j / 8;
      const quad = [
        [x, y],
        [x + 1 / 8, y],
        [x + 1 / 8, y + 1 / 8],
        [x, y + 1 / 8],
      ];
      items.push({
        depth: 0.592 * (x + 1 / 16) - (y + 1 / 16),
        shape: poly(quad.map(([a, b]) => terrainPoint(a, b, estimate(a, b)))),
      });
    }
  // Draw each pin after the four adjacent quads. Nearer ridges can still hide a distant sample.
  for (const p of measurements) items.push({ depth: 0.592 * p[0] - p[1] + 0.101, shape: sampleMarker(p) });
  return items
    .sort((a, b) => a.depth - b.depth)
    .map(item => item.shape)
    .join('');
}
function geostatModel(en, id) {
  const grid = [];
  for (let i = 0; i <= 8; i++) {
    const v = -1 + i / 4;
    grid.push(
      line([terrainPoint(-1, v, 0), terrainPoint(1, v, 0)]),
      line([terrainPoint(v, -1, 0), terrainPoint(v, 1, 0)]),
    );
  }
  const stems = measurements.map(([x, y, z]) => line([terrainPoint(x, y, 0), terrainPoint(x, y, z)])).join('');
  const art =
    '<path class="lab-mesh-rear" d="' +
    grid.join('') +
    '"/><g class="lab-model-state state-samples"><path class="lab-mesh-line" d="' +
    stems +
    '"/>' +
    measurements.map(sampleMarker).join('') +
    '</g><g class="lab-model-state state-surface lab-faces">' +
    terrainMesh() +
    '</g>';
  return instrument(
    'geostat',
    en ? 'From samples to a surface' : 'Dai campioni alla superficie',
    en
      ? 'Twelve simulated elevations are the inputs to a surface estimated by inverse distance weighting.'
      : 'Dodici quote simulate sono i dati da cui si stima la superficie con una ponderazione inversa della distanza.',
    art,
    en ? 'Terrain view' : 'Vista del terreno',
    [
      [
        'samples',
        en ? 'Sample elevations' : 'Quote dei campioni',
        en
          ? 'Each dot marks a simulated elevation at a known location.'
          : 'Ogni punto indica una quota simulata in una posizione nota.',
      ],
      [
        'surface',
        en ? 'Interpolated surface' : 'Superficie interpolata',
        en
          ? 'The mesh passes through the same twelve points. Nearby samples have more weight in the estimate.'
          : 'La maglia passa per gli stessi dodici punti. I campioni vicini pesano di più nella stima.',
      ],
    ],
    id,
  );
}

const boardPoint = (x, y, z) => [43 + x * 35 + y * 12, 151 + x * 3.1 - y * 12 - z * 24];
function chip(x, y, w, d, h, grid) {
  const p = (a, b, c) => boardPoint(x + a, y + b, c);
  let art =
    poly([p(0, 0, 0), p(w, 0, 0), p(w, 0, h), p(0, 0, h)]) +
    poly([p(w, 0, 0), p(w, d, 0), p(w, d, h), p(w, 0, h)]) +
    poly([p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h)]);
  let trace = '';
  for (let i = 1; i < grid; i++) trace += line([p((w * i) / grid, 0, h), p((w * i) / grid, d, h)]);
  for (let j = 1; j < grid; j++) trace += line([p(0, (d * j) / grid, h), p(w, (d * j) / grid, h)]);
  return art + '<path class="lab-mesh-line" d="' + trace + '"/>';
}

function systemsModel(en) {
  // A package and its pins, a bank of cache cells and a memory board, in the same parallel projection.
  let parts = chip(0, 0, 1.8, 1.9, 0.54, 3) + chip(0.28, 0.2, 1.2, 1.4, 0.7, 4);
  for (let j = 0; j < 7; j++) {
    const x = 0.14 + j * 0.24;
    parts += '<path class="lab-mesh-line" d="' + line([boardPoint(x, -0.25, 0), boardPoint(x, 0, 0)]) + '"/>';
  }
  parts += chip(3, 0, 1.43, 1.6, 0.38, 4) + chip(3.13, 0.14, 1.16, 1.34, 0.57, 4);
  parts += chip(5.8, 0, 2.1, 1.9, 0.2, 1);
  for (const y of [0.98, 0.19]) for (const x of [5.98, 6.52, 7.06]) parts += chip(x, y, 0.41, 0.62, 0.4, 2);
  const cpu = boardPoint(0.88, -0.75, 0),
    cache = boardPoint(3.7, -0.75, 0),
    ram = boardPoint(6.88, -0.75, 0);
  const response = p => [p[0], p[1] + 12];
  const art =
    '<g class="lab-faces">' +
    parts +
    '</g><g class="lab-instrument-label">' +
    label(cpu[0] + 16, 77, 'CPU') +
    label(cache[0] + 16, 87, 'Cache') +
    label(ram[0] + 16, 99, 'RAM') +
    '</g>' +
    '<g class="lab-mesh-rear"><path d="' +
    line([cpu, ram]) +
    line([response(cpu), response(ram)]) +
    '"/></g>' +
    '<g class="lab-bus">' +
    arrow(cpu, cache) +
    arrow(response(cache), response(cpu)) +
    '</g>' +
    '<g class="lab-model-state state-miss lab-bus">' +
    arrow(cache, ram) +
    arrow(response(ram), response(cache)) +
    '</g>';
  return instrument(
    'systems',
    en ? 'Where a memory read goes' : 'Il percorso di una lettura',
    en
      ? 'The upper arrows show the read request and the lower arrows show the returning data.'
      : 'Le frecce superiori indicano la richiesta di lettura, quelle inferiori il ritorno dei dati.',
    art,
    en ? 'Where are the data?' : 'Dove si trova il dato?',
    [
      [
        'hit',
        en ? 'In the cache' : 'Nella cache',
        en
          ? 'The CPU requests a value. The cache finds it and returns it to the processor.'
          : 'La CPU richiede un valore. La cache lo trova e lo restituisce al processore.',
      ],
      [
        'miss',
        en ? 'Only in RAM' : 'Solo nella RAM',
        en
          ? 'On a cache miss the request reaches RAM. The block fills the cache and the requested value reaches the CPU.'
          : 'Se il dato manca nella cache, la richiesta raggiunge la RAM. Il blocco riempie la cache e la CPU riceve il valore richiesto.',
      ],
    ],
  );
}
export function laboratoryModel(theme, en, instanceId) {
  return { quantum: quantumModel, geostat: geostatModel, systems: systemsModel }[theme](en, instanceId);
}
