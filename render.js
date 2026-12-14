import { scene } from './camera.js';

// Each pass uses only the modules it needs. All GLSL is loaded as editable source.
const modules = {
  'shadow.vert': 'anatomy geometry',
  'flux.vert': '',
  'screen.vert': '',
  'particles.vert': '',
  'whale.vert': 'anatomy geometry varyings',
  'shells.vert': 'anatomy geometry varyings',
  'shadow.frag': '',
  'flux.frag': '',
  'volume.frag': 'lighting',
  'ocean.frag': 'lighting surface',
  'skin.frag': 'lighting surface anatomy varyings eye',
  'particles.frag': '',
  'reduce.frag': '',
  'grade.frag': '',
};
const passes = {
  shadow: ['shadow', 'shadow'],
  flux: ['flux', 'flux'],
  volume: ['screen', 'volume'],
  ocean: ['screen', 'ocean'],
  whale: ['whale', 'skin'],
  shells: ['shells', 'skin'],
  particles: ['particles', 'particles'],
  reduce: ['screen', 'reduce'],
  grade: ['screen', 'grade'],
};

async function programs(gl, constants) {
  const sources = {};
  const files = new Set(['common.glsl', ...Object.keys(modules)]);
  for (const inc of Object.values(modules)) {
    for (const name of inc.split(' ')) if (name) files.add(name + '.glsl');
  }
  await Promise.all(
    [...files].map(async (file) => {
      const res = await fetch(new URL('./shaders/' + file, import.meta.url));
      if (!res.ok) throw Error(file + ' ' + res.status);
      sources[file] = await res.text();
    }),
  );
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  const shaders = {},
    handles = {};
  for (const [file, inc] of Object.entries(modules)) {
    const vert = file.endsWith('.vert');
    const stage = gl.createShader(vert ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER);
    const src = [
      '#version 300 es',
      constants,
      vert ? '#define VERTEX' : '',
      sources['common.glsl'],
      ...inc
        .split(' ')
        .filter(Boolean)
        .map((name) => sources[name + '.glsl']),
      sources[file],
    ].join('\n');
    gl.shaderSource(stage, src);
    gl.compileShader(stage);
    shaders[file] = stage;
  }
  for (const [key, [v, f]] of Object.entries(passes)) {
    const p = gl.createProgram();
    gl.attachShader(p, shaders[v + '.vert']);
    gl.attachShader(p, shaders[f + '.frag']);
    gl.linkProgram(p);
    handles[key] = p;
  }
  if (ext)
    while (
      !gl.isContextLost() &&
      Object.values(handles).some((p) => !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))
    ) {
      await new Promise((r) => setTimeout(r, 16));
    }
  for (const [file, sh] of Object.entries(shaders)) {
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(file + ' ' + gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
  }
  const programs = {};
  for (const [name, p] of Object.entries(handles)) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ' ' + gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const idx = gl.getUniformBlockIndex(p, 'Shot');
    if (idx !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, idx, 0);
    for (const [s, i] of Object.entries({ shadow: 0, flux: 1, column: 2, base: 0, s: 0 })) {
      const loc = gl.getUniformLocation(p, s);
      if (loc !== null) gl.uniform1i(loc, i);
    }
    if (name === 'grade') gl.uniform1iv(gl.getUniformLocation(p, 'bloom[0]'), [1, 2, 3, 4, 5, 6, 7]);
    programs[name] = { p, mesh: gl.getUniformLocation(p, 'mesh') };
  }
  return programs;
}

export async function renderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    depth: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw Error('WebGL 2 is unavailable');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
    throw Error('Floating-point render targets unavailable');
  const small = matchMedia('(pointer: coarse)').matches;
  const fluxSize = small ? 640 : 1024;
  const constants = [
    '#define VOLUME_STEPS ' + (small ? 32 : 56),
    '#define LENS_TAPS ' + (small ? 16 : 32),
    '#define FLUX_SIZE ' + fluxSize + '.',
  ].join('\n');
  const shaders = await programs(gl, constants);
  let current;
  function use(name) {
    current = shaders[name];
    gl.useProgram(current.p);
  }
  const shots = [0, 1].map(() => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, buffer);
    gl.bufferData(gl.UNIFORM_BUFFER, 48 * 4, gl.DYNAMIC_DRAW);
    return buffer;
  });
  function select(k) {
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, shots[k]);
  }
  function grid(w, h) {
    const indices = new Uint32Array(6 * w * h);
    let j = 0;
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++) {
        const a = x * (h + 1) + y,
          b = a + h + 1;
        indices[j++] = a;
        indices[j++] = b;
        indices[j++] = b + 1;
        indices[j++] = a;
        indices[j++] = b + 1;
        indices[j++] = a + 1;
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return (part = 0, count = 1) => {
      gl.uniform3i(current.mesh, w, h, part);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0, count);
    };
  }
  const whale = small ? grid(208, 132) : grid(336, 224),
    close = small ? grid(384, 280) : grid(548, 396);
  const simple = grid(128, 80),
    fin = small ? grid(68, 34) : grid(110, 56),
    globe = grid(36, 100),
    shell = grid(7, 12);
  const waves = small ? grid(176, 176) : grid(320, 320);
  function target(w, h, kind = 'color') {
    const f = gl.createFramebuffer(),
      tex = gl.createTexture();
    const depth = kind === 'shadow';
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, depth ? gl.DEPTH_COMPONENT24 : gl.RGBA16F, w, h);
    for (const flag of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, flag, gl.LINEAR);
    for (const flag of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, flag, gl.CLAMP_TO_EDGE);
    if (depth) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    }
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      depth ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
    let z = null;
    if (kind === 'film') {
      z = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, z);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Incomplete ' + kind + ' target');
    return {
      bind() {
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.viewport(0, 0, w, h);
      },
      sample(unit) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
      },
      free() {
        gl.deleteFramebuffer(f);
        gl.deleteTexture(tex);
        if (z) gl.deleteRenderbuffer(z);
      },
    };
  }
  const shadowSize = small ? 1024 : 1536;
  const shadow = target(shadowSize, shadowSize, 'shadow'),
    flux = target(fluxSize, fluxSize);
  let volume,
    film,
    bloom = [],
    w = 0,
    h = 0;
  function resize(width) {
    width = Math.max(320, Math.floor(width / 16) * 16);
    if (width === w) return;
    w = canvas.width = width;
    h = canvas.height = (w * 9) / 16;
    for (const buf of [volume, film, ...bloom]) buf?.free();
    film = target(w, h, 'film');
    volume = target(Math.max(144, w >> 2), Math.max(81, h >> 2));
    bloom = Array.from({ length: 7 }, (_, i) => target(w >> (i + 1), h >> (i + 1)));
  }
  function full() {
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);
  function draw(t, width) {
    resize(width);
    const count = t >= 16.5 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      gl.bindBuffer(gl.UNIFORM_BUFFER, shots[k]);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, scene(w, h, t, k));
    }
    // Light-space silhouettes, focused sunlight, then illuminated water.
    shadow.bind();
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use('shadow');
    for (let k = 0; k < count; k++) {
      select(k);
      simple();
      for (let j = 1; j <= 5; j++) fin(j);
    }
    select(0);
    gl.disable(gl.DEPTH_TEST);
    flux.bind();
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    use('flux');
    waves();
    gl.disable(gl.BLEND);
    volume.bind();
    shadow.sample(0);
    flux.sample(1);
    use('volume');
    full();
    // Linear scene color in RGB. Alpha stores the lens blur radius.
    film.bind();
    gl.clear(gl.DEPTH_BUFFER_BIT);
    volume.sample(2);
    use('ocean');
    full();
    gl.enable(gl.DEPTH_TEST);
    const portrait = t >= 118 / 24 && t < 12.5,
      macro = t >= 8.5 && t < 12.5;
    for (let k = 0; k < count; k++) {
      select(k);
      use('whale');
      (portrait ? close : whale)();
      if (!macro) for (let j = 1; j <= 5; j++) fin(j);
      globe(6);
      if (!macro) globe(7);
      if (k === 0 && !macro) {
        use('shells');
        shell(8, 780);
      }
    }
    select(0);
    use('particles');
    gl.bindVertexArray(null);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 13000);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
    // Optical scatter, focus, optical falloff and display transform.
    use('reduce');
    let prev = film;
    for (const dst of bloom) {
      dst.bind();
      prev.sample(0);
      full();
      prev = dst;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    film.sample(0);
    bloom.forEach((layer, j) => layer.sample(j + 1));
    use('grade');
    full();
  }
  return draw;
}
