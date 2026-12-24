/** The host answers every missing address, at any depth, with the same 404 page.
 *  Its references therefore start from the site root, not from the requested folder. */
import { escapeHtml } from './safety.mjs';

export function rootReferences(html, siteUrl, language = 'it') {
  const root = new URL(siteUrl).pathname;
  const folder = new URL(language === 'en' ? 'en/' : './', 'https://site.invalid' + root);
  const fromRoot = ref => {
    if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(ref)) return ref;
    const url = new URL(ref.replaceAll('&amp;', '&'), folder);
    return escapeHtml(url.pathname + url.search + url.hash);
  };
  const candidate = part => {
    const [ref, ...descriptor] = part.trim().split(/\s+/);
    return [fromRoot(ref), ...descriptor].join(' ');
  };
  return html
    .replace(/(?<![\w-])(href|src)="([^"]*)"/g, (_, key, ref) => `${key}="${fromRoot(ref)}"`)
    .replace(/(?<![\w-])srcset="([^"]+)"/g, (_, value) => `srcset="${value.split(',').map(candidate).join(', ')}"`)
    .replace(/(?<![\w-])data-resource-base="[^"]*"/, `data-resource-base="${escapeHtml(root)}"`);
}
