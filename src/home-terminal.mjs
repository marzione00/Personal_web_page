import {escapeHtml} from './safety.mjs';

// The same projection and visibility test produce the WebP and the boundary.
// The SVG only lights the parts of the single edge visible from this viewpoint.
export function homeTerminal(data){
 const en=data.language==='en';
 const title=en?'Möbius strip':'Nastro di Möbius';
 const alt=en?'A wireframe ribbon closes into a loop after a half turn.':'Un nastro a maglia verde si chiude ad anello dopo una mezza torsione.';
 const sections=[
  ['didattica.html',en?'Teaching':'Didattica',en?'Courses and laboratories':'Corsi e laboratori'],
  ['ricerca.html',en?'Research':'Ricerca',en?'Topics and publications':'Temi e pubblicazioni'],
  ['blog.html','Blog',en?'Articles and essays':'Articoli e saggi']
 ];
 return `<section class="terminal-home"><div class="shell terminal-grid">
 <div class="terminal-copy"><p class="terminal-welcome"><span aria-hidden="true">›</span> ${escapeHtml(data.home.soprattitolo)}</p><h1>Marzio <span>De Corato</span></h1>
 <p class="terminal-summary">${escapeHtml(data.home.ricercaAttuale)}</p>
 <div class="terminal-actions">
  <a class="button primary" href="cv.html">${en?'Profile and CV':'Profilo e CV'} <span aria-hidden="true">→</span></a>
  <div class="terminal-links">
   <a href="ricerca.html#bibliografia">${en?'Publications':'Pubblicazioni'}</a>
   <a href="contatti.html">${en?'Contact':'Contatti'}</a>
  </div>
 </div></div>
 <figure class="terminal-ribbon"><div class="terminal-model"><img src="media/images/mobius-home.webp" alt="${alt}" width="900" height="520" fetchpriority="high" decoding="async">
 <svg viewBox="0 0 900 520" aria-hidden="true" focusable="false"><defs><path id="mobius-edge" fill="none" pathLength="100"/><mask id="mobius-visible" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="520"><use href="#mobius-edge" stroke="white" stroke-width="8" class="mobius-visible"/></mask></defs><use class="mobius-light" href="#mobius-edge" mask="url(#mobius-visible)" stroke-width="2.6" stroke-dasharray="3.3 96.7" stroke-linecap="round"/></svg></div>
 <figcaption>${title}</figcaption></figure></div>
 <nav id="home-entry-title" tabindex="-1" class="shell terminal-routes" aria-label="${en?'Explore the site':'Esplora il sito'}">${sections.map(([link,name,desc])=>`<a href="${link}"><strong>${name}</strong><span>${desc}</span><b aria-hidden="true">→</b></a>`).join('')}</nav></section>`;
}
