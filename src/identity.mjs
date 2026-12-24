/** Editorial pages. Public copy is read from Markdown. */
import { meshFigure } from './mesh-studies.mjs';
import path from 'node:path';
import { sections } from './i18n.mjs';
import { escapeHtml as e, markdown } from './safety.mjs';
export function loadIdentityPages(root, language) {
  const base = path.join(root, 'content/markdown', language === 'en' ? 'en' : '');
  const schema = {
    manifold: ['titolo', 'sottotitolo', 'richiamo', 'testo', 'sfera', 'toro', 'mobius', 'nota', 'fonti'],
    licenza: ['titolo', 'sottotitolo', 'testo', 'esclusioni', 'attribuzione', 'fonti'],
  };
  return Object.fromEntries(
    Object.entries(schema).map(([id, keys]) => {
      const file = path.join(base, id + '.md'),
        value = sections(file);
      if (
        !value ||
        keys.some(k => !value[k] || value[k].length > 18000) ||
        Object.keys(value).some(k => !keys.includes(k))
      )
        throw Error('Pagina editoriale incompleta: ' + file);
      return [id, value];
    }),
  );
}
export function identityPages(data) {
  const en = data.language === 'en',
    d = data.identity;
  const head = (s, visual = '') => `<div class="page-head">
      <div class="shell${visual ? ' page-head-grid' : ''}">
        <div>
          <nav class="breadcrumb" aria-label="${en ? 'Breadcrumb' : 'Percorso'}"><a href="index.html">Topological Manifolds</a><span aria-hidden="true">/</span><span>${e(s.titolo)}</span></nav>
          <h1>${e(s.titolo)}<span class="dot">.</span></h1>
          <p class="lead">${e(s.sottotitolo)}</p>
        </div>
        ${visual ? `<div class="page-head-visual">${visual}</div>` : ''}</div>
    </div>`;
  const figures = [
    ['sfera', 'sphere', en ? 'Sphere' : 'Sfera'],
    ['toro', 'torus', en ? 'Torus' : 'Toro'],
    ['mobius', 'mobius', en ? 'Möbius strip' : 'Nastro di Möbius'],
  ];
  const m = d.manifold;
  const manifold = `${head(m, meshFigure(data, 'trifoglio'))}
    <div class="shell page-body">
      <div class="prose identity-prose">${markdown(m.testo)}</div>
      <div class="manifold-examples">${figures
        .map(
          ([
            key,
            id,
            title,
          ]) => `<figure class="manifold-example"><img src="media/images/manifold-${id}.webp" alt="${e(title)} — ${en ? 'surface with a highlighted local region' : 'superficie con una regione locale evidenziata'}" width="800" height="640" loading="lazy" decoding="async">
              <figcaption>
                <h2>${title}</h2>
                <p>${e(m[key])}</p>
              </figcaption>
            </figure>`,
        )
        .join('')}</div>
      <p class="small muted identity-limits">${e(m.nota)}</p>
      <div class="actions"><a class="button" href="geometrie.html">${en ? 'Explore the interactive atlas' : 'Esplora l’atlante interattivo'} ↗</a></div>
      <div class="identity-sources prose">
        <h2>${en ? 'Further reading' : 'Per approfondire'}</h2>
        ${markdown(m.fonti)}</div>
    </div>`;
  const l = d.licenza;
  const licence = `${head(l)}
    <div class="shell page-body">
      <article class="prose identity-prose">
        <p class="license-badge"><a rel="license noopener noreferrer" href="https://creativecommons.org/licenses/by-nc-nd/4.0/" target="_blank">CC BY-NC-ND 4.0</a></p>
        ${markdown(l.testo)}
        <h2>${en ? 'Scope and exclusions' : 'Ambito ed esclusioni'}</h2>
        ${markdown(l.esclusioni)}
        <h2>${en ? 'Attribution' : 'Attribuzione'}</h2>
        ${markdown(l.attribuzione)}
        <h2>${en ? 'Official references' : 'Riferimenti ufficiali'}</h2>
        ${markdown(l.fonti)}</article>
    </div>`;
  return [
    { file: 'manifold.html', title: m.titolo, description: m.sottotitolo, body: manifold },
    { file: 'licenza.html', title: l.titolo, description: l.sottotitolo, body: licence },
  ];
}
