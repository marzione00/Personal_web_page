/** Reviewed, precompiled scientific typesetting; no LaTeX runtime or remote code. */
import fs from 'node:fs';
import { safeId } from './safety.mjs';
export const equilibriumId = 'lequilibrio-sul-tappetino';
export const thinkingEssayId = 'il-pessimo-rapporto-fra-l-ia-e-il-pensiero-umano';
export const branchesEssayId = 'la-liberta-dei-rami';
export const modelEssayId = 'larte-di-semplificare-la-realta';
export function scientificArticle(post, language) {
  // An essay typeset in advance is recognised by its file: adding one needs no change to the code.
  // Without an English edition the Italian one is shown, as for a Markdown article awaiting translation.
  const folder = new URL('./scientific-articles/', import.meta.url),
    id = safeId(post.id);
  const file = [language === 'en' ? id + '.en.html' : '', id + '.html']
    .filter(Boolean)
    .map(name => new URL(name, folder))
    .find(url => fs.existsSync(url));
  if (!file) return null;
  const html = fs.readFileSync(file, 'utf8');
  if (/<(?:script|iframe|object|embed|style)\b|\s(?:on[a-z]+|style)\s*=/i.test(html))
    throw Error('Active scientific article markup');
  return html;
}
