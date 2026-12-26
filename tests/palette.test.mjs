import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inkColour, pageTone, themeColours } from '../src/drawing/solid.mjs';
import { basalto } from '../src/meshes/basalto.mjs';
import { makeObject, objectHue, objectIds } from '../src/objects/index.mjs';
import { themeIds } from '../src/theme-index.mjs';
import { flat } from './flat.mjs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const site = flat('site.css');
const tokens = rule => {
  const found = Object.fromEntries(
    [...rule.matchAll(/--([a-z-]+):(#[0-9a-f]{3,6})/g)].map(m => [
      m[1],
      m[2].length === 4 ? '#' + [...m[2].slice(1)].map(c => c + c).join('') : m[2],
    ]),
  );
  // On a dark ground the colour of the theme is its vivid one.
  return rule.includes('--theme:var(--vivid)') ? { ...found, theme: found.vivid } : found;
};
const dark = tokens(site.match(/:root\{[^}]*\}/)[0]),
  light = { ...dark, ...tokens(site.match(/\.reading-mode\{[^}]*\}/)[0]) };
const hues = flat('hues.css'),
  ids = themeIds;
const hue = (id, theme) => ({
  ...theme,
  ...tokens(
    hues.split('}').find(rule =>
      rule
        .replace(/\/\*.*?\*\//gs, '')
        .split('{')[0]
        .split(',')
        .includes(`${theme === light ? '.reading-mode ' : ''}[data-hue="${id}"]`),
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
test('the theme colours are neither faded nor glaring, and none outshines the others', () => {
  const accents = ids.map(id => hue(id, dark).theme),
    steps = accents.map(c => contrast(c, dark.panel));
  for (const [i, c] of accents.entries())
    assert.ok(chroma(c) >= 0.105 && chroma(c) <= 0.185, `${ids[i]} chroma ${chroma(c).toFixed(3)}`);
  assert.ok(Math.min(...steps) >= 6.5 && Math.max(...steps) <= 12, steps.map(x => x.toFixed(1)).join());
  // The two themes of physics share the blue; every other theme has a colour of its own.
  assert.equal(hue('quanti', dark).theme, hue('spazio', dark).theme);
  assert.equal(new Set(accents).size, ids.length - 1);
  // The site as a whole is ivory, so that no theme is taken for it.
  assert.ok(chroma(dark.theme) < 0.03 && chroma(light.theme) < 0.03);
});
test('the renderers paint on the colour of the page, with the line colour of each theme', () => {
  assert.deepEqual(channels(dark.bg), pageTone);
  assert.deepEqual(Object.keys(themeColours).sort(), [...ids].sort());
  for (const id of ids) assert.deepEqual(themeColours[id], channels(hue(id, dark).theme), id);
  // A solid is white, and the plane figures share its white; their only colour is that of the theme.
  const pens = flat('figures.css').match(/:root,\[data-hue\]\{[^}]*\}/)[0];
  assert.deepEqual(channels(tokens(pens)['pen-white']), inkColour(false, 'corpo'));
  assert.ok(pens.includes('--pen:var(--vivid)'));
  for (const name of ['pen-deep', 'pen-pale'])
    assert.match(pens, new RegExp(`--${name}:color-mix\\(in oklab,var\\(--vivid\\)`));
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
test('no solid has a second colour, and white leads on every one', () => {
  const scenes = [...objectIds.map(makeObject), basalto()];
  for (const { inks, marks, faces, faceInk } of scenes) {
    assert.ok(inks.every(([tinted, level]) => typeof tinted === 'boolean' && [0, 1, 2].includes(level)));
    const own = faceInk || faces.map((_, n) => marks.findLast(([, face]) => face <= n)[0]);
    assert.ok(own.some(ink => !inks[ink][0]));
  }
});
test('the cliff is white, and its columns gather the themes of the menu', () => {
  const { inks, faceInk, faceTheme, faces } = basalto();
  assert.ok(faceInk.every(ink => !inks[ink][0]));
  assert.deepEqual(inks.at(-1), [true, 2]);
  assert.equal(faceTheme.length, faces.length);
  assert.deepEqual([...new Set(faceTheme)].sort(), [...ids.keys()]);
});
