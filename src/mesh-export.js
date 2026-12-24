// Take a snapshot of the current geometry. Never mutate the viewer's live arrays.
function meshFileBlob(scene, id, format) {
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
    !['glb', 'obj', 'stl'].includes(format) ||
    scene.fractal ||
    id === 'julia'
  )
    throw new Error('Unsupported model or format');
  const scientific = !!scene.p;
  const p = scientific ? scene.p : scene.verts.flat(),
    colors = scientific ? scene.co : null;
  const count = p.length / 3,
    ix = scientific ? scene.ix : [];
  // The profile drawings and the theme objects include independent lines (branches, contours, bonds).
  // Use their original indices, not the diagonals introduced by triangulation.
  const edges = !scientific && format !== 'stl' && /^(?:profilo|oggetto)-/.test(id) ? scene.edges : null;
  if (!scientific) {
    for (const face of scene.faces) {
      if (face.length !== 3 && face.length !== 4) throw new Error('Invalid face');
      ix.push(face[0], face[1], face[2]);
      if (face.length === 4) ix.push(face[0], face[2], face[3]);
    }
  }
  const validIndex = v => Number.isInteger(v) && v >= 0 && v < count;
  if (
    !Number.isInteger(count) ||
    count < 3 ||
    !ix.length ||
    ix.length % 3 ||
    !p.every(v => Number.isFinite(v) && Number.isFinite(Math.fround(v))) ||
    !ix.every(validIndex) ||
    (edges && !edges.every(([a, b]) => validIndex(a) && validIndex(b))) ||
    (colors && colors.length !== p.length)
  )
    throw new Error('Invalid mesh');
  if (format === 'obj') {
    const lines = ['o ' + id];
    for (let i = 0; i < p.length; i += 3) lines.push('v ' + p[i] + ' ' + p[i + 1] + ' ' + p[i + 2]);
    for (let i = 0; i < ix.length; i += 3)
      lines.push('f ' + (ix[i] + 1) + ' ' + (ix[i + 1] + 1) + ' ' + (ix[i + 2] + 1));
    if (edges?.length) {
      lines.push('g ' + id + '-maglia');
      for (const [a, b] of edges) lines.push('l ' + (a + 1) + ' ' + (b + 1));
    }
    return new Blob([lines.join('\n') + '\n'], { type: 'model/obj' });
  }
  if (format === 'stl') {
    const data = new DataView(new ArrayBuffer(84 + 50 * (ix.length / 3)));
    data.setUint32(80, ix.length / 3, true);
    let offset = 84;
    function write(x) {
      data.setFloat32(offset, x, true);
      offset += 4;
    }
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3,
        b = ix[i + 1] * 3,
        c = ix[i + 2] * 3;
      const ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2];
      const x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      const length = Math.hypot(x, y, z) || 1;
      write(x / length);
      write(y / length);
      write(z / length);
      for (const j of [a, b, c]) {
        write(p[j]);
        write(p[j + 1]);
        write(p[j + 2]);
      }
      offset += 2; // The facet attribute count is zero.
    }
    return new Blob([data], { type: 'model/stl' });
  }
  // All views are multiples of four bytes. RGB is packed as normalized RGBA.
  const indexOffset = p.length * 4,
    colorOffset = indexOffset + ix.length * 4;
  const edgeOffset = colorOffset + (colors ? count * 4 : 0),
    edgeBytes = edges ? edges.length * 8 : 0;
  const bin = new DataView(new ArrayBuffer(edgeOffset + edgeBytes));
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    // Procedural meshes use Z up. The scientific viewer already uses Y up.
    const xyz = scientific ? [p[i], p[i + 1], p[i + 2]] : [p[i], p[i + 2], -p[i + 1]];
    for (let k = 0; k < 3; k++) {
      const x = Math.fround(xyz[k]);
      bin.setFloat32(4 * (i + k), x, true);
      min[k] = Math.min(min[k], x);
      max[k] = Math.max(max[k], x);
    }
    if (colors) {
      const offset = colorOffset + (i / 3) * 4;
      for (let k = 0; k < 3; k++) bin.setUint8(offset + k, colors[i + k]);
      bin.setUint8(offset + 3, 255);
    }
  }
  for (let i = 0; i < ix.length; i++) bin.setUint32(indexOffset + i * 4, ix[i], true);
  const attributes = { POSITION: 0 };
  const bufferViews = [
    { buffer: 0, byteOffset: 0, byteLength: indexOffset, target: 34962 },
    { buffer: 0, byteOffset: indexOffset, byteLength: ix.length * 4, target: 34963 },
  ];
  const accessors = [
    { bufferView: 0, componentType: 5126, count, type: 'VEC3', min, max },
    { bufferView: 1, componentType: 5125, count: ix.length, type: 'SCALAR' },
  ];
  if (colors) {
    attributes.COLOR_0 = 2;
    bufferViews.push({ buffer: 0, byteOffset: colorOffset, byteLength: count * 4, target: 34962 });
    accessors.push({ bufferView: 2, componentType: 5121, count, type: 'VEC4', normalized: true });
  }
  const gltf = {
    asset: { version: '2.0', generator: 'Topological Manifolds' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: id, mesh: 0 }],
    meshes: [{ primitives: [{ attributes, indices: 1, mode: 4, material: 0 }] }],
    materials: [
      {
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorFactor: colors ? [1, 1, 1, 1] : [0.09, 0.61, 0.32, 1],
          metallicFactor: 0,
          roughnessFactor: 0.72,
        },
      },
    ],
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews,
    accessors,
  };
  if (edgeBytes) {
    // The LINES primitive shares POSITION with the triangle surface.
    for (let i = 0; i < edges.length; i++) {
      const [a, b] = edges[i];
      bin.setUint32(edgeOffset + 8 * i, a, true);
      bin.setUint32(edgeOffset + 8 * i + 4, b, true);
    }
    const bufferView = bufferViews.length,
      indices = accessors.length;
    bufferViews.push({ buffer: 0, byteOffset: edgeOffset, byteLength: edgeBytes, target: 34963 });
    accessors.push({ bufferView, componentType: 5125, count: edges.length * 2, type: 'SCALAR' });
    gltf.materials.push({ emissiveFactor: [0.32, 0.82, 0.59] });
    gltf.meshes[0].primitives.push({ attributes, indices, mode: 1, material: 1 });
  }
  const json = new TextEncoder().encode(JSON.stringify(gltf));
  const padded = new Uint8Array(Math.ceil(json.length / 4) * 4);
  padded.fill(32);
  padded.set(json);
  const header = new DataView(new ArrayBuffer(20)),
    chunk = new DataView(new ArrayBuffer(8));
  header.setUint32(0, 0x46546c67, true);
  header.setUint32(4, 2, true);
  header.setUint32(8, 28 + padded.length + bin.byteLength, true);
  header.setUint32(12, padded.length, true);
  header.setUint32(16, 0x4e4f534a, true);
  chunk.setUint32(0, bin.byteLength, true);
  chunk.setUint32(4, 0x004e4942, true);
  return new Blob([header, padded, chunk, bin], { type: 'model/gltf-binary' });
}

function saveMeshFile(scene, id, format) {
  const blob = meshFileBlob(scene, id, format),
    link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = id + '.' + format;
    link.hidden = true;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // Give the browser time to consume the URL before releasing the Blob.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
window.MDCSaveMeshFile = saveMeshFile;
