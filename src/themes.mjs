/** Six themes gather courses, laboratories, research, essays and 3D objects under one address.
 *  content/themes.json assigns the contents; names, dates and links always come from the contents themselves. */
import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml as e } from './safety.mjs';
import { collectionName, launchAttributes } from './teaching-apps.mjs';
import { meshCatalog } from './mesh-studies.mjs';
import { objectCatalog, objectImage } from './object-studies.mjs';
import { objectEquation } from './object-equations.mjs';

const kinds = {
  course: ['corso', 'course'],
  module: ['modulo', 'module'],
  lab: Array(2).fill(collectionName.toLowerCase()),
  guide: ['materiali', 'materials'],
  area: ['tema di ricerca', 'research topic'],
  research: ['ricerca', 'research'],
  essay: ['saggio', 'essay'],
  reading: ['lettura', 'reading'],
  profile: ['profilo', 'profile'],
  object: ['oggetto 3D', '3D object'],
  model: ['atlante', 'atlas'],
};
const plural = {
  lab: Array(2).fill(collectionName.toLowerCase()),
  essay: ['saggi', 'essays'],
  object: ['oggetti', 'objects'],
};
const side = data => (data.language === 'en' ? 1 : 0);

export function loadThemes(root, language) {
  const source = JSON.parse(fs.readFileSync(path.join(root, 'content/themes.json'), 'utf8'));
  if (source.schemaVersion !== 1 || new Set(source.themes.map(t => t.id)).size !== source.themes.length)
    throw Error('Temi non validi in content/themes.json');
  for (const theme of source.themes) {
    if (!/^[a-z]+$/.test(theme.id) || !/^[a-z]+$/.test(theme.context) || !theme.objects.includes(theme.cover))
      throw Error(`Tema «${theme.id}»: identificativo, contesto o copertina non validi`);
    for (const lang of ['it', 'en'])
      for (const key of ['short', 'name', 'use', 'copy', 'guide'])
        if (!theme[lang]?.[key]?.trim()) throw Error(`Tema «${theme.id}»: manca ${key} (${lang})`);
    if (theme.formulas.length < 4 || theme.formulas.some(f => typeof f !== 'string' || f.length > 40))
      throw Error(`Tema «${theme.id}»: formule della cascata non valide`);
  }
  return {
    // A module in two languages has an address for each.
    links: Object.fromEntries(
      Object.entries(source.links).map(([id, link]) => [id, { ...link, href: link.href[language] || link.href }]),
    ),
    items: source.themes.map(({ it, en, ...theme }) => ({
      ...theme,
      ...(language === 'en' ? en : it),
      file: theme.id + '.html',
      formulas: language === 'en' ? theme.formulas.map(f => f.replace(/(\d),(\d)/g, '$1.$2')) : theme.formulas,
    })),
  };
}

const moduleEntry = x => ({
  kind: 'module',
  title: x.title,
  href: `corso-${x.course}.html#lezione-${x.id}`,
  meta: String(x.order).padStart(2, '0'),
});
const current = (courses, prefix) =>
  courses.filter(c => c.id.startsWith(prefix + '-')).sort((a, b) => b.academicYear.localeCompare(a.academicYear));
/** One reference of content/themes.json turned into a title, a kind and an address. */
export function themeEntry(ref, data) {
  const [type, id] = ref.split(/:(.*)/s),
    lang = side(data) ? 'en' : 'it',
    fail = () => {
      throw Error('Riferimento sconosciuto in content/themes.json: ' + ref);
    };
  if (!id) {
    const link = data.themes.links[type] || fail();
    return link.when && !data[link.when].length
      ? null
      : {
          kind: link.kind,
          title: link[lang],
          href: link.href,
          app: link.href.startsWith('https://') && { id: type, launch: 'terminal' },
        };
  }
  const find = (list, key = id) => list.find(x => x.id === key) || fail();
  switch (type) {
    case 'oggetto':
      return {
        kind: 'object',
        title: find(objectCatalog, 'oggetto-' + id)[lang].name,
        href: '#oggetto-' + id,
        object: 'oggetto-' + id,
      };
    case 'pub': {
      const x = find(data.publications);
      return { kind: 'research', title: x.plainTitle || x.title, href: 'ricerca.html#' + id, meta: x.year };
    }
    case 'area': {
      const x = find(data.research.areas);
      return { kind: 'area', title: x.title, href: `tema-${id}.html` };
    }
    case 'post': {
      const x = data.posts.find(p => p.id === id);
      return x ? { kind: 'essay', title: x.title, href: `articolo-${id}.html`, meta: x.date.slice(0, 4) } : null;
    }
    case 'corso': {
      const x = current(data.courses, id)[0] || fail();
      return { kind: 'course', title: x.title, href: `corso-${x.id}.html`, meta: x.academicYear };
    }
    case 'modulo': {
      // The number alone is a module of the quantum course; the others are called by their whole name.
      const x = data.lectures.find(l => l.id === id || l.id.endsWith('modulo-' + id)) || fail();
      return moduleEntry(x);
    }
    case 'lab': {
      const x = data.teachingApps.find(a => a.id === id);
      return x?.enabled ? { kind: 'lab', title: x.title, href: x.url, app: x } : null;
    }
    case 'guida': {
      const x = find(data.teachingFeatures);
      return { kind: 'guide', title: x.title, href: x.url };
    }
    case 'atlante':
      return id === 'cyber-network'
        ? { kind: 'model', title: data.cyberNetwork.copy.titolo, href: 'geometrie.html#cyber-network' }
        : { kind: 'model', title: find(data.geometry.items).titolo, href: 'geometrie.html#' + id };
    case 'maglia':
      return { kind: 'model', title: find(meshCatalog)[lang].name, href: 'geometrie.html#maglia-' + id };
    default:
      return fail();
  }
}
const essaysOf = (theme, data) =>
  data.posts
    .filter(p => theme.rubrics.it.includes(p.theme) || theme.rubrics.en.includes(p.theme))
    .map(p => themeEntry('post:' + p.id, data));
const labsOf = (theme, data) => theme.labs.map(id => themeEntry('lab:' + id, data)).filter(Boolean);
const coursesOf = (theme, data) => theme.courses.flatMap(prefix => current(data.courses, prefix));
const anchor = entry => `<a href="${e(entry.href)}">${e(entry.title)}</a>`;
/** An entry of the menu. The window of the modules reads here which they are and what they are called. */
// A name too long for one line of the bar takes two, the last word on its own.
export const moduleAnchor = ({ app, href, title }) => {
  const long = title.length > 24,
    cut = title.lastIndexOf(' ');
  return `<a${long ? ' class="nav-long"' : ''} href="${e(href)}"${app ? launchAttributes(app, '') : ''}>${
    long ? `<span>${e(title.slice(0, cut))} </span><span>${e(title.slice(cut + 1))}</span>` : e(title)
  }</a>`;
};

const belongs = (theme, file, data) => {
  const id = file.slice(0, -5);
  return id.startsWith('corso-')
    ? coursesOf(theme, data).some(c => 'corso-' + c.id === id)
    : id.startsWith('tema-')
      ? theme.areas.includes(id.slice(5))
      : id.startsWith('articolo-') && essaysOf(theme, data).some(x => x.href === file);
};
/** The theme whose colour a page takes; pages of no theme keep the colour of the site. */
export function themeHue(file, data) {
  return data.themes?.items.find(theme => theme.file === file || belongs(theme, file, data))?.id || '';
}
export const hueOf = (file, data) => {
  const hue = themeHue(file, data);
  return hue ? ` data-hue="${hue}"` : '';
};
/** What the menu shows under a theme: its active laboratories, then the links of "more". */
export const themeModules = (theme, data) =>
  [...theme.labs.map(id => 'lab:' + id), ...(theme.more || [])].map(ref => themeEntry(ref, data)).filter(Boolean);

/** The rows of the home page: what each theme contains, by kind. */
export function themeDoors(data) {
  const s = side(data);
  const line = (ref, theme) => {
    if (ref === 'oggetti')
      return [
        plural.object[s],
        theme.objects.slice(0, 4).map(id => {
          const x = themeEntry('oggetto:' + id, data);
          return anchor({ ...x, href: theme.file + x.href });
        }),
      ];
    const groups = { saggi: essaysOf, laboratori: labsOf },
      list = groups[ref]?.(theme, data) || [themeEntry(ref, data)].filter(Boolean);
    return list.length
      ? [
          (((list.length > 1 || ref === 'laboratori') && plural[list[0].kind]) || kinds[list[0].kind])[s],
          list.map(x => anchor(x)),
        ]
      : null;
  };
  return `<ol class="doors">${data.themes.items
    .map(
      theme => `<li class="door" data-hue="${theme.id}" data-rain-context="${theme.context}" data-rain="${e(JSON.stringify(theme.formulas))}">
          <img src="media/images/temi/${theme.id}.webp" width="640" height="427" alt="" loading="lazy" decoding="async">
          <div class="door-copy">
            <h2><a class="door-link" href="${theme.file}">${e(theme.name)}</a></h2>
            <p class="door-use">${e(theme.use)}</p>
            <p>${e(theme.copy)}</p>
          </div>
          <dl class="door-list">${theme.home
            .map(ref => line(ref, theme))
            .filter(Boolean)
            .map(([kind, links]) => `<dt>${kind}</dt><dd>${links.join('\u00a0· ')}</dd>`)
            .join('')}</dl>
        </li>`,
    )
    .join('')}</ol>`;
}

const benchLink = (x, inside) =>
  `<a href="${e(x.href)}"${x.object ? ` data-bench-select="${x.object}"` : ''}>${inside}</a>`;
function benchList(entries, data) {
  return `<ol class="bench-rows">${entries
    .map(
      x =>
        `<li>${benchLink(x, `<span class="bench-kind">${kinds[x.kind][side(data)]}${x.meta ? (x.kind === 'module' ? ' ' : ', ') + e(x.meta) : ''}</span><span>${e(x.title)}</span>`)}</li>`,
    )
    .join('')}</ol>`;
}
/** A module of the Artes as the bench shows it: its object, its entry points, then what the site holds on the same matter.
 *  Names and notes of the entry points are those of content/lab-panels.json; without a choice they are all listed. */
export function benchArte({ arte, object, modules, read = [], objects = [] }, data) {
  const s = side(data),
    lang = s ? 'en' : 'it',
    app = data.teachingApps.find(x => x.id === arte),
    panel = data.labPanels.find(x => x.app === arte);
  if (app && !app.enabled) return '';
  const link = data.themes.links[arte],
    head = themeEntry(app ? 'lab:' + arte : arte, data),
    picture = 'oggetto-' + (object || panel?.object || link?.object),
    subtitle = (panel || link)?.subtitle?.[lang],
    routes = (panel?.routes || []).map(({ target, title, note }) => ({
      id: target.it || target,
      title: title[lang],
      note: modules && note[lang],
      href: new URL(target[lang] || target, head.href).href,
    })),
    entries = modules
      ? modules.map(ref => routes.find(x => x.id === ref) || themeEntry(ref, data)).filter(Boolean)
      : routes;
  if (!subtitle || !objectCatalog.some(m => m.id === picture))
    throw Error(`«${arte}» non ha sottotitolo oppure oggetto 3D: content/themes.json`);
  const list = refs => refs.map(ref => themeEntry(ref, data)).filter(Boolean);
  return `<section class="bench-arte">
      <h3><a class="bench-arte-head" href="${e(head.href)}"><img src="${objectImage(picture)}" width="1440" height="960" alt="" loading="lazy" decoding="async"><span><span class="bench-kind">${collectionName.toLowerCase()}</span><strong>${e(head.title)}</strong><small>${e(subtitle)}</small></span></a></h3>
      ${
        entries.length
          ? `<ul class="bench-modules">${entries
              .map(x => `<li>${benchLink(x, `${e(x.title)}${x.note ? `<small>${e(x.note)}</small>` : ''}`)}</li>`)
              .join('')}</ul>`
          : ''
      }
      ${read.length ? benchList(list(read), data) : ''}
      ${
        objects.length
          ? `<p class="bench-near"><span class="bench-kind">${s ? 'on the bench' : 'sul banco'}</span> ${list(
              objects.map(id => 'oggetto:' + id),
            )
              .map(x => benchLink(x, e(x.title)))
              .join(' ')}</p>`
          : ''
      }
    </section>`;
}
/** The path of a theme: modules of the Artes, each with its readings, and between them the entries that stand alone. */
function benchPath(steps, data) {
  const parts = [];
  for (const step of steps)
    if (typeof step !== 'string') parts.push(benchArte(step, data));
    else if (Array.isArray(parts.at(-1))) parts.at(-1).push(step);
    else parts.push([step]);
  return parts
    .map(part => (Array.isArray(part) ? benchList(part.map(ref => themeEntry(ref, data)).filter(Boolean), data) : part))
    .join('');
}
function benchObject(id, theme, i, data) {
  const en = side(data) === 1,
    model = objectCatalog.find(m => m.id === 'oggetto-' + id),
    copy = model[en ? 'en' : 'it'],
    image = objectImage(model.id);
  return `<article class="bench-object${i ? '' : ' is-current'}" id="${model.id}" data-bench-object="${model.id}">
      <div class="bench-stage"><img src="${image}" width="1440" height="960" alt="${e(copy.description)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></div>
      <div class="bench-bar">
        <h2>${e(copy.name)}</h2>
        <span class="bench-count" aria-hidden="true">${i + 1} / ${theme.objects.length}</span>
        <button type="button" class="button primary js-only" data-bench-spin aria-pressed="false">${en ? 'Rotate' : 'Ruota'}</button>
        <button type="button" class="button js-only" data-bench-next>${en ? 'Next object' : 'Oggetto successivo'}</button>
        <a class="button" data-object-mesh="${model.id}" href="${image}" aria-haspopup="dialog">${en ? 'Tools and files' : 'Strumenti e file'}</a></div>
      <div class="bench-reading">
        <section>
          <h3>${en ? 'Explanation' : 'Spiegazione'}</h3>
          <p>${e(copy.description)}</p>
          <a class="text-link" href="${e(model.href)}">${e(copy.related)} ↗</a></section>
        <section>
          <h3>${en ? 'Formula and limits' : 'Formula e limiti'}</h3>
          ${objectEquation(model.id, en ? 'en' : 'it')}</section>
      </div>
    </article>`;
}
function benchPage(theme, data) {
  const en = side(data) === 1,
    list = refs => refs.map(ref => themeEntry(ref, data)).filter(Boolean);
  const groups = [
    [
      en ? 'Courses and their modules' : 'Corsi e moduli',
      coursesOf(theme, data).flatMap(c => [
        { kind: 'course', title: c.title, href: `corso-${c.id}.html`, meta: c.academicYear },
        ...data.lectures.filter(l => l.course === c.id).map(moduleEntry),
      ]),
    ],
    [
      en ? 'Research' : 'Ricerca',
      list([...theme.areas.map(id => 'area:' + id), ...theme.publications.map(id => 'pub:' + id)]),
    ],
    [en ? 'Essays' : 'Saggi', essaysOf(theme, data)],
    [en ? 'Readings and profile' : 'Letture e profilo', list(theme.reading)],
    [
      en ? 'Other models in the atlas' : 'Altri modelli dell’atlante',
      list(theme.atlas.map(ref => (ref.includes(':') ? ref : 'atlante:' + ref))),
    ],
  ].filter(([, entries]) => entries.length);
  const panels = [
    ['percorso', en ? 'Path' : 'Percorso', theme.guide, benchPath(theme.path, data)],
    [
      'oggetti',
      en ? 'Objects' : 'Oggetti',
      en ? 'Choose one to bring it onto the bench.' : 'Scegline uno per portarlo sul banco.',
      benchList(list(theme.objects.map(id => 'oggetto:' + id)), data),
    ],
    [
      'contenuti',
      en ? 'All contents' : 'Tutti i contenuti',
      '',
      [...theme.labs, ...(theme.more || [])]
        .map(arte => theme.path.find(step => step.arte === arte) || { arte })
        .map(({ arte, object, modules }) =>
          benchArte({ arte, object, modules: data.themes.links[arte] ? modules : null }, data),
        )
        .join('') + groups.map(([title, entries]) => `<h3>${title}</h3>${benchList(entries, data)}`).join(''),
    ],
  ];
  return `<div class="shell bench" data-bench data-rain-context="${theme.context}" data-rain="${e(JSON.stringify(theme.formulas))}">
      <header class="bench-head">
        <h1>${e(theme.name)}</h1>
        <p>${e(theme.use)} ${e(theme.copy)}</p>
      </header>
      <div class="bench-table" aria-label="${en ? '3D objects' : 'Oggetti 3D'}" role="region">${theme.objects.map((id, i) => benchObject(id, theme, i, data)).join('')}</div>
      <div class="bench-index">
        <div class="bench-tabs js-only" role="tablist" aria-label="${en ? 'Contents of the theme' : 'Contenuti del tema'}">${panels
          .map(
            ([id, title], i) =>
              `<button type="button" role="tab" id="scheda-${id}" aria-controls="${id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${title}</button>`,
          )
          .join('')}</div>
        ${panels
          .map(
            (
              [id, title, text, body],
              i,
            ) => `<section class="bench-panel${i ? '' : ' is-current'}" id="${id}" data-bench-panel>
                <h2>${title}</h2>
                ${text ? `<p>${e(text)}</p>` : ''}${body}</section>`,
          )
          .join('')}
      </div>
    </div>`;
}
export function themePages(data) {
  return data.themes.items.map(theme => ({
    file: theme.file,
    title: theme.name,
    description: theme.use + ' ' + theme.copy,
    body: benchPage(theme, data),
  }));
}
/** Each course, essay and research topic links back to the themes it belongs to. */
export function themeReturn(file, data) {
  const found = data.themes.items.filter(theme => belongs(theme, file, data));
  if (!found.length) return '';
  const en = side(data) === 1;
  return `<nav class="theme-return" aria-label="${en ? 'Theme' : 'Tema'}">
      <div class="shell">${found
        .map(
          theme =>
            `<a data-hue="${theme.id}" href="${theme.file}"><img src="media/images/temi/${theme.id}.webp" width="640" height="427" alt="" loading="lazy" decoding="async"><span><span class="label">${en ? 'Theme' : 'Tema'}</span><strong>${e(theme.name)}</strong><span>${e(theme.use)}</span></span></a>`,
        )
        .join('')}</div>
    </nav>`;
}
export function themeSearchEntries(data) {
  return data.themes.items.map(theme => ({
    url: theme.file,
    title: theme.name,
    kind: side(data) ? 'Theme' : 'Tema',
    context: theme.use,
    keywords: 'temi themes',
  }));
}
