import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { basalto } from '../src/meshes/basalto.mjs';
import { solidFrame } from '../src/drawing/solid.mjs';

const script = readFileSync(new URL('../src/basalt-home.js', import.meta.url), 'utf8');

function home({ supported = true, saveData = false } = {}) {
  const log = { frames: [], opened: [] };
  const MDCDrawing = {
    accelerated: supported,
    frame: solidFrame,
    paint(_, scene, { w, h, yaw, pitch }) {
      if (log.lost) throw Error('The graphics card is gone');
      log.frames.push([yaw, pitch]);
      return solidFrame(scene, w, h, yaw, pitch);
    },
  };
  class IntersectionObserver {
    constructor(fn) {
      log.visible = isIntersecting => fn([{ isIntersecting }]);
    }
    observe() {}
    disconnect() {
      log.visible = null;
    }
  }
  class MutationObserver {
    constructor(fn) {
      log.modal = open => {
        log.open = open;
        fn();
      };
    }
    observe() {}
    disconnect() {
      log.modal = null;
    }
  }
  const stage = Object.assign(new EventTarget(), {
    clientWidth: 720,
    append: element => {
      element.isConnected = true;
      log[element.className === 'cliff-name' ? 'label' : 'canvas'] = element;
    },
    getBoundingClientRect: () => ({ width: 720, height: 416, top: 0, left: 0 }),
  });
  const doors = ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei'].map(name => ({
    dataset: { hue: name },
    querySelector: () => ({ textContent: name, click: () => log.opened.push(name) }),
  }));
  const document = Object.assign(new EventTarget(), {
    createElement: tag =>
      Object.assign(new EventTarget(), {
        setAttribute() {},
        style: {},
        dataset: {},
        getContext: () => ({}),
        remove() {
          this.isConnected = false;
          log[tag === 'span' ? 'label' : 'canvas'] = null;
        },
      }),
    querySelector: key => (key.includes('.basalt-stage') ? stage : log.open),
    querySelectorAll: () => doors,
  });
  const fx = {
    ambient: 'on',
    paused: false,
    reduced: false,
    subscribe(fn) {
      log.sync = fn;
      return () => {
        log.sync = null;
      };
    },
  };
  const window = Object.assign(new EventTarget(), {
    MDCDrawing,
    IntersectionObserver,
    MDCEffects: fx,
  });
  runInNewContext(script, {
    window,
    document,
    navigator: { connection: { saveData } },
    IntersectionObserver,
    MutationObserver,
    makeMesh: name => {
      assert.equal(name, 'basalto');
      return basalto();
    },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: fn => {
      log.frame = fn;
      return 1;
    },
    cancelAnimationFrame: () => {
      log.frame = null;
    },
    setTimeout: fn => {
      log.timer = fn;
      return 1;
    },
    clearTimeout: () => {
      log.timer = null;
    },
  });
  return { log, fx, stage, document, window };
}

test('Home basalt draws the live mesh only in view and stops on navigation', () => {
  const { log, fx, stage, window, document } = home();
  assert.ok(!log.frame);
  fx.reduced = true;
  log.visible(true);
  assert.ok(!log.frame);
  fx.reduced = false;
  log.sync();
  log.frame(100);
  assert.equal(log.canvas.width, 1080);
  assert.equal(log.frames.length, 1);
  stage.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 700, clientY: 100, pointerType: 'mouse' }));
  log.timer();
  log.frame(200);
  assert.notDeepEqual(log.frames[0], log.frames[1]);
  assert.ok(log.frames.flat().every(Number.isFinite));
  log.visible(false);
  assert.ok(!log.timer && !log.frame);
  log.visible(true);
  log.modal(true);
  assert.ok(!log.frame);
  log.modal(false);
  fx.paused = true;
  log.sync();
  assert.ok(!log.frame);
  fx.paused = false;
  log.sync();
  assert.ok(log.frame);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.ok(!log.frame);
  window.dispatchEvent(new Event('mdc:before-content-change'));
  assert.ok(!log.canvas && !log.sync && !log.visible);
  document.hidden = false;
  window.dispatchEvent(new Event('mdc:content-change'));
  log.visible(true);
  log.lost = true;
  log.frame(300);
  assert.ok(!log.canvas && !log.timer);
});

test('Home keeps its static render with Save-Data or an unavailable GPU', () => {
  const blocked = home({ saveData: true }).log;
  assert.ok(!blocked.visible && !blocked.frame);
  const unsupported = home({ supported: false }).log;
  assert.ok(!unsupported.visible && !unsupported.canvas && !unsupported.frame);
});

test('A mouse names the theme of a column and opens it; keys, touch and the background leave the link alone', () => {
  // The names do not need the live drawing.
  const { log, stage, window } = home({ saveData: true });
  const move = (x, y, pointerType = 'mouse') =>
    stage.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: x * 720, clientY: y * 416, pointerType }));
  const click = (detail = 1) => {
    const event = Object.assign(new Event('click', { cancelable: true }), { detail });
    stage.dispatchEvent(event);
    return event.defaultPrevented;
  };
  move(0.12, 0.57);
  assert.equal(log.label.textContent, 'uno');
  assert.ok(click());
  move(0.64, 0.12);
  assert.equal(log.label.dataset.hue, 'cinque');
  assert.ok(!click(0));
  move(0.92, 0.8);
  assert.ok(click());
  assert.deepEqual(log.opened, ['uno', 'sei']);
  move(0.05, 0.05);
  assert.ok(!log.label && !click());
  move(0.64, 0.12, 'touch');
  assert.ok(!log.label && !click());
  move(0.64, 0.12);
  window.dispatchEvent(new Event('mdc:before-content-change'));
  assert.ok(!log.label && !click());
});
