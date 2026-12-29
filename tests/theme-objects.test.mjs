import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { buildDrawing, buildObjects } from '../scripts/object-bundle.mjs';
import { pictureFingerprint } from '../scripts/picture-renders.mjs';
import { loadContent } from '../src/content.mjs';
import { objectCatalog, objectGroups, objectImage } from '../src/object-studies.mjs';
import { objectEquation } from '../src/object-equations.mjs';
import { makeObject, objectIds } from '../src/objects/index.mjs';
import { breathCourse, rimBreadths, triangulate } from '../src/objects/corpo.mjs';
import { blochAngles } from '../src/objects/quantistica.mjs';
import { lakeStock, readingWeights } from '../src/objects/informazione.mjs';
import { transmissionRatio } from '../src/objects/sistemi.mjs';
import { estimatedElevation, simulatedElevations } from '../src/objects/terra.mjs';
import { pageTone, paintSolid, solidFrame, themeColours } from '../src/drawing/solid.mjs';
import { renderPages } from '../src/render.mjs';
import { searchEntries } from '../src/search.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const scenes = new Map(objectIds.map(id => [id, makeObject(id)]));

test('catalogue, generators and pictures list the same objects in the same order', () => {
  assert.deepEqual(
    objectCatalog.map(m => m.id),
    objectIds,
  );
  assert.deepEqual(
    objectGroups.map(g => g.key),
    [...new Set(objectCatalog.map(m => m.group))],
  );
  assert.throws(() => makeObject('oggetto-constructor'), /sconosciuto/);
  assert.throws(() => makeObject('profilo-roche'), /sconosciuto/);
});

test('every scene is finite, indexed within its vertices and free of duplicate or empty lines', () => {
  for (const [id, { verts, faces, edges, inks, marks, names, floor, yaw, pitch }] of scenes) {
    assert.ok(
      verts.every(p => p.length === 3 && p.every(Number.isFinite)),
      id,
    );
    assert.ok(
      faces.length &&
        faces.every(
          f => (f.length === 3 || f.length === 4) && f.every(i => Number.isInteger(i) && i >= 0 && i < verts.length),
        ),
      id,
    );
    assert.ok(
      edges.every(
        ([a, b, type]) =>
          a !== b && a >= 0 && b >= 0 && a < verts.length && b < verts.length && [1, 2, 3].includes(type),
      ),
      id,
    );
    assert.ok(typeof floor === 'boolean' && Number.isFinite(yaw) && Number.isFinite(pitch), id);
    assert.ok(
      inks.every(([tinted, level]) => typeof tinted === 'boolean' && level >= 0 && level < 3),
      id,
    );
    assert.ok(
      marks.every(([ink, face, edge]) => inks[ink] && face <= faces.length && edge <= edges.length),
      id,
    );
    // The names of the parts, in both languages and in the colour of the part.
    for (const { at, it, en, ink } of names)
      assert.ok(at.length === 3 && at.every(Number.isFinite) && it && en && inks[ink], id + ' ' + it);
  }
});

test('the models agree with the numbers in their cards', () => {
  // The attention of the small GPT: each word reads itself and what comes before, and its weights add up to one.
  readingWeights.forEach((row, i) => {
    assert.equal(row.length, i + 1);
    assert.ok(Math.abs(row.reduce((a, b) => a + b, 0) - 1) < 5e-4);
  });
  assert.equal(Math.round(100 * readingWeights.at(-1)[2]), 96);
  // The infection is below the threshold, with the mean of four machines given in the card.
  assert.equal(1 / (1 - transmissionRatio), 4);
  // Graphene ribbon: 360 atoms, 510 bonds, each pair once, never more than three bonds for an atom.
  const ribbon = scenes.get('oggetto-moebius'),
    degree = new Map(),
    pairs = new Set();
  for (const [a, b] of ribbon.edges.filter(e => e[2] > 1)) {
    pairs.add(Math.min(a, b) + '-' + Math.max(a, b));
    for (const k of [a, b]) degree.set(k, (degree.get(k) || 0) + 1);
  }
  assert.deepEqual([degree.size, ribbon.edges.length, pairs.size], [360, 510, 510]);
  assert.ok([...degree.values()].every(d => d === 2 || d === 3));
  // Hopf fibration: every fibre is a circle, so its points keep one distance from their centre.
  const hopf = scenes.get('oggetto-hopf').verts,
    sides = 5,
    points = 64;
  assert.equal(hopf.length, 48 * sides * points);
  for (const fibre of [0, 15, 40]) {
    const ring = [];
    for (let i = 0; i < points; i++) {
      const p = [0, 0, 0];
      for (let k = 0; k < sides; k++)
        for (let c = 0; c < 3; c++) p[c] += hopf[(fibre * points + i) * sides + k][c] / sides;
      ring.push(p);
    }
    const [a, b, c] = [ring[0], ring[21], ring[43]],
      sub = (p, q) => p.map((x, i) => x - q[i]),
      dot = (p, q) => p.reduce((s, x, i) => s + x * q[i], 0),
      cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const u = sub(b, a),
      v = sub(c, a),
      n = cross(u, v),
      w = cross(n, u).map((x, i) => x * dot(v, v) + cross(v, n)[i] * dot(u, u)),
      centre = a.map((x, i) => x + w[i] / (2 * dot(n, n))),
      radius = Math.hypot(...sub(a, centre));
    for (const p of ring) {
      assert.ok(Math.abs(Math.hypot(...sub(p, centre)) / radius - 1) < 0.002);
      assert.ok(Math.abs(dot(sub(p, a), n)) / Math.hypot(...n) < 0.002 * radius);
    }
  }
  // Energy bowl: the height of the path never increases.
  const bowl = scenes.get('oggetto-conca').verts.slice(48 * 15, 48 * 15 + 521 * 5),
    heights = [];
  for (let i = 0; i < 521; i++) heights.push(bowl.slice(i * 5, i * 5 + 5).reduce((s, p) => s + p[2] / 5, 0));
  assert.ok(heights.every((h, i) => !i || h <= heights[i - 1] + 1e-3));
  // Pipeline: seven instructions, five stages, eleven cycles; in the fifth cycle five blocks are raised.
  const blocks = scenes.get('oggetto-pipeline').verts.slice(-35 * 8),
    tops = [];
  for (let i = 0; i < blocks.length; i += 8) tops.push(Math.max(...blocks.slice(i, i + 8).map(p => p[2])));
  assert.equal(new Set(blocks.map(p => Math.floor(p[1]))).size, 11);
  assert.equal(tops.filter(z => z > 0.5).length, 5);
  // Huffman: the cubes sum to the whole probability once scaled by the most frequent symbol.
  const tree = scenes.get('oggetto-huffman'),
    { verts, edges } = tree;
  const cubes = [];
  for (let i = 0; i < edges.length - 11; i++) {
    const block = edges.slice(i, i + 12);
    if (block.every(e => e[2] === 3) && Math.max(...block.flat().filter((_, k) => k % 3 < 2)) - block[0][0] === 7) {
      const p = verts[block[0][0]],
        q = verts[block[0][1]];
      cubes.push(Math.abs(q[0] - p[0]) ** 3);
      i += 11;
    }
  }
  const largest = Math.max(...cubes),
    shares = cubes.map(v => (v / largest) * 0.28).sort((a, b) => b - a);
  assert.deepEqual(
    shares.map(x => Math.round(x * 100)),
    [28, 20, 15, 12, 10, 7, 5, 3],
  );
});

test('the objects of the laboratories agree with their cards', () => {
  // Bloch sphere: the tip of the arrow lies on the sphere, 60 degrees from the pole.
  const bloch = scenes.get('oggetto-bloch').verts,
    R = 2.4,
    { theta, phi } = blochAngles,
    tip = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)].map(x => x * R);
  assert.ok(Math.abs(Math.cos(theta / 2) ** 2 - 0.75) < 1e-12);
  assert.ok(bloch.some(p => Math.hypot(...p.map((x, i) => x - tip[i])) < 1e-9));
  // Terrain: the surface passes through every sample.
  assert.equal(simulatedElevations.length, 12);
  for (const [x, y, z] of simulatedElevations) assert.equal(estimatedElevation(x, y), z);
  // Breath crown: rises and falls alternate all the way round, so breaths in and out do too.
  breathCourse.forEach(([, level], i) => assert.notEqual(level, breathCourse[(i + 1) % breathCourse.length][1]));
  const square = [
    [0, 0],
    [2, 0],
    [2, 2],
    [1, 0.5],
    [0, 2],
  ];
  assert.equal(triangulate(square).length, 3);
});

test('the drawing keeps every value finite and the border at the colour of the page', () => {
  for (const [id, scene] of scenes)
    for (const [yaw, pitch, style] of [
      [scene.yaw, scene.pitch, 0],
      [2.4, -0.5, 1],
      [-1.1, 1.5, 2],
    ]) {
      const frame = solidFrame({ ...scene, floor: false }, 150, 100, yaw, pitch, style),
        pixels = paintSolid(frame);
      for (const key of ['X', 'Y', 'Z', 'paint']) assert.ok(frame[key].every(Number.isFinite), id + ' ' + key);
      assert.ok(frame.ink.every(Number.isFinite) && frame.ink.length % 12 === 0, id);
      assert.equal(pixels.length, 150 * 100 * 4);
      if (!style) {
        assert.ok(
          pageTone.every((v, c) => Math.abs(pixels[c] - v) <= 3),
          id,
        );
        let lit = 0;
        for (let i = 0; i < pixels.length; i += 4) if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 90) lit++; // whatever the theme colour
        assert.ok(lit > 60, id + ' too dark: ' + lit);
      }
    }
});

test('a face in the shade keeps its hue', () => {
  // A cube of each colour: the strongest channel of every face is that of the ink, far from the weakest.
  for (const [hue, colour] of Object.entries(themeColours)) {
    const { verts, faces, edges, yaw, pitch } = scenes.get('oggetto-memoria'),
      cube = { verts, faces: [...faces], edges: [...edges], yaw, pitch, hue, inks: [[true, 1]], marks: [[0, 0, 0]] },
      { paint } = solidFrame(cube, 90, 60, cube.yaw, cube.pitch),
      strong = colour.indexOf(Math.max(...colour)),
      weak = colour.indexOf(Math.min(...colour));
    for (let i = 0; i < paint.length; i += 3) assert.ok(paint[i + strong] > 1.3 * paint[i + weak], hue);
  }
});

test('the browser bundles rebuild the same scenes and draw the same picture', () => {
  const window = { dispatchEvent() {}, addEventListener() {}, devicePixelRatio: 2 };
  const document = { createElement: () => ({ getContext: () => null }) };
  class ImageData {
    constructor(data, width, height) {
      Object.assign(this, { data, width, height });
    }
  }
  for (const script of [buildDrawing(), buildObjects()])
    runInNewContext(script, { window, document, Event, ImageData });
  const { MDCObjectMeshes: bundle, MDCDrawing: drawing } = window;
  assert.deepEqual(
    Array.from(bundle.catalog, m => m.id),
    objectIds,
  );
  for (const id of ['oggetto-demone', 'oggetto-moebius', 'oggetto-zeta']) {
    const scene = bundle.make(id),
      own = scenes.get(id);
    let drawn = null;
    assert.equal(
      JSON.stringify([scene.verts, scene.faces, scene.edges]),
      JSON.stringify([own.verts, own.faces, own.edges]),
    );
    const ctx = {
      putImageData(image) {
        drawn = image;
      },
    };
    drawing.paint(ctx, scene, { w: 90, h: 60 });
    assert.deepEqual(Buffer.from(drawn.data), Buffer.from(paintSolid(solidFrame(own, 90, 60, own.yaw, own.pitch))));
  }
  assert.equal(drawing.accelerated, false);
  assert.equal(drawing.scale(700, 400), Math.min(2, 1560 / 700, 1100 / 400));
});

test('the pictures belong to the current generators and keep their size', () => {
  const record = JSON.parse(fs.readFileSync(new URL('../src/objects/pictures.build.json', import.meta.url)));
  assert.equal(record.generators, pictureFingerprint(), 'Run python3 tools/render-pictures.py');
  for (const [file, digest] of Object.entries(record.files))
    assert.equal(
      createHash('sha256')
        .update(fs.readFileSync(root + 'public/' + file))
        .digest('hex'),
      digest,
      file,
    );
  for (const id of objectIds) {
    const bytes = fs.readFileSync(root + 'public/' + objectImage(id));
    assert.ok(record.files[objectImage(id)], id);
    assert.equal(bytes.toString('latin1', 12, 16), 'VP8 ');
    assert.deepEqual([bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff], [1440, 960]);
  }
});

for (const language of ['it', 'en']) {
  const data = loadContent(root, { language }),
    pages = new Map(renderPages(data).map(p => [p.file, p.body])),
    atlas = pages.get('geometrie.html');
  test(language + ' · every object has a card, a formula, a valid link and a search result', () => {
    assert.deepEqual(
      [...atlas.matchAll(/data-object-mesh="([a-z-]+)"/g)].map(m => m[1]),
      objectIds,
    );
    const results = searchEntries(data);
    for (const m of objectCatalog) {
      const copy = m[language],
        card = atlas.split(`<article id="${m.id}"`)[1].split('</article>')[0];
      assert.ok(
        card.includes('<strong>' + copy.name + '</strong>') &&
          card.includes('href="' + m.href + '"') &&
          card.includes(copy.related),
        m.id,
      );
      assert.match(card, /data-model-family="mesh [a-z]+"/);
      assert.match(card, /<math xmlns=/);
      const [route, anchor] = m.href.split('#');
      assert.ok(pages.has(route), m.href);
      if (anchor) assert.ok(pages.get(route).includes('id="' + anchor + '"'), m.href);
      const entry = results.find(x => x.url === 'geometrie.html#' + m.id);
      assert.equal(entry.title, copy.name);
      assert.equal(entry.context, copy.description);
    }
    for (const g of objectGroups)
      assert.ok(
        atlas.includes('id="oggetti-' + g.key + '"') && atlas.includes('href="geometrie.html#oggetti-' + g.key + '"'),
      );
  });
}

test('equations are balanced and differ between the languages only in the text', () => {
  for (const id of objectIds) {
    const pair = ['it', 'en'].map(l => objectEquation(id, l)),
      maths = pair.map(x => x.match(/<math[\s\S]*<\/math>/)[0]);
    for (const m of maths) {
      const stack = [];
      for (const [tag, close, name, self] of m.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) {
        if (self) continue;
        if (close) assert.equal(stack.pop(), name, id + ' ' + tag);
        else stack.push(name);
      }
      assert.equal(stack.length, 0, id);
    }
    const bare = m => m.replace(/<mtext>[^<]*<\/mtext>/g, '').replace(/(\d),(\d)/g, '$1.$2');
    assert.equal(bare(maths[0]), bare(maths[1]), id);
    assert.notEqual(pair[0].split('</math>')[1], pair[1].split('</math>')[1], id);
  }
});

test('the two lakes follow the equation of the lectures and its threshold', () => {
  const rate = n => 0.6 * n * (1 - n / 600) - 80,
    step = 1e-3;
  for (const start of [150, 199, 201, 250, 600]) {
    let stock = start;
    for (let i = 0; i < 12000 && stock > 0; i++) stock += step * rate(stock + (step / 2) * rate(stock));
    assert.ok(Math.abs(Math.max(0, stock) - lakeStock(start, 12)) < 0.05, String(start));
  }
  assert.equal(lakeStock(200, 12), 200);
  assert.ok(lakeStock(150, 4.5) > 0 && lakeStock(150, 4.6) === 0);
});

test('the rims of the spindle keep the order of their breadths in Republic 616e', () => {
  const order = rimBreadths.map((breadth, i) => [breadth, i + 1]).sort((a, b) => b[0] - a[0]);
  assert.deepEqual(
    order.map(([, whorl]) => whorl),
    [1, 6, 4, 8, 7, 5, 3, 2],
  );
});
