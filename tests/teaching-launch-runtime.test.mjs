import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { renderAppLaunchDialog } from '../src/teaching-apps.mjs';

const source = fs.readFileSync(new URL('../src/teaching-app-launch.js', import.meta.url), 'utf8');
const url = 'https://marzione00.github.io/Ars_Computandi_Quantica/';

// Run the actual browser module with a controllable clock and minimal DOM events.
function launchFixture({
  reduced = false,
  transitions = true,
  hidden = false,
  lang = 'it',
  seen = false,
  intensity = 'normal',
} = {}) {
  let now = 0,
    serial = 0;
  const frames = new Map(),
    timers = new Map(),
    navigations = [];
  const element = () => ({
    handlers: new Map(),
    textContent: '',
    value: 0,
    isConnected: true,
    addEventListener(type, fn) {
      this.handlers.set(type, [...(this.handlers.get(type) || []), fn]);
    },
    emit(type, props = {}) {
      const e = {
        button: 0,
        defaultPrevented: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        ...props,
      };
      for (const fn of this.handlers.get(type) || []) fn(e);
      return e;
    },
    focus() {
      document.activeElement = this;
    },
  });
  const document = element(),
    window = element(),
    media = element(),
    dialog = element();
  document.documentElement = { lang };
  document.hidden = hidden;
  media.matches = reduced;
  window.matchMedia = () => media;
  let preferenceChange;
  window.MDCEffects = {
    transitions,
    intensity,
    subscribe(fn) {
      preferenceChange = fn;
    },
  };
  const nodes = Object.fromEntries(
    ['title', 'status', 'destination', 'direct', 'cancel', 'progress', 'percent'].map(key => [key, element()]),
  );
  const rows = [element(), element(), element()],
    classes = new Set();
  dialog.classList = {
    add(...names) {
      names.forEach(n => classes.add(n));
    },
    remove(...names) {
      names.forEach(n => classes.delete(n));
    },
  };
  dialog.querySelector = selector => nodes[selector.match(/data-launch-(.*)\]/)[1]];
  dialog.querySelectorAll = () => rows;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  document.querySelector = () => dialog;
  const trigger = Object.assign(element(), {
    href: url,
    target: '',
    dataset: { launchId: 'ars-computandi-quantica', launchName: 'Ars Computandi Quantica' },
    hasAttribute: () => false,
  });
  trigger.closest = () => trigger;
  vm.runInNewContext(source, {
    document,
    window,
    URL,
    sessionStorage: { getItem: () => (seen ? '1' : null), setItem() {} },
    location: { assign: u => navigations.push(u) },
    performance: { now: () => now },
    requestAnimationFrame(fn) {
      frames.set(++serial, fn);
      return serial;
    },
    cancelAnimationFrame: id => frames.delete(id),
    setTimeout(fn, delay) {
      timers.set(++serial, { fn, at: now + delay });
      return serial;
    },
    clearTimeout: id => timers.delete(id),
  });
  return {
    document,
    window,
    media,
    dialog,
    nodes,
    rows,
    classes,
    trigger,
    navigations,
    frames,
    timers,
    open: props => document.emit('click', { target: trigger, ...props }),
    frame(time) {
      now = time;
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach(fn => fn(now));
    },
    tick(time) {
      now = time;
      for (const [id, t] of [...timers])
        if (t.at <= now) {
          timers.delete(id);
          t.fn();
        }
    },
    disableTransitions() {
      window.MDCEffects.transitions = false;
      preferenceChange();
    },
  };
}

test('the first visit is brief and subsequent visits to the same lab use the native link', () => {
  for (const intensity of ['normal', 'low']) {
    const f = launchFixture({ intensity });
    assert.equal(f.open().defaultPrevented, true);
    assert.equal(f.nodes.progress.value, 0);
    assert.equal(f.rows[1].textContent, 'open ars-computandi-quantica');
    f.frame(225);
    assert.equal(f.nodes.progress.value, 50);
    f.frame(450);
    assert.equal(f.nodes.progress.value, 100);
    f.frame(549);
    assert.deepEqual(f.navigations, []);
    f.frame(550);
    assert.deepEqual(f.navigations, [url]);
    assert.equal(f.dialog.open, false);
    assert.equal(f.open().defaultPrevented, false);
    assert.equal(f.frames.size + f.timers.size, 0);
    f.trigger.dataset.launchId = 'geostat-lab';
    assert.equal(f.open().defaultPrevented, true);
    assert.equal(f.rows[1].textContent, 'open geostat-lab');
  }
});

test('a link without a declared name shows its own text', () => {
  const f = launchFixture();
  f.trigger.dataset.launchName = undefined;
  f.trigger.textContent = ' GeoStat Lab ';
  f.open();
  assert.match(f.nodes.status.textContent, / GeoStat Lab…$/);
});

test('with the window of the modules the terminal opens it, at every visit, and never leaves the page', () => {
  for (const [seen, reduced] of [
    [false, false],
    [true, false],
    [false, true],
  ]) {
    const f = launchFixture({ seen, reduced }),
      opened = [];
    f.window.MDCModule = {
      of: link => ({ id: 'ars-inferendi', name: 'Ars Inferendi', url: link.href }),
      open: link => opened.push(link),
    };
    f.trigger.target = '_blank';
    f.trigger.dataset.launchId = undefined;
    assert.equal(f.open().defaultPrevented, true);
    if (!seen && !reduced) {
      assert.equal(f.nodes.title.textContent, 'Ars Inferendi');
      assert.deepEqual(opened, []);
      f.frame(550);
    }
    assert.deepEqual(opened, [f.trigger]);
    assert.deepEqual(f.navigations, []);
    assert.ok(!f.dialog.open);
  }
});

test('Cinema plays the full sequence and navigates once', () => {
  const f = launchFixture({ intensity: 'cinema' });
  assert.equal(f.open().defaultPrevented, true);
  assert.equal(f.nodes.progress.value, 0);
  assert.equal(f.dialog.open, true);
  f.frame(2500);
  assert.equal(f.nodes.progress.value, 50);
  assert.equal(f.nodes.percent.textContent, '50%');
  assert.equal(f.rows[0].textContent, 'cd didattica');
  assert.ok(f.rows[1].textContent.length > 0);
  assert.equal(f.rows[2].textContent, '');
  f.frame(4999);
  assert.equal(f.nodes.progress.value, 99);
  assert.equal(f.classes.has('is-opening'), false);
  f.frame(5000);
  assert.equal(f.nodes.progress.value, 100);
  assert.equal(f.classes.has('is-opening'), true);
  assert.equal(f.rows[2].textContent, 'attach --window');
  assert.deepEqual(f.navigations, []);
  f.frame(5349);
  assert.deepEqual(f.navigations, []);
  f.frame(5350);
  assert.deepEqual(f.navigations, [url]);
  assert.equal(f.dialog.open, false);
  f.tick(6000);
  assert.deepEqual(f.navigations, [url]);
  assert.equal(f.frames.size + f.timers.size, 0);
});

test('cancel and Escape clear pending work, restore focus and allow a fresh sequence', () => {
  for (const action of [f => f.nodes.cancel.emit('click'), f => f.dialog.emit('cancel')]) {
    const f = launchFixture();
    f.open();
    f.frame(300);
    action(f);
    assert.equal(f.document.activeElement, f.trigger);
    assert.equal(f.dialog.open, false);
    assert.equal(f.frames.size + f.timers.size, 0);
    f.tick(6000);
    assert.deepEqual(f.navigations, []);
    f.open();
    assert.equal(f.nodes.progress.value, 0);
    assert.equal(f.nodes.percent.textContent, '0%');
    f.frame(6225);
    assert.equal(f.nodes.progress.value, 50);
  }
});

test('Open now and modified new-tab clicks preserve native navigation and stop the timer', () => {
  for (const [type, props] of [
    ['click', {}],
    ['click', { ctrlKey: true }],
    ['click', { metaKey: true }],
    ['auxclick', { button: 1 }],
  ]) {
    const f = launchFixture();
    f.open();
    f.frame(160);
    const event = f.nodes.direct.emit(type, props);
    assert.equal(event.defaultPrevented, false);
    assert.equal(f.nodes.direct.href, url);
    assert.equal(f.dialog.open, false);
    f.tick(6000);
    assert.deepEqual(f.navigations, []);
    assert.equal(f.frames.size + f.timers.size, 0);
  }
});

test('motion preferences and modified entry clicks bypass the transition', () => {
  for (const options of [{ reduced: true }, { transitions: false }, { hidden: true }]) {
    const f = launchFixture(options);
    assert.equal(f.open().defaultPrevented, false);
    assert.equal(f.timers.size, 0);
  }
  for (const props of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    const f = launchFixture();
    assert.equal(f.open(props).defaultPrevented, false);
    assert.equal(f.timers.size, 0);
  }
});

test('switching to reduced motion or disabling transitions completes an active launch once', () => {
  for (const action of [
    f => {
      f.media.matches = true;
      f.media.emit('change');
    },
    f => f.disableTransitions(),
  ]) {
    const f = launchFixture();
    f.open();
    f.frame(150);
    action(f);
    assert.deepEqual(f.navigations, [url]);
    assert.equal(f.frames.size + f.timers.size, 0);
    f.tick(6000);
    assert.deepEqual(f.navigations, [url]);
  }
});

test('fallback completes navigation when animation frames stop', () => {
  for (const [intensity, deadline] of [
    ['normal', 600],
    ['cinema', 5650],
  ]) {
    const f = launchFixture({ intensity });
    f.open();
    f.tick(deadline - 1);
    assert.deepEqual(f.navigations, []);
    f.tick(deadline);
    assert.deepEqual(f.navigations, [url]);
    assert.equal(f.frames.size + f.timers.size, 0);
    f.frame(6000);
    assert.deepEqual(f.navigations, [url]);
  }
});

test('page lifecycle and externally closed dialog cancel pending navigation', () => {
  for (const action of [
    f => f.window.emit('pagehide'),
    f => f.window.emit('pageshow'),
    f => {
      f.dialog.open = false;
      f.dialog.emit('close');
    },
  ]) {
    const f = launchFixture();
    f.open();
    action(f);
    f.tick(6000);
    assert.deepEqual(f.navigations, []);
    assert.equal(f.frames.size + f.timers.size, 0);
  }
});

test('repeated launch clicks keep one sequence and keyboard focus cycles within it', () => {
  const f = launchFixture();
  f.open();
  f.frame(180);
  f.open();
  assert.equal(f.timers.size, 1);
  assert.equal(f.frames.size, 1);
  assert.equal(f.nodes.progress.value, 40);
  assert.equal(f.document.activeElement, f.nodes.direct);
  assert.equal(f.dialog.emit('keydown', { key: 'Tab' }).defaultPrevented, true);
  assert.equal(f.document.activeElement, f.nodes.cancel);
  f.dialog.emit('keydown', { key: 'Tab', shiftKey: true });
  assert.equal(f.document.activeElement, f.nodes.direct);
});

test('progress has an accessible localized name, numeric value and one persistent owner', () => {
  for (const [language, label] of [
    ['it', 'Sequenza di apertura'],
    ['en', 'Opening sequence'],
  ]) {
    const html = renderAppLaunchDialog({ language, teachingApps: [{ enabled: true, launch: 'terminal', url }] }, '');
    assert.ok(html.includes(`<label for="tm-launch-progress">${label}</label>`));
    assert.match(html, /<progress[^>]*data-launch-progress max="100" value="0"/);
    assert.equal((html.match(/<progress /g) || []).length, 1);
    assert.ok(html.includes('<span>0%</span><span>100%</span>'));
  }
  const f = launchFixture({ lang: 'en' });
  f.open();
  assert.equal(f.nodes.status.textContent, 'Opening Ars Computandi Quantica…');
});

test('session history bypasses the dialog unless Cinema is selected', () => {
  const f = launchFixture({ seen: true });
  assert.equal(f.open().defaultPrevented, false);
  assert.equal(f.frames.size + f.timers.size, 0);
  f.window.MDCEffects.intensity = 'cinema';
  assert.equal(f.open().defaultPrevented, true);
  f.frame(2500);
  assert.equal(f.nodes.progress.value, 50);
  f.frame(5350);
  assert.deepEqual(f.navigations, [url]);
});
