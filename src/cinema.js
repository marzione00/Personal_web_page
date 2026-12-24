/* Finite arrivals for interior pages. The basalt stays still until the visitor opens the viewer. */
(() => {
  'use strict';
  const fx = window.MDCEffects;
  if (!fx) return;
  const animations = new Set(),
    masks = new Map();
  let observer = null,
    arrivals = 0;
  const enabled = () => fx.transitions && !fx.reduced && !document.hidden;

  function clearAssembly() {
    observer?.disconnect();
    observer = null;
    for (const handle of animations) handle.cancel();
    animations.clear();
    for (const [mask, timer] of masks) {
      clearTimeout(timer);
      mask.remove();
    }
    masks.clear();
  }
  function animate(node, frames, options) {
    if (!node?.animate) return;
    const handle = node.animate(frames, { easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards', ...options });
    animations.add(handle);
    const release = () => animations.delete(handle);
    if (handle.finished) handle.finished.then(release, release);
    else handle.onfinish = handle.oncancel = release;
  }
  function curtain(host) {
    const mask = document.createElement('span');
    mask.className = 'construction-code';
    mask.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 22; i++) {
      const column = document.createElement('i');
      column.textContent = '01 ψ λ 0 ∂ 1 Σ 0 Ψ 1 0 ∇ 0 1';
      mask.append(column);
    }
    host.append(mask);
    masks.set(
      mask,
      setTimeout(() => {
        mask.remove();
        masks.delete(mask);
      }, 650),
    );
    Array.from(mask.children).forEach((col, i) =>
      animate(
        col,
        [
          { opacity: 0, transform: 'translateY(-65%)' },
          { opacity: 0.4, offset: 0.25 },
          { opacity: 0, transform: 'translateY(32%)' },
        ],
        { duration: 480, delay: (i % 5) * 12 },
      ),
    );
  }
  function reveal(entries) {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer?.unobserve(entry.target);
      if (!enabled()) continue;
      animate(
        entry.target,
        [
          { opacity: 0.35, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 450 },
      );
      entry.target
        .querySelectorAll('.ad-step')
        .forEach((step, i) => animate(step, [{ opacity: 0.15 }, { opacity: 1 }], { duration: 360, delay: i * 70 }));
    }
  }
  function arrive() {
    clearAssembly();
    if (!enabled()) return;
    const root = document.querySelector('[data-view]:not([hidden])') || document.getElementById('main');
    if (!root) return;
    arrivals++;
    const head = root.querySelector('.page-head');
    if (head) {
      animate(
        head.querySelector('h1'),
        [
          { opacity: 0.25, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 420 },
      );
      const figure = head.querySelector('.page-head-visual');
      if (figure) animate(figure, [{ opacity: 0.35 }, { opacity: 1 }], { duration: 450 });
      else if (fx.ambient === 'on') curtain(head);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(reveal, { threshold: 0.12 });
      root.querySelectorAll('.door,[data-article-diagram]').forEach(el => observer.observe(el));
    }
    window.dispatchEvent(new Event('mdc:page-transition'));
  }
  function sync() {
    if (!enabled()) clearAssembly();
  }
  fx.subscribe(sync);
  window.addEventListener('mdc:before-content-change', clearAssembly);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', clearAssembly);
  window.addEventListener('beforeprint', clearAssembly);
  window.MDCCinema = {
    arrive,
    get stats() {
      return { arrivals };
    },
    get activeAnimations() {
      return animations.size;
    },
  };
  if (!location.hash) arrive();
})();
