import { readFileSync } from 'node:fs';
import { profileShapes } from '../src/meshes/profile.mjs';
import { profileModels } from '../src/profile-models.mjs';

// Le otto celle della vista iniziale nell'Atlante. Dati P688 da Mélinon
// (2021), tabella 8, doi:10.3390/nano11071694, CC BY 4.0.
export function schwarzite() {
  const { context } = JSON.parse(readFileSync(new URL('../source-materials/schwarzite/p688.json', import.meta.url)));
  const atoms = [],
    ids = new Map();
  for (const [i, p] of context.atoms.entries()) {
    if (p.every(v => Math.abs(v) < 2 / 3)) {
      ids.set(i, atoms.length);
      atoms.push(p);
    }
  }
  const local = rows => rows.filter(row => row.every(i => ids.has(i))).map(row => row.map(i => ids.get(i)));
  return { atoms, bonds: local(context.edges), rings: local(context.faces) };
}

function carbon({ atoms, bonds, rings }) {
  const verts = atoms.slice(),
    faces = [],
    edges = bonds.map(([a, b]) => [a, b, 2]);
  // Facce di occlusione negli anelli integri. I raggi non sono legami.
  for (const ring of rings) {
    const c = verts.length;
    verts.push([0, 1, 2].map(axis => ring.reduce((sum, id) => sum + atoms[id][axis], 0) / ring.length));
    for (let i = 0; i < ring.length; i++) {
      faces.push([ring[i], ring[(i + 1) % ring.length], c]);
    }
  }
  // Quattro piccoli diametri per marcare ciascuna posizione del carbonio.
  const r = 0.0052;
  for (const [x, y, z] of atoms) {
    for (const dx of [-r, r])
      for (const dy of [-r, r]) {
        const j = verts.length;
        verts.push([x + dx, y + dy, z + r], [x - dx, y - dy, z - r]);
        edges.push([j, j + 1, 3]);
      }
  }
  return { verts, faces, edges, inks: [[null, 1]], yaw: 0.61, pitch: 0.39 };
}

// The cut-out of P688 is fixed. Its coordinates are embedded once, without
// shipping the lattice source or fetching an extra model at interaction time.
function collection(catalog, p688) {
  const hues = {
    schwarz: 'quanti',
    p688: 'quanti',
    grafene: 'quanti',
    catenoide: 'informazione',
    albero: 'informazione',
    calcolatore: 'sistemi',
    rilievo: 'terra',
    respiro: 'corpo',
  };
  const constructors = { ...profileShapes(), p688: () => carbon(p688) };
  function make(id) {
    const key = id.slice('profilo-'.length);
    if (!Object.prototype.hasOwnProperty.call(constructors, key) || !catalog.some(m => m.id === id)) {
      throw new Error('Modello del profilo sconosciuto');
    }
    return { floor: ['calcolatore', 'rilievo'].includes(key), hue: hues[key], ...constructors[key]() };
  }
  return { catalog, make };
}

export function buildProfileMeshes() {
  const p688 = schwarzite();
  const script = [
    '(() => {',
    profileShapes,
    carbon,
    collection,
    'window.MDCProfileMeshes = collection(' +
      JSON.stringify(profileModels).replaceAll('<', '\\u003c') +
      ',' +
      JSON.stringify(p688) +
      ');',
    "window.dispatchEvent(new Event('mdc:profile-meshes'));",
    '})();',
  ].join('\n');
  return { ...collection(profileModels, p688), script };
}
