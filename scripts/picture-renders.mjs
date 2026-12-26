// Draws every still picture of the solids and writes lossless PNG files, twice as large as they are published, to a
// working folder. tools/render-pictures.py turns them into the WebP pictures of the site.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { png } from './mesh-posters.mjs';
import { makeObject, objectIds } from '../src/objects/index.mjs';
import { solidFrame, paintSolid } from '../src/drawing/solid.mjs';
import { honeycomb, lattice, manifold, manifolds, schwarziteCells, twoValleys } from '../src/drawing/plates.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  read = file => fs.readFileSync(path.join(root, file)),
  json = file => JSON.parse(read(file));

// The pictures are tied to the generators: a change in one of these files asks for new pictures.
export function pictureFingerprint() {
  const hash = createHash('sha256');
  for (const folder of ['src/objects', 'src/drawing'])
    for (const name of fs
      .readdirSync(path.join(root, folder))
      .filter(f => f.endsWith('.mjs'))
      .sort())
      hash.update(name + '\n').update(
        read(folder + '/' + name)
          .toString()
          .replace(/\r\n/g, '\n'),
      );
  return hash.digest('hex');
}

/** Every picture: the file under public/, its size and its scene. */
function* pictures() {
  for (const id of objectIds)
    yield [`media/images/oggetti/${id.slice('oggetto-'.length)}`, 1440, 960, () => makeObject(id)];

  // The didactic models are read by the code of their viewer.
  const window = {};
  vm.runInNewContext(read('public/assets/geometry-viewer.js').toString(), { window, ArrayBuffer });
  const { decode, sceneOf } = window.MDCGeometry;
  for (const { id, scene, file, width, height } of json('public/geometry/manifest.json')) {
    if (id === 'julia') continue;
    yield [
      'geometry/' + file.replace('.webp', ''),
      width,
      height,
      () => {
        const bytes = read('public/geometry/' + scene),
          model = decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
        return { ...sceneOf(model, id).solid, yaw: -model.camera[1], pitch: model.camera[0] };
      },
    ];
  }

  const carbon = json('source-materials/carbon/models.json'),
    p688 = json('source-materials/schwarzite/p688.json').context,
    sheets = key => ({ ...carbon[key], points: carbon[key].points.map(p => p.map(x => x / 3.2)) }),
    cells = (...n) => schwarziteCells(p688, n);
  for (const [name, width, height, make] of [
    ['grafene', 720, 560, () => lattice(honeycomb(false), [-0.3, 0.9])],
    ['nanotubo', 720, 560, () => lattice(honeycomb(true), [0.65, 0.5])],
    ['doppio-strato', 940, 620, () => lattice(sheets('bilayer-nanoflake'), [0.55, 0.5])],
    ['allineati', 720, 520, () => lattice(sheets('bilayer-aligned'), [0, 1.32])],
    ['traslati', 720, 520, () => lattice(sheets('bilayer-nanoflake'), [0, 1.32])],
    ['due-valli', 940, 620, twoValleys],
    ['schwarzite-cella', 720, 560, () => lattice(cells(1, 1, 1), [0.61, 0.39], 0.016)],
    ['schwarzite-reticolo', 720, 560, () => lattice(cells(3, 3, 3), [0.61, 0.39], 0.018)],
    ['schwarzite-pori', 1080, 650, () => ({ ...lattice(cells(3, 2, 2), [0.61, 0.3], 0.018), air: 1.9 })],
  ])
    yield ['media/images/rendered/' + name, width, height, make];
  for (const id of Object.keys(manifolds)) yield ['media/images/manifold-' + id, 800, 640, () => manifold(id)];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) throw Error('Indicare una cartella di lavoro.');
  let count = 0;
  for (const [file, width, height, make] of pictures()) {
    const scene = make(),
      target = path.join(out, file + '.png'),
      [w, h] = [2 * width, 2 * height];
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, png(w, h, paintSolid(solidFrame(scene, w, h, scene.yaw, scene.pitch))));
    count++;
  }
  fs.writeFileSync(path.join(out, 'fingerprint'), pictureFingerprint());
  console.log(count + ' immagini disegnate.');
}
