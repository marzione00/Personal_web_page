/* How a 3D object turns under the hand: the same drag, keys and limits on the bench and in the viewer. */
(() => {
  'use strict';
  const clip = (n, a, b) => Math.max(a, Math.min(b, n)),
    step = 1.18;
  const arrows = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, 0.13], ArrowDown: [0, -0.13] };
  const pitch = value => clip(value, -Math.PI / 2, Math.PI / 2),
    zoom = value => clip(value, 0.45, 3.8);
  /* on: stop() before any turn by hand, turn(yaw, pitch), zoom(factor), home(), toggle(), and hold(true/false)
     while a pointer keeps the object. attach() returns letGo(), which drops a drag in progress. */
  function attach(canvas, on) {
    let held = null;
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || held || !event.isPrimary) return;
      canvas.setPointerCapture(event.pointerId);
      held = { id: event.pointerId, x: event.clientX, y: event.clientY };
      on.hold?.(true);
      on.stop();
    });
    canvas.addEventListener('pointermove', event => {
      if (held?.id !== event.pointerId) return;
      on.turn(
        ((held.x - event.clientX) * 4.5) / canvas.clientWidth,
        ((event.clientY - held.y) * 2.8) / canvas.clientHeight,
      );
      held.x = event.clientX;
      held.y = event.clientY;
    });
    const release = event => {
      if (held?.id === event.pointerId) {
        held = null;
        on.hold?.(false);
      }
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);
    canvas.addEventListener('dblclick', () => on.home());
    canvas.addEventListener('keydown', event => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const arrow = arrows[event.key];
      if (arrow) {
        on.stop();
        on.turn(...arrow);
      } else if (event.key === '+' || event.key === '=') on.zoom(step);
      else if (event.key === '-') on.zoom(1 / step);
      else if (event.key === 'Home') on.home();
      else if (event.key === ' ') on.toggle();
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
    return {
      letGo() {
        held = null;
      },
    };
  }
  window.MDCOrbit = { attach, pitch, zoom, step };
})();
