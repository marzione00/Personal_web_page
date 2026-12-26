/* The brief first visit and optional Cinema transition are decorative only.
 * Real links remain usable without this enhancement.
 * Preferences are read at click time. The timeout is independent of animation frames.
 * Modified clicks retain native link behaviour and cancel any pending launch. */
(() => {
  'use strict';
  const dialog = document.querySelector('[data-app-launch-dialog]');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const title = dialog.querySelector('[data-launch-title]');
  const status = dialog.querySelector('[data-launch-status]');
  const destination = dialog.querySelector('[data-launch-destination]');
  const direct = dialog.querySelector('[data-launch-direct]');
  const cancel = dialog.querySelector('[data-launch-cancel]');
  const rows = Array.from(dialog.querySelectorAll('[data-launch-line]'));
  const progress = dialog.querySelector('[data-launch-progress]'),
    percent = dialog.querySelector('[data-launch-percent]');
  if (!title || !status || !destination || !direct || !cancel || !progress || !percent || rows.length !== 3) return;
  const launched = new Set();
  const storageKey = id => 'mdc-lab-seen-' + id;
  const brief = { duration: 450, departure: 550, fallback: 600 };
  const cinema = { duration: 5000, departure: 5350, fallback: 5650 };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const en = document.documentElement.lang === 'en';
  let active = null;
  function setProgress(value) {
    progress.value = value;
    progress.textContent = percent.textContent = value + '%';
  }

  function rememberLaunch(id) {
    launched.add(id);
    try {
      sessionStorage.setItem(storageKey(id), '1');
    } catch {}
  }

  function cleanup(restoreFocus = true) {
    const previous = active;
    active = null;
    if (previous) {
      clearTimeout(previous.timeout);
      cancelAnimationFrame(previous.frame);
    }
    dialog.classList.remove('is-running', 'is-opening');
    if (dialog.open) dialog.close();
    if (restoreFocus && previous?.trigger?.isConnected) previous.trigger.focus({ preventScroll: true });
  }

  function navigate() {
    if (!active) return;
    const { url, trigger } = active;
    rememberLaunch(active.id);
    cleanup(false);
    if (window.MDCModule) window.MDCModule.open(trigger);
    else location.assign(url);
  }

  function animate(now) {
    const state = active;
    if (!state) return;
    const elapsed = Math.max(0, now - state.started);
    const { duration, departure } = state.timing;
    const value = Math.min(100, Math.floor((elapsed / duration) * 100));
    if (progress.value !== value) setProgress(value);
    if (state.timing === cinema) {
      state.commands.forEach((command, i) => {
        const typed = Math.max(0, Math.min(1, (elapsed - 250 - i * 1550) / 950));
        rows[i].textContent = command.slice(0, Math.ceil(command.length * typed));
      });
      if (elapsed >= duration) dialog.classList.add('is-opening');
    }
    if (elapsed >= departure) {
      navigate();
      return;
    }
    state.frame = requestAnimationFrame(animate);
  }

  function allowedToAnimate() {
    return !reduced.matches && !document.hidden && window.MDCEffects?.transitions !== false;
  }

  document.addEventListener('click', event => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    // Every link to a page of a module opens it here, also those that without this script would use a new tab.
    const link = event.target.closest?.('a[href]:not([data-launch-direct],[data-window-direct])');
    if (!link || link.hasAttribute('download')) return;
    const module = window.MDCModule?.of(link);
    if (!module && (link.dataset.launchId === undefined || (link.target && link.target !== '_self'))) return;
    let url;
    try {
      url = new URL(link.href);
    } catch {
      return;
    }
    if (url.protocol !== 'https:' || url.username || url.password) return;
    const id = module?.id || link.dataset.launchId;
    if (!id || id.length > 60 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return;
    if (active) {
      event.preventDefault();
      return;
    }
    let seen = launched.has(id);
    try {
      seen = seen || sessionStorage.getItem(storageKey(id)) === '1';
    } catch {}
    const timing = window.MDCEffects?.intensity === 'cinema' ? cinema : brief;
    if (!allowedToAnimate() || (seen && timing === brief)) {
      if (!window.MDCModule) return; // Let the browser follow the link immediately.
      event.preventDefault();
      window.MDCModule.open(link);
      return;
    }
    const commands = ['cd didattica', 'open ' + id, 'attach --window'];
    const name = (module?.name || link.dataset.launchName || link.textContent.trim() || 'Topological Manifolds').slice(
      0,
      90,
    );
    title.textContent = name;
    status.textContent = (en ? 'Opening ' : 'Apertura di ') + name + '…';
    destination.textContent = url.host + url.pathname;
    direct.href = url.href;
    rows.forEach((row, i) => {
      row.textContent = timing === cinema ? '' : commands[i];
    });
    setProgress(0);
    try {
      dialog.showModal();
    } catch {
      return;
    } // If enhancement fails, keep native navigation.
    event.preventDefault();
    active = { id, timing, commands, url: url.href, trigger: link, started: performance.now(), frame: 0, timeout: 0 };
    dialog.classList.add('is-running');
    direct.focus({ preventScroll: true });
    active.timeout = setTimeout(navigate, timing.fallback);
    active.frame = requestAnimationFrame(animate);
  });

  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || !active) return;
    if (event.shiftKey && document.activeElement === cancel) {
      event.preventDefault();
      direct.focus();
    } else if (!event.shiftKey && document.activeElement === direct) {
      event.preventDefault();
      cancel.focus();
    }
  });
  cancel.addEventListener('click', () => cleanup());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    cleanup();
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open && active) cleanup();
  });
  direct.addEventListener('click', event => {
    if (event.button !== 0) return;
    const plain = !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
    if (active && plain && window.MDCModule) {
      event.preventDefault();
      navigate();
      return;
    }
    if (active && plain) rememberLaunch(active.id);
    cleanup(false);
  });
  direct.addEventListener('auxclick', event => {
    if (event.button === 1) cleanup(false);
  });
  window.addEventListener('pagehide', () => cleanup(false));
  window.addEventListener('pageshow', () => cleanup(false));
  reduced.addEventListener?.('change', () => {
    if (active && reduced.matches) navigate();
  });
  window.MDCEffects?.subscribe?.(() => {
    if (active && window.MDCEffects.transitions === false) navigate();
  });
})();
