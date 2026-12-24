import fs from 'node:fs';
import { compactCss, compactJs } from '../scripts/compact.mjs';

/** A script or style sheet of src/ on one line, without comments and optional spaces:
 *  the assertions read what the code says, however it is laid out. */
export function flat(file) {
  const source = fs.readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
  if (file.endsWith('.css')) return compactCss(source).replace(/@media \(/g, '@media(');
  return compactJs(source)
    .replace(/\s+/g, ' ')
    .replace(/ ?([^\w\s$'"`@#\\]) ?/g, '$1')
    .replace(/,([}\])])/g, '$1')
    .replace(/(^|[^\w.])0\.(\d)/g, '$1.$2');
}

/** Markup without the layout between one element and the next. */
export const flatHtml = html => html.replace(/>\s+</g, '><');
