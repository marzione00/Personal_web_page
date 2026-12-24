/** Blog index: the newest article in evidence, the others grouped by year.
 *  Formats, themes and years come from the articles, so a new article needs no change here. */
import { hueOf } from './themes.mjs';
import { escapeHtml as e } from './safety.mjs';
import { articleReading } from './paths.mjs';

const months = {
  it: [
    'gennaio',
    'febbraio',
    'marzo',
    'aprile',
    'maggio',
    'giugno',
    'luglio',
    'agosto',
    'settembre',
    'ottobre',
    'novembre',
    'dicembre',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};
const words = {
  it: {
    featured: 'In evidenza',
    read: 'Leggi l’articolo',
    draft: 'Apri la bozza',
    demo: 'Esplora il layout',
    isDraft: 'Bozza in revisione',
    isDemo: 'Esempio di layout',
    keywords: 'Parole chiave',
    theme: 'Tema',
    format: 'Formato',
    all: 'Tutti',
    allThemes: 'Tutti i temi',
    pdf: 'PDF disponibile',
    filters: 'Filtra gli articoli',
    one: '1 articolo',
    many: '# articoli',
    year: 'Articoli',
    minutes: 'min di lettura',
    none: 'Nessun articolo corrisponde ai filtri scelti.',
  },
  en: {
    featured: 'Featured',
    read: 'Read the article',
    draft: 'Open the draft',
    demo: 'Explore the layout',
    isDraft: 'Draft under review',
    isDemo: 'Layout example',
    keywords: 'Keywords',
    theme: 'Theme',
    format: 'Format',
    all: 'All',
    allThemes: 'All themes',
    pdf: 'PDF available',
    filters: 'Filter the articles',
    one: '1 article',
    many: '# articles',
    year: 'Articles',
    minutes: 'min read',
    none: 'No article matches the chosen filters.',
  },
};

/** 2026-12-04 becomes «4 dicembre 2026» or «4 December 2026». */
export function longDate(iso, language = 'it') {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${(months[language] || months.it)[month - 1]} ${year}`;
}

/** Stable key for a format or a theme, whatever accents and spaces its name has. */
export const filterKey = name =>
  String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const distinct = values => [...new Set(values.filter(Boolean))];

export function blogIndex(data) {
  const language = data.language === 'en' ? 'en' : 'it',
    w = words[language];
  const posts = data.posts.map(post => ({ post, minutes: articleReading(post, data).minutes }));
  const formats = distinct(posts.map(({ post }) => post.category)),
    themes = distinct(posts.map(({ post }) => post.theme));
  const count = number => (number === 1 ? w.one : w.many.replace('#', number));
  const state = post => (post.demo ? w.isDemo : post.draft ? w.isDraft : '');
  const keys = post =>
    `data-blog-item data-format="${e(filterKey(post.category))}" data-theme="${e(filterKey(post.theme))}"`;
  const link = post => `articolo-${e(post.id)}.html`;
  const when = ({ post, minutes }) =>
    `<time datetime="${e(post.date)}">${e(longDate(post.date, language))}</time><span>${minutes} ${w.minutes}</span>`;

  const filters = [
    formats.length > 1
      ? `<div class="blog-formats" role="group" aria-label="${w.format}"><span class="label">${w.format}</span><button type="button" data-format="" aria-pressed="true">${w.all}</button>${formats
          .map(
            name =>
              `<button type="button" data-format="${e(filterKey(name))}" aria-pressed="false">${e(name)}</button>`,
          )
          .join('')}</div>`
      : '',
    themes.length > 1
      ? `<label class="blog-theme" for="blog-theme"><span class="label">${w.theme}</span><select id="blog-theme"><option value="">${w.allThemes}</option>${themes.map(name => `<option value="${e(filterKey(name))}">${e(name)}</option>`).join('')}</select></label>`
      : '',
  ].join('');
  const tools = `<div class="blog-tools">${
    filters
      ? `<div class="blog-filters js-only" role="group" aria-label="${w.filters}" data-blog-tools>${filters}</div>`
      : ''
  }<output class="blog-count" data-blog-count>${count(posts.length)}</output><a class="text-link" href="feed.xml">RSS</a></div>`;

  const [first, ...rest] = posts;
  const feature = `<article class="blog-feature"${hueOf(link(first.post), data)} ${keys(first.post)}>
      <div class="blog-feature-copy">
        <p class="blog-meta"><span>${w.featured}</span><span>${e(first.post.category)}</span>${when(first)}${state(first.post) ? `<span>${state(first.post)}</span>` : ''}</p>
        <h2><a href="${link(first.post)}">${e(first.post.title)}</a></h2>
        ${first.post.subtitle ? `<p class="blog-subtitle">${e(first.post.subtitle)}</p>` : ''}
        <p class="blog-excerpt">${e(first.post.excerpt || '')}</p>
        <a class="button primary" href="${link(first.post)}">${first.post.demo ? w.demo : first.post.draft ? w.draft : w.read} <span aria-hidden="true">→</span></a></div>
      ${
        first.post.tags?.length || first.post.theme
          ? `<div class="blog-feature-side">${
              first.post.tags?.length
                ? `<span class="label">${w.keywords}</span>
                  <ul class="blog-tags">${first.post.tags.map(tag => `<li>${e(tag)}</li>`).join('')}</ul>`
                : ''
            }${first.post.theme ? `<p class="blog-feature-theme">${w.theme}: ${e(first.post.theme)}</p>` : ''}</div>`
          : ''
      }</article>`;

  const row = entry => {
    const { post } = entry;
    return `<article class="blog-row"${hueOf(link(post), data)} ${keys(post)}>
        <p class="blog-when">${when(entry)}</p>
        <div class="blog-what">
          <h3><a href="${link(post)}">${e(post.title)}</a></h3>
          <p>${e(post.excerpt || '')}</p>
        </div>
        <p class="blog-kind"><span class="label">${e(post.category)}</span>${post.theme ? `<span>${e(post.theme)}</span>` : ''}${post.pdf ? `<span>${w.pdf}</span>` : ''}${state(post) ? `<span>${state(post)}</span>` : ''}</p>
      </article>`;
  };
  const years = distinct(rest.map(({ post }) => post.date.slice(0, 4)));
  const groups = years
    .map(
      year => `<section class="blog-year" data-blog-year aria-labelledby="blog-${year}">
          <h2 id="blog-${year}">${w.year} · ${year}</h2>
          ${rest
            .filter(({ post }) => post.date.startsWith(year))
            .map(row)
            .join('')}</section>`,
    )
    .join('');

  return `<div class="blog-index" data-blog data-count-one="${w.one}" data-count-many="${w.many}">${tools}${feature}${groups}
      <p class="blog-none" data-blog-empty hidden>${w.none}</p>
    </div>`;
}
