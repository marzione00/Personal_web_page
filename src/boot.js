/* First paint: announce JavaScript before the header is laid out, so the compact
 * mobile header never replaces the expanded one and the page does not shift.
 * If the shared bundle cannot load, the expanded navigation is restored.
 * The first page of a visit opens as a drawing board: the class has to be here before
 * anything is painted. The preferences are those of effects.js, the marks those of opening.js. */
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  try {
    const file = location.pathname.split('/').pop() || 'index.html',
      effects =
        localStorage.getItem('mdc-transitions') !== 'off' && localStorage.getItem('mdc-effects-paused') !== 'on';
    if (effects && !location.hash && !sessionStorage.getItem('mdc-seen:' + file)) root.classList.add('opening');
  } catch {
    /* Without storage the page is simply there. */
  }
  addEventListener(
    'error',
    event => {
      const node = event.target;
      if (node instanceof HTMLScriptElement && /\/assets\/site-[a-f0-9]{12}\.js$/.test(node.src))
        root.classList.remove('js');
    },
    true,
  );
})();
