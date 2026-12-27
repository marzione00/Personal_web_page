import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml as e, safeExternal } from './safety.mjs';
import { withArticleDiagrams } from './article-diagrams.mjs';
import { scientificArticle } from './scientific-articles.mjs';
import { articleMarkdown } from './article-markdown.mjs';
export function loadPaths(root) {
  const read = n => JSON.parse(fs.readFileSync(path.join(root, 'content', n), 'utf8'));
  const messages = read('ui.json'),
    selection = read('editorial-selection.json'),
    guide = read('study-guide.json');
  for (const [id, pair] of Object.entries(messages))
    if (
      !/^[a-z]+(?:\.[a-zA-Z]+)+$/.test(id) ||
      !['it', 'en'].every(k => typeof pair[k] === 'string' && pair[k].trim() && pair[k].length < 2000)
    )
      throw Error('Incomplete UI translation: ' + id);
  if (selection.schemaVersion !== 1 || !Array.isArray(selection.publications) || selection.publications.length > 4)
    throw Error('Invalid editorial selection');
  for (const p of selection.publications)
    if (
      !/^pub-\d+$/.test(p.id) ||
      !['it', 'en'].every(k => typeof p.reason?.[k] === 'string' && p.reason[k].length < 1000)
    )
      throw Error('Invalid selected publication');
  if (guide.schemaVersion !== 2 || !guide.modules?.length) throw Error('Invalid study guide');
  for (const m of guide.modules) {
    if (
      !/^quantum-2026-2027-modulo-\d\d$/.test(m.id) ||
      !['it', 'en'].every(l => /^Slide\/[\w/]+\.pdf$/.test(m.pdf?.[l]) && m.bytes?.[l] > 0) ||
      !Number.isInteger(m.pages) ||
      m.pages < 1 ||
      !Array.isArray(m.chapters) ||
      !m.chapters.length
    )
      throw Error('Invalid study module');
    for (const language of ['it', 'en'])
      if (
        typeof m.goal?.[language] !== 'string' ||
        !m.goal[language].trim() ||
        typeof m.preparation?.[language] !== 'string' ||
        !m.preparation[language].trim()
      )
        throw Error('Incomplete study guide translation');
    for (const c of m.chapters)
      if (
        ![c.title, c.titleEn].every(title => typeof title === 'string' && title.trim() && title.length <= 300) ||
        !Number.isInteger(c.page) ||
        c.page < 1 ||
        c.page > m.pages
      )
        throw Error('Invalid PDF destination');
  }
  return { messages, editorialSelection: selection, studyGuide: guide };
}
export function t(data, id) {
  const result = data.messages?.[id]?.[data.language || 'it'];
  if (!result) throw Error('Missing UI key: ' + id);
  return result;
}
/** The body of a Markdown article; a mistake in the text is reported with the article it belongs to. */
function articleText(post, language) {
  try {
    return articleMarkdown(post.body, { language });
  } catch (error) {
    throw new Error(`Articolo «${post.id}» (${language}): ${error.message}`, { cause: error });
  }
}
export function articleReading(post, data) {
  let index = 0;
  const items = [];
  const scientific = scientificArticle(post, data.language);
  const body = (scientific || articleText(post, data.language || 'it')).replace(
    /<h([23])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/g,
    (_, level, label) => {
      const id = 'capitolo-' + ++index;
      if (level === '2') items.push({ id, label });
      return `<h${level} id="${id}" tabindex="-1">${label}</h${level}>`;
    },
  );
  const resume =
    items.length > 1
      ? `<a class="text-link reading-resume" data-reading-resume href="articolo-${e(post.id)}.html" hidden>${data.language === 'en' ? 'Resume reading' : 'Riprendi la lettura'}</a>`
      : '';
  const toc = items.length
    ? `<nav class="article-toc" data-section-nav aria-label="${e(t(data, 'article.index'))}"><span class="label">${e(t(data, 'article.index'))}</span>${items.map(x => `<a href="articolo-${e(post.id)}.html#${x.id}">${x.label}</a>`).join('')}</nav>`
    : '';
  const words = scientific
    ? scientific
        .replace(/<svg\b[\s\S]*?<\/svg>/g, '')
        .replace(/<annotation\b[\s\S]*?<\/annotation>/g, '')
        .replace(/<[^>]*>/g, ' ')
    : post.body;
  return {
    resume,
    sections: items,
    body: withArticleDiagrams(post.id, body, data.language || 'it'),
    toc,
    minutes: Math.max(1, Math.ceil(words.trim().split(/\s+/).length / 200)),
  };
}
/** The slides live in the site of the lectures, whose address is in content/teaching-apps.json. */
export const lecturesAddress = (data, target = '') =>
  safeExternal(new URL(target, data.teachingApps.find(app => app.id === 'lectiones').url).href);
export const slidesAddress = (module, data, language = data.language || 'it', page = 0) =>
  lecturesAddress(data, module.pdf[language]) + (page ? '#page=' + page : '');
export function studyMap(lecture, data) {
  const m = data.studyGuide.modules.find(x => x.id === lecture.id);
  if (!m) return '';
  const lang = data.language || 'it';
  return `<div class="study-objectives">
      <h4>${lang === 'en' ? 'Reading task' : 'Traccia di studio'}</h4>
      <p>${e(m.goal[lang])}</p>
      <details>
        <summary>${lang === 'en' ? 'Suggested preparation' : 'Preparazione suggerita'}</summary>
        <p>${e(m.preparation[lang])}</p>
      </details>
    </div>
    <details class="study-map">
      <summary>${e(t(data, 'study.map'))} · ${m.chapters.length}</summary>
      <ol>${m.chapters
        .map(
          c =>
            `<li id="argomento-${e(m.id)}-${c.page}"><a data-study-destination data-study-id="${e(m.id)}" data-study-page="${c.page}" data-study-title-it="${e(c.title)}" data-study-title-en="${e(c.titleEn)}" href="${e(slidesAddress(m, data, lang, c.page))}" target="_blank" rel="noopener noreferrer"><span>${e(lang === 'en' ? c.titleEn : c.title)}</span><span>${e(t(data, 'study.page'))} ${c.page} ↗</span></a></li>`,
        )
        .join('')}</ol>
    </details>`;
}
export function resumeStudy(data) {
  return `<div class="study-resume" data-study-resume hidden><a class="text-link" data-study-resume-link href="corso-quantum-post-quantum-computing-2026-2027.html">${e(t(data, 'study.resume'))}</a><button type="button" class="reset" data-study-forget>${e(t(data, 'study.forget'))}</button>
      <p class="small muted">${e(t(data, 'study.saved'))}</p>
    </div>`;
}
export function printButton(data) {
  return `<button type="button" class="text-link print-command js-only" data-print>${e(t(data, 'print.all'))}</button>`;
}
export function citationText(pub) {
  return `${pub.authors}. ${pub.title}. ${pub.where}. ${pub.year}.${pub.href ? ' ' + pub.href : ''}`;
}
