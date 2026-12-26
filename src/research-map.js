/* Each instance belongs to its page. Only explicit interaction changes the camera. */
(() => {
  'use strict';
  const ready = new WeakSet();
  const en = document.documentElement.lang === 'en';
  const tr = (it, eng) => (en ? eng : it);
  const shared = (a, b) => a.filter(item => b.includes(item));
  const pad = i => String(i + 1).padStart(2, '0');
  function svg(name, attrs) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
  }
  function init(root) {
    if (ready.has(root)) return;
    const get = key => root.querySelector('[data-rm-' + key + ']');
    const stage = get('stage'),
      topic = get('topic'),
      links = get('links');
    const years = Array.from(root.querySelectorAll('[data-rm-year]'));
    const works = Array.from(root.querySelectorAll('[data-rm-record]'))
      .reverse()
      .map((item, i) => ({
        ...JSON.parse(item.dataset.rmRecord),
        n: i,
      }));
    let selected = works[0],
      items = works,
      edges = [],
      year = '',
      yaw = 0,
      pitch = 0.12;
    const lineGroup = svg('g', { 'aria-hidden': 'true' });
    stage.append(lineGroup);
    for (const work of works) {
      const label = pad(work.n) + ' · ' + work.date + ' · ' + work.title;
      const node = (work.node = svg('g', {
        role: 'button',
        tabindex: '0',
        'aria-label': label,
        'data-rm-node': work.id,
        'data-hue': work.hue,
      }));
      const title = svg('title', {}),
        number = svg('text', { 'text-anchor': 'middle', y: '5' });
      title.textContent = label;
      number.textContent = pad(work.n);
      node.append(
        title,
        svg('circle', { r: 24, fill: 'transparent' }),
        svg('path', { d: 'M-19 -14H12L19 -7V14H-12L-19 7Z', class: 'rm-plate' }),
        number,
      );
      stage.append(node);
      node.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select(work);
        }
      });
      node.addEventListener('click', event => {
        if (!event.detail || !dragged) select(work);
      });
    }
    // Arrange the chronologically ordered nodes on an ellipsoid. A perspective
    // camera and a short screen-space collision pass keep labels readable.
    function project() {
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch);
      const count = items.length;
      items.forEach((v, i) => {
        const u = count === 1 ? 0 : 1 - (2 * (i + 0.28)) / (count - 0.44),
          t = i * 2.399963;
        const r = count < 3 ? 0 : Math.sqrt(Math.max(0, 1 - u * u));
        const a = 263 * u,
          b = 147 * r * Math.cos(t),
          c = 170 * r * Math.sin(t);
        const x = a * cy + c * sy,
          z = c * cy - a * sy;
        v.z = z * cp + b * sp;
        v.scale = 840 / (840 - v.z);
        v.x = 320 + v.scale * x;
        v.y = 182 + v.scale * (b * cp - z * sp);
      });
      for (let pass = 0; pass < 14; pass++) {
        for (const [i, p] of items.entries()) {
          for (let j = i + 1; j < count; j++) {
            const q = items[j],
              dx = p.x - q.x || 0.01,
              dy = p.y - q.y || 0.01;
            const d = Math.hypot(dx, dy);
            if (d < 53) {
              const f = ((53 - d) / d) * 0.5;
              p.x += dx * f;
              p.y += dy * f;
              q.x -= dx * f;
              q.y -= dy * f;
            }
          }
          p.x = Math.max(26, Math.min(614, p.x));
          p.y = Math.max(26, Math.min(339, p.y));
        }
      }
      for (const v of items) {
        const scale = 0.53 + 0.48 * v.scale;
        v.node.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${scale})`);
      }
      for (const edge of edges) {
        const { a, b } = edge;
        for (const [line, offset] of edge.paths) {
          const n = offset / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
          const dx = (b.y - a.y) * n,
            dy = (a.x - b.x) * n;
          line.setAttribute('d', `M${a.x + dx} ${a.y + dy}L${b.x + dx} ${b.y + dy}`);
        }
      }
    }
    function select(work) {
      selected = work;
      lineGroup.dataset.hue = work.hue;
      for (const item of items) item.node.setAttribute('aria-pressed', String(item === work));
      const list = get('list');
      list.textContent = '';
      for (const { a, b, paths, names, topics } of edges) {
        const active = a === work || b === work;
        for (const [line] of paths) line.classList.toggle('rm-strong', active);
        if (!active) continue;
        const target = a === work ? b : a;
        const li = document.createElement('li'),
          choose = document.createElement('button');
        choose.type = 'button';
        choose.textContent = pad(target.n) + ' · ' + target.title;
        choose.addEventListener('click', () => {
          select(target);
          target.node.focus();
        });
        li.append(choose, document.createTextNode([...names, ...topics].join(' · ')));
        list.append(li);
      }
      const count = list.childElementCount;
      get('date').textContent = pad(work.n) + ' / ' + work.date + ' · ' + work.category;
      get('title').textContent = work.title;
      get('authors').textContent = work.authors;
      get('count').textContent =
        count === 1 ? tr('1 lavoro collegato', '1 linked work') : count + tr(' lavori collegati', ' linked works');
      get('jump').setAttribute('href', 'ricerca.html#' + work.id);
      get('jump').dataset.publicationJump = work.id;
      get('jump').setAttribute('aria-label', get('jump').textContent.trim() + ' · ' + work.title);
      get('position').textContent = items.indexOf(work) + 1 + ' / ' + items.length;
      get('prev').disabled = get('next').disabled = items.length < 2;
      root.querySelector('.rm-connections').hidden = !count;
    }
    function update() {
      const group = works.filter(w => !topic.value || w.areas.includes(topic.value));
      if (!group.some(w => w.year === year)) year = '';
      for (const button of years) {
        const id = button.dataset.rmYear;
        button.disabled = !!id && !group.some(w => w.year === id);
        button.setAttribute('aria-pressed', String(id === year));
      }
      items = group.filter(w => !year || w.year === year);
      for (const w of works) {
        const visible = items.includes(w);
        w.node.setAttribute('display', visible ? 'inline' : 'none');
        w.node.setAttribute('tabindex', visible ? '0' : '-1');
      }
      lineGroup.textContent = '';
      edges = [];
      for (const [i, a] of items.entries())
        for (const b of items.slice(i + 1)) {
          const names = links.value === 'topics' ? [] : shared(a.authorsInCommon, b.authorsInCommon);
          const topics = links.value === 'authors' ? [] : shared(a.topics, b.topics);
          if (!names.length && !topics.length) continue;
          const paths = [];
          for (const [list, kind, offset] of [
            [names, 'authors', -2],
            [topics, 'topics', 2],
          ]) {
            if (!list.length) continue;
            const line = svg('path', { class: 'rm-' + kind });
            lineGroup.append(line);
            paths.push([line, names.length && topics.length ? offset : 0]);
          }
          edges.push({ a, b, names, topics, paths });
        }
      project();
      select(items.includes(selected) ? selected : items[0]);
    }
    function rotate(dx, dy = 0) {
      yaw += dx;
      pitch = Math.min(0.65, Math.max(-0.65, pitch + dy));
      project();
    }
    let drag = null,
      dragged = false;
    stage.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      dragged = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    stage.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x,
        dy = event.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      if (!dragged) stage.setPointerCapture(event.pointerId);
      dragged = true;
      drag.x = event.clientX;
      drag.y = event.clientY;
      rotate(dx * 0.009, dy * 0.007);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
      stage.addEventListener(event, e => {
        if (drag?.id === e.pointerId) drag = null;
      });
    }
    const step = dir => select(items[(items.indexOf(selected) + dir + items.length) % items.length]);
    get('prev').addEventListener('click', () => step(-1));
    get('next').addEventListener('click', () => step(1));
    get('left').addEventListener('click', () => rotate(-0.33));
    get('right').addEventListener('click', () => rotate(0.33));
    topic.addEventListener('change', () => {
      year = '';
      update();
    });
    links.addEventListener('change', update);
    for (const button of years)
      button.addEventListener('click', () => {
        year = button.dataset.rmYear;
        update();
      });
    get('reset').addEventListener('click', () => {
      yaw = 0;
      pitch = 0.12;
      topic.value = '';
      links.value = 'all';
      year = '';
      selected = works[0];
      update();
    });
    for (const link of get('index').querySelectorAll('a[href]')) link.dataset.publicationJump = link.hash.slice(1);
    update();
    get('graph').hidden = false;
    ready.add(root);
  }
  function setup() {
    document.querySelectorAll('[data-research-map]').forEach(init);
    document.querySelectorAll('.citation-files').forEach(el => {
      el.hidden = false;
    });
  }
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-citation-file]');
    if (!button || !button.closest('#publications')) return;
    const name = button.dataset.citationFile;
    if (!/^[a-z0-9-]+\.(?:bib|ris)$/.test(name)) return;
    const data = JSON.parse(button.dataset.citationContent);
    const type = name.endsWith('.bib') ? 'application/x-bibtex' : 'application/x-research-info-systems';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' }));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  setup();
  window.addEventListener('mdc:content-change', setup);
})();
