// Computer systems: processor, memory, address translation, networks.
import { Mesh, tau, add, sub, random } from './kit.mjs';

// The five-stage pipeline: every instruction advances one stage per clock cycle,
// so five instructions are at work at once. Time runs to the right, instructions step upwards.
export function pipeline() {
  const mesh = new Mesh(),
    stages = 5,
    instructions = 7,
    cell = 1,
    depth = 0.9;
  for (let i = 0; i < instructions; i++)
    for (let s = 0; s < stages; s++) {
      const x = (i + s) * cell - 5,
        z = i * 0.62;
      mesh.box(
        (a, b, c) => [x + a * cell * 0.46, (s - 2) * depth + b * depth * 0.4, z + (c < 0 ? 0 : 0.5)],
        i === 3 ? [3, 3, 3] : [2, 2, 1],
      );
    }
  // Lanes of the five stages on the floor.
  for (let s = 0; s <= stages; s++)
    mesh.line(
      [
        [-5.6, (s - 2.5) * depth, -0.02],
        [6.6, (s - 2.5) * depth, -0.02],
      ],
      3,
    );
  for (let t = 0; t <= 11; t++)
    mesh.line(
      [
        [t * cell - 5.5, -2.5 * depth, -0.02],
        [t * cell - 5.5, 2.5 * depth, -0.02],
      ],
      3,
    );
  return mesh.scene(0.62, 0.42, { air: 0.92 });
}

// The memory hierarchy: from the registers at the top to the disk at the base, every level
// is larger and slower. The heavy line is a read that misses the caches and goes down to memory.
export function gerarchiaDiMemoria() {
  const mesh = new Mesh(),
    levels = [
      [0.55, 2],
      [0.95, 3],
      [1.45, 5],
      [2.05, 7],
      [2.8, 10],
      [3.7, 14],
    ];
  let z = 5.2;
  const tops = [];
  levels.forEach(([half, cellsPerSide], k) => {
    const thick = 0.34 + 0.07 * k;
    z -= thick + 0.42;
    const top = z + thick;
    mesh.box((a, b, c) => [a * half, b * half, c < 0 ? z : top], [3, 3, 2]);
    for (let i = 1; i < cellsPerSide; i++) {
      const p = -half + (2 * half * i) / cellsPerSide;
      mesh.line(
        [
          [p, -half, top + 0.004],
          [p, half, top + 0.004],
        ],
        3,
      );
      mesh.line(
        [
          [-half, p, top + 0.004],
          [half, p, top + 0.004],
        ],
        3,
      );
    }
    tops.push([half, top, cellsPerSide]);
  });
  const path = tops.map(([half, top, n], k) => {
    const step = (2 * half) / n;
    return [-half + step * (0.5 + ((k * 2 + 1) % n)), half - step * (0.5 + ((k * 3 + 1) % n)), top + 0.05];
  });
  const route = [];
  path.forEach((p, k) => {
    if (k) route.push([p[0], p[1], path[k - 1][2]]);
    route.push(p);
  });
  mesh.tube(route.slice(0, 9), 0.05, 6, { long: 3, every: 2 });
  mesh.box((a, b, c) => add(path[4], [a * 0.13, b * 0.13, 0.1 + c * 0.1]), [3, 3, 3]);
  return mesh.scene(0.6, 0.34, { air: 0.92 });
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
        y = level === 0 ? 0 : (table - 1) * 1.55,
        active = level === 0 || table === [0, 2, 0, 1][level];
      for (let e = 0; e < entries; e++) {
        const z = e * 0.36,
          hit = active && e === chosen[level];
        mesh.box(
          (a, b, c) => [x + a * 0.62, y + b * 0.34, z + (c < 0 ? 0.02 : 0.3)],
          hit ? [3, 3, 3] : [active ? 2 : 1, active ? 2 : 1, 1],
        );
        if (hit) points.push([x + 0.62, y, z + 0.16], [x + 1.5, y, z + 0.16]);
      }
    }
  // Physical memory: a wall of frames, one of them reached.
  const fx = 5.6;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 8; j++) {
      const hit = i === 2 && j === 4;
      mesh.box(
        (a, b, c) => [fx + a * (hit ? 0.34 : 0.16), (i - 2.5) * 0.62 + b * 0.27, j * 0.36 + (c < 0 ? 0.02 : 0.3)],
        hit ? [3, 3, 3] : [1, 2, 1],
      );
    }
  points.push([fx - 0.34, -0.31, 4 * 0.36 + 0.16]);
  const path = [];
  points.forEach((p, k) => {
    if (k && Math.abs(p[1] - points[k - 1][1]) + Math.abs(p[2] - points[k - 1][2]) > 0.01)
      path.push([points[k - 1][0], p[1], p[2]]);
    path.push(p);
  });
  mesh.tube(path, 0.045, 6, { long: 3, every: 2 });
  return mesh.scene(0.5, 0.3, { air: 0.93 });
}

// A network on three layers: devices, services and data.
// One path, heavier, climbs from an exposed device to the data it reaches.
export function reteMultistrato() {
  const mesh = new Mesh(),
    next = random(5),
    layers = [0, 1.9, 3.8],
    size = 2.5,
    nodes = [];
  for (const [l, z] of layers.entries()) {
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
    mesh.tube([nodes[a].p, nodes[b].p], heavy ? 0.05 : 0.016, heavy ? 6 : 3, {
      long: heavy ? 3 : 1,
      every: heavy ? 2 : 1,
      cap: false,
    });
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
  for (let k = 1; k < path.length; k++) link(path[k - 1], path[k], true);
  nodes.forEach((node, k) => {
    if (onPath.has(k)) mesh.box((a, b, c) => add(node.p, [a * 0.15, b * 0.15, c * 0.15]), [3, 3, 3]);
    else mesh.sphere(node.p, 0.12, 8, 4, 2);
  });
  return mesh.scene(0.5, 0.3, { air: 0.9 });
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
  const block = (z, x, y, w, d, h, types = [2, 2, 1]) =>
    mesh.box((a, b, c) => [shift + x + (a * w) / 2, y + (b * d) / 2, z + (c < 0 ? 0 : h)], types);
  const trace = (z, points, type = 1) =>
    mesh.line(
      points.map(([x, y]) => [shift + x, y, z + 0.006]),
      type,
    );
  // Lays the plate of a level and returns the height on which its parts stand.
  const level = k => {
    shift = aside(k);
    block(top - k * gap - 0.12, 0, 0, 2 * W, 2 * D, 0.12, [3, 3, 2]);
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
    block(program, -2.75 + indent + width / 2, y, width, 0.24, hit ? 0.2 : 0.07, hit ? [3, 3, 3] : [2, 2, 1]);
  });

  // 2. The processor: a package with its pins, the units inside it and the registers.
  const cpu = level(1);
  block(cpu, 0, 0, 3.6, 2.7, 0.14);
  for (let i = 0; i < 9; i++) for (const y of [-1.56, 1.56]) block(cpu, -1.6 + i * 0.4, y, 0.14, 0.36, 0.05, [1, 1, 0]);
  block(cpu + 0.14, -0.95, 0.55, 1.3, 1.2, 0.2);
  block(cpu + 0.14, -0.95, -0.75, 1.3, 0.8, 0.2);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++) block(cpu + 0.14, 0.2 + i * 0.42, -1.05 + j * 0.42, 0.34, 0.34, 0.12, [1, 1, 0]);

  // 3. The memory: a wall of cells, with the row and the column that select one of them.
  const memory = level(2);
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 7; j++) {
      const hit = i === 4 && j === 3,
        line = i === 4 || j === 3;
      block(
        memory,
        -2.88 + i * 0.48,
        -1.47 + j * 0.49,
        0.38,
        0.38,
        hit ? 0.34 : line ? 0.14 : 0.06,
        hit ? [3, 3, 3] : [line ? 2 : 1, line ? 2 : 1, line ? 1 : 0],
      );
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
  mesh.box(
    (a, b, c) => [shift + 0.55 + a * 1.05, 0.95 + b * 0.05 + (c > 0 ? 0.16 : 0), devices + (c < 0 ? 0.04 : 0.92)],
    [3, 2, 3],
  );
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) block(devices, -0.42 + i * 0.29, -1.35 + j * 0.31, 0.23, 0.24, 0.09, [1, 1, 0]);
  block(devices, 2.6, 0, 0.8, 2.6, 0.2);
  for (let j = 0; j < 5; j++) block(devices + 0.2, 2.6, -1 + j * 0.5, 0.5, 0.26, 0.08, [1, 1, 0]);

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
  mesh.tube(route, 0.05, 6, { long: 3, every: 2 });
  return mesh.scene(0.42, 0.5, { air: 0.94 });
}
