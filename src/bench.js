/* The bench of a theme: one object at a time, drawn live over its picture with the painter of the atlas.
 * Without JavaScript every object and every list stays on the page, one after the other. */
(() => {
  'use strict';
  const english = document.documentElement.lang === 'en',
    say = (it, en) => (english ? en : it),
    fx = window.MDCEffects;
  const benches = new Map();
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || fx?.paused || fx?.reduced;
  function mount(root) {
    const objects = [...root.querySelectorAll('[data-bench-object]')],
      panels = [...root.querySelectorAll('[data-bench-panel]')],
      tabs = [...root.querySelectorAll('[role=tab]')];
    const local = (id, list) =>
      list.find(el => el.dataset.benchObject === id || el.id === id || el.dataset.localAnchor === id);
    let shown = objects[0],
      scene = null,
      frame = 0,
      last = 0,
      yaw = 0,
      pitch = 0,
      zoom = 1,
      spinning = false,
      visible = false,
      dirty = true,
      painted = 0,
      waiting = 0;
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    const ctx = canvas.getContext('2d', { alpha: false });
    const spinner = () => shown.querySelector('[data-bench-spin]');
    const active = () =>
      visible &&
      !document.hidden &&
      root.isConnected &&
      !root.closest('[hidden]') &&
      !document.querySelector('dialog[open]');
    function spin(on) {
      spinning = on && !still();
      for (const object of objects) {
        const b = object.querySelector('[data-bench-spin]');
        b.setAttribute('aria-pressed', String(spinning));
        b.textContent = spinning ? say('Ferma', 'Stop') : say('Ruota', 'Rotate');
        b.disabled = Boolean(still());
      }
      ask();
    }
    function home() {
      yaw = scene.yaw;
      pitch = scene.pitch;
      zoom = 1;
      ask();
    }
    function load() {
      const kit = window.MDCObjectMeshes;
      if (!kit || !window.MDCDrawing || !ctx) return;
      scene = kit.make(shown.dataset.benchObject);
      home();
      const name = shown.querySelector('h2').textContent;
      canvas.setAttribute(
        'aria-label',
        name +
          '. ' +
          say(
            'Trascina o usa le frecce per ruotare, + e − per lo zoom, Home per la vista iniziale.',
            'Drag or use the arrow keys to rotate, + and − to zoom, Home for the initial view.',
          ),
      );
      if (canvas.parentElement !== shown.querySelector('.bench-stage')) canvas.remove();
      ask();
    }
    function ask() {
      dirty = true;
      if (!frame && scene && active()) frame = requestAnimationFrame(draw);
    }
    function draw(time) {
      frame = 0;
      const drawing = window.MDCDrawing;
      if (!active() || !scene || !drawing) {
        last = 0;
        return;
      }
      const stage = shown.querySelector('.bench-stage'),
        w = stage.clientWidth,
        h = stage.querySelector('img').clientHeight;
      if (!w || !h) return;
      const passed = last ? Math.min(time - last, 100) : 0,
        live = drawing.accelerated,
        seconds = window.MDCOpening?.time ?? null;
      // The page is opening: a drawing that is ready in time takes part in it, a later one leaves that to the picture.
      if (seconds !== null && !canvas.isConnected && !(live && seconds < 0.7)) {
        clearTimeout(waiting);
        waiting = setTimeout(ask, (window.MDCOpening.length - seconds) * 1000 + 40);
        return;
      }
      if (spinning) yaw += passed * 0.00028;
      last = time;
      // By itself the object stays still under the lamp of the page, which moves slowly.
      const lamp = live ? window.MDCLight?.over(stage) || null : null,
        moving = spinning || (live && seconds !== null);
      if (dirty || moving || (lamp && time - painted > 45)) {
        const scale = drawing.scale(w, h),
          W = Math.round(w * scale),
          H = Math.round(h * scale);
        if (canvas.width !== W || canvas.height !== H) {
          canvas.width = W;
          canvas.height = H;
        }
        drawing.paint(ctx, scene, { w: W, h: H, yaw, pitch, zoom, names: w, lamp, seconds: live ? seconds : null });
        painted = time;
        dirty = false;
        if (canvas.parentElement !== stage) stage.append(canvas);
      }
      if (moving || lamp) frame = requestAnimationFrame(draw);
      if (!spinning) last = 0;
    }
    function select(id, address = true) {
      const next = local(id, objects);
      if (!next) return false;
      for (const object of objects) object.classList.toggle('is-current', object === next);
      for (const a of root.querySelectorAll('[data-bench-select]')) {
        const on = a.dataset.benchSelect === next.dataset.benchObject;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      }
      if (next !== shown) {
        shown = next;
        scene = null;
        load();
      }
      if (address && document.body.dataset.portable !== 'true')
        history.replaceState(history.state, '', '#' + next.dataset.benchObject);
      return true;
    }
    function open(id, focus) {
      const panel = local(id, panels);
      if (!panel) return false;
      panels.forEach((p, i) => {
        const on = p === panel;
        p.classList.toggle('is-current', on);
        tabs[i].setAttribute('aria-selected', String(on));
        tabs[i].tabIndex = on ? 0 : -1;
        if (on && focus) tabs[i].focus();
      });
      return true;
    }
    function follow() {
      const id = location.hash.split('#').pop();
      if (id) select(id, false) || open(id, false);
    }
    panels.forEach((p, i) => {
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', tabs[i].id);
    });
    const click = event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const at = key => event.target.closest(key),
        row = at('[data-bench-select]'),
        tab = at('[role=tab]');
      if (row) {
        event.preventDefault();
        event.stopPropagation();
        select(row.dataset.benchSelect);
        const box = shown.getBoundingClientRect();
        if (box.top < 0 || box.top > innerHeight * 0.5)
          shown.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
      } else if (tab) open(panels[tabs.indexOf(tab)].id, false);
      else if (at('[data-bench-spin]')) {
        spin(!spinning);
      } else if (at('[data-bench-next]')) {
        select(objects[(objects.indexOf(shown) + 1) % objects.length].dataset.benchObject);
        shown.querySelector('[data-bench-next]').focus({ preventScroll: true });
      }
    };
    const keys = event => {
      const i = tabs.indexOf(event.target);
      if (i >= 0) {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        open(panels[(to + tabs.length) % tabs.length].id, true);
        return;
      }
    };
    function stop() {
      if (spinning) spin(false);
    }
    window.MDCOrbit.attach(canvas, {
      stop,
      turn(x, y) {
        yaw += x;
        pitch = window.MDCOrbit.pitch(pitch + y);
        ask();
      },
      zoom(factor) {
        zoom = window.MDCOrbit.zoom(zoom * factor);
        ask();
      },
      home() {
        if (scene) home();
      },
      toggle() {
        spinner().click();
      },
    });
    root.addEventListener('click', click);
    root.addEventListener('keydown', keys);
    const seen = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      ask();
    });
    seen.observe(root.querySelector('.bench-table'));
    const size = new ResizeObserver(ask);
    size.observe(root.querySelector('.bench-table'));
    const dialogs = new MutationObserver(ask);
    for (const d of document.querySelectorAll('dialog'))
      dialogs.observe(d, { attributes: true, attributeFilter: ['open'] });
    const settings = () => spin(spinning),
      unsubscribe = fx?.subscribe?.(settings);
    document.addEventListener('visibilitychange', ask);
    window.addEventListener('hashchange', follow);
    window.addEventListener('mdc:object-meshes', load);
    window.addEventListener('mdc:drawing', load);
    select(shown.dataset.benchObject, false);
    follow();
    load();
    spin(false);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(waiting);
      frame = 0;
      scene = null;
      seen.disconnect();
      size.disconnect();
      dialogs.disconnect();
      unsubscribe?.();
      document.removeEventListener('visibilitychange', ask);
      window.removeEventListener('hashchange', follow);
      window.removeEventListener('mdc:object-meshes', load);
      window.removeEventListener('mdc:drawing', load);
      root.removeEventListener('click', click);
      root.removeEventListener('keydown', keys);
      canvas.remove();
    };
  }
  function start() {
    for (const root of document.querySelectorAll('[data-bench]'))
      if (!benches.has(root)) benches.set(root, mount(root));
  }
  function leave() {
    if (document.body.dataset.portable === 'true') return;
    for (const unmount of benches.values()) unmount();
    benches.clear();
  }
  window.addEventListener('mdc:before-content-change', leave);
  window.addEventListener('mdc:content-change', start);
  start();
})();
