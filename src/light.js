/* One lamp for the whole page. It crosses the window and comes back in twenty seconds: the titles follow it in light.css,
 * the solids drawn live ask here where it is. */
(() => {
  'use strict';
  const fx = window.MDCEffects,
    course = 20000,
    strength = 0.55;
  if (!fx) return;
  const on = () => fx.ambient === 'on' && !fx.paused && !fx.reduced;
  const clock = () => document.timeline?.currentTime ?? performance.now();
  // Every title keeps the time of the page, so that a new one does not start its own light.
  function align() {
    for (const title of document.querySelectorAll('main h1'))
      for (const light of title.getAnimations?.() || []) if (light.animationName === 'lamp') light.startTime = 0;
  }
  window.MDCLight = {
    /** The lamp seen from a picture: `at` is its place, from 0 on the left side to 1 on the right one. */
    over(picture) {
      if (!on()) return null;
      const { left, width } = picture.getBoundingClientRect(),
        x = innerWidth * (0.5 - 0.58 * Math.cos((clock() / course) * 2 * Math.PI)),
        at = (x - left) / (width || 1);
      return { at, side: Math.tanh(1.5 * (at - 0.5)), strength };
    },
  };
  fx.subscribe(align);
  window.addEventListener('mdc:content-change', align);
  align();
})();
