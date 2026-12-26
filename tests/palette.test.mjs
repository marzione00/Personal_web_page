import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inkColours, pageTone } from '../src/drawing/solid.mjs';
import { basalto } from '../src/meshes/basalto.mjs';
import { objectHue } from '../src/objects/index.mjs';
import { themeIds } from '../src/theme-index.mjs';
import { flat } from './flat.mjs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const site = flat('site.css');
const tokens = rule =>
  Object.fromEntries(
    [...rule.matchAll(/--([a-z-]+):(#[0-9a-f]{3,6})/g)].map(m => [
      m[1],
      m[2].length === 4 ? '#' + [...m[2].slice(1)].map(c => c + c).join('') : m[2],
    ]),
  );
const dark = tokens(site.match(/:root\{[^}]*\}/)[0]),
  light = { ...dark, ...tokens(site.match(/\.reading-mode\{[^}]*\}/)[0]) };
const hues = flat('hues.css'),
  ids = themeIds;
const hue = (id, theme) => ({
  ...theme,
  ...tokens(
    hues
      .split('}')
      .find(
        line =>
          line.startsWith((theme === light ? '.reading-mode [data-hue="' : '[data-hue="') + id) ||
          (line.startsWith('.reading-mode[data-hue="' + id) && theme === light),
      ),
  ),
});
const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luminance = hex =>
  channels(hex)
    .map(v => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
test('text stays readable on every surface of both themes, without the glare of white on black', () => {
  for (const theme of [dark, light]) {
    for (const surface of ['bg', 'panel', 'raised'])
      for (const [text, least] of [
        ['ink', 7],
        ['body', 5.5],
        ['muted', 4.5],
        ['theme', 4.5],
      ])
        assert.ok(
          contrast(theme[text], theme[surface]) >= least,
          `${text} on ${surface}: ${contrast(theme[text], theme[surface]).toFixed(2)}`,
        );
    for (const id of ids) {
      const own = hue(id, theme);
      for (const surface of ['bg', 'panel', 'raised'])
        assert.ok(contrast(own.theme, own[surface]) >= 4.5, `${id} on ${surface}`);
      assert.ok(
        contrast(own['fill-ink'], own.fill) >= 4.5,
        id + ' button ' + contrast(own['fill-ink'], own.fill).toFixed(2),
      );
    }
  }
  assert.ok(contrast(dark.ink, dark.bg) <= 16);
});
// OKLab chroma: how much colour is left once lightness is set apart.
const chroma = hex => {
  const [r, g, b] = channels(hex).map(v => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const [l, m, s] = [
    [0.4122214708, 0.5363325363, 0.0514459929],
    [0.2119034982, 0.6806995451, 0.1073969566],
    [0.0883024619, 0.2817188376, 0.6299787005],
  ].map(k => Math.cbrt(k[0] * r + k[1] * g + k[2] * b));
  return Math.hypot(
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  );
};
test('the six theme colours are neither faded nor glaring, and none outshines the others', () => {
  const accents = ids.map(id => hue(id, dark).theme),
    steps = accents.map(c => contrast(c, dark.panel));
  for (const [i, c] of accents.entries())
    assert.ok(chroma(c) >= 0.105 && chroma(c) <= 0.185, `${ids[i]} chroma ${chroma(c).toFixed(3)}`);
  assert.ok(Math.min(...steps) >= 6.5 && Math.max(...steps) <= 12, steps.map(x => x.toFixed(1)).join());
  assert.equal(new Set(accents).size, ids.length);
});
test('the renderers paint on the colour of the page, with the line colour of each theme', () => {
  assert.deepEqual(channels(dark.bg), pageTone);
  for (const id of ids) assert.deepEqual(inkColours[id], channels(hue(id, dark).theme), id);
  assert.deepEqual(Object.keys(inkColours).sort(), [...ids, 'avorio'].sort());
  // The plane figures share the same colours under the names they have in the style sheets.
  const pens = tokens(flat('figures.css').match(/:root\{[^}]*\}/)[0]);
  assert.deepEqual(Object.values(pens).sort(), ids.map(id => hue(id, dark).theme).sort());
  for (const theme of JSON.parse(read('content/themes.json')).themes)
    for (const key of theme.objects) assert.equal(objectHue(key), theme.id, key);
  assert.ok(read('src/render.mjs').includes(`theme-color" content="${dark.bg}"`));
  const hex = list => '[' + list.map(v => '0x' + v.toString(16).padStart(2, '0')).join() + ']';
  assert.ok(
    read('scripts/site-icon.mjs')
      .replace(/\s/g, '')
      .includes(`background=${hex(pageTone)},ink=${hex(channels(dark.theme))}`),
  );
});
test('the cliff wears the colours of the themes, in the order of the menu', () => {
  const { inks } = basalto();
  assert.deepEqual(
    inks.slice(1).map(([name]) => name),
    ids,
  );
});
