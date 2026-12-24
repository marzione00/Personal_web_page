/* One modal session. Only visible canvases retain meshes and schedule frames. */
// Only known meshes, finite camera coordinates and in-range parameter values
// are accepted from the fragment. No scene data or animation is imported.
function meshViewState(fragment) {
  if (fragment.length > 540 || !/^#(?:\/[a-z0-9-]+\.html#)?mesh3d=/.test(fragment)) return null;
  const value = fragment.slice(fragment.lastIndexOf('#') + 1);
  if (value.length > 420) return null;
  const parts = value.slice(7).split('~');
  if (parts.length !== 1 && parts.length !== 3) return null;
  const number = s => (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN);
  const profile = parts[0].startsWith('profilo-'),
    objects = parts[0].startsWith('oggetto-');
  const catalog = profile ? window.MDCProfileMeshes?.catalog : objects ? window.MDCObjectMeshes?.catalog : meshCatalog;
  if (!catalog) return null;
  const shots = [];
  for (const raw of parts.slice(0, 2)) {
    const [id, ...fields] = raw.split(',');
    const index = catalog.findIndex(m => m.id === id);
    if (index < 0 || shots[0]?.index === index || fields.length !== 6) return null;
    const args = fields.map(number);
    const [yaw, pitch, zoom, style, param, phase] = args;
    if (
      !args.every(Number.isFinite) ||
      Math.abs(yaw) > 1e6 ||
      Math.abs(pitch) > Math.PI / 2 ||
      zoom < 0.45 ||
      zoom > 3.8 ||
      ![0, 1, 2].includes(style)
    )
      return null;
    const spec = meshParameter(id, 'it');
    if (spec ? param < spec.min || param > spec.max : param !== 0) return null;
    if (spec && Math.abs((param - spec.min) / spec.step - Math.round((param - spec.min) / spec.step)) > 1e-6)
      return null;
    if (phase < 0 || phase > 1 || (!spec?.vibrate && phase !== 0)) return null;
    shots.push({ index, yaw, pitch, zoom, style, param, phase });
  }
  const flags = (parts[2] || '1,0,50,0').split(',').map(number);
  const [linked, overlay, mix, active] = flags;
  if (
    flags.length !== 4 ||
    ![linked, overlay, active].every(n => n === 0 || n === 1) ||
    !Number.isInteger(mix) ||
    mix < 10 ||
    mix > 90
  )
    return null;
  return { shots, linked, overlay, mix, active, profile, objects };
}
// Native close events are queued. Dispose an old session synchronously before
// reusing the same dialog, and ignore old close events while it is open again.
let meshSession = null,
  meshRouteFrame = 0;
function openMeshViewer(source, state = null) {
  const dialog = document.getElementById('mesh-dialog');
  // The profile models and the theme objects bring their own catalogue; the objects also their painter.
  const isProfile = state?.profile ?? Boolean(source.dataset.profileMesh),
    isObject = state?.objects ?? Boolean(source.dataset.objectMesh);
  const profile = isProfile ? window.MDCProfileMeshes : isObject ? window.MDCObjectMeshes : null;
  if ((isProfile || isObject) && !profile) return false;
  const catalog = profile ? profile.catalog : meshCatalog;
  const index =
    state?.shots[0].index ??
    catalog.findIndex(
      m =>
        m.id ===
        (isObject ? source.dataset.objectMesh : profile ? source.dataset.profileMesh : source.dataset.meshOpen),
    );
  if (index < 0 || !source.isConnected || !dialog?.showModal || document.querySelector('dialog[open]')) return false;

  meshSession?.dispose(false);
  const lang = document.documentElement.lang === 'en' ? 'en' : 'it';
  const t = (it, en) => (lang === 'en' ? en : it);
  const count = catalog.length;
  const pad = n => String(n).padStart(2, '0');
  const clip = (n, a, b) => Math.max(a, Math.min(b, n));
  const { pitch: orbitPitch, zoom: orbitZoom, step: orbitStep } = window.MDCOrbit;
  const modes = [t('Maglia', 'Mesh'), t('Superficie', 'Surface'), t('Trasparente', 'Transparent')];
  const hint = t('Trascina o usa le frecce per ruotare', 'Drag or use the arrow keys to rotate');
  const keys = t('Usa + e − per lo zoom, Home per ripristinare.', 'Use + and − to zoom, Home to reset.');
  function node(tag, cls = '', text = '') {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function button(action, symbol, label, fn) {
    const el = node('button', symbol ? 'icon-button' : 'button', symbol || label);
    el.type = 'button';
    el.dataset.meshTool = action;
    el.setAttribute('aria-label', label);
    el.title = label;
    el.addEventListener('click', fn);
    return el;
  }
  function select(label, labels, values) {
    const el = node('select');
    el.setAttribute('aria-label', label);
    labels.forEach((text, i) => {
      const option = node('option', '', text);
      option.value = values ? values[i] : String(i);
      el.append(option);
    });
    return el;
  }

  const header = node('header');
  const heading = node('h2', '', t('Modelli 3D', '3D models'));
  heading.id = 'mesh-dialog-title';
  const close = button('close', '×', t('Chiudi', 'Close'), () => leave());
  const compare = button('compare', '', t('Confronta', 'Compare'), togglePair);
  const label = node('label', 'small');
  const linked = node('input');
  linked.type = 'checkbox';
  linked.checked = true;
  linked.dataset.meshLinked = '';
  label.append(linked, t('Viste collegate', 'Linked views'));
  label.hidden = true;
  const full = button('fullscreen', '⛶', t('Schermo intero', 'Fullscreen'), toggleFullscreen);
  const share = button('share', ' ', t('Condividi la vista', 'Share view'), shareView);
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg'),
    path = document.createElementNS(ns, 'path');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2');
  path.setAttribute(
    'd',
    'M8 11L16 6M8 13L16 18M2 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  );
  icon.append(path);
  share.append(icon);
  const shareRow = node('div', 'mesh-row');
  const link = node('input');
  link.dataset.meshLink = '';
  link.readOnly = true;
  link.setAttribute('aria-label', t('Collegamento alla vista', 'View link'));
  link.addEventListener('focus', () => link.select());
  const copied = node('span', 'small');
  copied.setAttribute('role', 'status');
  shareRow.append(link, copied);
  shareRow.hidden = true;
  header.append(heading, compare, share, full, close);
  const compareRow = node('div', 'mesh-row');
  const overlayButton = button('overlay', '', t('Sovrapponi', 'Overlay'), () => setOverlay(!overlay));
  overlayButton.setAttribute('aria-pressed', 'false');
  const mix = node('input');
  mix.type = 'range';
  mix.min = 10;
  mix.max = 90;
  mix.value = 50;
  mix.setAttribute('aria-label', t('Peso del secondo modello', 'Second model weight'));
  mix.dataset.meshMix = '';
  mix.addEventListener('input', refresh);
  const blend = node('label', 'mesh-blend small');
  blend.append(node('span', '', t('Miscela', 'Blend')), mix);
  blend.hidden = true;
  const active = select(t('Modello da ruotare', 'Model to rotate'), [
    t('Ruota A', 'Rotate A'),
    t('Ruota B', 'Rotate B'),
  ]);
  active.dataset.meshActive = '';
  compareRow.append(label, overlayButton, blend, active);
  compareRow.hidden = true;

  const grid = node('div', 'mesh-grid');
  const details = node('div', 'mesh-details');
  const info = node('div');
  info.setAttribute('aria-live', 'polite');
  info.setAttribute('aria-atomic', 'true');
  const group = node('div', 'eyebrow');
  const name = node('h3');
  const description = node('p');
  const stats = node('div', 'mono small muted');
  const related = node('a', 'text-link');
  related.dataset.meshRelated = '';
  related.addEventListener('click', e => {
    if (!e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey) leave(false);
  });
  info.append(group, name, description, related, stats);
  const nav = node('div', 'mesh-bar mono small');
  const position = node('span');
  nav.append(
    button('previous', '←', t('Modello precedente', 'Previous model'), () => step(-1)),
    position,
    button('next', '→', t('Modello successivo', 'Next model'), () => step(1)),
  );
  details.append(info, nav);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || window.MDCEffects?.paused || window.MDCEffects?.reduced;
  let paired = false,
    overlay = false,
    frame = 0,
    last = 0,
    ownsFull = false,
    disposed = false;
  function immersive(on) {
    dialog.classList.toggle('mesh-full', on);
    full.setAttribute('aria-pressed', String(on));
    full.title = on ? t('Esci da schermo intero', 'Exit fullscreen') : t('Schermo intero', 'Fullscreen');
    full.setAttribute('aria-label', full.title);
    dialog.scrollTop = 0;
    refresh();
  }
  async function toggleFullscreen() {
    const expand = !dialog.classList.contains('mesh-full');
    immersive(expand);
    try {
      // Native dialog elements cannot request fullscreen. Expand their document.
      if (expand && !document.fullscreenElement && document.fullscreenEnabled) {
        ownsFull = true;
        await document.documentElement.requestFullscreen();
        if (disposed || !dialog.open || !dialog.classList.contains('mesh-full')) {
          // The request may resolve after the fallback view was closed.
          if (!dialog.classList.contains('mesh-full')) {
            ownsFull = true;
            exitNative();
          }
        }
      } else if (!expand) exitNative();
    } catch {
      ownsFull = false;
    } // The CSS view remains usable without native fullscreen.
  }
  function exitNative() {
    if (ownsFull && document.fullscreenElement === document.documentElement) document.exitFullscreen().catch(() => {});
    ownsFull = false;
  }
  function onFull() {
    if (ownsFull && !document.fullscreenElement) {
      ownsFull = false;
      immersive(false);
    }
  }
  async function shareView() {
    const parts = visible().map(v => {
      spin(v, false);
      animate(v, false);
      return [v.picker.value, v.yaw, v.pitch, v.zoom, v.mode.selectedIndex, v.spec ? v.slider.value : 0, v.wave].join(
        ',',
      );
    });
    if (paired) parts.push([+linked.checked, +overlay, mix.value, active.selectedIndex].join(','));
    schedule();
    const url = new URL(location.href);
    const route =
      document.body.dataset.portable === 'true'
        ? '#/' + (document.querySelector('[data-view]:not([hidden])')?.dataset.view || 'index.html')
        : '';
    const base = url.protocol === 'file:' ? url.pathname.split('/').pop() : url.origin + url.pathname;
    link.value = base + route + '#mesh3d=' + parts.join('~');
    shareRow.hidden = false;
    dialog.scrollTop = 0;
    copied.textContent = t('Copia il link', 'Copy link');
    link.focus();
    link.select();
    try {
      await navigator.clipboard.writeText(link.value);
      copied.textContent = t('Link copiato', 'Link copied');
    } catch {
      /* The full link remains selected for manual copying. */
    }
  }
  function setOverlay(on) {
    overlay = on;
    grid.classList.toggle('mesh-overlay', on);
    overlayButton.setAttribute('aria-pressed', String(on));
    views[1].canvas.hidden = on;
    blend.hidden = !on;
    active.hidden = !on || linked.checked;
    refresh();
  }
  function animate(v, on) {
    v.animating = on && !!v.spec && !still();
    v.motion.setAttribute('aria-pressed', String(v.animating));
    v.motion.title = v.motion.textContent = v.animating ? t('Ferma', 'Stop') : t('Anima', 'Animate');
    v.motion.setAttribute('aria-label', v.motion.title);
    v.dirty = true;
  }
  function displayParameter(v) {
    v.output.textContent = v.slider.value.replace('.', t(',', '.')) + (v.spec.unit || '');
    v.slider.setAttribute('aria-valuetext', v.output.textContent);
  }
  function deform(v) {
    v.scene = makeParametricMesh(v.picker.value, v.slider.valueAsNumber, v.wave, v.base);
    displayParameter(v);
    if (v === views[0]) updateStats(v);
    v.dirty = true;
    schedule();
  }
  function tick(v, delta) {
    if (v.playing) v.yaw += delta * 0.00036;
    if (v.animating) {
      const { min, max, duration = 10, loop } = v.spec;
      if (v.spec.vibrate) {
        v.wave = (v.wave + delta / (duration * 1000)) % 1;
        deform(v);
        return;
      }
      const old = v.slider.value;
      v.phase += (delta * v.direction * (max - min)) / (duration * 1000);
      if (v.phase > max || v.phase < min) {
        v.phase = loop ? min : clip(v.phase, min, max);
        if (!loop) v.direction *= -1;
      }
      v.slider.value = v.phase;
      if (old !== v.slider.value) deform(v);
    }
    if (v.playing || v.animating) schedule();
  }
  const views = [makePanel(0), makePanel(1)];
  if (views.some(v => !v.ctx)) return false;
  const visible = () => (paired ? views : [views[0]]);
  function apply(view, fn) {
    for (const v of paired && linked.checked ? views : [view]) {
      fn(v);
      v.dirty = true;
    }
    schedule();
  }
  function schedule() {
    if (!disposed && !frame && dialog.open && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(time) {
    frame = 0;
    if (disposed || !dialog.open || document.hidden) return;
    const delta = last ? Math.min(time - last, 100) : 0;
    last = time;
    const all = visible();
    for (const v of all) tick(v, delta);
    if (!all.some(v => v.dirty || v.playing)) return;
    const fast = all.some(v => v.playing || v.animating || v.pointer || v.sliding);
    for (const v of overlay ? [views[0]] : all) {
      if (!overlay && !v.dirty && !v.playing) continue;
      const { canvas: c, ctx } = v;
      const width = c.clientWidth,
        height = c.clientHeight;
      if (!width || !height) continue;
      v.width = width;
      v.height = height;

      // The theme objects keep one resolution and every light, whether they move or stand still.
      const scale = isObject
        ? profile.scale(width, height)
        : fast
          ? Math.min(1.2, 620 / width, 520 / height)
          : Math.min(2, Math.max(1.5, window.devicePixelRatio || 1), 1560 / width, 1100 / height);
      const w = Math.round(width * scale),
        h = Math.round(height * scale);
      if (w !== c.width || h !== c.height) {
        c.width = w;
        c.height = h;
      }
      const image = a =>
        isObject
          ? profile.pixels(a.scene, w, h, a.yaw, a.pitch, a.mode.selectedIndex, a.zoom)
          : raster(a.scene, w, h, a.yaw, a.pitch, a.mode.selectedIndex, a.zoom, Boolean(fast));
      if (isObject && !overlay) {
        profile.paint(ctx, v.scene, w, h, v.yaw, v.pitch, v.mode.selectedIndex, v.zoom);
        v.dirty = false;
        continue;
      }
      const rgba = image(v);
      if (overlay) {
        // Both layers come from fresh projections at the same resolution.
        const b = views[1],
          second = image(b);
        const weight = mix.valueAsNumber / 100;
        for (let i = 0; i < rgba.length; i += 4) {
          const green = (rgba[i + 1] - sheet[1]) * 2 * (1 - weight),
            amber = (second[i + 1] - sheet[1]) * 2 * weight;
          rgba[i] = sheet[0] + (span[0] / span[1]) * 0.5 * green + 1.14 * amber;
          rgba[i + 1] = sheet[1] + green + 0.65 * amber;
          rgba[i + 2] = sheet[2] + (span[2] / span[1]) * 0.95 * green + 0.19 * amber;
        }
        b.dirty = false;
      }
      ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
      v.dirty = false;
    }
  }
  function spin(v, on) {
    v.playing = on && !still();
    v.play.setAttribute('aria-pressed', String(v.playing));
    v.play.textContent = '';
    v.play.append(node('span', '', v.playing ? t('Pausa', 'Pause') : t('Ruota', 'Spin')));
    v.dirty = true;
  }
  function reset(v) {
    spin(v, false);
    v.yaw = v.scene.yaw;
    v.pitch = v.scene.pitch;
    v.zoom = 1;
  }
  function makePanel(side) {
    const panel = node('div', 'mesh-panel');
    const picker = select(
      side ? t('Secondo modello', 'Second model') : t('Primo modello', 'First model'),
      catalog.map((m, i) => pad(i + (profile ? 1 : 0)) + ' · ' + m[lang].name),
      catalog.map(m => m.id),
    );
    picker.dataset.meshPair = String(side);
    picker.hidden = true;
    const canvas = node('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    const mode = select(t('Resa', 'Display mode'), modes);
    mode.dataset.meshStyle = '';
    const play = button('play', ' ', t('Rotazione automatica', 'Auto-rotate'), togglePlay);
    const param = node('div', 'mesh-param small'),
      caption = node('label'),
      slider = node('input'),
      output = node('output', 'mono');
    slider.type = 'range';
    slider.dataset.meshParameter = '';
    slider.id = 'mesh-value-' + side;
    caption.htmlFor = slider.id;
    const motion = button('animate', '', t('Anima', 'Animate'), animateAndDraw);
    const v = {
      panel,
      picker,
      canvas,
      ctx: canvas.getContext('2d', { alpha: false }),
      mode,
      play,
      param,
      slider,
      caption,
      output,
      motion,
    };
    function animateAndDraw() {
      animate(v, !v.animating);
      schedule();
    }
    param.append(caption, output, slider, motion);
    slider.addEventListener('input', () => {
      animate(v, false);
      v.phase = slider.valueAsNumber;
      v.direction = 1;
      deform(v);
    });
    slider.addEventListener('pointerdown', () => {
      v.sliding = true;
    });
    function finish() {
      v.sliding = false;
      v.dirty = true;
      schedule();
    }
    for (const event of ['change', 'pointerup', 'pointercancel', 'blur']) slider.addEventListener(event, finish);
    const exports = node('div', 'mesh-exports small');
    exports.append(node('span', 'muted', t('Scarica', 'Download')));
    for (const format of ['obj', 'stl', 'glb']) {
      const label =
        profile && format === 'stl' ? t('STL · solo superfici', 'STL · surfaces only') : format.toUpperCase();
      const download = button('export', '', label, () => {
        animate(v, false);
        schedule();
        window.MDCSaveMeshFile(v.scene, catalog[v.index].id, format);
      });
      download.dataset.meshExport = format;
      exports.append(download);
    }
    const target = () => (overlay && !linked.checked ? views[active.selectedIndex] : v);
    function zoom(factor, view = v) {
      apply(view, a => {
        a.zoom = orbitZoom(a.zoom * factor);
      });
    }
    function togglePlay() {
      const on = !v.playing;
      apply(v, a => spin(a, on));
    }
    function orbit(x, y) {
      apply(target(), a => {
        a.yaw += x;
        a.pitch = orbitPitch(a.pitch + y);
      });
    }
    const bar = node('div', 'mesh-bar');
    bar.append(
      mode,
      play,
      button('out', '−', t('Riduci', 'Zoom out'), () => zoom(1 / orbitStep)),
      button('in', '+', t('Ingrandisci', 'Zoom in'), () => zoom(orbitStep)),
      button('reset', '↺', t('Vista iniziale', 'Reset view'), () => apply(v, reset)),
    );
    const controls = node('div', 'mesh-controls');
    controls.append(node('div', 'mesh-hint small muted', hint), bar, param);
    if (window.MDCSaveMeshFile) controls.append(exports);
    panel.append(picker, canvas, controls);
    picker.addEventListener('change', () => load(v, picker.selectedIndex));
    mode.addEventListener('change', () =>
      apply(v, a => {
        a.mode.selectedIndex = mode.selectedIndex;
      }),
    );
    v.hand = window.MDCOrbit.attach(canvas, {
      stop: () => apply(target(), a => spin(a, false)),
      hold(on) {
        v.pointer = on;
        if (!on) refresh();
      },
      turn: orbit,
      zoom: factor => zoom(factor, target()),
      home: () => apply(target(), reset),
      toggle: () => target().play.click(),
    });
    return v;
  }
  function updateStats(v) {
    const summary =
      v.scene.verts.length.toLocaleString(lang) +
      t(' vertici · ', ' vertices · ') +
      v.scene.faces.length.toLocaleString(lang) +
      t(' facce', ' faces');
    if (stats.textContent !== summary) stats.textContent = summary;
  }
  function load(v, i) {
    const item = catalog[i],
      copy = item[lang];
    v.index = i;
    const previous = v.base?.style;
    v.base = v.scene = profile ? profile.make(item.id) : makeMesh(item.id);
    if (v.base.style !== previous) v.mode.selectedIndex = v.base.style || 0;
    v.wave = 0;
    v.picker.selectedIndex = i;
    active.options[views.indexOf(v)].textContent = t('Ruota ', 'Rotate ') + copy.name;
    v.spec = meshParameter(item.id, lang);
    v.param.hidden = !v.spec;
    animate(v, false);
    if (v.spec) {
      const { label, min, max, step, value } = v.spec;
      v.caption.textContent = label;
      Object.assign(v.slider, { min, max, step, value });
      v.phase = value;
      v.direction = 1;
      v.scene = makeParametricMesh(item.id, value, 0, v.base);
      displayParameter(v);
    }
    v.panel.setAttribute('role', 'group');
    v.panel.setAttribute('aria-label', copy.name);
    v.canvas.setAttribute('aria-label', copy.name + '. ' + hint + '. ' + keys);
    reset(v);
    if (paired) {
      const other = views.find(a => a !== v);
      for (const option of other.picker.options) option.disabled = option.value === item.id;
      if (linked.checked) sync(other, v);
    }
    if (v === views[0]) {
      group.textContent = copy.group;
      name.textContent = copy.name;
      description.textContent = copy.description;
      related.hidden = !item.href || !copy.related;
      related.textContent = copy.related || '';
      if (item.href) related.href = item.href;
      else related.removeAttribute('href');
      updateStats(v);
      position.textContent = profile ? pad(i + 1) + ' / ' + pad(count) : i ? pad(i) + ' / ' + pad(count - 1) : '00';
    }
    schedule();
  }
  function step(offset) {
    load(views[0], (views[0].index + offset + count) % count);
  }
  function sync(a, b) {
    // Apply the same orbit relative to each model's own starting orientation.
    spin(a, false);
    spin(b, false);
    b.mode.selectedIndex = a.mode.selectedIndex;
    b.zoom = a.zoom;
    b.yaw = b.scene.yaw + a.yaw - a.scene.yaw;
    b.pitch = orbitPitch(b.scene.pitch + a.pitch - a.scene.pitch);
    schedule();
  }
  linked.addEventListener('change', () => {
    active.hidden = !overlay || linked.checked;
    if (linked.checked) sync(...views);
  });
  function togglePair() {
    shareRow.hidden = true;
    paired = !paired;
    const [a, b] = views;
    compare.title = compare.textContent = paired ? t('Vista singola', 'Single view') : t('Confronta', 'Compare');
    compare.setAttribute('aria-label', compare.title);
    compareRow.hidden = label.hidden = !paired;
    setOverlay(false);
    grid.classList.toggle('mesh-pair', paired);
    for (const v of views) {
      v.picker.hidden = !paired;
      v.pointer = false;
      v.hand.letGo();
      spin(v, false);
    }
    if (paired) {
      details.replaceWith(b.panel);
      for (const option of b.picker.options) option.disabled = option.value === a.picker.value;
      load(b, (a.index + 1) % count);
    } else {
      b.panel.replaceWith(details);
      animate(b, false);
      b.base = b.scene = null;
      b.canvas.width = 1;
    }
    dialog.scrollTop = 0;
    schedule();
  }
  function refresh() {
    for (const v of views) {
      v.motion.disabled = v.play.disabled = Boolean(still());
      if (v.play.disabled || document.hidden) {
        spin(v, false);
        animate(v, false);
      }
      v.dirty = true;
    }
    schedule();
  }
  function leave(returnFocus = true) {
    if (disposed) return;
    if (dialog.open) dialog.close();
    dispose(returnFocus);
  }
  function closed() {
    if (!dialog.open) dispose(true);
  }
  function cancel(event) {
    if (dialog.classList.contains('mesh-full')) {
      event.preventDefault();
      toggleFullscreen();
    }
  }
  function backdrop(event) {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) leave();
  }
  for (const section of [grid, compareRow]) {
    for (const type of ['click', 'input', 'keydown']) {
      section.addEventListener(type, () => {
        shareRow.hidden = true;
      });
    }
  }
  grid.append(views[0].panel, details);
  dialog.textContent = '';
  dialog.append(header, shareRow, compareRow, grid);
  load(views[0], index);
  full.setAttribute('aria-pressed', 'false');
  if (state) {
    if (state.shots.length === 2) {
      linked.checked = !!state.linked;
      togglePair();
      load(views[1], state.shots[1].index);
      mix.value = state.mix;
      active.selectedIndex = state.active;
      setOverlay(!!state.overlay);
    }
    state.shots.forEach(({ yaw, pitch, zoom, style, param, phase }, i) => {
      const v = views[i];
      Object.assign(v, { yaw, pitch, zoom });
      v.mode.selectedIndex = style;
      if (v.spec) {
        v.wave = phase;
        v.slider.value = param;
        v.phase = v.slider.valueAsNumber;
        deform(v);
      }
    });
  }
  document.addEventListener('fullscreenchange', onFull);
  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.showModal();
  dialog.addEventListener('click', backdrop);
  dialog.addEventListener('cancel', cancel);
  close.focus({ preventScroll: true });
  dialog.scrollTop = 0;
  refresh();
  const resize = window.ResizeObserver
    ? new ResizeObserver(() => {
        if (
          (overlay ? [views[0]] : visible()).some(
            v => v.width !== v.canvas.clientWidth || v.height !== v.canvas.clientHeight,
          )
        )
          refresh();
      })
    : null;
  for (const v of views) resize?.observe(v.canvas);
  const unsubscribe = window.MDCEffects?.subscribe?.(refresh);
  if (!resize) window.addEventListener('resize', refresh);
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  meshSession = { leave, dispose, hash: location.hash };
  dialog.addEventListener('close', closed);
  function dispose(returnFocus) {
    if (disposed) return;
    disposed = true;
    meshSession = null;
    dialog.removeEventListener('close', closed);
    document.removeEventListener('fullscreenchange', onFull);
    exitNative();
    dialog.classList.remove('mesh-full');
    dialog.removeEventListener('click', backdrop);
    dialog.removeEventListener('cancel', cancel);
    cancelAnimationFrame(frame);
    profile?.release?.();
    resize?.disconnect();
    unsubscribe?.();
    window.removeEventListener('resize', refresh);
    document.removeEventListener('visibilitychange', refresh);
    reduced.removeEventListener('change', refresh);
    dialog.textContent = '';
    dialog.removeAttribute('aria-labelledby');
    if (returnFocus && source.isConnected && !source.closest('[hidden]')) source.focus({ preventScroll: true });
  }
  return true;
}
document.addEventListener(
  'click',
  event => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const source = event.target.closest?.('[data-mesh-open],[data-profile-mesh],[data-object-mesh]');
    if (source && openMeshViewer(source)) event.preventDefault();
  },
  true,
);
function leaveMeshPage() {
  if (meshRouteFrame) cancelAnimationFrame(meshRouteFrame);
  meshRouteFrame = 0;
  meshSession?.leave(false);
}
function restoreMeshView() {
  if (meshSession && meshSession.hash !== location.hash) leaveMeshPage();
  if (meshSession || meshRouteFrame || !meshViewState(location.hash)) return;
  // The portable router reveals its destination after hashchange. The hosted
  // router can still be fetching it and will signal mdc:content-change on commit.
  meshRouteFrame = requestAnimationFrame(() => {
    meshRouteFrame = 0;
    const state = meshViewState(location.hash);
    if (!state || meshSession || window.MDCNavigation?.pending) return;
    const id = (
      state.profile ? window.MDCProfileMeshes.catalog : state.objects ? window.MDCObjectMeshes.catalog : meshCatalog
    )[state.shots[0].index].id;
    const source = [...document.querySelectorAll('[data-mesh-open],[data-profile-mesh],[data-object-mesh]')].find(
      el => (el.dataset.objectMesh || el.dataset.profileMesh || el.dataset.meshOpen) === id && !el.closest('[hidden]'),
    );
    openMeshViewer(source || document.querySelector('main') || document.body, state);
  });
}
window.addEventListener('mdc:before-content-change', leaveMeshPage);
window.addEventListener('pagehide', leaveMeshPage);
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreMeshView();
});
window.addEventListener('hashchange', restoreMeshView);
window.addEventListener('mdc:profile-meshes', restoreMeshView);
window.addEventListener('mdc:object-meshes', restoreMeshView);
window.addEventListener('mdc:content-change', restoreMeshView);
restoreMeshView();
