import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const geometry = new URL('../public/geometry/', import.meta.url);
const context = { window: {}, ArrayBuffer, DataView, Float32Array, Int16Array, Uint8Array, Uint16Array };
vm.runInNewContext(fs.readFileSync(new URL('../assets/geometry-viewer.js', geometry), 'utf8'), context);
const { decode, sectionGrid } = context.window.MDCGeometry;

test('surface rulings stay on their source triangles for every model and preset', () => {
  for (const file of fs.readdirSync(new URL('scenes/', geometry))) {
    const bytes = fs.readFileSync(new URL('scenes/' + file, geometry));
    const model = decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const { points, offsets } = sectionGrid(model, file.replace('.bin', ''));
    assert.equal(points.length === 0, Boolean(model.fractal), file);
    assert.equal(offsets.length, model.ix.length / 3 + 1);
    assert.equal(offsets[offsets.length - 1], points.length);
    for (let i = 0; i < offsets.length - 1; i++) {
      assert.equal((offsets[i + 1] - offsets[i]) % 6, 0);
      if (offsets[i] === offsets[i + 1]) continue;
      const coords = [0, 1, 2].map(j => model.p.subarray(3 * model.ix[i * 3 + j], 3 * model.ix[i * 3 + j] + 3));
      const [a, b, c] = coords,
        u = b.map((x, k) => x - a[k]),
        v = c.map((x, k) => x - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let j = offsets[i]; j < offsets[i + 1]; j += 3) {
        const distance = n.reduce((sum, nk, k) => sum + nk * (points[j + k] - a[k]), 0);
        assert.ok(Math.abs(distance) < 1e-6, file);
      }
    }
  }
});
