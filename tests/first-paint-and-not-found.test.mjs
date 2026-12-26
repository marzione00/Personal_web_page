import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { loadContent } from '../src/content.mjs';
import { renderPages, shellHtml } from '../src/render.mjs';
import { rootReferences } from '../src/not-found.mjs';
import { siteIcon, iconSizes } from '../scripts/site-icon.mjs';
import { flat, flatHtml } from './flat.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const assets = {
  css: { src: 'assets/site-0123456789ab.css', integrity: 'sha256-style' },
  js: { src: 'assets/site-0123456789ab.js', integrity: 'sha256-bundle' },
  boot: { src: 'assets/boot-0123456789ab.js', integrity: 'sha256-boot' },
  icons: [
    { rel: 'icon', size: 32, src: 'assets/icon-32-0123456789ab.png' },
    { rel: 'apple-touch-icon', size: 180, src: 'assets/icon-180-0123456789ab.png' },
  ],
};
function page(language, file) {
  const data = loadContent(root, { language });
  // The build names the search index before rendering; search.js joins it to the resource base.
  data.searchIndex = `assets/search-${language}-0123456789ab.json`;
  return shellHtml({
    data,
    page: renderPages(data).find(p => p.file === file),
    css: '',
    js: '',
    csp: "default-src 'none'",
    assets,
  });
}
const references = html => [...html.matchAll(/(?<![\w-])(?:href|src)="([^"]*)"/g)].map(m => m[1]);

function boot() {
  const classes = new Set(),
    listeners = [];
  class HTMLScriptElement {
    constructor(src) {
      this.src = src;
    }
  }
  vm.runInNewContext(read('src/boot.js'), {
    document: {
      documentElement: { classList: { add: name => classes.add(name), remove: name => classes.delete(name) } },
    },
    HTMLScriptElement,
    addEventListener: (type, listener, capture) => listeners.push({ type, listener, capture }),
  });
  return { classes, listeners, HTMLScriptElement };
}

test('the head script declares JavaScript before the header is laid out', () => {
  const { classes, listeners } = boot();
  assert.deepEqual([...classes], ['js']);
  assert.deepEqual(
    listeners.map(({ type, capture }) => [type, capture]),
    [['error', true]],
  );
  for (const language of ['it', 'en']) {
    const html = flatHtml(page(language, 'index.html')),
      prefix = language === 'en' ? '../' : '';
    const tag = `<script src="${prefix}assets/boot-0123456789ab.js" integrity="sha256-boot" crossorigin="anonymous"></script>`;
    assert.ok(html.includes(tag + '</head>'), language);
    assert.ok(html.indexOf(tag) > html.indexOf('rel="stylesheet"'), language);
    assert.match(html, /<script src="[^"]*assets\/site-0123456789ab\.js"[^>]* defer><\/script><\/body>/);
  }
});

test('the compact header depends only on descendants of .js, so the root class is enough', () => {
  const styles = fs
    .readdirSync(new URL('../src/', import.meta.url))
    .filter(file => file.endsWith('.css'))
    .map(file => flat(file))
    .join('\n');
  assert.match(styles, /\.js \.nav:not\(\.is-open\)\{display:none\}/);
  assert.doesNotMatch(styles, /body\.js|\.js\.[a-z]|:not\(\.js\)/);
  assert.match(flat('app.js'), /document\.body\.classList\.add\('js'\)/);
});

test('a failed shared bundle restores the expanded navigation, other failures do not', () => {
  const { classes, listeners, HTMLScriptElement } = boot(),
    [{ listener }] = listeners;
  listener({ target: new HTMLScriptElement('https://example.org/site/assets/mesh-viewer-0123456789ab.js') });
  listener({ target: { src: 'https://example.org/site/assets/site-0123456789ab.js' } });
  assert.deepEqual([...classes], ['js']);
  listener({ target: new HTMLScriptElement('https://example.org/site/assets/site-0123456789ab.js') });
  assert.deepEqual([...classes], []);
});

test('without a hosted build the page shell keeps its previous head', () => {
  const data = loadContent(root),
    first = renderPages(data)[0];
  const html = shellHtml({ data, page: first, css: '', js: '', csp: "default-src 'none'" });
  assert.doesNotMatch(html, /assets\/boot-|rel="(?:icon|preload)"|apple-touch-icon/);
});

test('every page links the three icons drawn from the header mark', () => {
  const html = page('en', 'cv.html');
  assert.ok(
    html.includes('<link rel="icon" type="image/png" sizes="32x32" href="../assets/icon-32-0123456789ab.png">'),
  );
  assert.ok(
    html.includes(
      '<link rel="apple-touch-icon" type="image/png" sizes="180x180" href="../assets/icon-180-0123456789ab.png">',
    ),
  );
  assert.deepEqual(iconSizes, [32, 180, 192]);
  assert.throws(() => siteIcon(64), /Dimensione icona/);
  const ink = [0xf3, 0xec, 0xdb],
    background = [0x0c, 0x0b, 0x09];
  for (const size of iconSizes) {
    const bytes = siteIcon(size);
    assert.deepEqual(bytes, siteIcon(size));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20), bytes[24], bytes[25]], [size, size, 8, 6]);
    const start = bytes.indexOf('IDAT'),
      rows = inflateSync(bytes.subarray(start + 4, start + 4 + bytes.readUInt32BE(start - 4)));
    const pixel = (x, y) => {
      const offset = (4 * size + 1) * Math.floor(y * size) + 1 + 4 * Math.floor(x * size);
      return [...rows.subarray(offset, offset + 3)];
    };
    assert.deepEqual(pixel(0.02, 0.02), background, 'margin');
    assert.deepEqual(pixel(0.5, 0.125), ink, 'outline');
    assert.deepEqual(pixel(0.297, 0.5), ink, 'left stem of the M');
    assert.deepEqual(pixel(0.5, 0.4), background, 'opening between the diagonals');
    assert.deepEqual(pixel(0.875, 0.875), background, 'corner notch');
  }
});

test('the not-found page addresses everything from the site root, in both languages', () => {
  const local = /^(?:https:|mailto:|#|\/)/;
  for (const [siteUrl, base] of [
    ['https://marzione00.github.io/Personal_web_page/', '/Personal_web_page/'],
    ['https://www.mdctopologicalmanifolds.it/', '/'],
  ]) {
    const it = rootReferences(page('it', '404.html'), siteUrl, 'it'),
      en = rootReferences(page('en', '404.html'), siteUrl, 'en');
    for (const html of [it, en]) {
      assert.deepEqual(
        references(html).filter(ref => !local.test(ref)),
        [],
      );
      assert.ok(html.includes(`data-resource-base="${base}"`));
      assert.ok(html.includes(`href="${base}assets/site-0123456789ab.css"`));
      assert.ok(html.includes(`src="${base}assets/boot-0123456789ab.js"`));
      assert.ok(html.includes(`src="${base}assets/site-0123456789ab.js"`));
      assert.ok(html.includes(`href="${base}assets/icon-32-0123456789ab.png"`));
      assert.ok(html.includes(`href="${base}404.html" data-language="it"`));
      assert.ok(html.includes(`href="${base}en/404.html" data-language="en"`));
      assert.ok(html.includes('href="#main"'));
      assert.ok(html.includes('href="https://creativecommons.org/licenses/by-nc-nd/4.0/"'));
      assert.ok(html.includes('data-search-index="assets/search-'));
    }
    assert.ok(it.includes(`<a class="button primary" href="${base}index.html">`));
    assert.ok(en.includes(`<a class="button primary" href="${base}en/index.html">`));
    assert.ok(it.includes(`<a href="${base}cerca.html">`));
    assert.ok(en.includes(`<a href="${base}en/cerca.html">`));
  }
});

test('responsive candidates and encoded references keep their form', () => {
  const html =
    '<body data-resource-base="../"><img src="../media/images/a.jpg" srcset="../media/images/a-480.webp 480w, ../media/images/a-768.webp 768w"><a href="cerca.html?q=a&amp;b=c#esito">x</a>';
  assert.equal(
    rootReferences(html, 'https://example.org/site/', 'en'),
    '<body data-resource-base="/site/"><img src="/site/media/images/a.jpg" srcset="/site/media/images/a-480.webp 480w, /site/media/images/a-768.webp 768w"><a href="/site/en/cerca.html?q=a&amp;b=c#esito">x</a>',
  );
});

test('Aruba serves the same not-found page for missing addresses', () => {
  const server = read('deploy/aruba/.htaccess');
  assert.match(server, /^ErrorDocument 404 \/404\.html$/m);
  // What a page cannot forbid by itself, on the server that accepts these rules.
  for (const rule of [
    `Content-Security-Policy "frame-ancestors 'none'"`,
    'X-Frame-Options "DENY"',
    'X-Content-Type-Options "nosniff"',
    'Referrer-Policy "no-referrer"',
  ])
    assert.ok(server.includes('Header always set ' + rule), rule);
});
