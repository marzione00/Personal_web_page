import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateMediaBuffer } from '../src/media.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  dest = path.join(root, 'public/media/docs/CV_Marzio_De_Corato.pdf');
for (const part of ['public', 'public/media', 'public/media/docs', 'public/media/docs/CV_Marzio_De_Corato.pdf']) {
  const p = path.join(root, part);
  if (fs.existsSync(p) && fs.lstatSync(p).isSymbolicLink()) throw Error('Destinazione CV con link simbolico');
}
const candidates = process.argv[2]
  ? [path.resolve(process.argv[2])]
  : ['CV.pdf', 'CV(1).pdf'].map(n => path.join(root, n)).filter(f => fs.existsSync(f));
if (!candidates.length && fs.existsSync(dest)) candidates.push(dest);
if (!candidates.length) {
  console.error(
    'CV originale mancante: carica CV.pdf nella radice del repository. Il vecchio CV non viene sostituito al documento richiesto.',
  );
  process.exit(1);
}
let bytes, digest;
for (const f of candidates) {
  const st = fs.lstatSync(f);
  if (!st.isFile() || st.isSymbolicLink() || st.size > 25 * 1024 * 1024) throw Error('CV non regolare o troppo grande');
  const b = fs.readFileSync(f);
  validateMediaBuffer(f, b);
  const h = createHash('sha256').update(b).digest('hex');
  if (h === 'b35e0d762349293ab0b0a657bbf48167026aaf96302be143ec6d64718205fd68')
    throw Error('È la vecchia ricostruzione, non il CV originale richiesto.');
  if (digest && h !== digest) throw Error('Due PDF del CV diversi: conservarne uno solo.');
  digest = h;
  bytes = b;
}
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, bytes);
fs.rmSync(path.join(root, 'public/media/docs/CV_Marzio_De_Corato_versione_web.pdf'), { force: true });
if (createHash('sha256').update(fs.readFileSync(dest)).digest('hex') !== digest) throw Error('Copia PDF non conforme');
console.log(
  JSON.stringify(
    {
      file: 'public/media/docs/CV_Marzio_De_Corato.pdf',
      bytes: bytes.length,
      sha256: digest,
      operation: 'Byte-identical copy, not a regenerated CV or malware certification.',
    },
    null,
    2,
  ),
);
