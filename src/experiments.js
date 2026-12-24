/* Diagrams redraw only when parameters change; there is no continuous animation loop. */
(() => {
  'use strict';
  const model = window.MDCMathModels;
  if (!model) return;
  const ns = 'http://www.w3.org/2000/svg',
    en = document.documentElement.lang === 'en';
  const project = (x, y, z) => ({ x: 300 + (x - y) * 48, y: 235 + (x + y) * 22 - z * 135 });
  function add(group, type, attrs, text) {
    const node = document.createElementNS(ns, type);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    group.append(node);
    return node;
  }
  const line = (group, points, cls) =>
    add(group, 'path', {
      d: points.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join(' '),
      class: cls,
      fill: 'none',
    });
  const prepared = new WeakSet();
  function init() {
    document.querySelectorAll('[data-experiment]').forEach(section => {
      if (prepared.has(section)) return;
      prepared.add(section);
      const type = section.dataset.experiment,
        group = section.querySelector('[data-plot-lines]'),
        result = section.querySelector('[data-experiment-result]'),
        inputs = Array.from(section.querySelectorAll('input[type=range]'));
      let frame = 0;
      function draw() {
        frame = 0;
        const values = Object.fromEntries(inputs.map(el => [el.name, Number(el.value)]));
        inputs.forEach(
          el =>
            (section.querySelector('[data-value="' + el.name + '"]').textContent =
              el.value + (['theta', 'phi', 'phase'].includes(el.name) ? '°' : '')),
        );
        group.textContent = '';
        if (type === 'bloch') {
          const b = model.bloch(values.theta, values.phi);
          add(group, 'circle', { cx: 300, cy: 180, r: 132, class: 'plot-sphere' });
          add(group, 'ellipse', { cx: 300, cy: 180, rx: 132, ry: 36, class: 'plot-grid' });
          add(group, 'ellipse', { cx: 300, cy: 180, rx: 44, ry: 132, class: 'plot-grid' });
          line(
            group,
            [
              { x: 300, y: 28 },
              { x: 300, y: 332 },
            ],
            'plot-axis',
          );
          line(
            group,
            [
              { x: 150, y: 180 },
              { x: 450, y: 180 },
            ],
            'plot-axis',
          );
          const point = {
            x: 300 + 132 * (Math.cos(0.5) * b.x - Math.sin(0.5) * b.y),
            y:
              180 +
              132 *
                (Math.sin(0.25) * Math.sin(0.5) * b.x + Math.sin(0.25) * Math.cos(0.5) * b.y - Math.cos(0.25) * b.z),
          };
          line(group, [{ x: 300, y: 180 }, point], 'plot-sum');
          add(group, 'circle', { cx: point.x, cy: point.y, r: 7, class: 'plot-point' });
          add(group, 'text', { x: 312, y: 32, class: 'plot-label' }, '|0⟩');
          add(group, 'text', { x: 312, y: 338, class: 'plot-label' }, '|1⟩');
          result.textContent = `P(0) = ${(b.p0 * 100).toFixed(1)}% · P(1) = ${(b.p1 * 100).toFixed(1)}%`;
        } else if (type === 'waves') {
          line(
            group,
            [
              { x: 30, y: 180 },
              { x: 570, y: 180 },
            ],
            'plot-axis',
          );
          const curves = { first: [], second: [], sum: [] };
          for (let i = 0; i <= 180; i++) {
            const x = -Math.PI + (i / 180) * 2 * Math.PI,
              w = model.wave(x, values.amplitude, values.phase);
            for (const key of Object.keys(curves)) curves[key].push({ x: 30 + i * 3, y: 180 - w[key] * 42 });
          }
          line(group, curves.first, 'plot-first');
          line(group, curves.second, 'plot-second');
          line(group, curves.sum, 'plot-sum');
          add(group, 'text', { x: 30, y: 328, class: 'plot-label' }, '−π');
          add(group, 'text', { x: 560, y: 328, class: 'plot-label' }, 'π');
          add(
            group,
            'text',
            { x: 40, y: 30, class: 'plot-label' },
            en ? 'Thin: u₁ · dashed: u₂ · bright: sum' : 'Sottile: u₁ · tratteggiata: u₂ · luminosa: somma',
          );
          const a = Math.sqrt(
            1 + values.amplitude ** 2 + 2 * values.amplitude * Math.cos((values.phase * Math.PI) / 180),
          );
          result.textContent = (en ? 'Resulting amplitude: ' : 'Ampiezza risultante: ') + a.toFixed(3);
        } else {
          for (let i = 0; i <= 20; i++) {
            const u = -2 + i * 0.2;
            for (const reverse of [false, true]) {
              const points = [];
              for (let j = 0; j <= 40; j++) {
                const v = -2 + j * 0.1,
                  x = reverse ? u : v,
                  y = reverse ? v : u;
                points.push(project(x, y, model.probability(x, y)));
              }
              line(group, points, 'plot-grid');
            }
          }
          line(
            group,
            [
              project(-2, -2, values.threshold),
              project(2, -2, values.threshold),
              project(2, 2, values.threshold),
              project(-2, 2, values.threshold),
              project(-2, -2, values.threshold),
            ],
            'plot-second',
          );
          const d = model.decision(values.x, values.y, values.threshold),
            pt = project(values.x, values.y, d.probability);
          add(group, 'circle', { cx: pt.x, cy: pt.y, r: 7, class: 'plot-point' });
          add(
            group,
            'text',
            { x: 30, y: 30, class: 'plot-label' },
            en ? 'Grid: p(x,y) · dashed plane: τ' : 'Griglia: p(x,y) · piano tratteggiato: τ',
          );
          result.textContent = `p(${values.x.toFixed(2)}, ${values.y.toFixed(2)}) = ${d.probability.toFixed(3)} · ${en ? 'Class' : 'Classe'} ${d.classification}`;
        }
      }
      inputs.forEach(el =>
        el.addEventListener('input', () => {
          if (!frame) frame = requestAnimationFrame(draw);
        }),
      );
      section.querySelector('[data-experiment-reset]').addEventListener('click', () => {
        inputs.forEach(el => (el.value = el.dataset.initial));
        draw();
      });
      draw();
    });
  }
  init();
  window.addEventListener('mdc:content-change', init);
})();
