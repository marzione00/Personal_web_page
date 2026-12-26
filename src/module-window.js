/* A module opens in a window of this site: a terminal with its own back, forward and way out. The module keeps its
 * address and its code; the site only shows it. Without this script the links lead to the module as usual.
 * The window is an entry of the history: Back leaves the pages of the module one at a time, then closes the window. */
(() => {
  'use strict';
  const dialog = document.querySelector('[data-module-window]');
  if (
    !dialog ||
    typeof dialog.showModal !== 'function' ||
    !history.pushState ||
    document.body.dataset.portable === 'true'
  )
    return;
  const en = document.documentElement.lang === 'en',
    PREFIX = '#modulo-',
    part = name => dialog.querySelector('[data-window-' + name + ']'),
    stage = part('stage'),
    note = part('note');
  let current = null,
    frame = null,
    pageTitle = '',
    returning = null,
    noteTimer = 0;

  // The modules are the entries of the menu. A link belongs to one of them when its address begins like theirs.
  const plain = address => address.replace(/[?#].*$/, '');
  const modules = [...document.querySelectorAll('.nav-modules a[data-launch-id]')].map(link => ({
    id: link.dataset.launchId,
    name: link.textContent.trim(),
    root: plain(link.href)
      .replace(/[^/]*$/, '')
      .replace(/\/en\/$/, '/'),
    url: link.href,
    hue: link.closest('[data-hue]')?.dataset.hue || '',
  }));
  const owner = address => modules.find(module => address.startsWith(module.root));
  // An entry of the history is believed only when it leads to a module.
  const kept = state => (typeof state?.module?.url === 'string' && owner(state.module.url) ? state.module : null);
  const isFile = address => /\.(?!html?$)[a-z0-9]{2,5}$/i.test(plain(address).split('/').pop());

  function say(text) {
    clearTimeout(noteTimer);
    note.textContent = text;
    if (text) noteTimer = setTimeout(say, 12000, '');
  }
  /* Inside a module on the same origin, a link to the site leaves the window and any other link out of the modules opens
   * in a new tab. */
  function followLinks(page) {
    const site = new URL(en ? '../' : './', location.href).href;
    page.addEventListener(
      'click',
      event => {
        const link = event.target.closest?.('a[href]');
        if (!link || link.target || !/^https?:/.test(link.href) || owner(link.href)) return;
        link.target = link.href.startsWith(site) ? '_top' : '_blank';
        link.rel = 'noopener';
      },
      true,
    );
  }
  function loaded() {
    dialog.classList.add('is-ready');
    let title = '';
    try {
      title = frame.contentDocument.title.split(/ [—·|] /)[0];
      followLinks(frame.contentDocument);
    } catch {
      // Another origin: which page is open stays between the browser and the module.
    }
    part('page').textContent = title === current.name ? '' : title;
  }
  function show(module) {
    current = module;
    pageTitle = document.title;
    frame = document.createElement('iframe');
    frame.title = module.name;
    frame.allow = 'fullscreen; clipboard-write';
    frame.addEventListener('load', loaded);
    frame.src = module.url;
    dialog.dataset.hue = module.hue;
    dialog.setAttribute('aria-label', module.name);
    part('path').textContent = module.id;
    part('page').textContent = '';
    part('direct').href = module.url;
    say('');
    dialog.classList.remove('is-ready');
    stage.replaceChildren(frame);
    document.documentElement.classList.add('has-module');
    document.title = module.name + ' · Topological Manifolds';
    dialog.showModal();
    window.MDCSound?.fold(true);
    frame.focus({ preventScroll: true });
  }
  function focusTrigger() {
    if (returning?.isConnected) returning.focus({ preventScroll: true });
  }
  function hide() {
    returning = current.trigger;
    current = frame = null;
    say('');
    if (dialog.open) dialog.close();
    stage.replaceChildren();
    document.documentElement.classList.remove('has-module');
    document.title = pageTitle;
    window.MDCSound?.fold(false);
    focusTrigger();
  }
  /* The way out returns to the entry from which the window was opened, however many pages were read inside. */
  function leave() {
    if (!current) return;
    const { origin } = current;
    hide();
    if (origin && window.navigation?.entries().some(entry => entry.key === origin)) navigation.traverseTo(origin);
    else history.replaceState(history.state?.mdc ? { mdc: history.state.mdc } : null, '', location.pathname);
  }

  window.MDCModule = {
    /** The module a link leads to, or null when the link leads elsewhere or to a file. */
    of(link) {
      const module = !isFile(link.href) && owner(link.href);
      if (!module) return null;
      const { launchId, launchName } = link.dataset;
      return {
        id: launchId || module.id,
        name: launchName || (launchId ? link.textContent.trim() : module.name),
        url: link.href,
        hue: link.closest('[data-hue]')?.dataset.hue || module.hue,
      };
    },
    open(link) {
      const module = { ...this.of(link), origin: window.navigation?.currentEntry?.key };
      history.pushState({ mdc: history.state?.mdc, module }, '', PREFIX + module.id);
      show({ ...module, trigger: link });
    },
  };
  part('close').addEventListener('click', leave);
  part('back').addEventListener('click', () => history.back());
  part('forward').addEventListener('click', () => history.forward());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    leave();
  });
  // A laboratory that runs only inside this site asks who is showing it: the reply carries the origin of the page.
  addEventListener('message', event => {
    if (event.data !== 'mdc:module' || !frame || event.source !== frame.contentWindow) return;
    if (owner(event.origin + new URL(current.url).pathname)) event.source.postMessage('mdc:portal', event.origin);
  });
  /* The policy of the site refuses, inside the window, every page that is not of a module. The browser says only which
   * site it was: the reader returns to the page of the link and learns how to follow it. */
  document.addEventListener('securitypolicyviolation', event => {
    if (!current || event.effectiveDirective !== 'frame-src') return;
    const site = event.blockedURI.replace(/^https?:\/\/([^/]+).*$/, '$1'),
      shown = frame;
    say(
      en
        ? `The link leads out of the module, to ${site}. To follow it, open the module in a tab.`
        : `Il collegamento esce dal modulo, verso ${site}. Per seguirlo, apri il modulo in una scheda.`,
    );
    setTimeout(() => {
      if (frame === shown) history.back();
    }, 300);
  });
  // navigation.js has already put the page back in its place and the focus on its title.
  addEventListener('popstate', event => {
    const module = kept(event.state);
    if (current && !module) hide();
    else if (!current && module) show(module);
    else focusTrigger();
    returning = null;
  });
  addEventListener('mdc:before-content-change', () => {
    if (current) hide();
  });

  // An address that names a module, copied or reloaded, opens it again.
  if (location.hash.startsWith(PREFIX)) {
    const id = location.hash.slice(PREFIX.length),
      asked = kept(history.state) || modules.find(module => module.id === id);
    if (asked) show({ ...asked, trigger: null });
  }
})();
