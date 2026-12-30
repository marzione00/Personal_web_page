import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateMediaBuffer } from '../src/media.mjs';
// Copies the two editions of the CV from the root to the public folder, byte by byte: screen and print.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  docs = path.join(root, 'public/media/docs');
const editions = [
  { names: ['CV.pdf', 'CV(1).pdf'], file: 'CV_Marzio_De_Corato.pdf', from: process.argv[2] },
  { names: ['CV-stampa.pdf'], file: 'CV_Marzio_De_Corato_stampa.pdf', from: process.argv[3] },
];
const digestOf = bytes => createHash('sha256').update(bytes).digest('hex');
for (const part of [
  'public',
  'public/media',
  'public/media/docs',
  ...editions.map(x => 'public/media/docs/' + x.file),
]) {
  const p = path.join(root, part);
  if (fs.existsSync(p) && fs.lstatSync(p).isSymbolicLink()) throw Error('Destinazione CV con link simbolico');
}
function importEdition({ names, file, from }) {
  const dest = path.join(docs, file);
  const candidates = from ? [path.resolve(from)] : names.map(n => path.join(root, n)).filter(f => fs.existsSync(f));
  if (!candidates.length && fs.existsSync(dest)) candidates.push(dest);
  if (!candidates.length) {
    console.error(`CV mancante: carica ${names[0]} nella radice del repository.`);
    process.exit(1);
  }
  let bytes, digest;
  for (const f of candidates) {
    const st = fs.lstatSync(f);
    if (!st.isFile() || st.isSymbolicLink() || st.size > 25 * 1024 * 1024)
      throw Error('CV non regolare o troppo grande');
    const b = fs.readFileSync(f);
    validateMediaBuffer(f, b);
    const h = digestOf(b);
    if (h === 'b35e0d762349293ab0b0a657bbf48167026aaf96302be143ec6d64718205fd68')
      throw Error('È la vecchia ricostruzione, non il CV originale richiesto.');
    if (digest && h !== digest) throw Error('Due PDF del CV diversi: conservarne uno solo.');
    digest = h;
    bytes = b;
  }
  fs.writeFileSync(dest, bytes);
  if (digestOf(fs.readFileSync(dest)) !== digest) throw Error('Copia PDF non conforme');
  return { file: 'public/media/docs/' + file, bytes: bytes.length, sha256: digest };
}
fs.mkdirSync(docs, { recursive: true });
const files = editions.map(importEdition);
fs.rmSync(path.join(docs, 'CV_Marzio_De_Corato_versione_web.pdf'), { force: true });
const operation = 'Byte-identical copy, not a regenerated CV or malware certification.';
console.log(JSON.stringify({ files, operation }, null, 2));
