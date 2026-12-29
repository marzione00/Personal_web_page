// Computer systems: processor, memory, address translation, networks.
import { Mesh, tau, add, sub, mul, unit, random, isometric } from './kit.mjs';

const stages = ['Fetch', 'Decode', 'Execute', 'Memory', 'Write back'];
// The five-stage pipeline: a row for each instruction, a column for each clock cycle. Every instruction advances
// one stage per cycle; the raised blocks are those of the fifth cycle, when five instructions are at work at once.
export function pipeline() {
  const mesh = new Mesh(),
    rows = 7,
    cycles = rows + stages.length - 1,
    now = 4;
  const block = (x, y, w, d, low, high) =>
    mesh.box((a, b, c) => [a < 0 ? x : x + w, b < 0 ? y : y + d, c < 0 ? low : high]);
  block(-0.25, -0.25, rows + 0.5, cycles + 0.5, -0.16, 0);
  for (let i = 0; i <= rows; i++)
    mesh.line(
      [
        [i, 0, 0.003],
        [i, cycles, 0.003],
      ],
      1,
    );
  for (let c = 0; c <= cycles; c++)
    mesh.line(
      [
        [0, c, 0.003],
        [rows, c, 0.003],
      ],
      1,
    );
  mesh.ink(1).line(
    [
      [0, now, 0.01],
      [rows, now, 0.01],
      [rows, now + 1, 0.01],
      [0, now + 1, 0.01],
      [0, now, 0.01],
    ],
    3,
  );
  mesh.name([0.5, now + 0.5, 0.01], 'Ciclo 5 di 11', 'Cycle 5 of 11');
  for (let i = 0; i < rows; i++)
    stages.forEach((name, k) => {
      const lit = i + k === now,
        x = rows - 1 - i;
      mesh.ink(lit ? 2 : 1, lit);
      block(x + 0.12, i + k + 0.1, 0.76, 0.8, 0.005, lit ? 0.66 : 0.24);
      if (lit)
        mesh.name([x + 0.5, i + k + 0.5, 0.66], `${name} · istruzione ${i + 1}`, `${name} · instruction ${i + 1}`);
    });
  return mesh.scene(...isometric);
}

// The memory hierarchy: from the registers at the top to the disk at the base, every level is larger and slower.
// The lit line is a value that no cache holds: it comes up from the main memory to the registers.
export function gerarchiaDiMemoria() {
  const mesh = new Mesh(),
    cell = 0.57,
    lane = cell / 2,
    levels = [
      ['Disco', 'Disk', 3.55, 12, 0],
      ['RAM', 'RAM', 2.85, 10, 1],
      ['Cache L3', 'L3 cache', 2.15, 7, 1],
      ['Cache L2', 'L2 cache', 1.55, 5, 1],
      ['Cache L1', 'L1 cache', 1.05, 3, 1],
      ['Registri', 'Registers', 0.6, 2, 2],
    ],
    way = [];
  let z = 0;
  levels.forEach(([it, en, half, cells, level], n) => {
    const top = z + 0.36;
    mesh.ink(level, level === 2).box((a, b, c) => [a * half, b * half, c < 0 ? z : top]);
    for (let i = 1; i < cells; i++) {
      const p = -half + (2 * half * i) / cells;
      mesh.line(
        [
          [p, -half, top + 0.004],
          [p, half, top + 0.004],
        ],
        1,
      );
      mesh.line(
        [
          [-half, p, top + 0.004],
          [half, p, top + 0.004],
        ],
        1,
      );
    }
    mesh.name(n % 2 ? [-half * 0.55, half, z + 0.18] : [half, -half * 0.55, z + 0.18], it, en);
    if (n === 1) way.push([lane, half - cell / 2, top + 0.2]);
    if (n > 1) way.push([lane, half + 0.05, way.at(-1)[2]], [lane, half + 0.05, top + 0.05]);
    z = top + 0.12;
  });
  way.push([lane, 0.2, way.at(-1)[2]]);
  const [x, y, up] = way[0];
  mesh.tint().box((a, b, c) => [x + (a * cell) / 2, y + (b * cell) / 2, up - 0.1 + c * 0.09]);
  mesh.tint().tube(way, 0.045, 6, { long: 0 });
  mesh.box((a, b, c) => [lane + a * 0.13, 0.2 + b * 0.13, way.at(-1)[2] + 0.13 + c * 0.13]);
  return mesh.scene(...isometric);
}

// The walk through the page tables: four tables, each chosen by a slice of the virtual
// address, lead to one frame of physical memory.
export function camminoNellePagine() {
  const mesh = new Mesh(),
    entries = 8,
    chosen = [5, 2, 6, 3],
    points = [];
  for (let level = 0; level < 4; level++)
    for (let table = 0; table < (level === 0 ? 1 : 3); table++) {
      const x = level * 2.5 - 4.6,
        y = level === 0 ? -1.55 : (table - 1) * 1.55,
        active = level === 0 || table === 0;
      for (let e = 0; e < entries; e++) {
        const z = e * 0.36,
          hit = active && e === chosen[level];
        mesh.ink(hit ? 2 : +active, hit);
        mesh.box((a, b, c) => [x + a * 0.62, y + b * 0.34, z + (c < 0 ? 0.02 : 0.3)]);
        if (hit) mesh.name([x, y, z + 0.3], `Tabella ${level + 1} · 9 bit`, `Table ${level + 1} · 9 bits`);
        if (hit) points.push([x + 0.62, y, z + 0.16], [x + 1.5, y, z + 0.16]);
      }
    }
  // Physical memory: a wall of frames, one of them reached.
  const fx = 5.6;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 8; j++) {
      const hit = i === 2 && j === 4;
      mesh.ink(hit ? 2 : 0, hit);
      mesh.box((a, b, c) => [
        fx + a * (hit ? 0.34 : 0.16),
        (i - 2.5) * 0.62 + b * 0.27,
        j * 0.36 + (c < 0 ? 0.02 : 0.3),
      ]);
      if (hit) mesh.name([fx, (i - 2.5) * 0.62, j * 0.36 + 0.3], 'Pagina fisica · 4 KiB', 'Physical page · 4 KiB');
    }
  points.push([fx - 0.34, -0.31, 4 * 0.36 + 0.16]);
  const path = [];
  points.forEach((p, k) => {
    if (k && Math.abs(p[1] - points[k - 1][1]) + Math.abs(p[2] - points[k - 1][2]) > 0.01)
      path.push([points[k - 1][0], p[1], p[2]]);
    path.push(p);
  });
  mesh.tint().tube(path, 0.045, 6, { long: 0 });
  return mesh.scene(0.5, 0.42);
}

// A network on three layers: devices, services and data.
// One path, heavier, climbs from an exposed device to the data it reaches.
export function reteMultistrato() {
  const mesh = new Mesh(),
    next = random(5),
    layers = [0, 1.9, 3.8],
    size = 2.5,
    kinds = [
      ['Dispositivi', 'Devices'],
      ['Servizi', 'Services'],
      ['Dati', 'Data'],
    ],
    nodes = [];
  for (const [l, z] of layers.entries()) {
    mesh.ink(1).name([size, size, z], ...kinds[l]);
    mesh.line(
      [
        [-size, -size, z],
        [size, -size, z],
        [size, size, z],
        [-size, size, z],
        [-size, -size, z],
      ],
      3,
    );
    for (let k = 0; k < 13; k++)
      nodes.push({ l, p: [(next() * 2 - 1) * size * 0.86, (next() * 2 - 1) * size * 0.86, z] });
  }
  const path = [2, 7, 13 + 4, 13 + 9, 26 + 3, 26 + 11],
    onPath = new Set(path);
  const link = (a, b, heavy) =>
    heavy
      ? mesh.tube([nodes[a].p, nodes[b].p], 0.05, 6, { long: 0, cap: false })
      : mesh.line([nodes[a].p, nodes[b].p], 1);
  mesh.ink(1);
  for (let a = 0; a < nodes.length; a++)
    for (let b = a + 1; b < nodes.length; b++) {
      const d = Math.hypot(...sub(nodes[a].p, nodes[b].p));
      if (nodes[a].l === nodes[b].l && d < 1.9 && next() < 0.6) link(a, b, false);
      if (
        nodes[b].l === nodes[a].l + 1 &&
        Math.hypot(nodes[a].p[0] - nodes[b].p[0], nodes[a].p[1] - nodes[b].p[1]) < 0.95
      )
        link(a, b, false);
    }
  mesh.tint().name(nodes[path[2]].p, 'Percorso dell’attacco', 'Path of the attack');
  for (let k = 1; k < path.length; k++) link(path[k - 1], path[k], true);
  nodes.forEach((node, k) => {
    mesh.ink(onPath.has(k) ? 2 : 1, onPath.has(k));
    const half = onPath.has(k) ? 0.17 : 0.11;
    mesh.box((a, b, c) => add(node.p, [a * half, b * half, c * half]));
  });
  return mesh.scene(0.5, 0.42);
}

// What lies under a program: six levels, from the text to the machine. The heavy line is one
// instruction, which is written on the first level and crosses all the others.
export function seiLivelli() {
  const mesh = new Mesh(),
    W = 3.3,
    D = 1.9,
    gap = 1.06,
    top = 5 * gap;
  // The levels step sideways, so that each one shows what stands on it.
  const aside = k => (k - 2.5) * 1.15;
  let shift = 0;
  const block = (z, x, y, w, d, h) =>
    mesh.box((a, b, c) => [shift + x + (a * w) / 2, y + (b * d) / 2, z + (c < 0 ? 0 : h)]);
  const trace = (z, points, type = 1) =>
    mesh.line(
      points.map(([x, y]) => [shift + x, y, z + 0.006]),
      type,
    );
  // Lays the plate of a level and returns the height on which its parts stand.
  const parts = [
    ['Programma', 'Program'],
    ['Processore', 'Processor'],
    ['Memoria', 'Memory'],
    ['Sistema operativo', 'Operating system'],
    ['Dispositivi', 'Devices'],
    ['Scheda madre', 'Motherboard'],
  ];
  const level = k => {
    shift = aside(k);
    mesh.ink();
    block(top - k * gap - 0.12, 0, 0, 2 * W, 2 * D, 0.12);
    mesh.ink(1).name([shift + W, D, top - k * gap], ...parts[k]);
    return top - k * gap;
  };

  // 1. The program: indented lines of text; the one that runs stands out.
  const program = level(0);
  [
    [0, 3.4],
    [0.5, 4.2],
    [1, 2.6],
    [1, 3.6],
    [0.5, 2.2],
    [0, 1.6],
  ].forEach(([indent, width], i) => {
    const y = 1.4 - i * 0.56,
      hit = i === 2;
    mesh.ink(hit ? 2 : 1, hit);
    block(program, -2.75 + indent + width / 2, y, width, 0.24, hit ? 0.2 : 0.07);
  });

  // 2. The processor: a package with its pins, the units inside it and the registers.
  const cpu = level(1);
  block(cpu, 0, 0, 3.6, 2.7, 0.14);
  for (let i = 0; i < 9; i++) for (const y of [-1.56, 1.56]) block(cpu, -1.6 + i * 0.4, y, 0.14, 0.36, 0.05);
  block(cpu + 0.14, -0.95, 0.55, 1.3, 1.2, 0.2);
  block(cpu + 0.14, -0.95, -0.75, 1.3, 0.8, 0.2);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++) block(cpu + 0.14, 0.2 + i * 0.42, -1.05 + j * 0.42, 0.34, 0.34, 0.12);

  // 3. The memory: a wall of cells, with the row and the column that select one of them.
  const memory = level(2);
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 7; j++) {
      const hit = i === 4 && j === 3,
        line = i === 4 || j === 3;
      mesh.ink(hit ? 2 : +line, hit);
      block(memory, -2.88 + i * 0.48, -1.47 + j * 0.49, 0.38, 0.38, hit ? 0.34 : line ? 0.14 : 0.06);
    }

  // 4. The operating system: the kernel in the middle, the processes around it.
  const system = level(3);
  [
    [2.6, 1.7, 0.1],
    [1.9, 1.2, 0.1],
    [1.2, 0.7, 0.14],
  ].forEach(([w, d, h], i) => block(system + 0.1 * i, 0, 0, w, d, h));
  for (const x of [-2.75, -1.95, 1.95, 2.75])
    for (const y of [-1.2, 0, 1.2]) {
      block(system, x, y, 0.6, 0.7, 0.16);
      const inner = Math.abs(x) < 2.5;
      if (inner && y === 0)
        trace(system, [
          [x - Math.sign(x) * 0.3, 0],
          [Math.sign(x) * 1.3, 0],
        ]);
    }

  // 5. The devices: a disk, a screen, a keyboard.
  const devices = level(4),
    disc = [-2.15, 0];
  mesh.patch(
    40,
    1,
    (u, v) => [shift + disc[0] + 0.95 * Math.cos(tau * u), disc[1] + 0.95 * Math.sin(tau * u), devices + 0.16 * v],
    { loopX: true, type: (i, j, d) => (d === 0 ? 2 : 0) },
  );
  mesh.patch(
    40,
    4,
    (u, v) => {
      const r = 0.95 - 0.75 * v;
      return [shift + disc[0] + r * Math.cos(tau * u), disc[1] + r * Math.sin(tau * u), devices + 0.16];
    },
    { loopX: true, type: (i, j, d) => (d === 0 ? (j === 4 ? 2 : 1) : 0) },
  );
  mesh.box((a, b, c) => [
    shift + 0.55 + a * 1.05,
    0.95 + b * 0.05 + (c > 0 ? 0.16 : 0),
    devices + (c < 0 ? 0.04 : 0.92),
  ]);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) block(devices, -0.42 + i * 0.29, -1.35 + j * 0.31, 0.23, 0.24, 0.09);
  block(devices, 2.6, 0, 0.8, 2.6, 0.2);
  for (let j = 0; j < 5; j++) block(devices + 0.2, 2.6, -1 + j * 0.5, 0.5, 0.26, 0.08);

  // 6. The computer: processor, memory modules, slots and the tracks of the board.
  const board = level(5);
  block(board, -1.5, 0.45, 1.5, 1.5, 0.12);
  block(board + 0.12, -1.5, 0.45, 1, 1, 0.12);
  for (let i = 0; i < 4; i++) block(board, 0.15 + i * 0.32, 0.45, 0.14, 2.2, 0.42);
  for (let i = 0; i < 3; i++) block(board, -1.35, -0.85 - i * 0.36, 2.9, 0.16, 0.14);
  block(board, 2.35, 0.95, 1, 0.8, 0.2);
  block(board, 2.35, -0.95, 1.2, 1.1, 0.3);
  for (let i = 0; i < 5; i++)
    trace(board, [
      [-0.75, 0.05 + i * 0.2],
      [0.08, 0.05 + i * 0.2],
    ]);
  for (let i = 0; i < 4; i++)
    trace(board, [
      [1.2, 0.75 + i * 0.14],
      [1.85, 0.75 + i * 0.14],
    ]);
  for (let i = 0; i < 4; i++)
    trace(board, [
      [2.1 + i * 0.16, -0.4],
      [2.1 + i * 0.16, 0.55],
    ]);

  // The instruction: from its line of text down to the board.
  const stops = [
    [0.3, 0.28, program + 0.2],
    [-0.95, 0.55, cpu + 0.34],
    [-0.96, 0, memory + 0.34],
    [0, 0, system + 0.34],
    [disc[0] + 0.55, 0.3, devices + 0.16],
    [-1.5, 0.45, board + 0.24],
  ].map(([x, y, z], k) => [x + aside(k), y, z]);
  // It leaves each level from the edge nearest to the viewer.
  const route = [];
  stops.forEach((p, k) => {
    const next = stops[k + 1];
    route.push(p);
    if (!next) return;
    const y = -D - 0.16,
      z = p[2] + 0.1;
    route.push([p[0], p[1], z], [p[0], y, z], [next[0], y, next[2] + 0.1 + 0.02], [next[0], next[1], next[2] + 0.12]);
  });
  mesh.tint().name(stops[0], 'Una istruzione', 'One instruction');
  mesh.tube(route, 0.05, 6, { long: 0 });
  return mesh.scene(0.42, 0.5);
}

// How far an infection goes before it is found out: rate of transmission over rate of discovery.
export const transmissionRatio = 0.75;

// An infection on a network of machines, below the threshold. A machine stands as many steps above the floor as the
// generations that follow it, so the infection comes down from the first machine and stops by itself.
export function contagioInRete() {
  const mesh = new Mesh(),
    rnd = random(199),
    across = 8,
    deep = 6,
    gap = 1.02,
    chance = transmissionRatio / (1 + transmissionRatio);
  const id = (i, j) => j * across + i,
    machines = Array.from({ length: across * deep }, (_, k) => {
      const i = k % across,
        j = Math.floor(k / across);
      return { x: (i - (across - 1) / 2) * gap, y: (j - (deep - 1) / 2) * gap, near: [], generation: -1, from: -1 };
    }),
    links = [];
  const join = (a, b) => {
    links.push([a, b]);
    machines[a].near.push(b);
    machines[b].near.push(a);
  };
  for (let j = 0; j < deep; j++)
    for (let i = 0; i < across; i++) {
      if (i + 1 < across) join(id(i, j), id(i + 1, j));
      if (j + 1 < deep) join(id(i, j), id(i, j + 1));
    }
  // Each machine goes on infecting its neighbours until it is found out.
  const first = id(3, 2),
    queue = [first];
  machines[first].generation = 0;
  for (const k of queue)
    while (rnd() < chance) {
      const target = machines[k].near[Math.floor(rnd() * machines[k].near.length)];
      if (machines[target].generation >= 0) continue;
      machines[target].generation = machines[k].generation + 1;
      machines[target].from = k;
      queue.push(target);
    }
  const last = Math.max(...machines.map(m => m.generation)),
    step = 0.42,
    top = m => (m.generation < 0 ? 0 : (last - m.generation + 1) * step),
    socket = m => [m.x, m.y, top(m) + 0.12];
  mesh.box((x, y, z) => [x * (across / 2) * gap, y * (deep / 2) * gap, z < 0 ? -0.16 : 0], [3, 3, 2]);
  const path = ([a, b]) => machines[a].from === b || machines[b].from === a;
  for (const [a, b] of links.filter(link => !path(link))) {
    const [p, q] = [machines[a], machines[b]];
    mesh.line(
      [
        [p.x, p.y, 0.02],
        [q.x, q.y, 0.02],
      ],
      2,
    );
  }
  const draw = (m, struck) => {
    const base = top(m);
    if (struck) mesh.ink(1).box((x, y, z) => [m.x + x * 0.3, m.y + y * 0.3, z < 0 ? 0 : base], [2, 2, 2]);
    mesh.ink(struck ? 2 : 0, struck);
    mesh.box((x, y, z) => [m.x + x * 0.24, m.y + y * 0.24, base + (z < 0 ? 0 : 0.12)], [2, 2, 2]);
    mesh.box((x, y, z) => [m.x + x * 0.2, m.y + 0.1 + y * 0.05, base + (z < 0 ? 0.12 : 0.46)], [2, 2, 2]);
  };
  machines.forEach(m => draw(m, m.generation >= 0));
  mesh.tint();
  for (const link of links.filter(path)) {
    const [p, q] = link.map(k => socket(machines[k]));
    mesh.tube([p, [p[0], p[1], Math.max(p[2], q[2])], [q[0], q[1], Math.max(p[2], q[2])], q].slice(0), 0.035, 6, {
      long: 0,
    });
  }
  const peak = machines[first],
    end = machines.find(m => m.generation === last);
  mesh.name([peak.x, peak.y, top(peak) + 0.46], 'La prima macchina colpita', 'The first machine infected');
  mesh.name([end.x, end.y, top(end) + 0.4], 'L’ultima: il contagio si spegne', 'The last one: the infection dies out');
  const quiet = machines[id(across - 1, 0)];
  mesh.ink(1).name([quiet.x, quiet.y, 0.4], 'Macchine mai raggiunte', 'Machines never reached');
  return mesh.scene(-0.6, 0.62);
}

// Lowe's attack on the public-key protocol of Needham and Schroeder, as a sequence diagram in space: time runs
// downwards. E talks with A under its own name, and with B under the name of A.
export const loweMessages = ['AE', 'EB', 'BE', 'EA', 'AE', 'EB'];
export function attaccoDiLowe() {
  const mesh = new Mesh(),
    places = { A: [-3.4, 0.6], E: [0, -1], B: [3.4, 0.6] },
    top = 2.7,
    pace = 0.86,
    slope = 0.34,
    leaves = i => top - 0.62 - i * pace,
    arrives = i => leaves(i) - slope,
    at = (who, z) => [...places[who], z];
  for (const who of 'AEB') {
    mesh.ink(who === 'E' ? 0 : 1).tube([at(who, top), at(who, -top)], 0.13, 18, { long: 0 });
    mesh.tube([at(who, top), at(who, top + 0.42)], 0.34, 24, { long: 0, ring: 1 });
  }
  const arrow = (from, to) => {
    const along = unit(sub(to, from)),
      tip = add(to, mul(along, -0.13)),
      neck = add(tip, mul(along, -0.36));
    mesh.tube([from, neck], 0.045, 10, { long: 0 });
    mesh.tube([neck, tip], i => (i ? 0.004 : 0.14), 16, { long: 0 });
  };
  loweMessages.forEach(([from, to], i) => {
    // The secret number of B is born with the third message and travels in all those that follow.
    if (i < 2) mesh.ink(2);
    else mesh.tint();
    arrow(at(from, leaves(i)), at(to, arrives(i)));
    if (i > 1 && i < 5) mesh.tube([at(to, arrives(i)), at(to, leaves(i + 1))], 0.17, 18, { long: 0 });
  });
  mesh.sphere(at('B', leaves(2)), 0.24, 24, 14, 0);
  mesh.name(at('A', (arrives(3) + leaves(4)) / 2), 'Il segreto di B', 'B’s secret');
  mesh.ink(1).name(at('A', top + 0.42), 'A');
  mesh.name(at('B', top + 0.42), 'B');
  mesh.ink(0).name(at('E', top + 0.42), 'E, l’intruso', 'E, the intruder');
  return mesh.scene(-0.18, 0.32);
}
