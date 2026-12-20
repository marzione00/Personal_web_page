import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {crc32, deflateSync} from 'node:zlib';
import {basalto} from '../src/meshes/basalto.mjs';
import {cresta, arco} from '../src/meshes/natura.mjs';
import {costa} from '../src/meshes/costa.mjs';
import {createMeshes} from '../src/meshes/models.mjs';
import {raster} from '../src/meshes/render.mjs';

// PNG RGBA a 8 bit per canale, senza metadati variabili.
function png(width, height, pixels) {
  function uint(value) {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return bytes;
  }
  function chunk(name, data) {
    const body = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([uint(data.length), body, uint(crc32(body))]);
  }
  const stride = 4*width;
  const scanlines = Buffer.alloc((stride+1)*height);
  for (let row = 0; row < height; row++) {
    // Il primo byte di ogni riga è il filtro 0.
    scanlines.set(pixels.subarray(row*stride,(row+1)*stride), row*(stride+1)+1);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(scanlines)),
    chunk('IEND',Buffer.alloc(0))
  ]);
}

export function buildMeshes(root) {
  const score = JSON.parse(readFileSync(join(root,'content','descending-fields-score.json'),'utf8'));
  const notes = score.notes.map(({start,length,midi,amplitude}) => [start,length,midi,amplitude]);
  if (!notes.length || notes.some(note => !note.every(Number.isFinite))) {
    throw new Error('Partitura 3D non valida');
  }
  // Il file classico per il browser usa le stesse funzioni eseguite qui in Node.
  const script = [
    'const makeMesh = (() => {',
    basalto, cresta, arco, costa, createMeshes,
    'return createMeshes(' + JSON.stringify(notes) + ').makeMesh;',
    '})();',
    raster,
    ''
  ].join('\n');
  const {ids, makeMesh} = createMeshes(notes);
  const posters = new Map();
  for (const id of ids) {
    const mesh = makeMesh(id);
    const [w,h] = id === 'basalto' ? [1350,780] : id === 'profili' ? [1000,140] : [720,480];
    const pixels = raster(mesh,w,h,mesh.yaw,mesh.pitch);
    posters.set('media/images/maglie/'+id+'.png', png(w,h,pixels));
  }
  return {script, posters};
}
