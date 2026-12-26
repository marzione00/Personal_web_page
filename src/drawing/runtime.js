// Browser side of the drawing: the viewer, the benches of the themes and the cliff of the home all use this object.
let solidPainter;
function painter() {
  if (solidPainter === undefined) {
    try {
      solidPainter = createSolidPainter();
    } catch {
      solidPainter = null;
    }
  }
  return solidPainter;
}
// The size of a picture in points of the page gives the size of the names; without it none is written.
// `lamp` and `seconds` are those of solidFrame. While a page opens the names come last.
function paintScene(
  ctx,
  scene,
  { w, h, yaw = scene.yaw, pitch = scene.pitch, style = 0, zoom = 1, names = 0, lamp = null, seconds = null },
) {
  const frame = solidFrame(scene, w, h, yaw, pitch, style, zoom, { lamp, seconds });
  let image = null;
  try {
    image = painter()?.paint(frame);
  } catch {
    /* The reference painter follows. */
  }
  if (image) ctx.drawImage(image, 0, 0);
  else {
    solidPainter = null;
    ctx.putImageData(new ImageData(paintSolid(frame), w, h), 0, 0);
  }
  if (names) {
    ctx.globalAlpha = seconds === null ? 1 : smooth((seconds - 2.1) / 0.6);
    drawNames(ctx, scene, frame, w / names);
    ctx.globalAlpha = 1;
  }
  return frame;
}
let copy = null;
window.MDCDrawing = {
  paint: paintScene,
  frame: solidFrame,
  // The points of a picture, to blend it with another.
  pixels(scene, view) {
    copy ||= document.createElement('canvas');
    copy.width = view.w;
    copy.height = view.h;
    const ctx = copy.getContext('2d', { willReadFrequently: true });
    paintScene(ctx, scene, view);
    return ctx.getImageData(0, 0, view.w, view.h).data;
  },
  get accelerated() {
    return Boolean(painter());
  },
  // How many samples for each point of the page. With a graphics card the quality never depends on motion.
  scale(width, height, moving = false) {
    const ratio = window.devicePixelRatio || 1;
    if (painter()) return Math.min(3, Math.max(2, ratio), 2880 / width, 2000 / height);
    return moving
      ? Math.min(1.2, 620 / width, 520 / height)
      : Math.min(2, Math.max(1.5, ratio), 1560 / width, 1100 / height);
  },
};
// Each page takes the graphics card again when it draws.
window.addEventListener('mdc:before-content-change', () => {
  solidPainter?.dispose();
  solidPainter = undefined;
  copy = null;
});
window.dispatchEvent(new Event('mdc:drawing'));
