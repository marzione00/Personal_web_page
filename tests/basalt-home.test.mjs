import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { basalto } from '../src/meshes/basalto.mjs';
import { sheet, span } from '../src/meshes/render.mjs';

const script = readFileSync(new URL('../src/basalt-home.js', import.meta.url), 'utf8');

function home({ supported = true, saveData = false } = {}) {
  const log = { frames: [], draws: [], buffers: 0 };
  const gl = new Proxy(
    {
      getProgramParameter: () => true,
      getUniformLocation: (_, key) => key,
      uniform4f: (key, ...args) => {
        if (key === 'orbit') log.frames.push(args);
      },
      drawElements: (_, length) => log.draws.push(length),
      deleteBuffer: () => log.buffers++,
    },
    { get: (target, key) => target[key] ?? (() => {}) },
  );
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
    append: canvas => {
      canvas.isConnected = true;
      log.canvas = canvas;
    },
    getBoundingClientRect: () => ({ width: 720, height: 416, top: 0, left: 0 }),
  });
  const document = Object.assign(new EventTarget(), {
    createElement: () =>
      Object.assign(new EventTarget(), {
        setAttribute() {},
        getContext: () => (supported ? gl : null),
        remove() {
          log.canvas = null;
        },
      }),
    querySelector: key => (key.includes('.basalt-stage') ? stage : log.open),
    querySelectorAll: () => [{}],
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
    WebGLRenderingContext: true,
    IntersectionObserver,
    MDCEffects: fx,
  });
  runInNewContext(script, {
    sheet,
    span,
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

test('Home basalt draws the live mesh only in view and frees buffers on navigation', () => {
  const { log, fx, stage, window, document } = home();
  assert.ok(!log.frame);
  fx.reduced = true;
  log.visible(true);
  assert.ok(!log.frame);
  fx.reduced = false;
  log.sync();
  log.frame(100);
  assert.equal(log.canvas.width, 1100);
  assert.equal(log.draws.length, 4);
  assert.ok(log.draws.every(n => n > 0));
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
  assert.equal(log.buffers, 6);
  assert.ok(!log.canvas && !log.sync && !log.visible);
  document.hidden = false;
  window.dispatchEvent(new Event('mdc:content-change'));
  log.visible(true);
  log.frame(300);
  log.canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.ok(!log.canvas && !log.timer);
});

test('Home keeps its static render with Save-Data or an unavailable GPU', () => {
  const blocked = home({ saveData: true }).log;
  assert.ok(!blocked.visible && !blocked.frame);
  const unsupported = home({ supported: false }).log;
  unsupported.visible(true);
  unsupported.frame(100);
  assert.ok(!unsupported.canvas && !unsupported.timer && !unsupported.frame);
});
