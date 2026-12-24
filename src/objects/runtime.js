// Browser side of the theme objects: catalogue, generators and painters for the viewer.
let stagePainter;
function stageImage(scene, w, h, yaw, pitch, style, zoom) {
  const frame = stageFrame(scene, w, h, yaw, pitch, style, zoom);
  if (stagePainter === undefined) {
    try {
      stagePainter = createStagePainter();
    } catch {
      stagePainter = null;
    }
  }
  if (stagePainter) {
    try {
      const canvas = stagePainter.paint(frame);
      if (canvas) return canvas;
    } catch {
      /* The reference painter follows. */
    }
    stagePainter = null;
  }
  return new ImageData(paintStage(frame), w, h);
}
function paintObject(ctx, ...view) {
  const image = stageImage(...view);
  if (image instanceof ImageData) ctx.putImageData(image, 0, 0);
  else ctx.drawImage(image, 0, 0);
}
let stageCopy = null;
window.MDCObjectMeshes = {
  catalog: objectCatalog,
  make: makeObject,
  paint: paintObject,
  pixels(scene, w, h, ...view) {
    stageCopy ||= document.createElement('canvas');
    stageCopy.width = w;
    stageCopy.height = h;
    const ctx = stageCopy.getContext('2d', { willReadFrequently: true });
    paintObject(ctx, scene, w, h, ...view);
    return ctx.getImageData(0, 0, w, h).data;
  },
  // With a graphics card at least two samples for each CSS pixel; the size never depends on motion.
  get accelerated() {
    if (stagePainter === undefined) {
      try {
        stagePainter = createStagePainter();
      } catch {
        stagePainter = null;
      }
    }
    return Boolean(stagePainter);
  },
  scale(width, height) {
    void this.accelerated;
    const ratio = window.devicePixelRatio || 1;
    return stagePainter
      ? Math.min(3, Math.max(2, ratio), 2880 / width, 2000 / height)
      : Math.min(2, Math.max(1.5, ratio), 1560 / width, 1100 / height);
  },
  release() {
    stagePainter?.dispose();
    stagePainter = undefined;
    stageCopy = null;
  },
};
window.dispatchEvent(new Event('mdc:object-meshes'));
