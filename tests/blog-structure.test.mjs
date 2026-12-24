import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/content.mjs';
import { markdown } from '../src/safety.mjs';
import { articleMarkdown as renderMarkdown, imageSize } from '../src/article-markdown.mjs';
import { scientificArticle } from '../src/scientific-articles.mjs';
import { blogIndex as renderIndex, filterKey, longDate } from '../src/blog.mjs';
import { newPost, slugFor, placeholder } from '../scripts/new-post.mjs';
import { checkPosts, hasPosition, anchorsOf, imageNotes } from '../scripts/check-posts.mjs';
import { flatHtml } from './flat.mjs';
const articleMarkdown = (...args) => flatHtml(renderMarkdown(...args));
const blogIndex = data => flatHtml(renderIndex(data));

const root = fileURLToPath(new URL('../', import.meta.url));
const count = (text, pattern) => (text.match(pattern) || []).length;

// The tests below use texts and articles written here, not the published ones:
// a new article, a new year or a new format must never make them fail.
const article = (id, date, category, theme, more = {}) => ({
  id,
  date,
  category,
  theme,
  title: 'Titolo di ' + id,
  subtitle: '',
  excerpt: 'Estratto di ' + id + '.',
  tags: [],
  pdf: '',
  draft: false,
  body: '# Sezione\n\nUn paragrafo di prova.',
  ...more,
});

test('the constructs of the first renderer keep their markup', () => {
  const text = [
    '# Sezione',
    '',
    'Un paragrafo con **grassetto**, *corsivo*, `codice` e un [collegamento](https://example.org/).',
    'Seconda riga dello stesso paragrafo.',
    '',
    '## Altra sezione',
    '',
    '### Sottosezione',
    '',
    '- primo',
    '- secondo',
    '* terzo',
    '',
    '> Una citazione.',
    '',
    '```',
    'const a = 1 < 2;',
    '```',
    '',
    'Un’immagine nel testo: ![Schema](media/images/posts/prova/schema.png)',
    '',
    '1984. Una frase che comincia con un anno.',
    '',
    '<b>HTML</b> & simboli',
  ].join('\n');
  assert.equal(articleMarkdown(text), markdown(text));
  assert.ok(markdown(text).includes('<img src="media/images/posts/prova/schema.png" alt="Schema"'));
});

test('numbered lists, tables, captioned figures and notes become structured markup', () => {
  const html = articleMarkdown(
    [
      '# Misure',
      '',
      '1. primo',
      '2. secondo',
      '',
      '| Grandezza | Valore |',
      '|---|---:|',
      '| massa | 3 |',
      '',
      '![Schema](media/images/posts/prova/schema.png "Lo *schema* della prova")',
      '',
      'Un dato[^a], un altro[^b] e di nuovo il primo[^a].',
      '',
      '[^a]: Prima fonte.',
      '[^b]: Seconda fonte.',
    ].join('\n'),
    { sizeOf: () => ({ width: 640, height: 360 }) },
  );
  assert.ok(html.startsWith('<h2>Misure</h2><ol><li>primo</li><li>secondo</li></ol>'));
  assert.ok(
    html.includes(
      '<div class="table-wrap"><table><thead><tr><th scope="col">Grandezza</th><th scope="col" class="number">Valore</th></tr></thead><tbody><tr><td>massa</td><td class="number">3</td></tr></tbody></table></div>',
    ),
  );
  assert.ok(
    html.includes(
      '<figure class="article-figure"><img src="media/images/posts/prova/schema.png" alt="Schema" width="640" height="360" loading="lazy" decoding="async"><figcaption>Lo <em>schema</em> della prova</figcaption></figure>',
    ),
  );
  assert.equal(count(html, /id="rimando-\d"/g), 2, 'each note is the target of one return link');
  assert.equal(count(html, /href="#nota-1"/g), 2);
  assert.ok(
    html.endsWith(
      '<section class="article-notes"><h2>Note</h2><ol><li id="nota-1">Prima fonte. <a class="note-back" href="#rimando-1" aria-label="Torna al testo">↩</a></li><li id="nota-2">Seconda fonte. <a class="note-back" href="#rimando-2" aria-label="Torna al testo">↩</a></li></ol></section>',
    ),
  );
  assert.match(
    articleMarkdown('Testo[^a].\n\n[^a]: Fonte.', { language: 'en' }),
    /aria-label="Note 1".*<h2>Notes<\/h2>.*aria-label="Back to the text"/,
  );
});

test('a sentence that opens with a year is not mistaken for a list', () => {
  assert.equal(
    articleMarkdown('1984. Un romanzo.\n\nPoi:\n2. non è un elenco'),
    '<p>1984. Un romanzo.</p><p>Poi: 2. non è un elenco</p>',
  );
});

test('content that cannot be published stops with a message the author can act on', () => {
  const size = () => ({ width: 1, height: 1 });
  assert.throws(() => articleMarkdown('Testo[^x].'), /Rimando a una nota senza testo: \[\^x\]/);
  assert.throws(() => articleMarkdown('Testo.\n\n[^x]: Mai citata.'), /Nota mai richiamata nel testo: \[\^x\]/);
  assert.throws(() => articleMarkdown('A[^x].\n\n[^x]: Uno.\n[^x]: Due.'), /Nota definita due volte/);
  assert.throws(() => articleMarkdown('| a | b |\n|---|---|\n| 1 |'), /Riga di tabella con 1 celle, attese 2/);
  assert.throws(
    () => articleMarkdown('![x](https://example.org/a.png "y")', { sizeOf: size }),
    /Percorso della figura non ammesso/,
  );
  assert.throws(
    () => articleMarkdown('![x](media/images/posts/assente/figura.png "y")'),
    /Immagine assente: public\/media\/images\/posts\/assente\/figura\.png/,
  );
  assert.equal(articleMarkdown('<script>alert(1)</script>'), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
});

test('image sizes are read from PNG, JPEG and WebP headers', () => {
  const png = Buffer.alloc(33);
  png.writeUInt32BE(0x89504e47, 0);
  png.writeUInt32BE(1350, 16);
  png.writeUInt32BE(780, 20);
  assert.deepEqual(imageSize(png), { width: 1350, height: 780 });
  // JPEG: an application segment, then the frame header with height and width.
  const jpeg = Buffer.alloc(24);
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08]).copy(jpeg);
  jpeg.writeUInt16BE(2048, 13);
  jpeg.writeUInt16BE(1274, 15);
  assert.deepEqual(imageSize(jpeg), { width: 1274, height: 2048 });
  const webp = kind => {
    const bytes = Buffer.alloc(32);
    bytes.write('RIFF', 0, 'latin1');
    bytes.write('WEBP', 8, 'latin1');
    bytes.write(kind, 12, 'latin1');
    return bytes;
  };
  const extended = webp('VP8X');
  extended.writeUIntLE(479, 24, 3);
  extended.writeUIntLE(771, 27, 3);
  const lossy = webp('VP8 ');
  lossy.writeUInt16LE(480, 26);
  lossy.writeUInt16LE(772, 28);
  const lossless = webp('VP8L');
  lossless.writeUInt32LE(479 | (771 << 14), 21);
  for (const bytes of [extended, lossy, lossless]) assert.deepEqual(imageSize(bytes), { width: 480, height: 772 });
  assert.equal(imageSize(Buffer.from('non è una immagine')), null);
});

test('an essay typeset in advance is recognised by its file, not by a list in the code', () => {
  const source = fs.readFileSync(path.join(root, 'src/scientific-articles.mjs'), 'utf8');
  const files = fs
    .readdirSync(path.join(root, 'src/scientific-articles'))
    .filter(name => name.endsWith('.html') && !name.endsWith('.en.html'))
    .map(name => name.slice(0, -5));
  assert.ok(files.length > 0);
  for (const id of files) {
    assert.equal(
      scientificArticle({ id }, 'it'),
      fs.readFileSync(path.join(root, 'src/scientific-articles', id + '.html'), 'utf8'),
      id,
    );
    const english = path.join(root, 'src/scientific-articles', id + '.en.html');
    assert.equal(
      scientificArticle({ id }, 'en'),
      fs.readFileSync(
        fs.existsSync(english) ? english : path.join(root, 'src/scientific-articles', id + '.html'),
        'utf8',
      ),
      id + ' en',
    );
  }
  assert.doesNotMatch(source, /\]\.includes\(post\.id\)/);
  assert.equal(scientificArticle({ id: 'la-guerra-delle-false-percezioni' }, 'it'), null);
  assert.throws(() => scientificArticle({ id: '../segreto' }, 'it'), /ID non valido/);
});

test('the blog index puts the newest article in evidence and groups the others by year', () => {
  for (const language of ['it', 'en']) {
    const data = loadContent(root, { language }),
      html = blogIndex(data);
    assert.equal(count(html, /data-blog-item/g), data.posts.length);
    assert.equal(count(html, /class="blog-feature"/g), 1);
    assert.ok(html.indexOf('articolo-' + data.posts[0].id + '.html') < html.indexOf('data-blog-year'), 'newest first');
    const years = [...new Set(data.posts.slice(1).map(post => post.date.slice(0, 4)))];
    assert.deepEqual(
      [...html.matchAll(/<h2 id="blog-(\d{4})">/g)].map(match => match[1]),
      years,
    );
    const themes = [...new Set(data.posts.map(post => post.theme).filter(Boolean))];
    assert.deepEqual(
      [...html.matchAll(/<option value="([a-z0-9-]+)">/g)].map(match => match[1]),
      themes.length > 1 ? themes.map(filterKey) : [],
    );
    assert.ok(html.includes(language === 'en' ? `${data.posts.length} articles` : `${data.posts.length} articoli`));
    assert.ok(html.includes(longDate(data.posts[0].date, language)));
    assert.doesNotMatch(html, /\sstyle=|\son[a-z]+=/);
  }
});

test('a new format, theme or year appears in the index without touching the templates', () => {
  const data = loadContent(root);
  data.posts = [
    article('uno', '2026-11-02', 'Saggi', 'Forme e natura'),
    article('due', '2026-10-01', 'Saggi', 'Forme e natura'),
  ];
  const plain = blogIndex(data);
  assert.doesNotMatch(
    plain,
    /class="blog-formats"|id="blog-theme"|data-blog-tools/,
    'one format and one theme need no choice',
  );
  assert.ok(plain.includes('<output class="blog-count" data-blog-count>2 articoli</output>'));
  data.posts = [article('solo', '2026-11-02', 'Saggi', '')];
  assert.match(blogIndex(data), /data-blog-count>1 articolo<\/output>.*class="blog-feature"/);
  assert.doesNotMatch(blogIndex(data), /data-blog-year/);

  data.posts = [
    article('nota-di-prova', '2027-01-15', 'Note', 'Città & reti', {
      title: 'Nota <di> prova',
      tags: ['Mappe'],
      pdf: 'media/docs/nota.pdf',
    }),
    article('uno', '2026-11-02', 'Saggi', 'Forme e natura', { pdf: 'media/docs/uno.pdf' }),
    article('due', '2026-10-01', 'Saggi', 'Forme e natura'),
    article('zero', '2025-03-09', 'Saggi', ''),
  ];
  const html = blogIndex(data);
  assert.ok(
    html.includes(
      '<button type="button" data-format="note" aria-pressed="false">Note</button><button type="button" data-format="saggi" aria-pressed="false">Saggi</button>',
    ),
  );
  assert.ok(
    html.includes(
      '<option value="citta-reti">Città &amp; reti</option><option value="forme-e-natura">Forme e natura</option></select>',
    ),
  );
  assert.ok(html.includes('<h2><a href="articolo-nota-di-prova.html">Nota &lt;di&gt; prova</a></h2>'));
  assert.ok(html.includes('class="blog-feature" data-blog-item data-format="note" data-theme="citta-reti"'));
  assert.ok(
    html.includes('<ul class="blog-tags"><li>Mappe</li></ul><p class="blog-feature-theme">Tema: Città &amp; reti</p>'),
  );
  assert.deepEqual(
    [...html.matchAll(/<h2 id="blog-(\d{4})">/g)].map(match => match[1]),
    ['2026', '2025'],
  );
  assert.equal(count(html, /class="blog-row"/g), 3);
  assert.equal(count(html, /<span>PDF disponibile<\/span>/g), 1, 'the row with a PDF says so');
  assert.ok(
    html.includes(
      'data-format="saggi" data-theme=""><p class="blog-when"><time datetime="2025-03-09">9 marzo 2025</time>',
    ),
  );
  assert.equal(longDate('2027-01-15'), '15 gennaio 2027');
  assert.equal(longDate('2027-01-15', 'en'), '15 January 2027');
  assert.equal(filterKey('Sicurezza e strategia'), 'sicurezza-e-strategia');
});

test('the scaffold writes drafts that stay out of the site until they are finished', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'nuovo-articolo-'));
  try {
    fs.mkdirSync(path.join(folder, 'content/markdown/posts'), { recursive: true });
    fs.mkdirSync(path.join(folder, 'content/markdown/en/posts'), { recursive: true });
    fs.writeFileSync(
      path.join(folder, 'content/markdown/posts/vecchio.md'),
      '---\ntitle: Vecchio\ncategory: Saggi\ntheme: Forme e natura\n---\n',
    );
    fs.writeFileSync(
      path.join(folder, 'content/markdown/en/posts/vecchio.md'),
      '---\ntitle: Old\ncategory: Essays\ntheme: Forms and nature\n---\n',
    );
    const made = newPost(
      folder,
      ['L’entropia e il caffè: una prova', '--en', 'Entropy and coffee', '--theme', 'Forme e natura'],
      '2026-12-24',
    );
    assert.equal(made.id, 'lentropia-e-il-caffe-una-prova');
    assert.deepEqual(made.written, [
      'content/markdown/posts/lentropia-e-il-caffe-una-prova.md',
      'content/markdown/en/posts/lentropia-e-il-caffe-una-prova.md',
    ]);
    const italian = fs.readFileSync(path.join(folder, made.written[0]), 'utf8'),
      english = fs.readFileSync(path.join(folder, made.written[1]), 'utf8');
    assert.match(
      italian,
      /^---\ntitle: L’entropia e il caffè: una prova\nsubtitle: \ndate: 2026-12-24\ncategory: Saggi\ntheme: Forme e natura\ntags: \nexcerpt: DA SCRIVERE: .+\ndraft: true\n---\n\n# Prima sezione\n/,
    );
    assert.match(english, /^---\ntitle: Entropy and coffee\nsubtitle: \ncategory: Essays\ntheme: Forms and nature\n/);
    assert.ok(italian.includes(placeholder) && english.includes(placeholder));
    assert.throws(() => newPost(folder, ['L’entropia e il caffè: una prova']), /Esiste già un articolo/);
    assert.throws(() => newPost(folder, []), /Indica il titolo/);
    assert.throws(() => newPost(folder, ['Titolo', '--data', '2026']), /Opzione sconosciuta/);
    assert.throws(() => newPost(folder, ['Titolo', '--date', '24/12/2026']), /Data non valida/);
    assert.equal(slugFor('  Città, reti & «nodi»  '), 'citta-reti-nodi');
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('no published article carries an error or an unfinished placeholder', () => {
  const { errors, rows } = checkPosts(root);
  assert.deepEqual(errors, []);
  assert.equal(rows.length, loadContent(root, { preview: true }).posts.length);
  assert.ok(rows.every((row, index) => index === 0 || rows[index - 1].date >= row.date));
});

test('the checker compares the anchors of the two languages and reads position data', () => {
  assert.deepEqual(
    anchorsOf(
      '<h2 id="capitolo-1">A</h2><svg><g id="interno"/></svg><sup><a id="rimando-1">1</a></sup><li id="nota-1">',
    ),
    ['capitolo-1', 'rimando-1', 'nota-1'],
  );
  const metadata = (tag, little = true) => {
    const bytes = Buffer.alloc(40);
    bytes.write('Exif\0\0' + (little ? 'II*\0' : 'MM\0*'), 4, 'latin1');
    if (little) {
      bytes.writeUInt32LE(8, 14);
      bytes.writeUInt16LE(1, 18);
      bytes.writeUInt16LE(tag, 20);
    } else {
      bytes.writeUInt32BE(8, 14);
      bytes.writeUInt16BE(1, 18);
      bytes.writeUInt16BE(tag, 20);
    }
    return bytes;
  };
  assert.equal(hasPosition(metadata(0x8825)), true);
  assert.equal(hasPosition(metadata(0x8825, false)), true);
  assert.equal(hasPosition(metadata(0x010f)), false, 'the camera maker is not a position');
  assert.equal(hasPosition(Buffer.from('nessun metadato')), false);
});

test('heavy, oversized or geolocated images are pointed out before publication', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'immagini-')),
    images = path.join(folder, 'public/media/images/posts/prova');
  try {
    fs.mkdirSync(images, { recursive: true });
    const png = (width, height, length) => {
      const bytes = Buffer.alloc(length);
      bytes.writeUInt32BE(0x89504e47, 0);
      bytes.writeUInt32BE(width, 16);
      bytes.writeUInt32BE(height, 20);
      return bytes;
    };
    const photo = png(3000, 2000, 700_000);
    photo.write('eXIfMM\0*', 100, 'latin1');
    photo.writeUInt32BE(8, 108);
    photo.writeUInt16BE(1, 112);
    photo.writeUInt16BE(0x8825, 114);
    fs.writeFileSync(path.join(images, 'foto.png'), photo);
    fs.writeFileSync(path.join(images, 'schema.png'), png(1600, 900, 40_000));
    const notes = imageNotes(
      folder,
      [
        '![a](media/images/posts/prova/foto.png "Uno")',
        '![b](media/images/posts/prova/schema.png "Due")',
        'Ancora ![a](media/images/posts/prova/foto.png)',
        '![c](media/images/posts/prova/assente.png "Tre")',
      ].join('\n\n'),
    );
    assert.deepEqual(
      notes.map(note => note.replace('media/images/posts/prova/', '')),
      [
        'foto.png pesa 700 kB: conviene restare sotto 600 kB',
        'foto.png è larga 3000 px: ne bastano 1600',
        'foto.png contiene la posizione GPS nei metadati: rimuovila prima di pubblicare',
      ],
    );
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('the guide names the commands and paths that exist', () => {
  const guide = fs.readFileSync(path.join(root, 'docs/BLOG.md'), 'utf8'),
    scripts = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts;
  for (const command of ['new:post', 'check:posts', 'preview:editorial', 'serve']) {
    assert.ok(scripts[command], command);
    assert.ok(guide.includes('npm run ' + command), command);
  }
  for (const folder of [
    'content/markdown/posts',
    'content/markdown/en/posts',
    'src/scientific-articles',
    'public/media/images',
  ])
    assert.ok(fs.existsSync(path.join(root, folder)) && guide.includes(folder), folder);
  assert.ok(guide.includes(placeholder));
});
