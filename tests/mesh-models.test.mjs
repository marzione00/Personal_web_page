import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { inflateSync, crc32 } from 'node:zlib';
import { geologyWorld, geologyPoster } from '../src/meshes/geologia.mjs';
import { gaiaWorld, gaiaPoster } from '../src/meshes/gaia.mjs';
import { buildMeshes } from '../scripts/mesh-posters.mjs';
import { solidFrame, paintSolid } from '../src/drawing/solid.mjs';
import { profileModels } from '../src/profile-models.mjs';

const { script, posters, profile } = buildMeshes();
const window = { dispatchEvent() {} };
runInNewContext(profile.script, { window, Event });
const profileViewer = window.MDCProfileMeshes;
const raster = (...view) => paintSolid(solidFrame(...view));
const browser = runInNewContext('(() => {' + script + 'return {makeMesh};})()');

// Vertices, faces, line segments, Euler characteristic, boundary edges.
const topology = {
  basalto: [602, 774, 774, 86, 0],
  cresta: [4165, 4032, 8196, 1, 264],
  dune: [2296, 2200, 4495, 1, 190],
  arco: [3324, 3438, 6498, 12, 0],
  frangente: [1715, 1632, 3346, 1, 164],
  costa: [2085, 2016, 4104, -3, 144],
  elicoide: [1975, 1872, 3846, 1, 204],
  catenoide: [1612, 1560, 3172, 0, 104],
  trifoglio: [2376, 2376, 4752, 0, 0],
  interferenza: [3479, 3360, 6838, 1, 236],
  buca: [1749, 1664, 3412, 1, 168],
  membrana: [1793, 1792, 3584, 1, 64],
  vortice: [3521, 3520, 5280, 1, 88],
  profili: [1370, 1224, 1360, 1, 290],
};

test('classic browser bundle reconstructs oriented 3D meshes, including all 43 closed columns', () => {
  assert.throws(() => browser.makeMesh('constructor'), /sconosciuto/);
  for (const [id, expected] of Object.entries(topology)) {
    const mesh = browser.makeMesh(id);
    const { verts, faces, edges } = mesh;
    if (id === 'basalto') {
      assert.deepEqual([mesh.yaw, mesh.pitch, mesh.columns.length], [0.285, 0.36, 43]);
      assert.deepEqual([...new Set(mesh.columns.map(c => c.theme))].sort(), [0, 1, 2, 3, 4, 5]);
      for (const { start, sides } of mesh.columns) {
        for (let k = start; k < start + sides; k++) {
          // Straight sides and a level top.
          assert.deepEqual([...verts[k].slice(0, 2)], [...verts[k + sides].slice(0, 2)]);
          assert.equal(verts[k + sides][2], verts[start + sides][2]);
        }
      }
    }
    assert.ok(
      verts.every(v => v.length === 3 && v.every(Number.isFinite)),
      id,
    );
    assert.ok(
      verts.some(v => v[2] > 0.01),
      id,
    );
    const directed = new Set();
    const key = (a, b) => a * verts.length + b;
    for (const face of faces) {
      assert.ok(face.length === 3 || face.length === 4, id);
      for (let i = 0; i < face.length; i++) {
        const a = face[i],
          b = face[(i + 1) % face.length];
        assert.ok(verts[a] && a !== b && !directed.has(key(a, b)), id);
        directed.add(key(a, b));
      }
    }
    let boundary = 0;
    for (const edge of directed) {
      if (!directed.has(key(edge % verts.length, Math.floor(edge / verts.length)))) boundary++;
    }
    for (const [a, b, type] of edges) {
      assert.ok(directed.has(key(a, b)) || directed.has(key(b, a)), id);
      assert.ok([1, 2, 3].includes(type), id);
    }
    const euler = verts.length - (directed.size + boundary) / 2 + faces.length;
    assert.deepEqual([verts.length, faces.length, edges.length, euler, boundary], expected, id);
  }
});

test('changing vortex depth preserves a single smooth funnel with a finite central minimum', () => {
  for (const depth of [1.25, 3.85, 5.25]) {
    const { verts, faces } = browser.makeMesh('vortice', depth);
    const centre = verts.findIndex(([x, y]) => x === 0 && y === 0);
    assert.ok(centre >= 0);
    assert.equal(verts[centre][2], 1.4 - depth);
    assert.ok(verts.every(([, , z], i) => i === centre || z > verts[centre][2]));
    for (const face of faces) {
      const [[x, y], [a, b], [c, d]] = face.map(i => verts[i]);
      assert.ok((a - x) * (d - y) > (b - y) * (c - x), 'the surface folds over or degenerates');
    }
  }
});

test('each model is visible, responds to a different camera and returns to the same pixels', () => {
  const width = 186,
    height = 114;
  for (const id of Object.keys(topology)) {
    const mesh = browser.makeMesh(id);
    const view = yaw => raster(mesh, width, height, yaw, mesh.pitch);
    const pixels = view(mesh.yaw),
      turned = view(mesh.yaw + 0.59);
    let visible = 0,
      changed = 0;
    for (let i = 1; i < pixels.length; i += 4) {
      if (pixels[i] > 38) visible++;
      if (Math.abs(pixels[i] - turned[i]) > 8) changed++;
    }
    assert.ok(visible > width * height * 0.025 && changed > width * height * 0.02, id);
    assert.ok(Buffer.from(view(mesh.yaw)).equals(Buffer.from(pixels)), id);
  }
});

test('the drawing masks a line behind a face unless transparent mode is active', () => {
  const mesh = {
    verts: [
      [-1, 0, -1],
      [1, 0, -1],
      [1, 0, 1],
      [-1, 0, 1],
      [-1, 1, 0],
      [1, 1, 0],
    ],
    faces: [[0, 1, 2, 3]],
    edges: [[4, 5, 3]],
  };
  const green = style => raster(mesh, 120, 100, 0, 0, style)[4 * (120 * 50 + 60) + 1];
  assert.ok(green(2) > green(0) + 25);
});

test('PNG posters have valid chunks and exactly match a fresh render of their models', () => {
  const renders = [
    { id: 'geologia', folder: 'didattica', create: geologyWorld, size: [geologyPoster.width, geologyPoster.height] },
    { id: 'gaia', folder: 'didattica', create: gaiaWorld, size: [gaiaPoster.width, gaiaPoster.height] },
    ...Object.keys(topology).map(id => ({ id, folder: 'maglie', create: () => browser.makeMesh(id) })),
    ...profile.catalog
      .filter(m => m.chapter)
      .map(m => ({
        id: m.id.slice('profilo-'.length),
        folder: 'profilo',
        create: () => profileViewer.make(m.id),
        size: [m.width, m.height],
      })),
  ];
  assert.equal(posters.size, renders.length);
  for (const { id, folder, create, size } of renders) {
    const png = posters.get('media/images/' + folder + '/' + id + '.png');
    const [w, h] = size || (id === 'basalto' ? [1350, 780] : id === 'profili' ? [1000, 140] : [720, 480]);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', id);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], id);
    const data = [];
    for (let offset = 8; offset < png.length; ) {
      const end = offset + 8 + png.readUInt32BE(offset);
      assert.equal(crc32(png.subarray(offset + 4, end)), png.readUInt32BE(end), id);
      if (png.toString('ascii', offset + 4, offset + 8) === 'IDAT') data.push(png.subarray(offset + 8, end));
      offset = end + 4;
    }
    const raw = inflateSync(Buffer.concat(data)),
      stride = w * 4;
    const mesh = create();
    const pixels = Buffer.from(raster(mesh, w, h, mesh.yaw, mesh.pitch));
    assert.equal(raw.length, (stride + 1) * h, id);
    for (let y = 0; y < h; y++) {
      const start = y * (stride + 1);
      assert.equal(raw[start], 0, id);
      assert.ok(raw.subarray(start + 1, start + stride + 1).equals(pixels.subarray(y * stride, (y + 1) * stride)), id);
    }
  }
});

test('the profile viewer constructs each model independently in a new orientation', () => {
  assert.deepEqual(
    Array.from(profileViewer.catalog, m => m.id),
    profileModels.map(m => m.id),
  );
  assert.throws(() => profileViewer.make('profilo-constructor'));
  for (const { id } of profile.catalog) {
    const m = profileViewer.make(id);
    assert.ok(m.verts.flat().every(Number.isFinite), id);
    assert.ok(
      m.faces.every(f => f.every(i => m.verts[i])),
      id,
    );
    assert.ok(
      m.edges.every(([a, b]) => m.verts[a] && m.verts[b]),
      id,
    );
    const render = yaw => Buffer.from(raster(m, 112, 112, yaw, m.pitch));
    assert.ok(!render(m.yaw).equals(render(m.yaw + 0.47)), id);
  }
});
