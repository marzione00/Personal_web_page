/* The opening of a page as a drawing board: opening.css traces the page, the solids drawn live ask here for the time. */
(() => {
  'use strict';
  const fx = window.MDCEffects,
    root = document.documentElement,
    length = 2900;
  if (!fx) return;
  const steps = new Set();
  let began = null,
    timer = 0,
    observer = null,
    arrivals = 0;
  const enabled = () => fx.transitions && !fx.reduced && !document.hidden;
  const clock = () => document.timeline?.currentTime ?? performance.now();
  const seenKey = () => 'mdc-seen:' + (document.body.dataset.page || location.pathname);
  function seen() {
    try {
      return sessionStorage.getItem(seenKey()) === '1';
    } catch {
      return false;
    }
  }
  function remember() {
    try {
      sessionStorage.setItem(seenKey(), '1');
    } catch {
      /* Without storage every page opens in full. */
    }
  }
  function clear() {
    clearTimeout(timer);
    root.classList.remove('opening', 'reopening');
    began = null;
    observer?.disconnect();
    observer = null;
    for (const step of steps) step.cancel();
    steps.clear();
  }
  // The steps of a diagram come up in their order when the reader reaches it.
  function reveal(entries) {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer?.unobserve(entry.target);
      if (!enabled()) continue;
      entry.target.querySelectorAll('.ad-step').forEach((node, i) => {
        const step = node.animate?.([{ opacity: 0.15 }, { opacity: 1 }], {
          duration: 420,
          delay: i * 90,
          easing: 'ease-out',
          fill: 'backwards',
        });
        if (!step) return;
        steps.add(step);
        const release = () => steps.delete(step);
        if (step.finished) step.finished.then(release, release);
        else step.onfinish = step.oncancel = release;
      });
    }
  }
  function follow() {
    const page = document.querySelector('[data-view]:not([hidden])') || document.getElementById('main');
    if (page && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(reveal, { threshold: 0.12 });
      page.querySelectorAll('[data-article-diagram]').forEach(el => observer.observe(el));
    }
  }
  function run(start) {
    began = root.classList.contains('opening') ? start : null;
    timer = setTimeout(() => {
      root.classList.remove('opening', 'reopening');
      began = null;
    }, length);
    remember();
  }
  /** A new page inside the site. */
  function arrive() {
    clear();
    if (!enabled()) return;
    arrivals++;
    root.classList.add(seen() ? 'reopening' : 'opening');
    run(clock());
    follow();
  }
  function sync() {
    if (!enabled()) clear();
  }
  fx.subscribe(sync);
  window.addEventListener('mdc:before-content-change', clear);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', clear);
  window.addEventListener('beforeprint', clear);
  window.MDCOpening = {
    arrive,
    length: length / 1000,
    /** Seconds since the page began to open, or null when it is open. */
    get time() {
      return began === null ? null : Math.max(0, clock() - began) / 1000;
    },
    get stats() {
      return { arrivals };
    },
    get activeAnimations() {
      return steps.size;
    },
  };
  // The first page has been opening since its first paint, under the class of boot.js.
  if (enabled() && root.classList?.contains('opening')) {
    const first = document
      .querySelector('main h1')
      ?.getAnimations?.()
      .find(a => a.animationName === 'opening-title');
    arrivals++;
    run(first?.startTime ?? clock());
  } else if (enabled()) remember();
  else clear();
  if (enabled()) follow();
})();
