// Computer systems: processor, memory, address translation, networks.
import { Mesh, add, sub, random } from './kit.mjs';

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
