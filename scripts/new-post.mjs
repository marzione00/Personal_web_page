/** Crea la bozza di un nuovo articolo: npm run new:post -- "Titolo" [--en "English title"]
 *  [--category Saggi] [--theme "Modelli e conoscenza"] [--date 2026-12-24]
 *  Scrive soltanto file di contenuto; l'articolo resta escluso dal sito finché draft è true. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeId } from '../src/safety.mjs';

export const placeholder = 'DA SCRIVERE';

export function slugFor(title) {
  const slug = String(title)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .replace(/-$/, '');
  return safeId(slug);
}

function options(argv) {
  const result = { title: '' };
  for (let index = 0; index < argv.length; index++) {
    const word = argv[index];
    if (!word.startsWith('--')) {
      if (result.title) throw new Error('Un solo titolo: metti il titolo fra virgolette.');
      result.title = word;
      continue;
    }
    const key = word.slice(2);
    if (!['en', 'category', 'theme', 'date'].includes(key)) throw new Error('Opzione sconosciuta: ' + word);
    if (argv[index + 1] === undefined) throw new Error('Manca il valore di ' + word);
    result[key] = argv[++index];
  }
  return result;
}

/** Pairs each Italian category and theme with the English name already used by another article. */
function translations(root) {
  const pairs = {};
  const folder = path.join(root, 'content/markdown/posts'),
    english = path.join(root, 'content/markdown/en/posts');
  const field = (file, name) =>
    fs.existsSync(file)
      ? fs
          .readFileSync(file, 'utf8')
          .match(new RegExp('^' + name + ':\\s*(.+)$', 'm'))?.[1]
          .trim()
      : undefined;
  for (const file of fs.existsSync(folder) ? fs.readdirSync(folder).filter(name => name.endsWith('.md')) : []) {
    for (const name of ['category', 'theme']) {
      const italian = field(path.join(folder, file), name),
        translated = field(path.join(english, file), name);
      if (italian && translated) pairs[name + ':' + italian] = translated;
    }
  }
  return pairs;
}

export function newPost(root, argv, today = new Date().toISOString().slice(0, 10)) {
  const { title, en, category = 'Saggi', theme = '', date = today } = options(argv);
  if (!title.trim()) throw new Error('Indica il titolo: npm run new:post -- "Titolo dell\'articolo"');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    throw new Error('Data non valida (formato AAAA-MM-GG): ' + date);
  const id = slugFor(title),
    written = [];
  const italian = path.join(root, 'content/markdown/posts', id + '.md'),
    english = path.join(root, 'content/markdown/en/posts', id + '.md');
  if (fs.existsSync(italian) || fs.existsSync(path.join(root, 'content/posts', id + '.json')))
    throw new Error('Esiste già un articolo con questo nome: ' + id);
  const head = lines => '---\n' + lines.filter(Boolean).join('\n') + '\n---\n\n';
  fs.writeFileSync(
    italian,
    head([
      'title: ' + title.trim(),
      'subtitle: ',
      'date: ' + date,
      'category: ' + category,
      theme && 'theme: ' + theme,
      'tags: ',
      'excerpt: ' + placeholder + ': due o tre frasi che presentano l’articolo a chi non lo ha letto.',
      'draft: true',
    ]) +
      `# Prima sezione\n\n${placeholder}: il testo dell’articolo. Le sezioni iniziano con #, le sottosezioni con ###.\n`,
    { flag: 'wx' },
  );
  written.push(path.relative(root, italian));
  if (en) {
    const known = translations(root);
    fs.mkdirSync(path.dirname(english), { recursive: true });
    fs.writeFileSync(
      english,
      head([
        'title: ' + en.trim(),
        'subtitle: ',
        'category: ' + (known['category:' + category] || category),
        theme && 'theme: ' + (known['theme:' + theme] || theme),
        'tags: ',
        'excerpt: ' + placeholder + ': two or three sentences that introduce the article.',
      ]) + `# First section\n\n${placeholder}: the English text.\n`,
      { flag: 'wx' },
    );
    written.push(path.relative(root, english));
  }
  return { id, written, figures: 'public/media/images/posts/' + id + '/' };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const root = fileURLToPath(new URL('../', import.meta.url));
    const { id, written, figures } = newPost(root, process.argv.slice(2));
    console.log(`Bozza creata: ${id}\n` + written.map(file => '  ' + file).join('\n'));
    console.log(
      `Figure: ${figures} (PNG, JPEG o WebP)\nAnteprima con le bozze: npm run preview:editorial && npm run serve\nControllo: npm run check:posts\nPer pubblicare: draft: false`,
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
