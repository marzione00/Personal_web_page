import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { buildObjects } from '../scripts/object-bundle.mjs';
import { objectFingerprint, posterSize } from '../scripts/object-renders.mjs';
import { loadContent } from '../src/content.mjs';
import { objectCatalog, objectGroups, objectImage } from '../src/object-studies.mjs';
import { objectEquation } from '../src/object-equations.mjs';
import { makeObject, objectIds } from '../src/objects/index.mjs';
import { breathCourse, triangulate } from '../src/objects/corpo.mjs';
import { blochAngles } from '../src/objects/quantistica.mjs';
import { estimatedElevation, simulatedElevations } from '../src/objects/terra.mjs';
import { stageFrame, paintStage, pageTone } from '../src/objects/stage.mjs';
import { renderPages } from '../src/render.mjs';
import { searchEntries } from '../src/search.mjs';
import { flat } from './flat.mjs';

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
  for (const [id, { verts, faces, edges, parents, stage, yaw, pitch }] of scenes) {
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
    assert.ok(['contact', 'plinth', 'space'].includes(stage) && Number.isFinite(yaw) && Number.isFinite(pitch), id);
    if (parents) assert.ok(parents.length === verts.length && parents.every(f => f < faces.length), id);
  }
});

test('the models agree with the numbers in their cards', () => {
  // Graphene ribbon: 360 atoms, 510 bonds, each pair once, never more than three bonds for an atom.
  const ribbon = scenes.get('oggetto-moebius'),
    degree = new Map(),
    pairs = new Set();
  for (const [a, b] of ribbon.edges) {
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
  // Pipeline: seven instructions, five stages, eleven cycles.
  const boxes = scenes.get('oggetto-pipeline').verts.slice(0, 35 * 8);
  assert.equal(new Set(boxes.map(p => Math.round((p[0] + 0.46) * 100) / 100)).size >= 11, true);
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

test('the stage keeps every value finite and the borders at the colour of the page', () => {
  for (const [id, scene] of scenes)
    for (const [yaw, pitch, style] of [
      [scene.yaw, scene.pitch, 0],
      [2.4, -0.5, 1],
      [-1.1, 1.5, 2],
    ]) {
      const frame = stageFrame(scene, 150, 100, yaw, pitch, style),
        pixels = paintStage(frame);
      for (const key of ['X', 'Y', 'Z', 'tone']) assert.ok(frame[key].every(Number.isFinite), id + ' ' + key);
      for (const key of ['ink', 'grid', 'mirror', 'stars'])
        assert.ok(frame[key].every(Number.isFinite) && frame[key].length % 10 === 0, id + ' ' + key);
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

test('one resolution serves the still and the moving object', () => {
  const viewer = flat('mesh-viewer.js'),
    runtime = fs.readFileSync(new URL('../src/objects/runtime.js', import.meta.url), 'utf8');
  assert.match(viewer, /const scale=isObject\?profile\.scale\(width,height\):fast\?/);
  assert.doesNotMatch(runtime, /\b(?:fast|drag|playing)\b/);
});

test('the browser bundle rebuilds the same scenes and draws the same picture', () => {
  const script = buildObjects(),
    window = { dispatchEvent() {}, devicePixelRatio: 2 };
  const document = { createElement: () => ({ getContext: () => null }) };
  class ImageData {
    constructor(data, width, height) {
      Object.assign(this, { data, width, height });
    }
  }
  runInNewContext(script, { window, document, Event, ImageData, Uint8ClampedArray, Float32Array, Uint16Array, Math });
  const bundle = window.MDCObjectMeshes;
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
    bundle.paint(
      {
        putImageData(image) {
          drawn = image;
        },
      },
      scene,
      90,
      60,
      scene.yaw,
      scene.pitch,
      0,
      1,
    );
    assert.deepEqual(Buffer.from(drawn.data), Buffer.from(paintStage(stageFrame(own, 90, 60, own.yaw, own.pitch))));
  }
  assert.equal(bundle.scale(700, 400), Math.min(2, 1560 / 700, 1100 / 400));
});

test('the pictures belong to the current generators and keep their size', () => {
  const record = JSON.parse(fs.readFileSync(new URL('../src/objects/posters.build.json', import.meta.url)));
  assert.equal(record.generators, objectFingerprint(), 'Run python3 tools/render-object-posters.py');
  assert.deepEqual(Object.keys(record.files).sort(), objectIds.map(id => id.slice(8) + '.webp').sort());
  for (const id of objectIds) {
    const bytes = fs.readFileSync(root + 'public/' + objectImage(id));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), record.files[objectImage(id).split('/').pop()]);
    assert.equal(bytes.toString('latin1', 12, 16), 'VP8 ');
    assert.deepEqual([bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff], posterSize);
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
