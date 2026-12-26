// Parametri in unità del modello o in percentuale rispetto alla vista iniziale.
function meshParameter(id, lang = 'it') {
  function range(it, en, min, max, step, value, unit = '', motion = {}) {
    return { label: lang === 'en' ? en : it, min, max, step, value, unit, ...motion };
  }
  switch (id) {
    case 'basalto':
      return range('Altezza delle colonne', 'Column height', 50, 150, 1, 100, '%');
    case 'cresta':
      return range('Scala verticale', 'Vertical scale', 25, 175, 1, 100, '%');
    case 'dune':
      return range('Inclinazione delle dune', 'Dune tilt', -30, 30, 1, 0, '°');
    case 'arco':
      return range('Scala orizzontale', 'Horizontal scale', 60, 145, 1, 100, '%');
    case 'frangente':
      return range('Variazione della sporgenza', 'Overhang change', -40, 40, 1, 0, '%');
    case 'costa':
      return range('Suddivisioni per quadrante', 'Subdivisions per quadrant', 4, 20, 2, 12);
    case 'elicoide':
      return range('Passo dell’elicoide', 'Helicoid pitch', 30, 170, 1, 100, '%');
    case 'catenoide':
      return range('Catenoide → elicoide', 'Catenoid → helicoid', 0, 90, 1, 0, '°');
    case 'trifoglio':
      return range('Raggio del tubo', 'Tube radius', 35, 135, 1, 100, '%');
    case 'interferenza':
      return range('Ampiezza della seconda sorgente', 'Second source amplitude', 0, 100, 1, 100, '%', {
        vibrate: true,
        duration: 2.4,
      });
    case 'buca':
      return range('Tempo nel ciclo', 'Time in cycle', 0, 100, 0.1, 0, '%', { loop: true, duration: 7 });
    case 'membrana':
      return range('Diametri nodali', 'Nodal diameters', 0, 6, 1, 2, '', { vibrate: true, duration: 2.4 });
    case 'vortice':
      return range('Profondità del vortice', 'Vortex depth', 1.25, 5.25, 0.05, 3.85);
    default:
      return null;
  }
}

// V(x,0) = .57 (x²−1)². Per massa unitaria e ampiezza A > √2, l'energia
// supera la sella. La sostituzione x=A cos(θ) regolarizza i punti di inversione.
// Si tabula il tempo lungo mezza orbita e si usa la simmetria per il ritorno.
const wellPosition = (() => {
  const A = 1.5,
    steps = 512,
    times = [0];
  for (let i = 0; i < steps; i++) {
    const x = A * Math.cos((Math.PI * (i + 0.5)) / steps);
    times.push(times[i] + 1 / Math.sqrt(1.14 * (A * A + x * x - 2)));
  }
  return fraction => {
    const t = 2 * Math.min(fraction, 1 - fraction) * times[steps];
    let i = 1;
    while (times[i] < t) i++;
    const k = i - 1 + (t - times[i - 1]) / (times[i] - times[i - 1]);
    return A * Math.cos((Math.PI * k) / steps);
  };
})();

function particleOnWell(base, fraction) {
  const x = wellPosition(fraction),
    z = 0.57 * (x * x - 1) ** 2;
  const verts = base.verts.slice(),
    faces = base.faces.slice(),
    edges = base.edges.slice();
  const radius = 0.084,
    n = 16,
    m = 10;
  // La normale al potenziale evita che la sfera affondi sui tratti ripidi.
  // Il polo inferiore coincide sempre con il punto della traiettoria.
  const slope = 2.28 * x * (x * x - 1),
    norm = Math.hypot(1, slope);
  const point = (u, v, h) => [x + (u - slope * h) / norm, v, z + (slope * u + h) / norm];
  const north = verts.push(point(0, 0, 2 * radius)) - 1;
  for (let j = 1; j < m; j++) {
    const angle = (Math.PI * j) / m,
      r = radius * Math.sin(angle);
    const start = verts.length;
    for (let i = 0; i < n; i++) {
      const t = (2 * Math.PI * i) / n;
      const a = verts.push(point(r * Math.cos(t), r * Math.sin(t), radius * (1 + Math.cos(angle)))) - 1;
      const b = start + ((i + 1) % n);
      faces.push(j === 1 ? [north, a, b] : [a - n, a, b, b - n]);
      edges.push([a, b, 3], [j === 1 ? north : a - n, a, 3]);
    }
  }
  const south = verts.push([x, 0, z]) - 1;
  for (let i = 0; i < n; i++) {
    const a = south - n + i,
      b = south - n + ((i + 1) % n);
    faces.push([south, b, a]);
    edges.push([a, south, 3]);
  }
  // The particle is the part at work.
  const inks = [...base.inks, ['sistemi', 2]],
    lit = inks.length - 1;
  return {
    ...base,
    verts,
    faces,
    edges,
    inks,
    marks: [
      [0, 0, 0],
      [lit, base.faces.length, base.edges.length],
    ],
    faceInk: [...base.faceInk, ...Array(faces.length - base.faces.length).fill(lit)],
    names: [{ at: [x, 0, z + radius], it: 'Particella', en: 'Particle', ink: lit }],
  };
}

// La fase è una frazione di periodo. La geometria di riferimento, se fornita
// dal pannello, rimane immutata anche dopo più cicli di animazione.
function makeParametricMesh(id, value, phase = 0, reference) {
  const spec = meshParameter(id);
  if (!spec) return makeMesh(id);
  const { PI } = Math;
  const t = Number.isFinite(phase) ? 2 * PI * (phase % 1) : 0;
  const p = Number.isFinite(value) ? Math.min(spec.max, Math.max(spec.min, value)) : spec.value;
  if (p === spec.value && (!spec.vibrate || !t) && id !== 'buca') return reference || makeMesh(id);
  const factor = p / 100;
  switch (id) {
    case 'costa':
      return makeMesh(id, 2 * Math.round(p / 2));
    case 'vortice':
      return makeMesh(id, p);
    case 'catenoide':
      return makeMesh(id, (p * PI) / 180);
    case 'membrana':
      return makeMesh(id, Math.round(p), t, reference);
    case 'interferenza':
      return makeMesh(id, factor, t, reference);
    case 'elicoide':
    case 'trifoglio':
      return makeMesh(id, factor);
    case 'buca':
      return particleOnWell(reference || makeMesh(id), factor);
  }
  const base = reference || makeMesh(id);
  const verts = base.verts.map(([x, y, z]) => {
    switch (id) {
      case 'basalto':
      case 'cresta':
        return [x, y, z * factor];
      case 'arco':
        return [x * factor, y, z];
      case 'dune':
        return [x, y + z * Math.tan((p * PI) / 180), z];
      case 'frangente':
        return [x, y - (factor * z * z) / 4, z];
    }
  });
  return { ...base, verts };
}
