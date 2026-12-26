import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { pageTone, solidFrame } from '../src/drawing/solid.mjs';
import { basalto } from '../src/meshes/basalto.mjs';
import { makeObject } from '../src/objects/index.mjs';
import { flat } from './flat.mjs';

const read = file => fs.readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const view = (scene, light) => solidFrame({ hue: 'spazio', ...scene }, 900, 520, scene.yaw, scene.pitch, 0, 1, light);

test('the lamp changes the tone of the faces and leaves every point and every line where it is', () => {
  for (const scene of [basalto(), makeObject('oggetto-pipeline')]) {
    const plain = view(scene),
      left = view(scene, { lamp: { at: 0.1, side: -0.6, strength: 0.55 } }),
      right = view(scene, { lamp: { at: 0.9, side: 0.6, strength: 0.55 } });
    for (const frame of [left, right]) {
      assert.deepEqual([frame.X, frame.Y, frame.Z], [plain.X, plain.Y, plain.Z]);
      assert.deepEqual(frame.ink, plain.ink);
      // A faint light: no face moves far from its own tone.
      assert.ok(frame.paint.every((v, i) => Math.abs(v - plain.paint[i]) < 64));
    }
    assert.notDeepEqual(left.paint, right.paint);
  }
});

test('the drawing board starts from an empty sheet, traces before it paints, and ends on the usual picture', () => {
  const scene = makeObject('oggetto-pipeline'),
    plain = view(scene),
    empty = frame => frame.paint.every((v, i) => Math.abs(v - pageTone[i % 3]) < 0.01);
  const start = view(scene, { seconds: 0 }),
    half = view(scene, { seconds: 1.05 }),
    end = view(scene, { seconds: 2.9 });
  assert.ok(empty(start) && !start.ink.length);
  assert.ok(empty(half) && half.ink.length > 0);
  assert.deepEqual(end.paint, plain.paint);
  assert.equal(end.ink.length, plain.ink.length);
});

// The page as opening.js, light.js and boot.js see it.
function page({ transitions = true, reduced = false, hash = '', seen = false, storage = {} } = {}) {
  const names = new Set(),
    events = {},
    store = { ...(seen ? { 'mdc-seen:blog.html': '1' } : {}) };
  const classList = {
    add: (...list) => list.forEach(n => names.add(n)),
    remove: (...list) => list.forEach(n => names.delete(n)),
    contains: n => names.has(n),
  };
  const title = {
    lights: [{ animationName: 'lamp', startTime: 40 }],
    getAnimations() {
      return [...this.lights, { animationName: 'opening-title', startTime: 100 }];
    },
  };
  const fx = { transitions, reduced, ambient: 'on', paused: false, subscribe: fn => (fx.sync = fn) };
  const window = { MDCEffects: fx, addEventListener: (name, fn) => (events[name] = fn), dispatchEvent() {} };
  const context = {
    window,
    document: {
      hidden: false,
      documentElement: { classList },
      body: { dataset: { page: 'blog.html' } },
      timeline: { currentTime: 400 },
      querySelector: q => (q === 'main h1' ? title : null),
      querySelectorAll: () => [title],
      getElementById: () => null,
      addEventListener() {},
    },
    location: { pathname: '/blog.html', hash },
    localStorage: { getItem: k => storage[k] ?? null },
    sessionStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
    addEventListener() {},
    HTMLScriptElement: class {},
    innerWidth: 1000,
    setTimeout: fn => (context.finish = fn),
    clearTimeout() {},
    Event: class {},
  };
  for (const file of ['boot.js', 'light.js', 'opening.js']) vm.runInNewContext(read(file), context);
  return { names, window, context, fx, events, store, title };
}

test('a page opens in full once for each visit, then comes up as a whole', () => {
  const first = page();
  assert.ok(first.names.has('opening'));
  // The clock is that of the first paint, before this script was there.
  assert.equal(first.window.MDCOpening.time, 0.3);
  first.context.finish();
  assert.ok(!first.names.has('opening') && first.window.MDCOpening.time === null);
  first.window.MDCOpening.arrive();
  assert.ok(first.names.has('reopening') && !first.names.has('opening'));
  assert.equal(first.window.MDCOpening.time, null);
  first.context.document.body.dataset.page = 'cv.html';
  first.window.MDCOpening.arrive();
  assert.ok(first.names.has('opening') && first.window.MDCOpening.time === 0);
  first.events.beforeprint();
  assert.ok(!first.names.has('opening'));
});

test('no opening for a link to a section, a page already seen or a visitor who turned it off', () => {
  for (const options of [
    { hash: '#bibliografia' },
    { seen: true },
    { storage: { 'mdc-transitions': 'off' }, transitions: false },
    { storage: { 'mdc-effects-paused': 'on' }, transitions: false },
    { reduced: true, transitions: false },
  ]) {
    const { names, window } = page(options);
    assert.ok(!names.has('opening'), JSON.stringify(options));
    assert.equal(window.MDCOpening.time, null);
  }
});

test('titles and solids share one lamp, which stops with the effects', () => {
  const { window, fx, title } = page();
  assert.equal(title.lights[0].startTime, 0);
  const picture = { getBoundingClientRect: () => ({ left: 500, width: 400 }) },
    lamp = window.MDCLight.over(picture);
  assert.ok(lamp.side >= -1 && lamp.side <= 1 && lamp.at < 0);
  for (const change of [{ ambient: 'off' }, { paused: true }, { reduced: true }]) {
    Object.assign(fx, { ambient: 'on', paused: false, reduced: false }, change);
    assert.equal(window.MDCLight.over(picture), null);
  }
});

test('opening and light are left out with reduced motion, and never hide a page for good', () => {
  const css = flat('opening.css');
  assert.ok(
    css.indexOf('@media screen and (prefers-reduced-motion:no-preference)') > 0 || css.includes('no-preference'),
  );
  // Every animation only fills backwards, so that the page is itself when it ends.
  for (const [, value] of css.matchAll(/[;{]animation:([^;}]+)/g)) assert.match(value, /backwards$/);
  assert.match(flat('light.css'), /prefers-reduced-motion:no-preference/);
});

test('one sheet draws every drop-down; the others only place it', () => {
  const drawn = /(?<![\w-])(?:appearance|background(?:-color)?|border(?:-radius)?|color|font(?:-family)?):/;
  for (const file of fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.css'))) {
    if (file === 'select.css') continue;
    for (const [, rule, body] of flat(file).matchAll(/([^{}]+)\{([^{}]*)\}/g))
      if (/\bselect(?![\w-])/.test(rule) && !/:focus-visible|^\s*button,input,select$/.test(rule))
        assert.doesNotMatch(body.replace(/border-left:3px[^;]*/, ''), drawn, file + ': ' + rule);
  }
  const css = flat('select.css');
  for (const part of [
    '::picker(select)',
    '::picker-icon',
    'option::checkmark',
    '@supports not (appearance:base-select)',
  ])
    assert.ok(css.includes(part), part);
});

test('no sheet brings back rounded panels, glowing letters or the colours of older versions', () => {
  const old = /#(?:88fdbd|9ee2ba|adcdb6|7fe08a|f2b648|e6a751|ffaf60)|128,185,161|243,243,235/i;
  for (const file of fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => /\.(?:css|m?js)$/.test(f))) {
    const source = flat(file);
    assert.doesNotMatch(source, old, file);
    if (!file.endsWith('.css')) continue;
    assert.doesNotMatch(source, /text-shadow:/, file);
    for (const [, radius] of source.matchAll(/border-radius:([^;}]+)/g)) assert.ok(['50%', '0'].includes(radius), file);
  }
  // A page has one opening: the cascade behind it goes on at its own pace.
  assert.doesNotMatch(flat('matrix-rain.js') + flat('opening.js'), /page-transition/);
});
