/* One opt-in audio engine. Everything it plays is a few low sine notes of one scale: cards, clicks, drop-downs, the
 * opening of a page, and, while scrolling, one note for each new section. Moving the pointer is silent. */
(() => {
  'use strict';
  const toggle = document.querySelector('[data-sound-toggle]');
  if (!toggle) return;
  const en = document.documentElement.lang === 'en',
    AudioClass = window.AudioContext || window.webkitAudioContext;
  const read = (k, f) => {
    try {
      return localStorage.getItem(k) ?? f;
    } catch {
      return f;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };
  let enabled = Boolean(AudioClass) && read('mdc-sound-enabled', 'off') === 'on',
    context = null,
    master = null,
    lastChirp = -Infinity,
    lastPage = -Infinity,
    lastHover = -Infinity,
    hoverTimer = 0,
    hoverTarget = null,
    keyboard = false,
    suppressUntil = 0;
  let volume = Number(read('mdc-sound-volume', '.25'));
  volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.25;
  const slider = document.querySelector('[data-sound-volume]'),
    output = document.querySelector('[data-sound-volume-value]');
  const scale = { do: 130.81, re: 146.83, mi: 164.81, sol: 196, la: 220, high: 261.63, top: 329.63 };
  // `notes` are pairs of pitch and moment, `level` the loudness of each, `length` how long one lasts, in seconds.
  // A page is heard as it is drawn: the rules, the lines, the tone of the faces.
  const sounds = {
    enable: { notes: [[scale.la, 0]], level: 0.13, length: 0.2 },
    link: { notes: [[scale.la, 0]], level: 0.13, length: 0.2 },
    hover: { notes: [[370, 0]], level: 0.085, length: 0.12 },
    open: {
      notes: [
        [scale.sol, 0],
        [scale.high, 0.07],
      ],
      level: 0.075,
      length: 0.24,
    },
    close: {
      notes: [
        [scale.high, 0],
        [scale.sol, 0.06],
      ],
      level: 0.05,
      length: 0.2,
    },
    choose: { notes: [[scale.top, 0]], level: 0.07, length: 0.18 },
    section: { notes: [[scale.mi, 0]], level: 0.05, length: 0.34, attack: 0.05 },
    page: { notes: [[scale.do, 0]], level: 0.12, length: 0.48, attack: 0.055 },
    drawing: {
      notes: [
        [scale.do, 0.05],
        [scale.sol, 0.6],
        [scale.high, 1.35],
      ],
      level: 0.075,
      length: 0.95,
      attack: 0.12,
    },
  };
  const voices = new Set(),
    counts = Object.fromEntries(Object.keys(sounds).map(kind => [kind, 0]));
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const actions = 'a[href],button,summary',
    cards =
      '.atlas-card,.carbon-card,.course-card,.research-index-card,.travel-card,.blog-feature,.blog-row,.portal,.path-card,.search-row';
  const excluded = '[data-sound-toggle],[disabled],[aria-disabled="true"]';
  const action = target => {
    const a = target?.closest?.(actions);
    return a && !a.matches(excluded) && !a.closest('[inert]') ? a : null;
  };
  const hoverItem = target => {
    if (target?.closest?.(excluded)) return null;
    return target?.closest?.(cards) || action(target);
  };
  function cancelHover() {
    clearTimeout(hoverTimer);
    hoverTimer = 0;
    hoverTarget = null;
  }
  function display() {
    if (context && master) master.gain.setTargetAtTime(enabled ? volume * 0.6 : 0, context.currentTime, 0.045);
    toggle.setAttribute('aria-pressed', String(enabled));
    const label = !AudioClass
      ? en
        ? 'Audio is not available in this browser'
        : 'Audio non disponibile in questo browser'
      : enabled
        ? en
          ? 'Disable sound effects'
          : 'Disattiva gli effetti sonori'
        : en
          ? 'Enable sound effects'
          : 'Attiva gli effetti sonori';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.querySelector('[data-sound-on]')?.toggleAttribute('hidden', !enabled);
    toggle.querySelector('[data-sound-off]')?.toggleAttribute('hidden', enabled);
    if (slider) {
      slider.value = String(Math.round(volume * 100));
      output.textContent = slider.value + '%';
    }
  }
  function init() {
    if (context) return;
    context = new AudioClass();
    master = context.createGain();
    master.gain.value = 0;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -24;
    compressor.knee.value = 20;
    compressor.ratio.value = 3;
    master.connect(compressor);
    compressor.connect(context.destination);
    display();
  }
  async function unlock() {
    if (!enabled || !AudioClass) return false;
    try {
      init();
      if (context.state !== 'running') await context.resume();
      return context.state === 'running';
    } catch {
      return false;
    }
  }
  function silence() {
    cancelHover();
    if (!context) return;
    for (const { gain, sources } of [...voices])
      try {
        gain.gain.cancelScheduledValues(context.currentTime);
        gain.gain.setTargetAtTime(0.00001, context.currentTime, 0.025);
        for (const source of sources) source.stop(context.currentTime + 0.12);
      } catch {}
  }
  function tone(kind, pitch) {
    if (!enabled || document.hidden || !context || context.state !== 'running' || voices.size >= 3) return;
    const { notes, level, length, attack = 0.018 } = sounds[kind],
      now = context.currentTime,
      gain = context.createGain(),
      filter = context.createBiquadFilter(),
      nodes = [gain, filter],
      sources = [];
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.35;
    filter.connect(gain);
    gain.connect(master);
    const voice = { gain, sources };
    for (const [note, moment] of notes) {
      const t = now + moment,
        frequency = pitch || note,
        osc = context.createOscillator(),
        overtone = context.createOscillator(),
        overtoneGain = context.createGain(),
        envelope = context.createGain();
      osc.type = overtone.type = 'sine';
      osc.frequency.setValueAtTime(frequency, t);
      osc.frequency.exponentialRampToValueAtTime(frequency * 0.96, t + length);
      overtone.frequency.value = frequency * 1.5;
      overtoneGain.gain.value = 0.11;
      envelope.gain.setValueAtTime(0.00001, t);
      envelope.gain.exponentialRampToValueAtTime(level, t + attack);
      envelope.gain.exponentialRampToValueAtTime(0.00001, t + length);
      osc.connect(envelope);
      overtone.connect(overtoneGain);
      overtoneGain.connect(envelope);
      envelope.connect(filter);
      for (const source of [osc, overtone]) {
        source.start(t);
        source.stop(t + length + 0.03);
      }
      sources.push(osc, overtone);
      nodes.push(osc, overtone, overtoneGain, envelope);
    }
    voices.add(voice);
    counts[kind]++;
    sources.at(-1).onended = () => {
      voices.delete(voice);
      for (const node of nodes)
        try {
          node.disconnect();
        } catch {}
    };
  }
  function chirp() {
    const now = performance.now();
    if (now - lastChirp < 360) return;
    lastChirp = now;
    tone('link');
  }
  function pageSound() {
    cancelHover();
    const now = performance.now();
    if (now - lastPage < 700) return;
    lastPage = now;
    // The whole drawing the first time, one note when the page comes back.
    tone((window.MDCOpening?.time ?? null) === null ? 'page' : 'drawing');
  }
  // A drop-down speaks when it opens, when an entry is chosen and when it closes without a choice. Browsers that keep
  // the list to themselves say nothing about it: there only the opening and the choice are heard.
  const told = Boolean(window.CSS?.supports?.('selector(:open)'));
  let menu = null,
    chosen = false,
    asked = 0;
  function followMenus() {
    if (!told || asked) return;
    asked = requestAnimationFrame(() => {
      asked = 0;
      const now = document.querySelector('select:open');
      if (now === menu) return;
      if (now) tone('open');
      else if (!chosen) tone('close');
      menu = now;
      chosen = false;
    });
  }
  // Scrolling is heard only where a new section begins, and only when the reader is the one who scrolls. The note goes
  // down the scale with the page.
  let section = null,
    sectionTimer = 0,
    lastSection = 0,
    lastGesture = -Infinity;
  function followSections() {
    sectionTimer = 0;
    const now = performance.now(),
      titles = [...document.querySelectorAll('main h2')].filter(h => h.offsetParent),
      reached = titles.filter(h => h.getBoundingClientRect().top < innerHeight * 0.45).length,
      before = section;
    section = reached;
    if (before === null || before === reached || now - lastGesture > 1400 || now - lastSection < 520) return;
    lastSection = now;
    const steps = [scale.la, scale.sol, scale.mi, scale.re, scale.do];
    tone('section', steps[Math.min(4, Math.floor((5 * reached) / (titles.length + 1)))]);
  }
  function queueHover(target) {
    if (
      !target ||
      !enabled ||
      !context ||
      context.state !== 'running' ||
      document.hidden ||
      performance.now() < suppressUntil
    )
      return;
    if (target === hoverTarget) return;
    cancelHover();
    hoverTarget = target;
    hoverTimer = setTimeout(() => {
      hoverTimer = 0;
      if (
        hoverTarget !== target ||
        !target.isConnected ||
        target.closest('[inert]') ||
        performance.now() < suppressUntil
      )
        return;
      const now = performance.now();
      if (now - lastHover < 180 || now - lastChirp < 180) return;
      lastHover = now;
      tone('hover');
    }, 65);
  }
  async function enable(on) {
    enabled = Boolean(on) && Boolean(AudioClass);
    if (!enabled) {
      save('mdc-sound-enabled', 'off');
      silence();
      display();
      return false;
    }
    const ok = await unlock();
    enabled = enabled && ok;
    save('mdc-sound-enabled', enabled ? 'on' : 'off');
    display();
    if (enabled) tone('enable');
    return enabled;
  }
  toggle.addEventListener('click', () => void enable(!enabled));
  slider?.addEventListener('input', () => {
    volume = Number(slider.value) / 100;
    save('mdc-sound-volume', String(volume));
    display();
  });
  document.addEventListener(
    'pointerdown',
    () => {
      keyboard = false;
      cancelHover();
      if (enabled) void unlock();
    },
    { passive: true },
  );
  document.addEventListener('keydown', ev => {
    keyboard = ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key);
    if (enabled) void unlock();
  });
  document.addEventListener(
    'pointerover',
    ev => {
      if (ev.pointerType === 'touch' || !fine.matches) return;
      const target = hoverItem(ev.target);
      if (target && target !== hoverItem(ev.relatedTarget)) queueHover(target);
    },
    { passive: true },
  );
  document.addEventListener(
    'pointerout',
    ev => {
      if (hoverTarget && !hoverTarget.contains(ev.relatedTarget)) cancelHover();
    },
    { passive: true },
  );
  document.addEventListener('focusin', ev => {
    if (keyboard) queueHover(action(ev.target));
  });
  document.addEventListener('focusout', cancelHover);
  // Capture precedes the existing geometry/gallery handlers, which stop propagation.
  document.addEventListener(
    'click',
    ev => {
      cancelHover();
      if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || !action(ev.target) || !enabled)
        return;
      // What unfolds has its own sound: it is read before the click changes it.
      const fold = action(ev.target),
        open = fold.matches('summary')
          ? fold.parentElement.open
          : fold.hasAttribute('aria-expanded')
            ? fold.getAttribute('aria-expanded') === 'true'
            : null,
        speak = () => (open === null ? chirp() : tone(open ? 'close' : 'open'));
      if (context?.state === 'running') speak();
      else
        void unlock().then(ok => {
          if (ok && enabled) speak();
        });
    },
    true,
  );
  document.addEventListener(
    'scroll',
    () => {
      cancelHover();
      suppressUntil = performance.now() + 180;
      if (enabled && !sectionTimer) sectionTimer = setTimeout(followSections, 140);
    },
    { capture: true, passive: true },
  );
  for (const gesture of ['wheel', 'touchmove', 'keydown', 'pointerdown'])
    document.addEventListener(gesture, () => (lastGesture = performance.now()), { capture: true, passive: true });
  for (const moment of ['pointerdown', 'pointerup', 'keydown', 'keyup', 'click', 'focusout'])
    document.addEventListener(moment, followMenus, { capture: true, passive: true });
  document.addEventListener(
    'pointerdown',
    ev => {
      const field = told ? null : ev.target.closest?.('select');
      if (field && !field.disabled) tone('open');
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    'change',
    ev => {
      if (!ev.target.matches?.('select')) return;
      chosen = true;
      tone('choose');
      followMenus();
    },
    true,
  );
  window.addEventListener('mdc:before-content-change', () => {
    cancelHover();
    keyboard = false;
    suppressUntil = performance.now() + 180;
    section = menu = null;
  });
  fine.addEventListener('change', cancelHover);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence();
  });
  window.addEventListener('pagehide', silence);
  window.MDCSound = {
    enable,
    get enabled() {
      return enabled;
    },
    get volume() {
      return volume;
    },
    get ready() {
      return context?.state === 'running';
    },
    get counts() {
      return { ...counts };
    },
    get activeVoices() {
      return voices.size;
    },
    page: pageSound,
    /** Something unfolds, or folds, without a click that the engine can hear. */
    fold: open => tone(open ? 'open' : 'close'),
    /** Something further down the page is being drawn. */
    drawing: () => tone('drawing'),
  };
  display();
})();
