/* Lightweight home view of the cliff, with the triangles of the still picture, which stays in place if WebGL is
 * unavailable. Under a mouse each group of columns names its theme and opens it. */
(() => {
  'use strict';
  const fx = window.MDCEffects;
  if (!fx || !window.IntersectionObserver) return;

  // Two drawings of the same triangles, the colour and the distance of the column, then the gap between them.
  function renderer(canvas, scene) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) return null;
    const trash = [];
    const keep = (kind, item) => {
      trash.push([kind, item]);
      return item;
    };
    function link(vertex, fragment) {
      const program = keep('Program', gl.createProgram());
      for (const [kind, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, 'precision mediump float;' + fragment],
      ]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
    }
    const solid = link(
      `
   attribute vec3 point, colour, side;
   attribute vec2 site;
   uniform vec4 orbit, frame;
   uniform vec3 light, paper;
   uniform vec2 range;
   uniform float pass;
   varying vec3 ink;
   void main(){
    float r=orbit.y*point.x-orbit.x*point.y,near=(orbit.y*site.x-orbit.x*site.y-range.x)*range.y;
    vec2 p=vec2(orbit.x*point.x+orbit.y*point.y,orbit.w*r-orbit.z*point.z);
    gl_Position=vec4((p-frame.xy)*frame.zw,.94-1.88*(orbit.z*r+orbit.w*point.z-range.x)*range.y,1.);
    float k=side.z<.5 ? 1. : light.x+light.y*(orbit.x*side.x+orbit.y*side.y)+light.z*(orbit.y*side.x-orbit.x*side.y);
    float n=floor(near*60000.)+2000.,high=floor(n/256.);
    ink=pass<.5 ? (paper+(colour-paper)*k)/255. : vec3(high,n-high*256.,0.)/255.;
   }`,
      'varying vec3 ink;void main(){gl_FragColor=vec4(ink,1.);}',
    );
    const join = link(
      'attribute vec2 corner;varying vec2 uv;void main(){uv=corner*.5+.5;gl_Position=vec4(corner,0.,1.);}',
      `
   varying vec2 uv;
   uniform sampler2D colours, distances;
   uniform vec2 around[16];
   uniform vec3 paper;
   float near(vec2 q){vec4 t=texture2D(distances,q);return floor(t.r*255.+.5)+t.g*.996;}
   void main(){
    float own=near(uv)+.002;
    vec3 c=texture2D(colours,uv).rgb;
    for(int i=0;i<16;i++)if(near(uv+around[i])>own)c=paper/255.;
    gl_FragColor=vec4(c,1.);
   }`,
    );
    const dispose = () => {
      for (const [kind, item] of trash.splice(0)) gl['delete' + kind](item);
    };
    if (!solid || !join) {
      dispose();
      return null;
    }
    const list = cliffFaces(scene),
      values = [];
    for (const { points, colour, normal, site } of list)
      for (const p of points) values.push(...p, ...colour, ...(normal || [0, 0]), normal ? 1 : 0, ...site);
    function upload(data) {
      const buffer = keep('Buffer', gl.createBuffer());
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return buffer;
    }
    const geometry = upload(values),
      screen = upload([-1, -1, 3, -1, -1, 3]);
    function read(program, buffer, stride, layout) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [name, size, offset] of layout) {
        const at = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, 4 * stride, 4 * offset);
      }
    }
    const { width, height } = canvas;
    const targets = [0, 1].map(unit => {
      const texture = keep('Texture', gl.createTexture()),
        depth = keep('Renderbuffer', gl.createRenderbuffer()),
        target = keep('Framebuffer', gl.createFramebuffer());
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      return target;
    });
    const at = (program, name) => gl.getUniformLocation(program, name);
    const uniforms = Object.fromEntries(['orbit', 'frame', 'range', 'pass'].map(name => [name, at(solid, name)]));
    gl.useProgram(solid);
    gl.uniform3f(at(solid, 'light'), ...cliffLight);
    gl.uniform3f(at(solid, 'paper'), ...sheet);
    gl.useProgram(join);
    gl.uniform3f(at(join, 'paper'), ...sheet);
    gl.uniform1i(at(join, 'colours'), 0);
    gl.uniform1i(at(join, 'distances'), 1);
    const reach = Math.max(1, cliffGap * width),
      around = Array.from({ length: 16 }, (_, k) => {
        const r = k % 2 ? reach / 2 : reach,
          angle = (k * Math.PI) / 8;
        return [(r * Math.cos(angle)) / width, (r * Math.sin(angle)) / height];
      });
    gl.uniform2fv(at(join, 'around'), new Float32Array(around.flat()));
    gl.viewport(0, 0, width, height);
    function draw(view) {
      const { cy, sy, cp, sp, left, right, top, bottom, far, near } = view;
      const scale = Math.min((width * 0.952) / (right - left), (height * 0.908) / (bottom - top));
      read(solid, geometry, 11, [
        ['point', 3, 0],
        ['colour', 3, 3],
        ['side', 3, 6],
        ['site', 2, 9],
      ]);
      gl.uniform4f(uniforms.orbit, cy, sy, cp, sp);
      gl.uniform4f(
        uniforms.frame,
        (left + right) * 0.5,
        (top + bottom) * 0.5,
        (2 * scale) / width,
        (-2 * scale) / height,
      );
      gl.uniform2f(uniforms.range, far, 1 / (near - far));
      gl.enable(gl.DEPTH_TEST);
      targets.forEach((target, pass) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.clearColor(...(pass ? [0, 0, 0] : sheet.map(n => n / 255)), 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(uniforms.pass, pass);
        gl.drawArrays(gl.TRIANGLES, 0, 3 * list.length);
      });
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      read(join, screen, 2, [['corner', 2, 0]]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { draw, dispose };
  }

  // The orthographic framing of the still picture, at any angle.
  function framing({ verts }, yaw, pitch) {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const project = ([x, y, z]) => {
      const r = sy * x - cy * y;
      return [cy * x + sy * y, sp * r - cp * z, cp * r + sp * z];
    };
    const view = { cy, sy, cp, sp, project };
    for (const [k, [low, high]] of [
      ['left', 'right'],
      ['top', 'bottom'],
      ['far', 'near'],
    ].entries()) {
      const all = verts.map(p => project(p)[k]);
      view[low] = Math.min(...all);
      view[high] = Math.max(...all);
    }
    return view;
  }
  // The theme of the column under a point of the picture, given from 0 to 1 on both sides.
  function themeAt(scene, view, x, y) {
    const { left, right, top, bottom } = view,
      scale = Math.min((1350 * 0.952) / (right - left), (780 * 0.908) / (bottom - top)),
      u = ((x - 0.5) * 1350) / scale + (left + right) / 2,
      v = ((y - 0.5) * 780) / scale + (top + bottom) / 2;
    const covers = ring => {
      let sign = 0;
      return ring.every(([a, b], i) => {
        const [c, d] = ring[(i + 1) % ring.length],
          turn = Math.sign((c - a) * (v - b) - (d - b) * (u - a));
        sign ||= turn;
        return !turn || turn === sign;
      });
    };
    let found = null,
      nearest = -Infinity;
    for (const { start, sides: n, theme, site } of scene.columns) {
      const near = view.sy * site[0] - view.cy * site[1];
      if (near < nearest) continue;
      const p = Array.from({ length: 2 * n }, (_, k) => view.project(scene.verts[start + k])),
        faces = p.slice(0, n).map((_, k) => [p[k], p[(k + 1) % n], p[n + ((k + 1) % n)], p[n + k]]);
      if (![p.slice(n), ...faces].some(covers)) continue;
      nearest = near;
      found = theme;
    }
    return found;
  }

  function nameThemes(stage, scene, pose) {
    const doors = [...document.querySelectorAll('.door')],
      label = document.createElement('span');
    label.className = 'cliff-name';
    label.setAttribute('aria-hidden', 'true');
    let door = null;
    function leave() {
      door = null;
      label.remove();
    }
    function point(event) {
      if (event.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect(),
        x = (event.clientX - r.left) / r.width,
        y = (event.clientY - r.top) / r.height,
        theme = themeAt(scene, pose(), x, y);
      door = doors[theme];
      if (!door) return leave();
      label.textContent = door.querySelector('.door-link').textContent;
      label.dataset.hue = door.dataset.hue;
      label.style.left = 100 * Math.min(0.82, Math.max(0.18, x)) + '%';
      label.style.top = 100 * y + '%';
      if (!label.isConnected) stage.append(label);
    }
    // A touch, a key or a click outside the columns opens the 3D view, as the link says.
    function open(event) {
      if (!door || !event.detail) return;
      event.preventDefault();
      event.stopPropagation();
      door.querySelector('.door-link').click();
    }
    const listeners = { pointermove: point, pointerleave: leave, click: open };
    for (const [name, fn] of Object.entries(listeners)) stage.addEventListener(name, fn);
    return () => {
      leave();
      for (const [name, fn] of Object.entries(listeners)) stage.removeEventListener(name, fn);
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
    if (!stage) return;
    const scene = makeMesh('basalto');
    let pose = framing(scene, scene.yaw, scene.pitch);
    const forget = nameThemes(stage, scene, () => pose);
    if (navigator.connection?.saveData || !window.WebGLRenderingContext) {
      cleanup = forget;
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    // One and a half samples for each pixel of the screen keep the edges clean.
    canvas.width = Math.min(1760, Math.max(810, Math.round(stage.clientWidth * (window.devicePixelRatio || 1) * 1.5)));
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
        view ||= renderer(canvas, scene);
        if (!view) {
          still();
          return;
        }
        pose = framing(
          scene,
          scene.yaw + 0.087 * Math.sin(seconds * 0.115) + x * 0.025,
          scene.pitch + 0.008 * Math.sin(seconds * 0.174) + y * 0.013,
        );
        view.draw(pose);
        if (!canvas.isConnected) stage.append(canvas);
      } catch {
        still();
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
    canvas.addEventListener('webglcontextlost', still);
    // Without the live drawing the picture remains, and the names with it.
    function still() {
      if (!live) return;
      live = false;
      stop();
      unsubscribe();
      observer.disconnect();
      dialogs.disconnect();
      document.removeEventListener('visibilitychange', sync);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', centre);
      canvas.removeEventListener('webglcontextlost', still);
      view?.dispose();
      canvas.remove();
      pose = framing(scene, scene.yaw, scene.pitch);
    }
    cleanup = () => {
      still();
      forget();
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
