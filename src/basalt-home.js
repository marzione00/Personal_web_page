/* Lightweight home view. Use the same vertices as the atlas, uploading them
 * once. The original, accessible render stays in place if WebGL is unavailable. */
(() => {
  'use strict';
  const fx = window.MDCEffects;
  if (!fx || !window.IntersectionObserver || !window.WebGLRenderingContext) return;

  function renderer(canvas) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function compile(kind, source) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    compile(
      gl.VERTEX_SHADER,
      `
   attribute vec3 point, normal;
   uniform vec4 orbit, frame;
   uniform vec3 light;
   uniform vec2 depthRange;
   uniform float edge;
   varying lowp vec3 colour;
   vec3 project(vec3 p){
    float r=orbit.y*p.x-orbit.x*p.y;
    return vec3(orbit.x*p.x+orbit.y*p.y,orbit.w*r-orbit.z*p.z,orbit.z*r+orbit.w*p.z);
   }
   void main(){
    vec3 position=project(point);
    float depth=(position.z-depthRange.x)*depthRange.y;
    gl_Position=vec4((position.xy-frame.xy)*frame.zw,.94-1.88*depth,1.);
    vec3 n=project(normal);
    float illumination=max(0.,dot(n,light));
    float a=clamp(point.z/.95,0.,1.);
    float fade=(.015+.985*a*(1.56-.56*a))*(.59+.41*depth);
    float glow=.18+.82*(.30+.67*illumination+.10*max(0.,n.z));
    float ink=edge==0. ? .021+.18*illumination : edge==3. ? .97+.2*glow : edge*glow;
    colour=(vec3(${sheet.map(n => n + '.')})+vec3(${span.map(n => n + '.')})*ink*fade)/255.;
   }`,
    );
    compile(
      gl.FRAGMENT_SHADER,
      `
   precision mediump float;
   varying lowp vec3 colour;
   void main(){gl_FragColor=vec4(colour,1.);}
  `,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const scene = makeMesh('basalto'),
      { verts, faces, edges } = scene;
    const coords = new Float32Array(verts.flat()),
      normals = new Float32Array(coords.length);
    const groups = [[], [], [], []],
      buffers = [];
    for (const face of faces) {
      const [a, b, c, d] = face;
      groups[0].push(a, b, c);
      if (d !== undefined) groups[0].push(a, c, d);
      const p = verts[a],
        q = verts[b],
        r = verts[c];
      const u = q[0] - p[0],
        v = q[1] - p[1],
        w = q[2] - p[2],
        i = r[0] - p[0],
        j = r[1] - p[1],
        k = r[2] - p[2];
      const nx = v * k - w * j,
        ny = w * i - u * k,
        nz = u * j - v * i,
        len = Math.hypot(nx, ny, nz) || 1;
      for (const id of face) {
        normals[3 * id] += nx / len;
        normals[3 * id + 1] += ny / len;
        normals[3 * id + 2] += nz / len;
      }
    }
    for (let n = 0; n < normals.length; n += 3) {
      const length = Math.hypot(normals[n], normals[n + 1], normals[n + 2]) || 1;
      normals[n] /= length;
      normals[n + 1] /= length;
      normals[n + 2] /= length;
    }
    for (const [a, b, type] of edges) groups[type].push(a, b);
    function upload(target, data) {
      const buffer = gl.createBuffer();
      buffers.push(buffer);
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return buffer;
    }
    for (const [name, data] of [
      ['point', coords],
      ['normal', normals],
    ]) {
      const location = gl.getAttribLocation(program, name);
      upload(gl.ARRAY_BUFFER, data);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
    }
    const batches = groups.map(ids => ({
      index: upload(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ids)),
      length: ids.length,
    }));
    const [orbit, frame, depthRange, light, edge] = ['orbit', 'frame', 'depthRange', 'light', 'edge'].map(key =>
      gl.getUniformLocation(program, key),
    );
    gl.clearColor(...sheet.map(n => n / 255), 1);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.polygonOffset(1, 2);
    function draw(seconds, x, y) {
      const yaw = scene.yaw + 0.087 * Math.sin(seconds * 0.115) + x * 0.025;
      const pitch = scene.pitch + 0.008 * Math.sin(seconds * 0.174) + y * 0.013;
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch);
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity,
        far = Infinity,
        near = -Infinity;
      // Match the static renderer's orthographic framing at every angle.
      for (let n = 0; n < coords.length; n += 3) {
        const u = coords[n],
          v = coords[n + 1],
          w = coords[n + 2],
          r = sy * u - cy * v;
        const px = cy * u + sy * v,
          py = sp * r - cp * w,
          pz = cp * r + sp * w;
        left = Math.min(left, px);
        right = Math.max(right, px);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
        far = Math.min(far, pz);
        near = Math.max(near, pz);
      }
      const scale = Math.min((canvas.width * 0.952) / (right - left), (canvas.height * 0.908) / (bottom - top));
      gl.uniform4f(orbit, cy, sy, cp, sp);
      gl.uniform4f(
        frame,
        (left + right) * 0.5,
        (top + bottom) * 0.5,
        (2 * scale) / canvas.width,
        (-2 * scale) / canvas.height,
      );
      gl.uniform2f(depthRange, far, 1 / (near - far));
      const angle = 0.56 + 0.26 * Math.sin(seconds * 0.163);
      gl.uniform3f(light, -0.982 * Math.sin(angle), -0.982 * Math.cos(angle), 0.19);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      for (let n = 0; n < batches.length; n++) {
        if (n === 1) gl.disable(gl.POLYGON_OFFSET_FILL);
        const batch = batches[n];
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, batch.index);
        gl.uniform1f(edge, [0, 0.58, 1.13, 3][n]);
        gl.drawElements(n ? gl.LINES : gl.TRIANGLES, batch.length, gl.UNSIGNED_SHORT, 0);
      }
    }
    return {
      draw,
      dispose() {
        buffers.forEach(buffer => gl.deleteBuffer(buffer));
        gl.deleteProgram(program);
      },
    };
  }

  let cleanup;
  function unmount() {
    cleanup?.();
    cleanup = null;
  }
  function mount() {
    unmount();
    const stage = document.querySelector(
      '[data-view]:not([hidden]) .basalt-stage, body:not([data-portable]) .basalt-stage',
    );
    if (!stage || navigator.connection?.saveData) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = stage.clientWidth > 500 ? 1100 : 810;
    canvas.height = Math.round((canvas.width * 780) / 1350);
    let live = true,
      visible = false,
      view = null,
      frame = 0,
      timer = 0,
      previous = 0,
      seconds = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    const small = matchMedia('(max-width: 720px)');
    const active = () =>
      live &&
      visible &&
      !document.hidden &&
      !fx.reduced &&
      !fx.paused &&
      fx.ambient === 'on' &&
      !document.querySelector('dialog[open]');
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = timer = previous = 0;
    }
    function tick(now) {
      frame = 0;
      if (!active()) return;
      const dt = previous ? Math.min(0.2, (now - previous) / 1000) : 0;
      previous = now;
      seconds += dt;
      const damping = 1 - Math.exp(-dt * 5);
      x += (tx - x) * damping;
      y += (ty - y) * damping;
      try {
        if (!view) view = renderer(canvas);
        if (!view) {
          unmount();
          return;
        }
        view.draw(seconds, x, y);
        if (!canvas.isConnected) stage.append(canvas);
      } catch {
        unmount();
        return;
      }
      timer = setTimeout(
        () => {
          timer = 0;
          sync();
        },
        small.matches ? 95 : 58,
      );
    }
    function sync() {
      if (!active()) {
        stop();
        return;
      }
      if (!frame && !timer) frame = requestAnimationFrame(tick);
    }
    function move(event) {
      if (event.pointerType !== 'mouse' || !active()) return;
      const r = stage.getBoundingClientRect();
      tx = ((event.clientX - r.left) * 2) / r.width - 1;
      ty = ((event.clientY - r.top) * 2) / r.height - 1;
    }
    function centre() {
      tx = ty = 0;
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const dialogs = new MutationObserver(sync);
    observer.observe(stage);
    for (const d of document.querySelectorAll('dialog'))
      dialogs.observe(d, { attributes: true, attributeFilter: ['open'] });
    const unsubscribe = fx.subscribe(sync);
    document.addEventListener('visibilitychange', sync);
    stage.addEventListener('pointermove', move, { passive: true });
    stage.addEventListener('pointerleave', centre);
    canvas.addEventListener('webglcontextlost', unmount);
    cleanup = () => {
      live = false;
      stop();
      unsubscribe();
      observer.disconnect();
      dialogs.disconnect();
      document.removeEventListener('visibilitychange', sync);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', centre);
      canvas.removeEventListener('webglcontextlost', unmount);
      view?.dispose();
      canvas.remove();
    };
  }
  window.addEventListener('mdc:before-content-change', unmount);
  window.addEventListener('mdc:content-change', mount);
  window.addEventListener('pagehide', unmount);
  window.addEventListener('pageshow', event => {
    if (event.persisted) mount();
  });
  mount();
})();
