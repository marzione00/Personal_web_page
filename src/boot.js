/* First paint: announce JavaScript before the header is laid out, so the compact
 * mobile header never replaces the expanded one and the page does not shift.
 * If the shared bundle cannot load, the expanded navigation is restored. */
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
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
