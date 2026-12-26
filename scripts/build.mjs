import { inventory, offlineBodies, publicCatalog, publishSource, sceneName } from './release-assets.mjs';
import { buildMeshes } from './mesh-posters.mjs';
import { buildDrawing, buildObjects } from './object-bundle.mjs';
import { objectCatalog } from '../src/object-studies.mjs';
import { siteIcon, iconSizes } from './site-icon.mjs';
import { compactCss, compactHtml, compactJs } from './compact.mjs';
import { rootReferences } from '../src/not-found.mjs';
import { meshCatalog } from '../src/mesh-studies.mjs';
import { solarwindsId } from '../src/article-diagrams.mjs';
import { branchesEssayId, modelEssayId, thinkingEssayId } from '../src/scientific-articles.mjs';
import { structuredData, rss } from '../src/seo.mjs';
import { searchEntries } from '../src/search.mjs';
import { ambientContext } from '../src/experience.mjs';
import { isReviewedArtwork, validateSourceBoundary, validatePublicBoundary } from '../src/security.mjs';
import { loadAmbientFormulas } from '../src/ambient-content.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { loadContent } from '../src/content.mjs';
import { validateMedia } from '../src/media.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { hueOf } from '../src/themes.mjs';
import { moduleSites } from '../src/teaching-apps.mjs';
import { safeExternal, escapeHtml } from '../src/safety.mjs';
import { languages } from '../src/i18n.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const preview = process.argv.includes('--preview'),
  release = process.argv.includes('--release'),
  editorial = process.argv.includes('--drafts');
if (editorial && !preview) throw Error('Le bozze possono essere generate solo con --preview.');
const out = path.join(root, preview ? 'preview' : 'dist');
validateSourceBoundary(root);
validatePublicBoundary(root);
const datasets = Object.fromEntries(
  languages.map(language => [language, loadContent(root, { preview: editorial, language })]),
);
validateMedia(root);
const data = datasets.it;
const css = [
  'fonts.css',
  'site.css',
  'select.css',
  'hues.css',
  'themes.css',
  'visual.css',
  'mesh-studies.css',
  'mesh-viewer.css',
  'ambient.css',
  'identity.css',
  'teaching-apps.css',
  'module-window.css',
  'lab-models.css',
  'header.css',
  'experience.css',
  'geometry.css',
  'cyber-network.css',
  'paths.css',
  'scientific-articles.css',
  'figures.css',
  'light.css',
  'opening.css',
]
  .map(f => compactCss(fs.readFileSync(path.join(root, 'src', f), 'utf8')))
  .join('\n');
const formulaData = loadAmbientFormulas(root);
const formulaScript =
  'window.MDCFormulaCatalog=' + JSON.stringify(formulaData).replace(/</g, '\\u003c').replace(/>/g, '\\u003e') + ';';
// Keep section styles with their content so direct, progressive and offline views agree.
const pageStyles = new Map(
  [
    ['cv.html', 'profile.css'],
    ['ricerca.html', 'research-map.css'],
    ['laboratori.html', 'lab-panels.css'],
    ['corso-quantum-post-quantum-computing-2026-2027.html', 'study-workbench.css'],
    ['geometrie.html', 'atlas-studies.css'],
    ['esperimenti.html', 'experiments.css'],
    ['articolo-' + solarwindsId + '.html', 'article-diagrams.css'],
    ['articolo-' + branchesEssayId + '.html', 'branches-article.css', 'branches'],
    ['articolo-' + modelEssayId + '.html', 'model-figure.css'],
  ].map(([page, file, name = path.basename(file, '.css')]) => {
    const sheets = page === 'geometrie.html' ? [file, 'mesh-equations.css'] : [file];
    const content = sheets.map(f => compactCss(fs.readFileSync(path.join(root, 'src', f), 'utf8'))).join('\n');
    const digest = createHash('sha256').update(content).digest();
    const src = 'assets/' + name + '-' + digest.toString('hex').slice(0, 12) + '.css';
    return [page, { content, src, integrity: 'sha256-' + digest.toString('base64') }];
  }),
);
const meshes = buildMeshes();
const meshScript = [
  '(() => {',
  meshes.script,
  'const meshCatalog = ' + JSON.stringify(meshCatalog).replace(/</g, '\\u003c') + ';',
  ...['meshes/parameters.js', 'mesh-viewer.js', 'basalt-home.js'].map(file =>
    fs.readFileSync(path.join(root, 'src', file), 'utf8'),
  ),
  '})();',
].join('\n');
function pageRuntime(
  name,
  selector,
  files,
  source = files.map(file => fs.readFileSync(path.join(root, 'src', file), 'utf8')).join('\n'),
) {
  const content = compactJs(source);
  const digest = createHash('sha256').update(content).digest();
  return {
    selector,
    content,
    src: 'assets/' + name + '-' + digest.toString('hex').slice(0, 12) + '.js',
    integrity: 'sha256-' + digest.toString('base64'),
  };
}
// The scientific viewer needs only the export formats, not the mesh catalogue.
const meshTargets = '[data-mesh-open],[data-profile-mesh],[data-object-mesh]';
const meshExport = '(() => {\n' + fs.readFileSync(path.join(root, 'src', 'mesh-export.js'), 'utf8') + '\n})();';
const pageRuntimes = [
  pageRuntime('mesh-export', meshTargets + ',[data-geometry]', [], meshExport),
  pageRuntime(
    'mesh-drawing',
    meshTargets + ',[data-geometry]',
    [],
    buildDrawing(['drawing/solid-gl.js', 'drawing/names.js', 'drawing/runtime.js']),
  ),
  pageRuntime('mesh-viewer', meshTargets, [], meshScript),
  pageRuntime('profile-models', '[data-profile-mesh]', [], meshes.profile.script),
  pageRuntime('theme-objects', '[data-object-mesh]', [], buildObjects('objects/runtime.js')),
  pageRuntime('bench', '[data-bench]', ['bench.js']),
  pageRuntime('essay-experiments', '[data-essay-experiment]', ['essay-experiments.js']),
  pageRuntime('branches', '[data-branches-article]', ['branches-article.js']),
  pageRuntime('experiments', '[data-experiment]', ['math-models.js', 'experiments.js']),
  pageRuntime('cyber-network', '[data-cyber-open]', ['cyber-network.js']),
  pageRuntime('research-map', '[data-research-map]', ['research-map.js']),
  pageRuntime('study-workbench', '[data-study-workbench]', ['study-workbench.js']),
  pageRuntime('atlas-filters', '[data-atlas-filter]', ['atlas-filters.js']),
  pageRuntime('blog-filters', '[data-blog-tools]', ['blog-filters.js']),
];
const pageLoader = `
(() => {
 const assets=${JSON.stringify(pageRuntimes.map(({ selector, src, integrity }) => ({ selector, src, integrity })))};
 const loaded=new Set();
 function load(){
  if(document.body.dataset.portable==='true')return;
  for(const {selector,src,integrity} of assets){
   if(loaded.has(src))continue;
   const mesh=src.startsWith('assets/mesh-');
   const shared=mesh&&location.hash.startsWith('#mesh3d=');
   if(!shared&&!document.querySelector(selector))continue;
   loaded.add(src);
   const script=document.createElement('script');
   if(mesh)script.async=false; // Execute the exporter before the viewer, even on a cold cache.
   script.src=document.body.dataset.resourceBase+src;
   script.integrity=integrity;
   script.crossOrigin='anonymous';
   script.onerror=()=>{script.remove();loaded.delete(src);};
   document.head.append(script);
  }
 }
 load();
 window.addEventListener('mdc:content-change',load);
 window.addEventListener('hashchange',load);
})();`;
const js =
  compactJs(pageLoader) +
  '\n' +
  formulaScript +
  '\n' +
  [
    'i18n-client.js',
    'app.js',
    'search.js',
    'reading.js',
    'effects.js',
    'sound.js',
    'travel-gallery.js',
    'geometry-loader.js',
    'orbit-controls.js',
    'matrix-rain.js',
    'teaching-app-launch.js',
    'navigation.js',
    'module-window.js',
    'light.js',
    'opening.js',
  ]
    .map(f => compactJs(fs.readFileSync(path.join(root, 'src', f), 'utf8')))
    .join('\n');
const viewer = fs.readFileSync(path.join(root, 'public/assets/geometry-viewer.js'), 'utf8');
const hash = x => createHash('sha256').update(x).digest('base64');
const runtime = {
  src: 'assets/geometry-viewer-' + createHash('sha256').update(viewer).digest('hex').slice(0, 12) + '.js',
  integrity: 'sha256-' + hash(viewer),
};
// Loaded in the head and blocking by design: it must run before the header is laid out.
const boot = fs.readFileSync(path.join(root, 'src', 'boot.js'), 'utf8');
const icons = iconSizes.map(size => {
  const bytes = siteIcon(size);
  return {
    bytes,
    size,
    rel: size === 180 ? 'apple-touch-icon' : 'icon',
    src: `assets/icon-${size}-${createHash('sha256').update(bytes).digest('hex').slice(0, 12)}.png`,
  };
});
for (const d of Object.values(datasets)) {
  d.geometryRuntime = runtime;
  for (const g of d.geometry.items) {
    g.runtimeScene = sceneName(g);
    for (const v of g.views || []) v.runtimeScene = sceneName(v);
  }
}
const geometryManifest = JSON.parse(fs.readFileSync(path.join(root, 'public/geometry/manifest.json'), 'utf8'));
const geometryScenes = [
  ...new Map(geometryManifest.flatMap(g => [...(g.views || []), g]).map(g => [g.id, g])).values(),
];
for (const g of geometryScenes) {
  if ((g.file && !/^[a-z-]+\.(svg|webp)$/.test(g.file)) || !/^scenes\/[a-z-]+\.bin$/.test(g.scene))
    throw Error('Percorso geometria non valido');
  const bytes = g.file ? fs.readFileSync(path.join(root, 'public/geometry', g.file)) : null,
    scene = fs.readFileSync(path.join(root, 'public/geometry', g.scene));
  if (bytes && createHash('sha256').update(bytes).digest('hex') !== g.sha256)
    throw Error('Geometria diversa dal manifest: ' + g.file);
  if (
    scene.subarray(0, 4).toString() !== 'MDC3' ||
    scene.length > 300000 ||
    createHash('sha256').update(scene).digest('hex') !== g.sceneSha256
  )
    throw Error('Scena non valida: ' + g.id);
  if (
    g.file?.endsWith('.svg') &&
    /<(?:script|text|foreignObject|image|use)\b|\son\w+\s*=|(?:href|style)\s*=/i.test(bytes.toString('utf8'))
  )
    throw Error('SVG non decorativo o non sicuro: ' + g.file);
}
// The window of the modules shows these sites and no other page.
const moduleSources = moduleSites(data).join(' ');
export const policy = (script, embedded = false, stylesheet = css) =>
  `default-src 'none'; script-src 'sha256-${hash(script)}' ${embedded ? '' : `'sha256-${hash(boot)}' `}'sha256-${hash(viewer)}' ${pageRuntimes.map(asset => "'" + asset.integrity + "'").join(' ')}; script-src-attr 'none'; style-src ${embedded ? '' : "'self' "}'sha256-${hash(stylesheet)}'; img-src 'self'${embedded ? ' data:' : ''}; style-src-attr 'none'; font-src ${embedded ? 'data:' : "'self'"}; worker-src 'none'; manifest-src 'none'; connect-src 'self'; object-src 'none'; frame-src ${embedded ? "'none'" : moduleSources}; base-uri 'none'; form-action 'none'; media-src 'none'`;
const assets = {
  css: {
    src: 'assets/site-' + createHash('sha256').update(css).digest('hex').slice(0, 12) + '.css',
    integrity: 'sha256-' + hash(css),
  },
  js: {
    src: 'assets/site-' + createHash('sha256').update(js).digest('hex').slice(0, 12) + '.js',
    integrity: 'sha256-' + hash(js),
  },
  boot: {
    src: 'assets/boot-' + createHash('sha256').update(boot).digest('hex').slice(0, 12) + '.js',
    integrity: 'sha256-' + hash(boot),
  },
  fonts: ['chakra-petch-600-latin', 'plex-sans-400-latin1', 'plex-mono-400-latin1'].map(
    name => 'assets/fonts/' + name + '.woff2',
  ),
  icons: icons.map(({ rel, size, src }) => ({ rel, size, src })),
};
const searchAssets = Object.fromEntries(
  languages.map(l => {
    const text = JSON.stringify(searchEntries(datasets[l]));
    const src = `assets/search-${l}-${createHash('sha256').update(text).digest('hex').slice(0, 12)}.json`;
    datasets[l].searchIndex = src;
    return [l, { src, text }];
  }),
);
const csp = policy(js),
  pageSets = Object.fromEntries(languages.map(l => [l, renderPages(datasets[l])]));
if (pageSets.it.map(p => p.file).join('|') !== pageSets.en.map(p => p.file).join('|'))
  throw Error('Le lingue devono avere percorsi equivalenti.');
let siteUrl = (process.env.SITE_URL || data.site.siteUrl || '').trim();
if (siteUrl && (!safeExternal(siteUrl) || /YOUR_|TUOUSERNAME|example\.(com|org)|\.test(?:\/|$)/i.test(siteUrl)))
  throw Error('SITE_URL deve essere un vero URL HTTPS.');
if (release && !siteUrl) throw Error('Per il rilascio impostare SITE_URL.');
if (siteUrl && !siteUrl.endsWith('/')) siteUrl += '/';
const indexable = !!siteUrl && !preview && data.site.published;
const pagePath = (language, file) => (language === 'en' ? 'en/' : '') + (file === 'index.html' ? '' : file);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const sources = path.join(root, 'public');
fs.cpSync(sources, out, {
  recursive: true,
  filter: file => publishSource(path.relative(sources, file).split(path.sep).join('/')),
});
fs.writeFileSync(path.join(out, 'geometry/manifest.json'), JSON.stringify(publicCatalog(geometryManifest)));
for (const [ref, bytes] of meshes.posters) {
  const file = path.join(out, ref);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}
for (const g of geometryScenes)
  fs.copyFileSync(path.join(root, 'public/geometry', g.scene), path.join(out, 'geometry', sceneName(g)));
fs.writeFileSync(path.join(out, runtime.src), viewer);
for (const style of pageStyles.values()) fs.writeFileSync(path.join(out, style.src), style.content);
for (const asset of pageRuntimes) fs.writeFileSync(path.join(out, asset.src), asset.content);
for (const asset of Object.values(searchAssets)) fs.writeFileSync(path.join(out, asset.src), asset.text);
fs.writeFileSync(path.join(out, assets.css.src), css);
fs.writeFileSync(path.join(out, assets.js.src), js);
fs.writeFileSync(path.join(out, assets.boot.src), boot);
for (const icon of icons) fs.writeFileSync(path.join(out, icon.src), icon.bytes);
const structuredHashes = new Set();
for (const language of languages) {
  const target = path.join(out, language === 'en' ? 'en' : '');
  fs.mkdirSync(target, { recursive: true });
  for (const page of pageSets[language]) {
    const canonical = indexable && page.file !== '404.html' ? new URL(pagePath(language, page.file), siteUrl).href : '';
    const alternates = canonical
      ? languages
          .map(
            l =>
              `<link rel="alternate" hreflang="${l}" href="${escapeHtml(new URL(pagePath(l, page.file), siteUrl).href)}">`,
          )
          .join('') +
        `<link rel="alternate" hreflang="x-default" href="${escapeHtml(new URL(pagePath('it', page.file), siteUrl).href)}">`
      : '';
    const structured = structuredData(datasets[language], page, canonical),
      structuredHash = structured ? hash(structured) : '';
    if (structuredHash) structuredHashes.add(structuredHash);
    const pageCsp = structured ? csp.replace('script-src ', `script-src 'sha256-${structuredHash}' `) : csp;
    // Body-local stylesheet follows the page through progressive navigation, including back/forward.
    const style = pageStyles.get(page.file);
    const outputPage = style
      ? {
          ...page,
          body: `<link rel="stylesheet" href="${style.src}" integrity="${style.integrity}" crossorigin="anonymous">${page.body}`,
        }
      : page;
    const html = compactHtml(
      shellHtml({
        data: datasets[language],
        page: outputPage,
        css,
        js,
        csp: pageCsp,
        canonical,
        alternates,
        assets,
        structured,
      }),
    );
    // The host serves 404.html at any depth; with a known site address its links start from the root.
    fs.writeFileSync(
      path.join(target, page.file),
      page.file === '404.html' && siteUrl ? rootReferences(html, siteUrl, language) : html,
    );
  }
}
for (const l of languages)
  fs.writeFileSync(
    path.join(out, l === 'en' ? 'en/feed.xml' : 'feed.xml'),
    rss(datasets[l], siteUrl || 'https://marzione00.github.io/Personal_web_page/'),
  );
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.mkdirSync(path.join(out, '.well-known'), { recursive: true });
fs.writeFileSync(
  path.join(out, '.well-known/security.txt'),
  'Contact: mailto:marzio.decorato@outlook.it\nExpires: 2027-05-08T00:00:00Z\nPreferred-Languages: it, en\n',
);
fs.writeFileSync(
  path.join(out, '_headers'),
  `# Hosting that supports _headers only. GitHub Pages does NOT read this file.\n/*\n  Content-Security-Policy: ${csp.replace('script-src ', 'script-src ' + [...structuredHashes].map(h => "'sha256-" + h + "'").join(' ') + ' ')}; frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), display-capture=()\n`,
);
fs.writeFileSync(
  path.join(out, 'robots.txt'),
  indexable ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n` : 'User-agent: *\nDisallow: /\n',
);
if (indexable) {
  const urls = languages.flatMap(l =>
    pageSets[l]
      .filter(p => p.file !== '404.html')
      .map(p => `<url><loc>${escapeHtml(new URL(pagePath(l, p.file), siteUrl).href)}</loc></url>`),
  );
  fs.writeFileSync(
    path.join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
  );
}
const { files, media } = inventory(out);
fs.writeFileSync(
  path.join(out, 'build-info.json'),
  JSON.stringify(
    {
      files,
      version: data.site.version,
      languages,
      preview,
      editorial,
      indexable,
      pages: pageSets.it.length + pageSets.en.length,
      pagesPerLanguage: pageSets.it.length,
      media,
      geometry: geometryManifest.map(g => g.id),
      meshStudies: meshCatalog.map(m => m.id),
      profileModels: meshes.profile.catalog.map(m => m.id),
      themeObjects: objectCatalog.map(m => m.id),
      generatedAt: new Date().toISOString(),
      dependencies: 0,
    },
    null,
    2,
  ),
);
if (preview) {
  const pdfPaths = new Set(
    [
      data.profile.cvPdf,
      ...data.lectures.flatMap(l => l.files),
      ...data.posts.map(p => p.pdf).filter(Boolean),
      ...(data.posts.some(p => p.id === thinkingEssayId) ? ['media/docs/' + thinkingEssayId + '-tavole.pdf'] : []),
    ].map(s => s.replace(/^\//, '')),
  );
  const embedded = Object.fromEntries(
    [...pdfPaths].map(ref => [
      ref,
      { name: path.basename(ref), base64: fs.readFileSync(path.join(root, 'public', ref)).toString('base64') },
    ]),
  );
  const sceneTable = Object.fromEntries(
    geometryScenes.map(g => [g.id, fs.readFileSync(path.join(root, 'public/geometry', g.scene)).toString('base64')]),
  );
  const extra = `\n(() => {
 const views=Array.from(document.querySelectorAll('[data-view]'));
 let firstRoute=true;
 function show(file,anchor=''){
  const view=views.find(v=>v.dataset.view===file);if(!view)return false;
  const changed=views.some(v=>!v.hidden&&v!==view);
  const update=()=>{
  views.forEach(v=>v.hidden=v!==view);
  document.querySelectorAll('#primary-nav a').forEach(a=>{if(a.getAttribute('href')===view.dataset.section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.querySelectorAll('[data-language]').forEach(a=>{a.dataset.page=file;a.href=(a.dataset.language==='en'?'Topological_Manifolds_preview_EN.html':'Topological_Manifolds_anteprima.html')+'#/'+file+(anchor?'#'+anchor:'');});
  document.querySelector('#primary-nav')?.classList.remove('is-open');document.querySelector('[data-menu]')?.setAttribute('aria-expanded','false');
  document.body.dataset.page=file;
  document.body.dataset.ambientContext=view.dataset.ambientContext;
  window.dispatchEvent(new Event('mdc:content-change'));
  document.title=view.dataset.title+' — Topological Manifolds';window.scrollTo(0,0);
  const destination=anchor?view.querySelector('#'+CSS.escape(anchor)+',[data-local-anchor="'+CSS.escape(anchor)+'"]'):view.querySelector('h1');if(destination){destination.setAttribute('tabindex','-1');destination.focus({preventScroll:true});if(anchor)destination.scrollIntoView();}

  };
  if(!firstRoute&&changed&&window.MDCPageTransition)window.MDCPageTransition.run(update);else update();
  firstRoute=false;return true;
 }
 function route(){if(!location.hash.startsWith('#/'))return;const [file,anchor]=location.hash.slice(2).split(/#|%23/i);show(file||'index.html',anchor||'');}
 document.addEventListener('click',e=>{const a=e.target.closest('a');if(e.defaultPrevented||!a||a.hasAttribute('data-language'))return;const href=a.getAttribute('href')||'';const [file,anchor]=href.split('#');if(!views.some(v=>v.dataset.view===file))return;e.preventDefault();document.querySelector('#search-dialog')?.close();if(location.hash==='#/'+href)show(file,anchor);else location.hash='/'+href;});
 window.addEventListener('hashchange',route);route();firstRoute=false;
})();`;
  const portable = `\n(() => {const files=${JSON.stringify(embedded)},urls=new Map();for(const a of document.querySelectorAll('a[href]')){const [ref,fragment]=a.getAttribute('href').replace(/^\\.\\.\\//,'').split('#'),file=files[ref];if(!file)continue;if(!urls.has(ref)){const raw=atob(file.base64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);urls.set(ref,URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})));}a.href=urls.get(ref)+(fragment?'#'+fragment:'');a.dataset.embeddedPdf=file.name;if(a.hasAttribute('download'))a.download=file.name;}})();`;
  const hydrate = `(() => {
  if(location.hash.startsWith('#/')&&/%23/i.test(location.hash)){
   try{history.replaceState(null,'',location.hash.replace(/%23/i,'#'));}catch{}
  }
  const sources=new Map();
  for(const img of document.querySelectorAll('img[data-original-src]')){
   const key=img.dataset.originalSrc;
   if(img.hasAttribute('src'))sources.set(key,img.src);
   else if(sources.has(key))img.src=sources.get(key);
  }
 })();`;
  const combined =
    hydrate +
    '\nwindow.MDCSearchIndexes=' +
    JSON.stringify(Object.fromEntries(languages.map(l => [l, searchEntries(datasets[l])]))).replace(/</g, '\\u003c') +
    ';\n' +
    viewer +
    '\nwindow.MDCEmbeddedScenes=' +
    JSON.stringify(sceneTable) +
    ';\n' +
    js +
    '\n' +
    pageRuntimes.map(asset => asset.content).join('\n') +
    extra +
    portable;
  for (const language of languages) {
    const pages = pageSets[language],
      d = datasets[language],
      bodies = offlineBodies(pages);
    const one = {
      ...pages[0],
      body: pages
        .map(
          (p, i) =>
            `<section data-view="${p.file}"${hueOf(p.file, d)} data-section="${p.section || p.file}" data-ambient-context="${ambientContext(p.file)}" data-title="${escapeHtml(p.title)}"${i ? ' hidden' : ''}>${bodies[i]}</section>`,
        )
        .join(''),
    };
    const portableCss = [css, ...Array.from(pageStyles.values(), style => style.content)]
      .join('\n')
      .replace(
        /url\("(fonts\/[a-z0-9-]+\.woff2)"\)/g,
        (_, file) =>
          'url("data:font/woff2;base64,' +
          fs.readFileSync(path.join(root, 'public/assets', file)).toString('base64') +
          '")',
      );
    let standalone = shellHtml({
      data: { ...d, preview: false },
      page: one,
      css: portableCss,
      js: combined,
      csp: policy(combined, true, portableCss),
    });
    standalone = standalone.replace(
      /<body ([^>]*?)data-resource-base="[^"]*">/,
      '<body $1data-resource-base="" data-portable="true">',
    );
    standalone = standalone.replace(/\s(?:srcset|sizes)="[^"]*"/g, '');
    const included = new Set();
    standalone = standalone.replace(/<img\b([^>]*?)\bsrc="([^"<>]+)"([^>]*?)>/g, (match, before, ref, after) => {
      ref = ref.replace(/^\.\.\//, '');
      if (
        !/^(?:media\/images\/[a-z0-9_/-]+\.(?:jpe?g|png|webp)|geometry\/[a-z-]+\.(?:svg|webp))$/i.test(ref) &&
        !isReviewedArtwork(ref)
      )
        throw Error('Immagine non incorporabile: ' + ref);
      if (included.has(ref)) return `<img${before}data-original-src="${ref}"${after}>`;
      included.add(ref);
      const mime = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
      }[path.extname(ref).toLowerCase()];
      return `<img${before}src="data:${mime};base64,${(meshes.posters.get(ref) ?? fs.readFileSync(path.join(root, 'public', ref))).toString('base64')}" data-original-src="${ref}"${after}>`;
    });
    standalone = standalone.replace(
      /<noscript>[\s\S]*?<\/noscript>/,
      `<noscript><p class="noscript">${language === 'en' ? 'This offline preview requires JavaScript to navigate and open embedded PDFs. The multipage site also works without JavaScript.' : 'Questa anteprima offline richiede JavaScript per navigare e aprire i PDF incorporati. Il sito multipagina funziona anche senza JavaScript.'}</p></noscript>`,
    );
    fs.writeFileSync(
      path.join(
        root,
        language === 'en' ? 'Topological_Manifolds_preview_EN.html' : 'Topological_Manifolds_anteprima.html',
      ),
      standalone,
    );
  }
}
console.log(
  `Build ${data.site.version}: ${pageSets.it.length + pageSets.en.length} pagine IT/EN, ${media.files} media condivisi, ${geometryManifest.length} modelli didattici, ${meshCatalog.length} studi a maglia, ${objectCatalog.length} oggetti per tema e ${meshes.profile.catalog.length} modelli del profilo. Indicizzazione: ${indexable ? 'attiva' : 'disattiva'}.`,
);
