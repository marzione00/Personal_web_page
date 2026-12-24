import { buildProfileMeshes } from './profile-meshes.mjs';
import { profileImage } from '../src/profile-models.mjs';
import { crc32, deflateSync } from 'node:zlib';
import { geologyWorld, geologyPoster } from '../src/meshes/geologia.mjs';
import { gaiaWorld, gaiaPoster } from '../src/meshes/gaia.mjs';
import { basalto } from '../src/meshes/basalto.mjs';
import { cresta, arco } from '../src/meshes/natura.mjs';
import { costa } from '../src/meshes/costa.mjs';
import { createMeshes } from '../src/meshes/models.mjs';
import { raster, sheet, span } from '../src/meshes/render.mjs';
import { identities, portraitSize } from '../src/meshes/identity.mjs';

// PNG RGBA a 8 bit per canale, senza metadati variabili.
export function png(width, height, pixels) {
  function uint(value) {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return bytes;
  }
  function chunk(name, data) {
    const body = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([uint(data.length), body, uint(crc32(body))]);
  }
  const stride = 4 * width;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let row = 0; row < height; row++) {
    // Il primo byte di ogni riga è il filtro 0.
    scanlines.set(pixels.subarray(row * stride, (row + 1) * stride), row * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint(width), uint(height), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scanlines)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function buildMeshes() {
  // Il file classico per il browser usa le stesse funzioni eseguite qui in Node.
  const script = [
    'const makeMesh = (() => {',
    basalto,
    cresta,
    arco,
    costa,
    createMeshes,
    'return createMeshes().makeMesh;',
    '})();',
    `const sheet = ${JSON.stringify(sheet)}, span = ${JSON.stringify(span)};`,
    raster,
    '',
  ].join('\n');
  const { ids, makeMesh } = createMeshes();
  const posters = new Map();
  for (const id of ids) {
    const mesh = makeMesh(id);
    const [w, h] = id === 'basalto' ? [1350, 780] : id === 'profili' ? [1000, 140] : [720, 480];
    const pixels = raster(mesh, w, h, mesh.yaw, mesh.pitch);
    posters.set('media/images/maglie/' + id + '.png', png(w, h, pixels));
  }
  for (const { id, create } of identities) {
    const mesh = create();
    const pixels = raster(mesh, portraitSize, portraitSize, mesh.yaw, mesh.pitch);
    posters.set('media/images/identita/' + id + '.png', png(portraitSize, portraitSize, pixels));
  }
  for (const [create, { path, width, height }] of [
    [gaiaWorld, gaiaPoster],
    [geologyWorld, geologyPoster],
  ]) {
    const model = create();
    posters.set(path, png(width, height, raster(model, width, height, model.yaw, model.pitch)));
  }
  const profile = buildProfileMeshes();
  for (const model of profile.catalog) {
    if (!model.chapter) continue;
    const { width: w, height: h } = model;
    const mesh = profile.make(model.id);
    posters.set(profileImage(model), png(w, h, raster(mesh, w, h, mesh.yaw, mesh.pitch)));
  }
  return { script, posters, profile };
}
