// The names of the parts, on plates with two cut corners at the sides of the picture, as in Ars Programmandi. A thin
// line joins each plate to its part. They are written over the drawing, so they stay sharp and never turn with it.
const nameSides = new WeakMap();
function drawNames(ctx, scene, frame, ratio) {
  if (!scene.names?.length) return;
  const { w, h } = frame,
    narrow = w / ratio < 560,
    size = (narrow ? 10.5 : 13.5) * ratio,
    pad = 9 * ratio,
    high = size + 1.25 * pad,
    cut = 7 * ratio,
    margin = 10 * ratio,
    english = document.documentElement.lang === 'en';
  if (!nameSides.has(scene)) nameSides.set(scene, new Map());
  const sides = nameSides.get(scene);
  ctx.save();
  ctx.font = `600 ${size}px "Chakra Petch", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1.2 * ratio;
  ctx.lineJoin = 'round';
  const plates = scene.names.map(name => {
    const [x, y] = frame.place(name.at),
      [tinted, level] = scene.inks[name.ink],
      text = english ? name.en : name.it;
    // A plate changes side only when its part is well past the middle.
    const before = sides.get(name) ?? (x < w / 2 ? -1 : 1),
      side = Math.abs(x - w / 2) > 0.07 * w ? Math.sign(x - w / 2) : before;
    sides.set(name, side);
    const colour = `rgb(${inkColour(tinted, scene.hue)})`;
    return { name, x, y, side, level, text, colour, wide: ctx.measureText(text).width + 2 * pad };
  });
  const gap = 6 * ratio;
  if (narrow) corners(plates, sides, { w, h, margin, high, gap });
  const shown = plates.filter(p => !narrow || p.top !== undefined);
  for (const side of narrow ? [] : [-1, 1]) {
    const column = shown.filter(p => p.side === side).sort((a, b) => a.y - b.y);
    let low = margin;
    for (const p of column) {
      p.left = side < 0 ? margin : w - margin - p.wide;
      p.top = Math.max(low, p.y - high / 2);
      low = p.top + high + gap;
    }
    let bottom = h - margin;
    for (const p of column.reverse()) {
      p.top = Math.min(p.top, bottom - high);
      bottom = p.top - gap;
    }
  }
  for (const { x, y, side, left, top, wide, colour } of shown) {
    ctx.strokeStyle = ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(side < 0 ? left + wide : left, top + high / 2);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 2.6 * ratio, 0, 7);
    ctx.fill();
  }
  for (const { left, top, wide, text, colour } of shown) {
    ctx.beginPath();
    for (const [x, y] of [
      [0, 0],
      [wide - cut, 0],
      [wide, cut],
      [wide, high],
      [cut, high],
      [0, high - cut],
    ])
      ctx.lineTo(left + x, top + y);
    ctx.closePath();
    ctx.fillStyle = 'rgb(20,18,14)';
    ctx.strokeStyle = colour;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colour;
    ctx.fillText(text, left + pad, top + high / 2 + 0.06 * size);
  }
  ctx.restore();
}
// A small picture has room for the names of four parts, those at work first, in its corners. Each keeps its corner.
function corners(plates, sides, { w, h, margin, high, gap }) {
  const chosen = plates.sort((a, b) => b.level - a.level).slice(0, 4);
  if (!sides.has('corners')) {
    const rows = [...chosen].sort((a, b) => a.y - b.y),
      half = Math.ceil(rows.length / 2),
      across = row => row.sort((a, b) => a.x - b.x).map(p => p.name);
    sides.set('corners', [across(rows.slice(0, half)), across(rows.slice(half))]);
  }
  sides.get('corners').forEach((row, below) => {
    const [a, b] = row.map(name => chosen.find(p => p.name === name)).filter(Boolean),
      edge = below ? h - margin - high : margin;
    if (!a) return;
    const alone = !b && a.x > w / 2;
    a.side = alone ? 1 : -1;
    a.left = alone ? w - margin - a.wide : margin;
    a.top = edge;
    if (!b) return;
    b.side = 1;
    b.left = w - margin - b.wide;
    b.top = a.wide + b.wide + 2 * margin + gap > w ? edge + (below ? -1 : 1) * (high + gap) : edge;
  });
}
