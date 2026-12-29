// Movement and breath.
import { Mesh, tau } from './kit.mjs';

// Outlines of seven asanas, from the body model named in tools/body-figures.py.
// Tenths of a unit, anticlockwise; x follows the movement and zero is the floor.
const asanaOutlines = {
  tadasana:
    '121,493 130,406 136,397 143,397 147,405 147,482 141,584 120,797 115,814 106,823 69,838 31,863 29,878 50,922 50,939 43,956 27,972 5,980 -15,978 -35,966 -47,948 -50,928 -47,910 -29,878 -31,863 -70,838 -106,824 -115,814 -120,799 -143,569 -147,409 -141,397 -135,397 -131,403 -122,488 -101,581 -89,655 -75,717 -72,723 -68,710 -73,630 -99,508 -73,303 -70,215 -54,66 -57,43 -77,13 -76,5 -64,1 -29,2 -20,8 -16,17 -19,59 -10,214 -6,473 5,474 8,453 10,216 19,58 16,15 24,4 39,0 66,1 77,8 74,20 57,43 55,63 70,209 73,305 99,512 72,633 67,701 72,723',
  vrksasana:
    '10,1088 77,998 84,982 79,949 56,868 39,858 29,870 30,880 48,913 50,932 46,949 31,969 8,980 -10,979 -31,970 -44,955 -50,922 -29,874 -32,863 -40,858 -50,861 -59,874 -83,964 -84,981 -80,992 -4,1097 -5,1164 -10,1191 -17,1192 -22,1185 -29,1105 -109,1025 -126,1001 -129,988 -95,745 -71,653 -73,627 -98,542 -100,522 -74,308 -70,212 -54,61 -57,43 -77,10 -72,2 -61,0 -27,2 -20,7 -16,18 -19,58 -9,219 -11,287 -6,473 6,473 8,455 9,219 19,58 16,17 23,5 38,0 67,1 77,9 74,20 57,43 54,64 70,211 73,300 100,524 98,544 73,626 71,652 95,747 129,988 125,1003 109,1025 29,1105 22,1185 18,1192 9,1192',
  uttanasana:
    '120,117 134,154 127,176 74,286 80,350 73,396 44,457 2,526 -21,556 -61,585 -89,592 -111,590 -133,574 -142,547 -131,502 -87,176 -79,57 -97,23 -98,12 -91,4 -76,0 35,2 18,24 -33,50 -42,64 -39,128 -29,211 -40,298 -35,379 -29,407 -18,334 0,268 -4,248 -15,239 -20,143 -9,130 23,121 47,124 63,136 70,154 46,202 42,224 48,218 80,172 87,150 40,36 39,21 53,14 129,10 139,12 142,19 135,26 74,38',
  ardha:
    '183,523 222,531 231,551 250,575 252,603 241,628 222,647 198,654 179,652 161,641 151,627 140,597 118,583 37,590 -71,576 -151,589 -180,590 -215,580 -245,556 -253,536 -252,519 -226,475 -180,290 -186,212 -170,64 -172,47 -190,21 -189,11 -183,4 -156,0 -52,0 -38,2 -34,8 -41,17 -71,24 -123,49 -133,62 -127,189 -118,283 -124,456 -119,479 -109,487 -90,491 6,488 29,491 -67,253 -87,185 -86,176 -78,174 -70,184 -39,259 96,499 110,513 158,540',
  chaturanga:
    '128,34 133,23 168,16 229,14 233,20 229,27 156,44 158,99 164,118 176,123 236,123 269,127 357,164 376,162 390,146 429,137 442,149 473,164 483,179 488,198 485,223 475,245 462,256 438,263 415,258 383,231 359,222 260,227 149,206 64,215 37,213 -178,159 -278,153 -424,116 -441,116 -474,128 -484,121 -486,109 -468,15 -461,5 -448,2 -428,5 -419,12 -422,20 -439,24 -429,71 -413,81 -259,93 32,99 119,116',
  urdhvaMukha:
    '354,421 356,461 339,475 324,497 304,508 282,508 258,500 239,485 229,464 232,435 246,416 274,396 282,372 259,241 250,221 235,204 175,176 139,154 -43,97 -138,84 -236,50 -277,57 -384,53 -406,48 -409,39 -315,6 -282,2 -110,28 122,48 205,60 225,72 281,132 284,157 280,230 288,260 294,234 300,106 311,13 324,6 409,1 413,8 409,15 343,28 335,34 343,245 347,261 357,238 367,281 362,318 332,403',
  adhoMukha:
    '105,181 195,85 259,23 348,14 356,18 356,26 270,48 116,249 70,333 -9,417 -60,514 -77,532 -101,546 -123,551 -142,547 -156,538 -165,525 -173,477 -263,216 -324,66 -353,26 -354,11 -346,3 -330,0 -218,0 -200,6 -205,16 -238,25 -291,51 -260,106 -211,181 -176,272 -108,380 -80,370 -16,279 52,230 57,211 46,195 47,175 42,158 58,144 72,121 87,111 103,107 145,116 106,159 93,180 93,188',
};
const outlineOf = name => asanaOutlines[name].split(' ').map(p => p.split(',').map(n => Number(n) / 10));

// Triangles of a simple polygon given anticlockwise, by cutting one ear at a time.
export function triangulate(points) {
  const left = points.map((_, i) => i),
    triangles = [];
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (left.length > 3) {
    const n = left.length;
    let cut = -1;
    for (let i = 0; i < n && cut < 0; i++) {
      const ids = [left[(i + n - 1) % n], left[i], left[(i + 1) % n]],
        [a, b, c] = ids.map(k => points[k]);
      if (turn(a, b, c) <= 0) continue;
      const inside = left.some(k => {
        const p = points[k];
        return !ids.includes(k) && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0;
      });
      if (!inside) {
        triangles.push(ids);
        cut = i;
      }
    }
    if (cut < 0) throw Error('Contorno non semplice');
    left.splice(cut, 1);
  }
  triangles.push(left);
  return triangles;
}

// One round of the first sun salutation. The crown rises with every breath in and goes down with
// every breath out; each figure stands where its movement ends. Five ripples are the breaths held
// in the downward dog. The last movement returns to the first figure, so the round closes.
export const breathCourse = [
  ['tadasana', 0],
  ['vrksasana', 1],
  ['uttanasana', 0],
  ['ardha', 1],
  ['chaturanga', 0],
  ['urdhvaMukha', 1],
  ['adhoMukha', 0],
  ['ardha', 1],
  ['uttanasana', 0],
  ['vrksasana', 1],
];
export function coronaDelRespiro() {
  const mesh = new Mesh(),
    size = 0.0205,
    rise = 0.62,
    base = -0.42,
    slope = 0.8,
    held = 2.6,
    half = 0.46,
    thick = 0.075;
  // The course as pieces of known length: flat under a figure, sloping during a movement.
  const pieces = [],
    stands = [];
  let length = 0;
  breathCourse.forEach(([name, level], i) => {
    const outline = outlineOf(name),
      xs = outline.map(p => p[0]),
      flat = (Math.max(...xs) - Math.min(...xs)) * size + 0.26;
    stands.push({ outline, middle: (Math.max(...xs) + Math.min(...xs)) / 2, at: length + flat / 2, level });
    pieces.push([length, flat, () => level * rise]);
    length += flat;
    if (name === 'adhoMukha') {
      pieces.push([length, held, t => 0.15 * (1 - Math.cos(tau * 5 * t))]);
      length += held;
    }
    const next = breathCourse[(i + 1) % breathCourse.length][1];
    pieces.push([length, slope, t => rise * (level + ((next - level) * (1 - Math.cos(Math.PI * t))) / 2)]);
    length += slope;
  });
  const radius = length / tau,
    angle = s => (tau * s) / length + 2.75;
  const height = s => {
    const [from, span, at] = pieces.findLast(p => p[0] <= s + 1e-9);
    return at(Math.min(1, (s - from) / span));
  };
  const place = (r, s, z) => [r * Math.cos(angle(s)), r * Math.sin(angle(s)), z];
  const steps = 560;
  const wall = (r, flip) =>
    mesh.patch(steps, 1, (u, v) => place(r, u * length, v ? height(u * length) : base), {
      loopX: true,
      flip,
      type: (i, j, d) => (d === 0 ? (j ? 3 : 2) : i % 10 ? 0 : 1),
    });
  wall(radius + half, false);
  wall(radius - half, true);
  mesh.patch(steps, 1, (u, v) => place(radius + half * (1 - 2 * v), u * length, height(u * length)), {
    loopX: true,
    type: (i, j, d) => (d && i % 10 === 0 ? 1 : 0),
  });
  for (const { outline, middle, at, level } of stands) {
    mesh.ink(level ? 2 : 1, level > 0);
    const a = angle(at),
      along = [-Math.sin(a), Math.cos(a)],
      out = [Math.cos(a), Math.sin(a)];
    const side = y =>
      outline.map(([x, z]) => {
        const t = (x - middle) * size,
          r = radius + y;
        return mesh.v([out[0] * r + along[0] * t, out[1] * r + along[1] * t, level * rise + 0.012 + z * size]);
      });
    const front = side(thick),
      back = side(-thick);
    for (const [p, q, r] of triangulate(outline))
      mesh.faces.push([front[p], front[q], front[r]], [back[r], back[q], back[p]]);
    front.forEach((p, i) => {
      const j = (i + 1) % front.length;
      mesh.faces.push([p, back[i], back[j], front[j]]);
      mesh.edges.push([p, front[j], 3], [back[i], back[j], 2]);
    });
  }
  const over = stands.map(({ at, level }) => place(radius, at, level * rise + 1.9));
  mesh.tint().name(over[1], 'Inspirazione', 'Breath in');
  mesh.ink(1).name(over[2], 'Espirazione', 'Breath out');
  mesh.ink(1).name(place(radius, pieces.find(p => p[1] === held)[0] + held / 2, 0.3), 'Cinque respiri', 'Five breaths');
  return mesh.scene(1.5, 0.46);
}

// The spindle of Necessity, from the myth of Er (Plato, Republic X, 616c–617b): eight whorls nested like bowls, with the
// rims on one level. Plato gives the order of their breadths and no measure. From the outermost to the innermost they
// carry the fixed stars, Saturn, Jupiter, Mars, Mercury, Venus, the Sun and the Moon.
export const rimBreadths = [0.58, 0.19, 0.23, 0.42, 0.28, 0.5, 0.33, 0.37];
export function fusoDiNecessita() {
  const mesh = new Mesh(),
    shaft = 0.13,
    gap = 0.045,
    // The quarter left out, so that the nesting can be seen.
    from = Math.PI / 4,
    span = 1.5 * Math.PI;
  const bowl = (radius, flip) =>
    mesh.patch(
      72,
      14,
      (u, v) => {
        const a = from + span * u,
          b = (Math.PI / 2) * v * 0.998;
        return [radius * Math.cos(b) * Math.cos(a), radius * Math.cos(b) * Math.sin(a), -radius * Math.sin(b)];
      },
      { flip, type: (i, j, d) => (d ? (i % 72 === 0 ? 3 : i % 12 === 0 ? 1 : 0) : j ? 0 : 3) },
    );
  const total = rimBreadths.reduce((a, b) => a + b + gap, shaft + gap);
  let outer = total;
  rimBreadths.forEach((breadth, k) => {
    const inner = outer - breadth,
      middle = (outer + inner) / 2,
      at = (a, z) => [middle * Math.cos(a), middle * Math.sin(a), z];
    mesh.ink(k % 2 ? 0 : 1);
    bowl(outer, true);
    bowl(inner, false);
    mesh.patch(
      72,
      1,
      (u, v) => {
        const a = from + span * u,
          r = inner + breadth * v;
        return [r * Math.cos(a), r * Math.sin(a), 0];
      },
      { flip: true, type: () => 0 },
    );
    // The two faces of the cut.
    for (const [a, flip] of [
      [from, false],
      [from + span, true],
    ])
      mesh.patch(
        14,
        1,
        (u, v) => {
          const b = (Math.PI / 2) * u * 0.998,
            r = inner + breadth * v;
          return [r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), -r * Math.sin(b)];
        },
        { flip, type: () => 0 },
      );
    // A Siren on every rim, each a little further round than the one before.
    const place = from + span * (0.1 + 0.8 * ((k * 0.382) % 1)),
      size = 0.105;
    mesh.tint();
    mesh.sphere(at(place, size), size, 20, 12, 0);
    if (k === 5) mesh.name(at(place, 0.35), 'Una Sirena su ogni cerchio', 'A Siren on every circle');
    if (k === 0) mesh.ink(1).name(at(from + span * 0.72, 0.15), 'Stelle fisse', 'Fixed stars');
    outer = inner - gap;
  });
  const top = 2.9;
  mesh.ink(1).tube(
    [
      [0, 0, -total - 0.75],
      [0, 0, -total],
      [0, 0, 0],
      [0, 0, top],
    ],
    shaft * 0.62,
    14,
    { long: 0 },
  );
  // The hook from which the spindle hangs.
  mesh.tube(
    Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI * (1 - (1.35 * i) / 24);
      return [0, 0.3 + 0.3 * Math.cos(a), top + 0.3 * Math.sin(a)];
    }),
    shaft * 0.62,
    14,
    { long: 0 },
  );
  mesh.name([0, 0, top + 0.6], 'L’asta e l’uncino', 'The shaft and the hook');
  return mesh.scene(0.42, 0.74);
}
