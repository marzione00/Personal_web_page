// Draws every theme object at its starting view and writes lossless PNG files to a working folder.
// tools/render-object-posters.py turns them into the WebP pictures of the atlas.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { png } from './mesh-posters.mjs';
import { makeObject, objectIds } from '../src/objects/index.mjs';
import { stageFrame, paintStage } from '../src/objects/stage.mjs';

export const posterSize = [1440, 960];
// The pictures are tied to the generators: a change in either asks for new pictures.
export function objectFingerprint() {
  const folder = new URL('../src/objects/', import.meta.url),
    hash = createHash('sha256');
  for (const name of fs
    .readdirSync(folder)
    .filter(f => f.endsWith('.mjs'))
    .sort())
    hash.update(name + '\n').update(fs.readFileSync(new URL(name, folder), 'utf8').replace(/\r\n/g, '\n'));
  return hash.digest('hex');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) throw Error('Indicare una cartella di lavoro.');
  fs.mkdirSync(out, { recursive: true });
  for (const id of objectIds) {
    const scene = makeObject(id),
      [w, h] = posterSize;
    fs.writeFileSync(
      path.join(out, id.slice('oggetto-'.length) + '.png'),
      png(w, h, paintStage(stageFrame(scene, w, h, scene.yaw, scene.pitch))),
    );
  }
  fs.writeFileSync(path.join(out, 'fingerprint'), objectFingerprint());
  console.log(objectIds.length + ' oggetti disegnati.');
}
