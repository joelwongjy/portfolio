type Look = { fs: number; vs: number; pin: string[]; attribs: [string, number, number, number, boolean, number, number, number, boolean][]; blend: number[] | null; mask: boolean[]; mode: number };
type Pack = { bias: string; street: number; lines: string[]; texts: number[][]; looks: Look[] };

const post = self as unknown as { onmessage: (e: MessageEvent<{ url?: string; bias: string; check?: boolean; pace?: number }>) => void; close: () => void; postMessage: (m: unknown) => void };

let go = () => {}, pace = 2;
const nap = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const opened = new Promise<void>((done) => { go = done; });

post.onmessage = async ({ data }) => {
  if (data.pace !== undefined) return void (pace = data.pace);
  if (!data.url) return go();
  try {
    const r = await fetch(data.url);
    if (!r.ok || !r.body) throw new Error("no recording");
    const pack = (await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json()) as Pack;
    const lines = pack.bias === data.bias ? pack.lines : pack.lines.map((l) => l.replaceAll(pack.bias, data.bias));
    const text = (i: number) => pack.texts[i].map((n) => lines[n]).join("\n");
    const gl = new OffscreenCanvas(4, 4).getContext("webgl2");
    if (!gl) throw new Error("no context");
    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("KHR_parallel_shader_compile");
    gl.getExtension("WEBGL_multi_draw");
    const color = gl.createTexture(), depth = gl.createTexture(), frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, color);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 4, 4);
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 4, 4);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.viewport(0, 0, 4, 4);
    gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, 4096, gl.STATIC_DRAW);
    const made = new Map<string, WebGLProgram>(), shaders = new Map<string, WebGLShader>();
    const shader = (kind: number, i: number) => {
      const key = `${kind} ${i}`;
      let s = shaders.get(key);
      if (!s) { s = gl.createShader(kind)!; gl.shaderSource(s, text(i)); gl.compileShader(s); shaders.set(key, s); }
      return s;
    };
    const link = (l: Look) => {
      const key = `${l.vs} ${l.fs}`;
      let p = made.get(key);
      if (!p) {
        p = gl.createProgram();
        gl.attachShader(p, shader(gl.VERTEX_SHADER, l.vs));
        gl.attachShader(p, shader(gl.FRAGMENT_SHADER, l.fs));
        l.pin.forEach((name) => gl.bindAttribLocation(p!, 0, name));
        gl.linkProgram(p);
        made.set(key, p);
      }
      return p;
    };
    const since = performance.now();
    let wrong = 0, cold = false;
    for (let n = 0; n < pack.looks.length; n++) {
      if (n === pack.street) {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
        const ms = performance.now() - since;
        cold = ms > n * 30;
        post.postMessage({ street: n, ms, cold });
        if (!data.check) await opened;
      }
      if (cold && n >= pack.street) {
        while (pace === 0) await nap(60);
        for (let t = 0; t < 1100 && pace === 1; t += 60) await nap(60);
      }
      const ahead = n < pack.street ? 8 : cold ? 1 : 4;
      for (let k = n, end = n < pack.street ? pack.street : pack.looks.length; k < Math.min(n + ahead, end); k++) link(pack.looks[k]);
      const look = pack.looks[n], p = link(look);
      gl.useProgram(p);
      const units = new Map<number, number>();
      for (let i = 0, many = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i < many; i++) {
        const u = gl.getActiveUniform(p, i);
        if (!u || (u.type < 0x8b5e || u.type > 0x8b62) && (u.type < 0x8dc1 || u.type > 0x8dd7) && u.type !== 0x8b5f) continue;
        if (!units.has(u.type)) units.set(u.type, units.size);
        gl.uniform1iv(gl.getUniformLocation(p, u.name), new Int32Array(u.size).fill(units.get(u.type)!));
      }
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      for (const [name, row, size, type, normal, stride, offset, divisor, whole] of look.attribs) {
        const at = gl.getAttribLocation(p, name) + row;
        if (at < row) continue;
        gl.enableVertexAttribArray(at);
        if (whole) gl.vertexAttribIPointer(at, size, type, stride, offset);
        else gl.vertexAttribPointer(at, size, type, normal, stride, offset);
        gl.vertexAttribDivisor(at, divisor);
      }
      if (look.blend) {
        gl.enable(gl.BLEND);
        gl.blendEquationSeparate(look.blend[0], look.blend[1]);
        gl.blendFuncSeparate(look.blend[2], look.blend[3], look.blend[4], look.blend[5]);
      } else gl.disable(gl.BLEND);
      gl.colorMask(look.mask[0], look.mask[1], look.mask[2], look.mask[3]);
      gl.drawArraysInstanced(look.mode, 0, 3, 1);
      if (data.check && gl.getError()) wrong++;
      gl.deleteVertexArray(vao);
      gl.flush();
      await new Promise((done) => setTimeout(done, n < pack.street ? 0 : 16));
    }
    gl.finish();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
    post.postMessage({ looks: pack.looks.length, wrong, ms: performance.now() - since });
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {}
  post.postMessage({ over: true });
  post.close();
};
