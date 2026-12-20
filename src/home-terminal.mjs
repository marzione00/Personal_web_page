import {profilePortrait} from './profile.mjs';
import {escapeHtml} from './safety.mjs';
import {identities, portraitSize} from './meshes/identity.mjs';

function profileLinks(text,en){
 const roles=text.split('·').map(label=>label.trim());
 if(roles.length!==identities.length||roles.some(label=>!label)){
  throw Error('Il soprattitolo della home richiede quattro voci separate da «·».');
 }
 const links=identities.map(({id,chapter},i)=>
  `<a href="cv.html#${chapter}"><img src="media/images/identita/${id}.png" width="${portraitSize}" height="${portraitSize}" alt="">${escapeHtml(roles[i])}</a>`
 );
 return `<nav class="terminal-welcome" aria-label="${en?'Chapters of my profile':'Capitoli del mio profilo'}">${links.join(' <span aria-hidden="true">·</span> ')}</nav>`;
}

export function homeTerminal(data){
 const en=data.language==='en';
 const title=en?'Cliff · Columnar basalt':'Falesia · Basalto colonnare';
 const alt=en?'A green mesh traces the polygonal columns rising to different heights.':'Una maglia verde delinea colonne poligonali di altezze diverse.';
 const sections=[
  ['didattica.html',en?'Teaching':'Didattica',en?'Courses and laboratories':'Corsi e laboratori'],
  ['ricerca.html',en?'Research':'Ricerca',en?'Topics and publications':'Temi e pubblicazioni'],
  ['blog.html','Blog',en?'Articles and essays':'Articoli e saggi']
 ];
 return `<section class="terminal-home"><div class="shell terminal-grid">
 <div class="terminal-copy">${profileLinks(data.home.soprattitolo,en)}<h1>Marzio <span>De Corato</span></h1>
 <p class="terminal-summary">${escapeHtml(data.home.ricercaAttuale)}</p>
 <div class="terminal-actions">
  <a class="button primary" href="cv.html">${en?'Profile and CV':'Profilo e CV'} <span aria-hidden="true">→</span></a>
  <div class="terminal-links">
   <a href="ricerca.html#bibliografia">${en?'Publications':'Pubblicazioni'}</a>
   <a href="contatti.html">${en?'Contact':'Contatti'}</a>
  </div>
 </div></div>
 <a data-mesh-open="basalto" href="geometrie.html#maglia-basalto" class="terminal-model" aria-labelledby="basalt-caption">
  <figure>
   <div class="basalt-stage"><img src="media/images/maglie/basalto.png" alt="${alt}" width="1350" height="780" fetchpriority="high" decoding="async"></div>
   <figcaption id="basalt-caption"><span>${title}</span><span class="terminal-explore">${en?'Explore in 3D':'Esplora in 3D'} <span aria-hidden="true">↗</span></span></figcaption>
  </figure>
 </a>
 ${profilePortrait(data.profile.homepagePhoto,'(max-width: 660px) min(76vw, 274px), (max-width: 1000px) 31vw, 238px')}</div>
 <nav id="home-entry-title" tabindex="-1" class="shell terminal-routes" aria-label="${en?'Explore the site':'Esplora il sito'}">${sections.map(([link,name,desc])=>`<a href="${link}"><strong>${name}</strong><span>${desc}</span><b aria-hidden="true">→</b></a>`).join('')}</nav></section>`;
}
