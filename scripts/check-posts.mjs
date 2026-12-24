/** Controlla gli articoli del Blog e ne stampa il quadro: npm run check:posts
 *  Gli errori fermano la pubblicazione; gli avvisi segnalano ciò che conviene completare. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { articleMarkdown, imageSize } from '../src/article-markdown.mjs';
import { scientificArticle } from '../src/scientific-articles.mjs';
import { articleReading } from '../src/paths.mjs';
import { filterKey } from '../src/blog.mjs';
import { placeholder } from './new-post.mjs';

const heavy = 600_000,
  wide = 2400;

/** True when the metadata of an image carry a position (EXIF tag 0x8825). */
export function hasPosition(bytes) {
  for (const marker of ['Exif\0\0', 'eXIf', 'EXIF']) {
    const at = bytes.indexOf(marker, 0, 'latin1');
    if (at < 0) continue;
    for (let start = at + 4; start < at + 16 && start + 8 <= bytes.length; start++) {
      const order = bytes.toString('latin1', start, start + 4);
      if (order !== 'II*\0' && order !== 'MM\0*') continue;
      const little = order[0] === 'I';
      const short = offset => (little ? bytes.readUInt16LE(offset) : bytes.readUInt16BE(offset));
      const directory = start + (little ? bytes.readUInt32LE(start + 4) : bytes.readUInt32BE(start + 4));
      if (directory + 2 > bytes.length) return false;
      for (let entry = 0; entry < short(directory) && directory + 14 + entry * 12 <= bytes.length; entry++) {
        if (short(directory + 2 + entry * 12) === 0x8825) return true;
      }
      return false;
    }
  }
  return false;
}

/** The anchors of a page, in order: the two languages must share them. */
export const anchorsOf = html =>
  [...html.replace(/<svg\b[\s\S]*?<\/svg>/g, '').matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const outline = ids => {
  const notes = ids.filter(id => id.startsWith('nota-')).length;
  // The heading of the notes is added by the site, so it is not counted among the author's titles.
  return `titoli ${ids.filter(id => id.startsWith('capitolo-')).length - (notes ? 1 : 0)}, note ${notes}`;
};

/** What to know about the images an article shows: weight, size and position data. */
export function imageNotes(root, body) {
  const notes = [],
    seen = new Set();
  for (const [, name] of String(body || '').matchAll(/!\[[^\]\n]*\]\((media\/[^\s)]+)/g)) {
    const file = path.join(root, 'public', name);
    if (seen.has(name) || !fs.existsSync(file)) continue;
    seen.add(name);
    const bytes = fs.readFileSync(file),
      size = imageSize(bytes);
    if (bytes.length > heavy)
      notes.push(`${name} pesa ${Math.round(bytes.length / 1000)} kB: conviene restare sotto ${heavy / 1000} kB`);
    if (size && size.width > wide) notes.push(`${name} è larga ${size.width} px: ne bastano 1600`);
    if (hasPosition(bytes)) notes.push(`${name} contiene la posizione GPS nei metadati: rimuovila prima di pubblicare`);
  }
  return notes;
}

export function checkPosts(root, today = new Date().toISOString().slice(0, 10)) {
  const errors = [],
    warnings = [],
    rows = [];
  let italian, english;
  try {
    italian = loadContent(root, { preview: true });
    english = loadContent(root, { preview: true, language: 'en' });
  } catch (error) {
    return { errors: ['Contenuti non leggibili: ' + error.message], warnings, rows };
  }
  const translated = new Map(english.posts.map(post => [post.id, post]));
  const source = id =>
    ['content/markdown/posts/' + id + '.md', 'content/posts/' + id + '.json'].find(file =>
      fs.existsSync(path.join(root, file)),
    ) || id;
  const used = name => {
    const counts = new Map();
    for (const post of italian.posts) if (post[name]) counts.set(post[name], (counts.get(post[name]) || 0) + 1);
    return counts;
  };
  const themes = used('theme'),
    formats = used('category');
  const rubrics = new Set(
    JSON.parse(fs.readFileSync(path.join(root, 'content/themes.json'), 'utf8')).themes.flatMap(
      theme => theme.rubrics.it,
    ),
  );

  for (const post of italian.posts) {
    const file = source(post.id),
      warn = text => warnings.push(`${file}: ${text}`);
    const live = !post.draft && !post.demo,
      typeset = Boolean(scientificArticle(post, 'it'));
    // A draft is still being written: what would stop its publication is reported without failing.
    const fail = text => (live ? errors.push(`${file}: ${text}`) : warn('da sistemare prima di pubblicare: ' + text));
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(post.date) ||
      new Date(post.date + 'T00:00:00Z').toISOString().slice(0, 10) !== post.date
    )
      fail('data non valida «' + post.date + '» (formato AAAA-MM-GG)');
    let minutes = 0,
      anchors = null;
    try {
      if (!typeset) articleMarkdown(post.body || '');
      const reading = articleReading(post, italian);
      minutes = reading.minutes;
      anchors = anchorsOf(reading.body);
    } catch (error) {
      fail(error.message);
    }
    if (!typeset && !(post.body || '').trim()) fail('il testo è vuoto');
    if (live) {
      for (const [name, value] of [
        ['title', post.title],
        ['excerpt', post.excerpt],
        ['testo', typeset ? '' : post.body],
      ]) {
        if (String(value || '').includes(placeholder)) fail(`«${name}» contiene ancora il segnaposto ${placeholder}`);
      }
    }
    if (!typeset && /(^|[^\\$])\$[^$\n]+\$/.test((post.body || '').replace(/```[\s\S]*?```/g, '')))
      warn('le formule fra $ non vengono composte: per un testo con formule usa il saggio impaginato (docs/BLOG.md)');
    if (post.excerpt && (post.excerpt.length < 60 || post.excerpt.length > 320))
      warn(`estratto di ${post.excerpt.length} caratteri (consigliati fra 60 e 320)`);
    if (!post.theme) warn('manca «theme»: l’articolo non compare nel filtro per tema');
    else if (!rubrics.has(post.theme))
      warn(`«${post.theme}» non appartiene a nessuno dei sei temi: aggiungilo alle «rubrics» di content/themes.json`);
    if (!post.tags?.length) warn('mancano le parole chiave («tags»)');
    const other = translated.get(post.id);
    if (other?.translationMissing) warn('manca la traduzione inglese: content/markdown/en/posts/' + post.id + '.md');
    else if (other) {
      if (live && [other.title, other.excerpt, other.body].some(value => String(value || '').includes(placeholder)))
        fail('la traduzione inglese contiene ancora il segnaposto ' + placeholder);
      try {
        const version = anchorsOf(articleReading(other, english).body);
        if (anchors && anchors.join() !== version.join())
          fail(
            `la traduzione inglese non segue la struttura dell’originale (italiano: ${outline(anchors)}; inglese: ${outline(version)}). Le due versioni devono avere gli stessi titoli e le stesse note, nello stesso ordine`,
          );
      } catch (error) {
        fail(error.message);
      }
    }
    if (!typeset)
      for (const note of imageNotes(root, post.body + '\n' + (other?.translationMissing ? '' : other?.body || '')))
        warn(note);
    const status = post.demo ? 'esempio' : post.draft ? 'bozza' : post.date > today ? 'dal ' + post.date : 'pubblicato';
    rows.push({
      date: post.date,
      status,
      english: other?.translationMissing ? 'no' : 'sì',
      minutes,
      kind: typeset ? 'impaginato' : 'Markdown',
      id: post.id,
    });
  }
  const keys = new Map();
  for (const name of themes.keys()) keys.set(filterKey(name), [...(keys.get(filterKey(name)) || []), name]);
  for (const names of keys.values())
    if (names.length > 1) errors.push('Temi che differiscono solo per maiuscole o accenti: ' + names.join(', '));
  const tally = counts => [...counts].map(([name, number]) => `${name} (${number})`).join(', ');
  return {
    errors,
    warnings,
    rows: rows.sort((a, b) => b.date.localeCompare(a.date)),
    formats: tally(formats),
    themes: tally(themes),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { errors, warnings, rows, formats, themes } = checkPosts(fileURLToPath(new URL('../', import.meta.url)));
  const width = Math.max(10, ...rows.map(row => row.status.length));
  console.log(['Data      ', 'Stato'.padEnd(width), 'EN', 'Min', 'Testo     ', 'Articolo'].join('  '));
  for (const row of rows)
    console.log(
      [
        row.date,
        row.status.padEnd(width),
        row.english.padEnd(2),
        String(row.minutes).padStart(3),
        row.kind.padEnd(10),
        row.id,
      ].join('  '),
    );
  for (const text of warnings) console.log('Avviso  ' + text);
  for (const text of errors) console.error('Errore  ' + text);
  console.log(`Formati: ${formats}\nTemi: ${themes}`);
  console.log(`${rows.length} articoli, ${errors.length} errori, ${warnings.length} avvisi.`);
  if (errors.length) process.exitCode = 1;
}
