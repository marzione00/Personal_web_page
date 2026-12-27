import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml as e, safeExternal } from './safety.mjs';
import { slidesAddress } from './paths.mjs';
import { themeContexts } from './theme-index.mjs';
export function ambientContext(file = '') {
  if (Object.hasOwn(themeContexts, file)) return themeContexts[file];
  if (/quantum|modulo/.test(file)) return 'quantum';
  if (/geometrie|manifold|esperimenti/.test(file)) return 'geometry';
  if (/ricerca|articolo|tema-/.test(file)) return 'research';
  if (/calculus/.test(file)) return 'probability';
  if (/matematica|didattica/.test(file)) return 'teaching';
  return 'general';
}
export function loadStudyPaths(root) {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'content/study-paths.json'), 'utf8'));
  if (data.schemaVersion !== 2 || !data.modules?.length) throw Error('Percorsi didattici non validi');
  const ids = new Set();
  for (const m of data.modules) {
    if (
      !Number.isInteger(m.module) ||
      m.module < 1 ||
      m.module > 99 ||
      ids.has(m.module) ||
      !Array.isArray(m.activities) ||
      !m.activities.length ||
      m.activities.length > 6
    )
      throw Error('Modulo del percorso non valido');
    ids.add(m.module);
    for (const a of m.activities) {
      if (
        !/^[a-z0-9-]+$/.test(a.lesson) ||
        !['it', 'en'].every(l => typeof a.title[l] === 'string' && a.title[l].length > 0 && a.title[l].length < 180)
      )
        throw Error('Attività non valida');
    }
  }
  return data;
}
export function studyLinks(lecture, data) {
  const record = data.studyPaths?.modules.find(
    m => lecture.id === `quantum-2026-2027-modulo-${String(m.module).padStart(2, '0')}`,
  );
  const app = data.teachingApps?.find(a => a.id === 'ars-computandi-quantica' && a.enabled);
  if (!record || !app || !safeExternal(app.url)) return '';
  const en = data.language === 'en',
    lang = en ? 'en' : 'it',
    guide = data.studyGuide.modules.find(m => m.id === lecture.id),
    names = en ? ['module', 'lesson'] : ['modulo', 'lezione'],
    lesson = a => `${app.url}lab.html?${names[0]}=${record.module}&${names[1]}=${a.lesson}`;
  return `<section class="study-bridge" aria-label="${en ? 'From slides to lessons' : 'Dalle slide alle lezioni'}"><span class="label">${en ? 'Slides → lessons' : 'Slide → lezioni'}</span>
      <ul>${record.activities
        .map(
          a =>
            `<li><a class="text-link" href="${e(lesson(a))}" target="_blank" rel="noopener noreferrer">${e(a.title[lang])} <span aria-hidden="true">↗</span></a>${
              guide && a.page
                ? ` <a class="study-source" href="${e(slidesAddress(guide, data, lang, a.page))}" target="_blank" rel="noopener noreferrer">${en ? 'PDF p.' : 'PDF pag.'} ${a.page}</a>`
                : ''
            }</li>`,
        )
        .join('')}</ul>
    </section>`;
}
export function shareMetadata(data, page, canonical) {
  if (!canonical) return '';
  const en = data.language === 'en',
    section = page.section || page.file;
  const kind =
    section === 'index.html' || Object.hasOwn(themeContexts, page.file)
      ? 'home'
      : section === 'didattica.html' || page.file.startsWith('corso-')
        ? 'teaching'
        : section === 'ricerca.html'
          ? 'research'
          : section === 'blog.html'
            ? 'writing'
            : section === 'viaggi.html'
              ? 'travel'
              : 'profile';
  const url = new URL(
    `media/images/share/${kind}-${en ? 'en' : 'it'}.png`,
    canonical.includes('/en/') ? new URL('../', canonical) : new URL('./', canonical),
  ).href;
  const title = `${page.title} — Topological Manifolds`;
  return `<meta property="og:type" content="${page.file.startsWith('articolo-') ? 'article' : 'website'}">
    <meta property="og:site_name" content="Topological Manifolds">
    <meta property="og:locale" content="${en ? 'en_GB' : 'it_IT'}">
    <meta property="og:title" content="${e(title)}">
    <meta property="og:description" content="${e(page.description)}">
    <meta property="og:url" content="${e(canonical)}">
    <meta property="og:image" content="${e(url)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${e(title)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${e(title)}">
    <meta name="twitter:description" content="${e(page.description)}">
    <meta name="twitter:image" content="${e(url)}">`;
}
