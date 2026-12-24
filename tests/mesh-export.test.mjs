import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createMeshes } from '../src/meshes/models.mjs';
import { geometryDialog } from '../src/geometry.mjs';
import { buildProfileMeshes } from '../scripts/profile-meshes.mjs';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const env = { window: {}, ArrayBuffer, Blob, TextEncoder };
vm.runInNewContext(read('src/mesh-export.js'), env);
vm.runInNewContext(read('public/assets/geometry-viewer.js'), env);
const { meshFileBlob: encode } = env;
const quad = {
  verts: [
    [0, 0, 1],
    [2, 0, 1],
    [2, 3, 1],
    [0, 3, 1],
  ],
  faces: [[0, 1, 2, 3]],
};

async function unpack(blob) {
  assert.equal(blob.type, 'model/gltf-binary');
  const b = Buffer.from(await blob.arrayBuffer());
  assert.equal(b.toString('ascii', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(4), 2);
  assert.equal(b.readUInt32LE(8), b.length);
  const size = b.readUInt32LE(12);
  assert.equal(size % 4, 0);
  assert.equal(b.toString('ascii', 16, 20), 'JSON');
  const info = JSON.parse(b.toString('utf8', 20, 20 + size));
  assert.equal(info.asset.version, '2.0');
  assert.equal(info.scenes[info.scene].nodes[0], 0);
  assert.equal(info.nodes[0].mesh, 0);
  assert.equal(info.meshes[0].primitives[0].mode, 4);
  assert.equal(info.materials[0].doubleSided, true);
  const data = b.subarray(28 + size);
  assert.equal(b.readUInt32LE(20 + size), data.length);
  assert.equal(b.readUInt32LE(24 + size), 0x004e4942);
  assert.equal(data.length, info.buffers[0].byteLength);
  for (const view of info.bufferViews) {
    assert.equal(view.byteOffset % 4, 0);
    assert.equal(view.byteLength % 4, 0);
    assert.ok(view.byteOffset + view.byteLength <= data.length);
  }
  const [pos, ix] = info.accessors;
  assert.deepEqual([pos.type, pos.componentType, ix.type, ix.componentType], ['VEC3', 5126, 'SCALAR', 5125]);
  const points = Array.from({ length: pos.count }, (_, i) => [0, 1, 2].map(k => data.readFloatLE(12 * i + 4 * k)));
  for (let k = 0; k < 3; k++) {
    const values = points.map(point => point[k]);
    assert.equal(pos.min[k], Math.min(...values) || 0);
    assert.equal(pos.max[k], Math.max(...values) || 0);
  }
  const indices = Array.from({ length: ix.count }, (_, i) => data.readUInt32LE(info.bufferViews[1].byteOffset + i * 4));
  assert.ok(indices.every(i => i < points.length));
  return { info, points, indices, data };
}

test('OBJ splits a quad into two consistently wound faces with one-based indices', async () => {
  const obj = encode(quad, 'demo', 'obj');
  assert.equal(obj.type, 'model/obj');
  assert.equal(await obj.text(), 'o demo\nv 0 0 1\nv 2 0 1\nv 2 3 1\nv 0 3 1\nf 1 2 3\nf 1 3 4\n');
});

test('binary STL writes normalized normals, positions and zero attribute lengths', async () => {
  const blob = encode(quad, 'demo', 'stl'),
    data = Buffer.from(await blob.arrayBuffer());
  assert.equal(blob.type, 'model/stl');
  assert.equal(data.length, 184);
  assert.equal(data.readUInt32LE(80), 2);
  for (const [i, face] of [
    [0, [0, 1, 2]],
    [1, [0, 2, 3]],
  ]) {
    const offset = 84 + 50 * i;
    const floats = Array.from({ length: 12 }, (_, k) => data.readFloatLE(offset + 4 * k));
    assert.deepEqual(floats, [0, 0, 1, ...face.flatMap(j => quad.verts[j])]);
    assert.equal(data.readUInt16LE(offset + 48), 0);
  }
});

test('GLB preserves handedness when mapping Z up to Y up and uses a green material', async () => {
  const { points, indices, info } = await unpack(encode(quad, 'demo', 'glb'));
  assert.deepEqual(points, [
    [0, 1, -0],
    [2, 1, -0],
    [2, 1, -3],
    [0, 1, -3],
  ]);
  assert.deepEqual(indices, [0, 1, 2, 0, 2, 3]);
  const [r, g, b] = info.materials[0].pbrMetallicRoughness.baseColorFactor;
  assert.ok(g > r && g > b);
});

test('the exported vortex uses the visible depth without modifying the model', async () => {
  const mesh = createMeshes().makeMesh('vortice', 4.75),
    before = JSON.stringify(mesh);
  const { points, indices, info } = await unpack(encode(mesh, 'vortice', 'glb'));
  assert.equal(info.meshes[0].primitives.length, 1);
  assert.doesNotMatch(await encode(mesh, 'vortice', 'obj').text(), /^l /m);
  assert.equal(points.at(-1)[1], Math.fround(1.4 - 4.75));
  assert.equal(
    indices.length,
    mesh.faces.reduce((sum, f) => sum + 3 * (f.length - 2), 0),
  );
  assert.equal(JSON.stringify(mesh), before);
});

test('all 12 profile exports share vertices across faces and explicit mesh lines in OBJ and GLB; STL retains only faces', async () => {
  const { catalog, make } = buildProfileMeshes();
  assert.equal(catalog.length, 12);
  for (const { id } of catalog) {
    const scene = make(id),
      before = JSON.stringify(scene);
    const expected = scene.edges.flatMap(([a, b]) => [a, b]);
    assert.ok(expected.length > 0, id);
    const triangles = scene.faces.reduce((sum, f) => sum + f.length - 2, 0);
    const obj = await encode(scene, id, 'obj').text();
    assert.equal((obj.match(/^v /gm) || []).length, scene.verts.length, id);
    assert.equal((obj.match(/^f /gm) || []).length, triangles, id);
    assert.ok(obj.includes('\ng ' + id + '-maglia\n'), id);
    const lines = Array.from(obj.matchAll(/^l (\d+) (\d+)$/gm), ([, a, b]) => [Number(a) - 1, Number(b) - 1]).flat();
    assert.deepEqual(lines, expected, id);
    const { points, indices, info, data } = await unpack(encode(scene, id, 'glb'));
    const [surface, wire] = info.meshes[0].primitives;
    assert.equal(points.length, scene.verts.length, id);
    assert.equal(indices.length, 3 * triangles, id);
    assert.equal(wire.mode, 1, id);
    assert.equal(wire.attributes.POSITION, surface.attributes.POSITION, id);
    assert.ok(info.materials[wire.material], id);
    const accessor = info.accessors[wire.indices],
      view = info.bufferViews[accessor.bufferView];
    assert.deepEqual([accessor.type, accessor.componentType, view.target], ['SCALAR', 5125, 34963], id);
    assert.equal(view.byteLength, accessor.count * 4, id);
    assert.deepEqual(
      Array.from({ length: accessor.count }, (_, i) => data.readUInt32LE(view.byteOffset + i * 4)),
      expected,
      id,
    );
    assert.equal(encode(scene, id, 'stl').size, 84 + 50 * triangles, id);
    assert.equal(JSON.stringify(scene), before, id);
  }
});

test('all scientific scenes and presets preserve Y up, indices and vertex colours except Julia', async () => {
  const dir = new URL('../public/geometry/scenes/', import.meta.url);
  let n = 0;
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.bin'))) {
    const bytes = fs.readFileSync(new URL(file, dir)),
      id = file.slice(0, -4);
    const scene = env.window.MDCGeometry.decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    if (id === 'julia') {
      for (const format of ['obj', 'stl', 'glb']) assert.throws(() => encode(scene, id, format));
      continue;
    }
    const { points, indices, info, data } = await unpack(encode(scene, id, 'glb'));
    assert.equal(info.nodes[0].name, id);
    assert.deepEqual(indices, Array.from(scene.ix));
    assert.deepEqual(points.flat(), Array.from(scene.p));
    assert.equal(info.meshes[0].primitives[0].attributes.COLOR_0, 2);
    assert.equal(info.accessors[2].normalized, true);
    const start = info.bufferViews[2].byteOffset;
    for (let i = 0; i < points.length; i++) {
      for (let k = 0; k < 3; k++) assert.equal(data[start + i * 4 + k], scene.co[3 * i + k]);
      assert.equal(data[start + i * 4 + 3], 255);
    }
    assert.equal(encode(scene, id, 'stl').size, 84 + (scene.ix.length / 3) * 50);
    n++;
  }
  assert.ok(n >= 27);
  for (const format of ['obj', 'stl', 'glb']) assert.ok(geometryDialog().includes('data-geo-export="' + format + '"'));
});

test('invalid inputs never yield a file', () => {
  for (const format of ['obj', 'glb']) {
    assert.throws(() => encode({ ...quad, edges: [[0, 4, 2]] }, 'profilo-test', format), /Invalid mesh/);
  }
  for (const scene of [
    { ...quad, faces: [[0, 1, 9]] },
    { ...quad, faces: [] },
    { ...quad, verts: [[NaN, 0, 0], ...quad.verts] },
  ]) {
    assert.throws(() => encode(scene, 'demo', 'obj'));
  }
  assert.throws(() => encode(quad, '../name', 'obj'));
  assert.throws(() => encode(quad, 'demo', 'html'));
});

test('the local download uses a temporary link and revokes its URL even after a blocked click', () => {
  for (const blocked of [false, true]) {
    const log = [];
    const link = {
      click() {
        log.push(this.download);
        if (blocked) throw Error('blocked');
      },
      remove() {
        log.push('removed');
      },
    };
    env.document = {
      createElement: () => link,
      body: {
        append() {
          log.push('attached');
        },
      },
    };
    env.URL = {
      createObjectURL(blob) {
        assert.equal(blob.type, 'model/obj');
        return 'blob:demo';
      },
      revokeObjectURL(url) {
        log.push(url);
      },
    };
    let end;
    env.setTimeout = fn => {
      end = fn;
    };
    const action = () => env.window.MDCSaveMeshFile(quad, 'demo', 'obj');
    if (blocked) assert.throws(action, /blocked/);
    else action();
    assert.equal(link.href, 'blob:demo');
    assert.deepEqual(log, ['attached', 'demo.obj', 'removed']);
    end();
    assert.equal(log.at(-1), 'blob:demo');
  }
});
