// WebGL painter of the solids: the frame of solid.mjs with the same formulas and in the same order as paintSolid, at
// the full resolution of the canvas for every frame, moving or still. A browser that would imitate the graphics card
// in software is left to the reference painter, which is faster there.
const imitated = /swiftshader|llvmpipe|softpipe|basic render/i;
function createSolidPainter() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const card = gl.getExtension('WEBGL_debug_renderer_info');
  if (card && imitated.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL))) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  const head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  function program(vertex, fragment) {
    const p = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, head + text);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Solid shader: ' + gl.getProgramInfoLog(p));
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { p, uniforms };
  }
  // Pixel k of the reference painter has its centre at k + 1/2 here.
  const place =
    'uniform vec2 size;uniform float far;vec4 place(vec3 q){return vec4((q.x+.5)/size.x*2.-1.,1.-(q.y+.5)/size.y*2.,1.-2.*q.z/far,1.);}\n';
  const faces = program(
    place +
      'layout(location=0)in vec3 at;layout(location=1)in vec3 tone;out vec3 ink;void main(){gl_Position=place(at);ink=tone;}',
    'in vec3 ink;out vec4 o;void main(){o=vec4(ink/255.,1.);}',
  );
  const lines = program(
    place +
      `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 c;layout(location=3)in vec4 tone;uniform float shine;
 flat out vec3 fa,fb;flat out vec2 fc;flat out vec3 ink;
 void main(){fa=a;fb=b;fc=c;ink=tone.rgb;vec2 d=b.xy-a.xy;float len=length(d);vec2 t=len>.01?d/len:vec2(1.,0.),n=vec2(-t.y,t.x);float r=c.x+1.6;
 float s=float(gl_VertexID&1),e=float(gl_VertexID>>1)*2.-1.;
 gl_Position=len>.01&&tone.a>=shine?place(vec3(mix(a.xy-t*r,b.xy+t*r,s)+n*r*e,0.)):vec4(2.,2.,2.,1.);}`,
    `uniform vec2 size;uniform float far,shine;uniform sampler2D depth;flat in vec3 fa,fb;flat in vec2 fc;flat in vec3 ink;out vec4 o;
 void main(){vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-.5,d=fb.xy-fa.xy,m=p-fa.xy;
 float q=clamp(dot(d,m)/dot(d,d),0.,1.),cover=min(min(1.,fc.x+.5-length(m-d*q)),fc.x*2.);if(cover<=0.)discard;
 if((1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r)*far>mix(fa.z,fb.z,q)+fc.y)discard;
 o=shine>0.?vec4(ink/255.*cover,1.):vec4(ink/255.,cover);}`,
  );
  const whole =
    'out vec2 uv;void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=q*.5+.5;gl_Position=vec4(q,0.,1.);}';
  const blur = program(
    whole,
    'uniform sampler2D source;uniform vec2 dir;uniform float sigma;in vec2 uv;out vec4 o;void main(){vec3 s=vec3(0.);float w=0.;int n=int(ceil(sigma*3.));for(int i=-n;i<=n;i++){float k=exp(-.5*float(i*i)/(sigma*sigma));s+=k*texture(source,uv+dir*float(i)).rgb;w+=k;}o=vec4(s/w,1.);}',
  );
  const compose = program(
    whole,
    'uniform sampler2D colour,glow;in vec2 uv;out vec4 o;void main(){o=vec4(texelFetch(colour,ivec2(gl_FragCoord.xy),0).rgb+.75*texture(glow,uv).rgb,1.);}',
  );

  let targets = null;
  function texture(w, h, depth) {
    const t = gl.createTexture(),
      filter = depth ? gl.NEAREST : gl.LINEAR;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, depth ? gl.DEPTH_COMPONENT24 : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h, colour, depth) {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Solid target');
    return { w, h, colour, fbo };
  }
  function free() {
    if (!targets) return;
    for (const t of targets.textures) gl.deleteTexture(t);
    for (const { fbo } of [targets.solid, targets.over, targets.shine, targets.soft]) gl.deleteFramebuffer(fbo);
    targets = null;
  }
  function allocate(w, h) {
    free();
    canvas.width = w;
    canvas.height = h;
    const half = [Math.ceil(w / 2), Math.ceil(h / 2)],
      depth = texture(w, h, true),
      colour = texture(w, h),
      shine = texture(w, h),
      soft = texture(...half);
    // The lines read the depth of the faces, so they are drawn on the same colours without it.
    targets = {
      depth,
      textures: [depth, colour, shine, soft],
      solid: target(w, h, colour, depth),
      over: target(w, h, colour),
      shine: target(w, h, shine),
      soft: target(...half, soft),
    };
  }
  const buffers = {},
    arrays = {};
  function vao(name) {
    arrays[name] ||= gl.createVertexArray();
    gl.bindVertexArray(arrays[name]);
  }
  // layout: how many numbers each attribute takes from the record, in order.
  function fill(name, data, layout, instanced) {
    vao(name);
    buffers[name] ||= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const stride = 4 * layout.reduce((sum, n) => sum + n, 0);
    let offset = 0;
    layout.forEach((count, location) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(location, instanced ? 1 : 0);
      offset += 4 * count;
    });
  }
  function begin(t, { p, uniforms }, frame) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
    gl.useProgram(p);
    if (uniforms.size) gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    if (uniforms.far) gl.uniform1f(uniforms.far, frame.depth);
    return uniforms;
  }
  function bind(uniforms, textures) {
    Object.entries(textures).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(uniforms[name], i);
    });
  }
  // Six numbers for each corner of each triangle; the room is kept from one frame to the next.
  let room = new Float32Array(0);
  function triangles({ X, Y, Z, faces: list, paint }) {
    let count = 0;
    for (const face of list) count += face.length > 3 ? 6 : 3;
    if (room.length !== count * 6) room = new Float32Array(count * 6);
    let k = 0;
    list.forEach((face, n) => {
      const corners = face.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
      for (const c of corners) {
        const i = face[c];
        room[k++] = X[i];
        room[k++] = Y[i];
        room[k++] = Z[i];
        room[k++] = paint[3 * n];
        room[k++] = paint[3 * n + 1];
        room[k++] = paint[3 * n + 2];
      }
    });
    return count;
  }
  function paint(frame) {
    if (gl.isContextLost()) return null;
    const { w, h } = frame;
    if (!targets || canvas.width !== w || canvas.height !== h) allocate(w, h);
    const t = targets;
    gl.disable(gl.BLEND);
    begin(t.solid, faces, frame);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.clearColor(...pageTone.map(c => c / 255), 1);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const count = triangles(frame);
    if (count) {
      fill('faces', room, [3, 3]);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    gl.disable(gl.DEPTH_TEST);
    const list = [...frame.grid, ...frame.ink],
      number = list.length / 12;
    fill('lines', new Float32Array(list), [3, 3, 2, 4], true);
    gl.enable(gl.BLEND);
    for (const shine of [0, 1]) {
      const u = begin(shine ? t.shine : t.over, lines, frame);
      gl.uniform1f(u.shine, shine);
      bind(u, { depth: t.depth });
      if (shine) {
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
      } else {
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, number);
    }
    gl.disable(gl.BLEND);
    vao('screen');
    // Three box filters of radius r have the variance ((2r + 1)² - 1) / 4.
    const n = 2 * Math.max(1, Math.round(w / 200)) + 1,
      sigma = Math.sqrt((n * n - 1) / 4);
    for (const [from, to, x, y, s] of [
      [t.shine, t.soft, 1 / w, 0, sigma],
      [t.soft, t.shine, 0, 1 / h, sigma],
    ]) {
      const u = begin(to, blur);
      gl.uniform2f(u.dir, x, y);
      gl.uniform1f(u.sigma, s);
      bind(u, { source: from.colour });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    bind(begin(null, compose), { colour: t.over.colour, glow: t.shine.colour });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    return canvas;
  }
  return {
    paint,
    dispose() {
      free();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
