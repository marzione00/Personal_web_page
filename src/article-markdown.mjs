/** Markdown for articles: the site subset of safety.mjs plus ordered lists, tables,
 *  figures with captions and footnotes. Existing constructs produce the same markup as
 *  markdown(), so published essays do not change. Content stays data: no HTML passes through. */
import fs from 'node:fs';
import { escapeHtml, inlineMarkdown, safeMedia } from './safety.mjs';

const publicFolder = new URL('../public/', import.meta.url);
const words = {
  it: { notes: 'Note', note: 'Nota', back: 'Torna al testo' },
  en: { notes: 'Notes', note: 'Note', back: 'Back to the text' },
};

/** Width and height of a PNG, JPEG or WebP image, read from its header. */
export function imageSize(bytes) {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let offset = 2; offset + 9 < bytes.length; ) {
      if (bytes[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = bytes[offset + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
      }
      offset += marker === 0xff ? 1 : 2 + bytes.readUInt16BE(offset + 2);
    }
  }
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
    const kind = bytes.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const bits = bytes.readUInt32LE(21);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
    }
  }
  return null;
}

function publishedSize(source) {
  const file = new URL(source, publicFolder);
  if (!fs.existsSync(file)) throw new Error('Immagine assente: public/' + source);
  const size = imageSize(fs.readFileSync(file));
  if (!size) throw new Error('Immagine non leggibile: public/' + source);
  return size;
}

const cells = row =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim());
const isRule = row => /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/.test(row.trim());

export function articleMarkdown(value = '', { language = 'it', sizeOf = publishedSize } = {}) {
  const label = words[language] || words.it;
  const source = String(value).replace(/\r\n/g, '\n').split('\n');

  // Footnote texts are collected first, wherever the author wrote them.
  const notes = new Map(),
    lines = [];
  let fenced = false;
  for (const line of source) {
    if (line.startsWith('```')) fenced = !fenced;
    const note = !fenced && line.match(/^\[\^([a-z0-9-]+)\]:\s+(.+)$/i);
    if (!note) {
      lines.push(line);
      continue;
    }
    const key = note[1].toLowerCase();
    if (notes.has(key)) throw new Error('Nota definita due volte: [^' + note[1] + ']');
    notes.set(key, note[2]);
  }
  const cited = [];
  const inline = text =>
    !/\[\^[a-z0-9-]+\]/i.test(text)
      ? inlineMarkdown(text)
      : text
          .split(/(\[\^[a-z0-9-]+\])/i)
          .map(part => {
            const reference = part.match(/^\[\^([a-z0-9-]+)\]$/i);
            if (!reference) return inlineMarkdown(part);
            const key = reference[1].toLowerCase();
            if (!notes.has(key)) throw new Error('Rimando a una nota senza testo: [^' + reference[1] + ']');
            const first = !cited.includes(key);
            if (first) cited.push(key);
            const number = cited.indexOf(key) + 1;
            return `<sup class="note-ref"><a href="#nota-${number}"${first ? ` id="rimando-${number}"` : ''} aria-label="${label.note} ${number}">${number}</a></sup>`;
          })
          .join('');

  let out = '',
    list = '',
    code = false,
    buffer = [],
    paragraph = [];
  const flush = () => {
    if (paragraph.length) {
      out += '<p>' + inline(paragraph.join(' ')) + '</p>';
      paragraph = [];
    }
  };
  const endList = () => {
    if (list) {
      out += `</${list}>`;
      list = '';
    }
  };
  const item = (kind, text) => {
    flush();
    if (list !== kind) {
      endList();
      out += `<${kind}>`;
      list = kind;
    }
    out += '<li>' + inline(text) + '</li>';
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (line.startsWith('```')) {
      flush();
      endList();
      if (code) {
        out += '<pre><code>' + escapeHtml(buffer.join('\n')) + '</code></pre>';
        buffer = [];
      }
      code = !code;
      continue;
    }
    if (code) {
      buffer.push(line);
      continue;
    }
    if (!line.trim()) {
      flush();
      endList();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/),
      bullet = line.match(/^[-*]\s+(.+)$/),
      quote = line.match(/^>\s?(.*)$/);
    const ordered = line.match(/^(\d{1,3})[.)]\s+(.+)$/);
    const figure = !paragraph.length && line.match(/^!\[([^\]\n]*)\]\((\S+?)\s+"([^"\n]+)"\)$/);

    if (heading) {
      flush();
      endList();
      const level = Math.max(2, heading[1].length);
      out += `<h${level}>${inline(heading[2])}</h${level}>`;
    } else if (bullet) item('ul', bullet[1]);
    // A numbered list opens with 1, so a sentence that starts with a year stays a paragraph.
    else if (ordered && (list === 'ol' || (ordered[1] === '1' && !paragraph.length))) item('ol', ordered[2]);
    else if (quote) {
      flush();
      endList();
      out += '<blockquote><p>' + inline(quote[1]) + '</p></blockquote>';
    } else if (figure) {
      endList();
      const media = safeMedia(figure[2]);
      if (!media || !/\.(png|jpe?g|webp)$/i.test(media))
        throw new Error('Percorso della figura non ammesso: ' + figure[2]);
      const size = sizeOf(media);
      out += `<figure class="article-figure"><img src="${escapeHtml(media)}" alt="${escapeHtml(figure[1])}" width="${size.width}" height="${size.height}" loading="lazy" decoding="async">
          <figcaption>${inline(figure[3])}</figcaption>
        </figure>`;
    } else if (!paragraph.length && line.trim().startsWith('|') && isRule(lines[index + 1] || '')) {
      endList();
      const head = cells(line),
        align = cells(lines[index + 1]).map(rule =>
          rule.endsWith(':') ? (rule.startsWith(':') ? ' class="center"' : ' class="number"') : '',
        );
      let body = '';
      for (index += 2; index < lines.length && lines[index].trim().startsWith('|'); index++) {
        const row = cells(lines[index]);
        if (row.length !== head.length)
          throw new Error(
            'Riga di tabella con ' + row.length + ' celle, attese ' + head.length + ': ' + lines[index].trim(),
          );
        body += '<tr>' + row.map((cell, column) => `<td${align[column] || ''}>${inline(cell)}</td>`).join('') + '</tr>';
      }
      index--;
      out +=
        '<div class="table-wrap"><table><thead><tr>' +
        head.map((cell, column) => `<th scope="col"${align[column] || ''}>${inline(cell)}</th>`).join('') +
        '</tr></thead><tbody>' +
        body +
        '</tbody></table></div>';
    } else {
      endList();
      paragraph.push(line);
    }
  }
  flush();
  endList();
  if (buffer.length) out += '<pre><code>' + escapeHtml(buffer.join('\n')) + '</code></pre>';

  const unused = [...notes.keys()].filter(key => !cited.includes(key));
  if (unused.length) throw new Error('Nota mai richiamata nel testo: [^' + unused[0] + ']');
  if (cited.length) {
    out +=
      `<section class="article-notes"><h2>${label.notes}</h2><ol>` +
      cited
        .map(
          (key, position) =>
            `<li id="nota-${position + 1}">${inlineMarkdown(notes.get(key))} <a class="note-back" href="#rimando-${position + 1}" aria-label="${label.back}">↩</a></li>`,
        )
        .join('') +
      '</ol></section>';
  }
  return out;
}
