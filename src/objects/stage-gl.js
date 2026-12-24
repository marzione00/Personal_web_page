// WebGL painter of the stage. Same frame, same formulas and same order as paintStage in stage.mjs,
// at the full resolution of the canvas for every frame, moving or still. A browser that would
// emulate the graphics card is left to the reference painter, which is faster there.
function createStagePainter(software = false) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: !software,
  });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')))
    return null;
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
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Stage shader: ' + gl.getProgramInfoLog(p));
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { p, uniforms };
  }
  // Pixel k of the reference painter has its centre at k + 1/2 here.
  const place =
    'uniform vec2 size;vec4 place(vec2 q){return vec4((q.x+.5)/size.x*2.-1.,1.-(q.y+.5)/size.y*2.,0.,1.);}\n';
  const faces = program(
    place +
      'uniform float far;layout(location=0)in float x;layout(location=1)in float y;layout(location=2)in float z;layout(location=3)in float tone;out float v;void main(){gl_Position=place(vec2(x,y));gl_Position.z=1.-2.*z/far;v=tone;}',
    'in float v;out vec4 o;void main(){o=vec4(v,0.,0.,1.);}',
  );
  const flat2 = program(
    place +
      'layout(location=0)in vec2 q;layout(location=1)in float tone;out float v;void main(){gl_Position=place(q);v=tone;}',
    'in float v;out vec4 o;void main(){o=vec4(v,0.,0.,1.);}',
  );
  const lines = program(
    place +
      `layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec2 c;
 flat out vec4 fa,fb;flat out vec2 fc;
 void main(){fa=a;fb=b;fc=c;vec2 d=b.xy-a.xy;float len=length(d);vec2 t=len>.01?d/len:vec2(1.,0.),n=vec2(-t.y,t.x);float r=c.x+1.6;
 float s=float(gl_VertexID&1),e=float(gl_VertexID>>1)*2.-1.;
 gl_Position=len>.01?place(mix(a.xy-t*r,b.xy+t*r,s)+n*r*e):vec4(2.,2.,2.,1.);}`,
    `uniform vec2 size;uniform float far;uniform int hide;uniform sampler2D depth;flat in vec4 fa,fb;flat in vec2 fc;out vec4 o;
 void main(){vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-.5,d=fb.xy-fa.xy,m=p-fa.xy;
 float q=clamp(dot(d,m)/dot(d,d),0.,1.),dist=length(m-d*q);if(dist>fc.x+.52)discard;
 float light=mix(fa.w,fb.w,q);
 if(hide>0){float z=(1.-texelFetch(depth,ivec2(gl_FragCoord.xy),0).r)*far;if(z>mix(fa.z,fb.z,q)+fc.y){if(hide==1)discard;light*=.42;}}
 o=vec4(min(min(1.,fc.x+.5-dist),fc.x*2.)*light,0.,0.,1.);}`,
  );
  const whole =
    'out vec2 uv;void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=q*.5+.5;gl_Position=vec4(q,0.,1.);}';
  const reduce = program(
    whole,
    'uniform sampler2D source;uniform int kind;in vec2 uv;out vec4 o;void main(){vec2 t=.5/vec2(textureSize(source,0));float s=0.;for(int i=0;i<4;i++){float k=texture(source,uv+t*vec2(i%2*2-1,i/2*2-1)).r;s+=kind==1?max(0.,k-.42)*1.6:kind==2?(k<1.?1.:0.):k;}o=vec4(s*.25,0.,0.,1.);}',
  );
  const blur = program(
    whole,
    'uniform sampler2D source;uniform vec2 dir;uniform float sigma;in vec2 uv;out vec4 o;void main(){float s=0.,w=0.;int n=int(ceil(sigma*3.));for(int i=-n;i<=n;i++){float k=exp(-.5*float(i*i)/(sigma*sigma));s+=k*texture(source,uv+dir*float(i)).r;w+=k;}o=vec4(s/w,0.,0.,1.);}',
  );
  const compose = program(
    whole,
    `uniform sampler2D depth,surface,ink,pool,grid,mask,mirror,glow,halo;uniform vec2 size;uniform float lift;uniform vec3 page,line,hottest,around;in vec2 uv;out vec4 o;
 float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){ivec2 at=ivec2(gl_FragCoord.xy);vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-.5;
 vec2 e=min(vec2(1.),min(p,size-1.-p)/(size*.1)),n=(p-vec2(size.x*.5,size.y*(.5-lift*.6)))/(size*.46);
 float edge=e.x*e.y,frame=edge*edge*(3.-2.*edge);bool covered=texelFetch(depth,at,0).r<1.;
 float floor_=(texelFetch(pool,at,0).r+texelFetch(grid,at,0).r)*(1.-.85*min(1.,texture(mask,uv).r*1.15));
 float behind=covered?0.:(.034*exp(-dot(n,n)*1.9)+.075*texture(halo,uv).r+floor_+texture(mirror,uv).r)*frame;
 float k=max(covered?texelFetch(surface,at,0).r:0.,texelFetch(ink,at,0).r)+.55*texture(glow,uv).r*(covered?.55:1.);
 float hot=max(0.,k-.82)*1.4,base=min(1.,k);
 vec3 rgb=page+base*line+hot*hottest+behind*around;
 o=vec4((rgb+hash(gl_FragCoord.xy)-.5)/255.,1.);}`,
  );

  // Targets. The blurred layers hold no detail finer than their own size.
  let targets = null;
  function texture(w, h, depth) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, depth ? gl.DEPTH_COMPONENT24 : gl.R16F, w, h);
    const filter = depth ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h, depth) {
    const color = texture(w, h),
      fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Stage target');
    return { w, h, color, fbo };
  }
  function free() {
    if (!targets) return;
    for (const t of Object.values(targets)) {
      if (t.fbo) {
        gl.deleteFramebuffer(t.fbo);
        gl.deleteTexture(t.color);
      } else gl.deleteTexture(t);
    }
    targets = null;
  }
  function allocate(w, h) {
    free();
    canvas.width = w;
    canvas.height = h;
    const part = k => target(Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))),
      depth = texture(w, h, true);
    targets = {
      depth,
      surface: target(w, h, depth),
      ink: target(w, h),
      pool: target(w, h),
      grid: target(w, h),
      mirror: target(w, h),
      mirror2: target(w, h),
      mask: target(w, h),
      mask2: part(2),
      mask2b: part(2),
      glow2: part(2),
      glow2b: part(2),
      halo2: part(2),
      halo4: part(4),
      halo8: part(8),
      halo8b: part(8),
    };
  }
  const buffers = {},
    arrays = {};
  function attribute(name, data, layout, instanced) {
    buffers[name] ||= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    for (const [location, count, stride, offset] of layout) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(location, instanced ? 1 : 0);
    }
  }
  function begin(t, mode, { program: { p, uniforms }, clear = true }) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
    if (mode === 'max') {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.blendFunc(gl.ONE, gl.ONE);
    } else gl.disable(gl.BLEND);
    if (clear) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.useProgram(p);
    if (uniforms.size) gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    return uniforms;
  }
  function bind(uniforms, textures) {
    Object.entries(textures).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t.color || t);
      gl.uniform1i(uniforms[name], i);
    });
  }
  function vao(name) {
    arrays[name] ||= gl.createVertexArray();
    gl.bindVertexArray(arrays[name]);
  }
  function screen() {
    vao('screen');
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function drawLines(list, t, hide, frame) {
    const u = begin(t, 'max', { program: lines });
    if (!list.length) return;
    gl.uniform1f(u.far, frame.depth);
    gl.uniform1i(u.hide, hide);
    bind(u, { depth: targets.depth });
    vao('lines');
    attribute(
      'lines',
      new Float32Array(list),
      [
        [0, 4, 40, 0],
        [1, 4, 40, 16],
        [2, 2, 40, 32],
      ],
      true,
    );
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 10);
  }
  function pass(from, to, kind = 0) {
    const u = begin(to, '', { program: reduce });
    gl.uniform1i(u.kind, kind);
    bind(u, { source: from });
    screen();
  }
  function soften(from, spare, sigma) {
    for (const [a, b, x, y] of [
      [from, spare, 1 / from.w, 0],
      [spare, from, 0, 1 / from.h],
    ]) {
      const u = begin(b, '', { program: blur });
      gl.uniform2f(u.dir, x, y);
      gl.uniform1f(u.sigma, sigma);
      bind(u, { source: a });
      screen();
    }
  }
  // Three box filters of radius r have the variance ((2r + 1)² - 1) / 4.
  const spread = (radius, passes) => {
    const n = 2 * Math.max(1, Math.round(radius)) + 1;
    return Math.sqrt((passes * (n * n - 1)) / 12);
  };
  let owner = null,
    triangles = 0;
  function indices(frame) {
    if (owner === frame.faces) return;
    owner = frame.faces;
    const list = [];
    for (const [a, b, c, d] of frame.faces) {
      list.push(a, b, c);
      if (d !== undefined) list.push(a, c, d);
    }
    buffers.index ||= gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(list), gl.STATIC_DRAW);
    triangles = list.length;
  }
  function paint(frame) {
    if (gl.isContextLost()) return null;
    const { w, h } = frame;
    if (!targets || canvas.width !== w || canvas.height !== h) allocate(w, h);
    const t = targets;
    indices(frame);
    let u = begin(t.surface, '', { program: faces });
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u.far, frame.depth);
    vao('faces');
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index);
    [
      ['X', 0],
      ['Y', 1],
      ['Z', 2],
      ['tone', 3],
    ].forEach(([key, location]) => attribute(key, frame[key], [[location, 1, 0, 0]]));
    gl.drawElements(gl.TRIANGLES, triangles, gl.UNSIGNED_INT, 0);
    gl.disable(gl.DEPTH_TEST);
    drawLines(frame.ink, t.ink, frame.style === 2 ? 2 : 1, frame);
    if (frame.shadow) {
      begin(t.pool, 'max', { program: flat2 });
      vao('pool');
      attribute('pool', new Float32Array(frame.pool), [
        [0, 2, 12, 0],
        [1, 1, 12, 8],
      ]);
      gl.drawArrays(gl.TRIANGLES, 0, frame.pool.length / 3);
      drawLines(frame.grid, t.grid, 1, frame);
      begin(t.mask, 'max', { program: flat2 });
      vao('shadow');
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index);
      attribute('shadow', frame.shadow, [[0, 2, 0, 0]]);
      gl.disableVertexAttribArray(1);
      gl.vertexAttrib1f(1, 1);
      gl.drawElements(gl.TRIANGLES, triangles, gl.UNSIGNED_INT, 0);
      pass(t.mask, t.mask2);
      soften(t.mask2, t.mask2b, spread(w / 110, 3) / 2);
      drawLines(frame.mirror, t.mirror, 0, frame);
      soften(t.mirror, t.mirror2, spread(w / 900, 1));
    } else {
      drawLines(frame.stars, t.pool, 0, frame);
      for (const layer of [t.grid, t.mask2, t.mirror]) begin(layer, '', { program: flat2 });
    }
    pass(t.ink, t.glow2, 1);
    soften(t.glow2, t.glow2b, spread(w / 170, 3) / 2);
    pass(t.depth, t.halo2, 2);
    pass(t.halo2, t.halo4);
    pass(t.halo4, t.halo8);
    soften(t.halo8, t.halo8b, spread(w / 26, 2) / 8);
    u = begin(null, '', { program: compose });
    gl.uniform1f(u.lift, frame.lift);
    for (const [name, value] of [
      ['page', pageTone],
      ['line', frame.colours.line],
      ['hottest', frame.colours.hot],
      ['around', frame.colours.halo],
    ])
      gl.uniform3fv(u[name], value);
    bind(u, {
      depth: t.depth,
      surface: t.surface,
      ink: t.ink,
      pool: t.pool,
      grid: t.grid,
      mask: t.mask2,
      mirror: t.mirror,
      glow: t.glow2,
      halo: t.halo8,
    });
    screen();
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
