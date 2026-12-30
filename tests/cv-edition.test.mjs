import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The CV is typeset outside the build: this keeps its colours equal to those of the site, on the screen and on paper.
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const cls = read('source-materials/cv/topologicalcv.cls');
const [, print, screen] = cls.match(/\\ifcv@print\n([\s\S]*?)\\else\n([\s\S]*?)\\fi/);
const palette = tex =>
  Object.fromEntries(
    [...tex.matchAll(/\\definecolor\{(\w+)\}\{HTML\}\{(\w{6})\}/g)].map(m => [m[1], m[2].toLowerCase()]),
  );
/** The declarations of the first rule whose selector starts a line, alone or in a list. */
const rule = (css, selector) => {
  const start = css.indexOf('\n' + selector);
  return css.slice(css.indexOf('{', start), css.indexOf('}', start));
};
const value = (block, name) => block.match(new RegExp(`--${name}: #(\\w{6})`))[1];

test('the CV takes its colours from the themes of the site', () => {
  const hues = read('src/hues.css'),
    site = read('src/site.css');
  for (const theme of ['sistemi', 'informazione', 'quanti', 'terra', 'corpo']) {
    assert.equal(palette(print)[theme], value(rule(hues, `.reading-mode [data-hue="${theme}"]`), 'theme'), theme);
    assert.equal(palette(screen)[theme], value(rule(hues, `[data-hue="${theme}"]`), 'vivid'), theme);
  }
  for (const name of ['bg', 'panel', 'ink', 'body', 'muted', 'line'])
    assert.equal(palette(screen)[name], value(rule(site, ':root'), name), name);
});
test('every publication of the CV has the colour of a theme', () => {
  const entries = read('source-materials/cv/cv.bib').split(/^@/m).slice(1);
  assert.ok(entries.length);
  for (const entry of entries) assert.match(entry, /keywords=\{(sistemi|informazione|quanti|terra|corpo)\}/);
});
