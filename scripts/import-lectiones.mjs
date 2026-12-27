/** Riporta nel sito l'elenco delle dispense di Ars Computandi Quantica · Lectiones.
 *
 *    npm run import:lectiones -- ../ars_computandi_quantica_lectiones
 *
 * Dal catalogo delle lezioni arrivano indirizzi, pagine e peso dei PDF, in content/study-guide.json. Titoli dei capitoli,
 * tracce e preparazione restano quelli scritti lì: di ogni capitolo si controlla la pagina. Un modulo nuovo va prima
 * descritto, come spiega docs/MATERIALI_DIDATTICI.md. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const fail = message => {
  throw Error('Lectiones: ' + message);
};
const source = path.resolve(process.argv[2] || fail('indicare la cartella della repository delle lezioni')),
  file = path.resolve('content/study-guide.json'),
  guide = JSON.parse(fs.readFileSync(file, 'utf8')),
  text = fs.readFileSync(path.join(source, 'sito/catalogo.js'), 'utf8'),
  catalogue = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)),
  git = (...args) => execFileSync('git', ['-C', source, ...args], { encoding: 'utf8' }).trim();

const described = new Map(guide.modules.map(m => [Number(m.id.slice(-2)), m]));
for (const { numero, titolo, pdf, inglese, pagine, titoli } of catalogue.moduli) {
  const entry = described.get(numero) || fail(`il modulo ${numero}, «${titolo}», non è ancora descritto nel sito`);
  if (titoli?.length !== pagine) fail(`modulo ${numero}: indice delle pagine incompleto`);
  const late = entry.chapters.filter(c => c.page > pagine);
  if (late.length) fail(`modulo ${numero}: capitoli oltre l'ultima pagina: ${late.map(c => c.title).join(', ')}`);
  entry.pdf = { it: pdf, en: inglese.pdf };
  entry.pages = pagine;
  entry.bytes = Object.fromEntries(
    Object.entries(entry.pdf).map(([l, f]) => [l, fs.statSync(path.join(source, f)).size]),
  );
}
if (described.size !== catalogue.moduli.length) fail('nel sito ci sono moduli che le lezioni non hanno più');
guide.source = { commit: git('rev-parse', '--short', 'HEAD'), date: git('log', '-1', '--format=%cs') };
fs.writeFileSync(file, JSON.stringify(guide, null, 2) + '\n');
console.log(`Lectiones ${guide.source.commit}: ${catalogue.moduli.length} moduli`);
