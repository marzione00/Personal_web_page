/* The cliff of the home, drawn live over its picture, which stays in place without a graphics card. Under a mouse
 * each group of columns names its theme and opens it. */
(() => {
  'use strict';
  const fx = window.MDCEffects;
  if (!fx || !window.IntersectionObserver) return;
  // The theme of the column under a point of the picture, given from 0 to 1 on both sides.
  function themeAt({ faces, faceTheme }, { w, h, X, Y, Z }, x, y) {
    let found = null,
      nearest = -Infinity;
    faces.forEach((face, n) => {
      for (let k = 2; k < face.length; k++) {
        const [a, b, c] = [face[0], face[k - 1], face[k]],
          u = X[b] - X[a],
          v = Y[b] - Y[a],
          f = X[c] - X[a],
          g = Y[c] - Y[a],
          det = u * g - f * v,
          p = ((x * w - X[a]) * g - f * (y * h - Y[a])) / det,
          q = (u * (y * h - Y[a]) - v * (x * w - X[a])) / det,
          z = Z[a] + (Z[b] - Z[a]) * p + (Z[c] - Z[a]) * q;
        if (p >= 0 && q >= 0 && p + q <= 1 && z > nearest) {
          nearest = z;
          found = faceTheme[n];
        }
      }
    });
    return found;
  }

  function nameThemes(stage, scene, pose, light) {
    const doors = [...document.querySelectorAll('.door')],
      label = document.createElement('span');
    label.className = 'cliff-name';
    label.setAttribute('aria-hidden', 'true');
    let door = null;
    function leave() {
      door = null;
      light(null);
      label.remove();
    }
    function point(event) {
      if (event.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect(),
        x = (event.clientX - r.left) / r.width,
        y = (event.clientY - r.top) / r.height,
        theme = themeAt(scene, pose(), x, y);
      door = doors[theme];
      if (!door) return leave();
      label.textContent = door.querySelector('.door-link').textContent;
      label.dataset.hue = door.dataset.hue;
      light(theme, door.dataset.hue);
      label.style.left = 100 * Math.min(0.82, Math.max(0.18, x)) + '%';
      label.style.top = 100 * y + '%';
      if (!label.isConnected) stage.append(label);
    }
    // A touch, a key or a click outside the columns opens the 3D view, as the link says.
    function open(event) {
      if (!door || !event.detail) return;
      event.preventDefault();
      event.stopPropagation();
      door.querySelector('.door-link').click();
    }
    const listeners = { pointermove: point, pointerleave: leave, click: open };
    for (const [name, fn] of Object.entries(listeners)) stage.addEventListener(name, fn);
    return () => {
      leave();
      for (const [name, fn] of Object.entries(listeners)) stage.removeEventListener(name, fn);
    };
  }
  let cleanup;
  function unmount() {
    cleanup?.();
    cleanup = null;
  }
  function mount() {
    unmount();
    const stage = document.querySelector(
      '[data-view]:not([hidden]) .basalt-stage, body:not([data-portable]) .basalt-stage',
    );
    if (!stage) return;
    const scene = makeMesh('basalto'),
      drawing = window.MDCDrawing,
      first = () => drawing.frame(scene, 1350, 780, scene.yaw, scene.pitch);
    let pose = first(),
      shown = scene;
    // The tops of the theme under the pointer take its colour.
    const lights = [];
    const light = (theme, hue) =>
      (shown =
        theme === null
          ? scene
          : (lights[theme] ??= {
              ...scene,
              hue,
              faceInk: scene.faceInk.map((ink, n) => (ink && scene.faceTheme[n] === theme ? 2 : ink)),
            }));
    const forget = nameThemes(stage, scene, () => pose, light);
    if (navigator.connection?.saveData || !drawing.accelerated) {
      cleanup = forget;
      return;
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    canvas.setAttribute('aria-hidden', 'true');
    // One and a half samples for each pixel of the screen keep the edges clean.
    canvas.width = Math.min(1760, Math.max(810, Math.round(stage.clientWidth * (window.devicePixelRatio || 1) * 1.5)));
    canvas.height = Math.round((canvas.width * 780) / 1350);
    let live = true,
      visible = false,
      frame = 0,
      timer = 0,
      previous = 0,
      reached = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    const small = matchMedia('(max-width: 720px)');
    const wanted = () => !fx.reduced && !fx.paused && fx.ambient === 'on';
    // Out of sight at the start, the picture stays hidden until the drawing takes its place.
    const waiting = Boolean(
      window.MDCOpening && fx.transitions && wanted() && stage.getBoundingClientRect().top > innerHeight,
    );
    if (waiting) stage.dataset.waiting = '';
    const active = () => live && visible && !document.hidden && wanted() && !document.querySelector('dialog[open]');
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = timer = previous = 0;
    }
    function tick(now) {
      frame = 0;
      if (!active()) return;
      const dt = previous ? Math.min(0.2, (now - previous) / 1000) : 0;
      previous = now;
      // The cliff is traced when the reader reaches it, once for each time the home is opened.
      if (!reached) {
        reached = now;
        if (waiting) window.MDCSound?.drawing();
      }
      const passed = (now - reached) / 1000,
        seconds = waiting && passed < window.MDCOpening.length ? passed : null;
      const damping = 1 - Math.exp(-dt * 5);
      x += (tx - x) * damping;
      y += (ty - y) * damping;
      try {
        pose = drawing.paint(ctx, shown, {
          w: canvas.width,
          h: canvas.height,
          yaw: scene.yaw + x * 0.025,
          pitch: scene.pitch + y * 0.013,
          lamp: window.MDCLight?.over(stage),
          seconds,
        });
        if (!canvas.isConnected) stage.append(canvas);
      } catch {
        still();
        return;
      }
      timer = setTimeout(
        () => {
          timer = 0;
          sync();
        },
        seconds !== null ? 0 : small.matches ? 95 : 58,
      );
    }
    function sync() {
      if (waiting && !wanted()) delete stage.dataset.waiting;
      if (!active()) {
        stop();
        return;
      }
      if (!frame && !timer) frame = requestAnimationFrame(tick);
    }
    function move(event) {
      if (event.pointerType !== 'mouse' || !active()) return;
      const r = stage.getBoundingClientRect();
      tx = ((event.clientX - r.left) * 2) / r.width - 1;
      ty = ((event.clientY - r.top) * 2) / r.height - 1;
    }
    function centre() {
      tx = ty = 0;
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const dialogs = new MutationObserver(sync);
    observer.observe(stage);
    for (const d of document.querySelectorAll('dialog'))
      dialogs.observe(d, { attributes: true, attributeFilter: ['open'] });
    const unsubscribe = fx.subscribe(sync);
    document.addEventListener('visibilitychange', sync);
    stage.addEventListener('pointermove', move, { passive: true });
    stage.addEventListener('pointerleave', centre);
    // Without the live drawing the picture remains, and the names with it.
    function still() {
      if (!live) return;
      live = false;
      delete stage.dataset?.waiting;
      stop();
      unsubscribe();
      observer.disconnect();
      dialogs.disconnect();
      document.removeEventListener('visibilitychange', sync);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', centre);
      canvas.remove();
      pose = first();
    }
    cleanup = () => {
      still();
      forget();
    };
  }
  window.addEventListener('mdc:before-content-change', unmount);
  window.addEventListener('mdc:content-change', mount);
  window.addEventListener('pagehide', unmount);
  window.addEventListener('pageshow', event => {
    if (event.persisted) mount();
  });
  mount();
})();
