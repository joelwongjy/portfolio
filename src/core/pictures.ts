import * as T from "three";

import { nameOf, pull, small } from "./files";

type Shot = { url: string; flip: boolean; source: T.TextureSource<ImageBitmap | null>; users: T.Texture[]; job: Promise<void>; full: boolean; shut: boolean };

const LANES = 5, ROOM = 1.5e6, LARGE = 1.2e6, STRIP = 7e5;

export const makePictures = (renderer: T.WebGLRenderer, manager: T.LoadingManager, brisk: boolean) => {
  const shots = new Map<string, Shot>(), of = new WeakMap<T.Texture, Shot>(), wanted: Shot[] = [], come: { s: Shot; map: ImageBitmap }[] = [];
  let open = 0, lanes = 0, begun = false, due = 0;
  const load = async (url: string, flip: boolean, priority: RequestPriority) => {
    const r = await pull(url, { priority });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return createImageBitmap(await r.blob(), { imageOrientation: flip ? "flipY" : "from-image", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  };
  const fill = (s: Shot, map: ImageBitmap) => {
    s.source.data = map;
    s.source.needsUpdate = true;
    s.shut = false;
    for (const t of s.users) t.version++;
  };
  const send = (s: Shot): number => {
    if (s.shut || !s.source.data) return 0;
    const size = area(s.source.data);
    for (const t of s.users) renderer.initTexture(t);
    s.source.data.close();
    s.shut = true;
    return size;
  };
  const area = (map: ImageBitmap | null) => (map ? map.width * map.height : 0);
  const pour = function* (source: T.TextureSource<ImageBitmap | null>, users: T.Texture[]): Generator<void, void> {
    const gl = renderer.getContext() as WebGL2RenderingContext, map = source.data!, { width, height } = map, rows = Math.max(64, Math.floor(STRIP / width)), seats = new Map<WebGLTexture, boolean>();
    source.dataReady = false;
    for (const t of users) { renderer.initTexture(t); seats.set((renderer.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture, t.generateMipmaps); }
    for (const [seat, mips] of seats) for (let y = 0; y < height; y += rows) {
      yield;
      renderer.state.bindTexture(gl.TEXTURE_2D, seat);
      renderer.state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      renderer.state.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, width, Math.min(rows, height - y), gl.RGBA, gl.UNSIGNED_BYTE, map);
      renderer.state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      if (mips && y + rows >= height) gl.generateMipmap(gl.TEXTURE_2D);
    }
    source.dataReady = true;
    map.close();
  };
  const change = function* (s: Shot, map: ImageBitmap): Generator<void, void> {
    const source = new T.TextureSource<ImageBitmap | null>(map), stand = s.users.map((t) => { const c = t.clone(); c.source = source as T.TextureSource<ImageBitmap>; c.version++; return c; });
    yield* pour(source, stand);
    s.source = source;
    for (const t of s.users) { t.dispose(); t.source = source as T.TextureSource<ImageBitmap>; t.version++; renderer.initTexture(t); }
    for (const c of stand) c.dispose();
  };
  const plain = (s: Shot) => s.users.every((t) => t.format === T.RGBAFormat && t.type === T.UnsignedByteType);
  let flow: Generator<void, void> | null = null;
  const next = () => {
    while (lanes < LANES && wanted.length && (begun || !open)) {
      const s = wanted.shift()!;
      lanes++;
      load(s.url, s.flip, "low").then((map) => {
        s.full = true;
        if (s.shut) return void come.push({ s, map });
        s.source.data?.close();
        fill(s, map);
      }, console.error).finally(() => { lanes--; next(); });
    }
  };
  const start = (url: string, flip: boolean): Shot => {
    const less = brisk ? small(url) : null, s: Shot = { url, flip, source: new T.TextureSource<ImageBitmap | null>(null), users: [], full: !less, shut: false, job: Promise.resolve() };
    s.job = load(less ?? url, flip, "auto").then((map) => { fill(s, map); if (less) wanted.push(s); });
    return s;
  };
  return {
    get(url: string) {
      const t = new T.Texture<ImageBitmap>();
      manager.itemStart(url);
      open++;
      queueMicrotask(async () => {
        const key = `${nameOf(url) ?? url} ${t.flipY}`;
        let s = shots.get(key);
        if (!s || s.shut) shots.set(key, (s = start(url, t.flipY)));
        s.users.push(t);
        of.set(t, s);
        t.source = s.source as T.TextureSource<ImageBitmap>;
        try {
          await s.job;
          if (!t.version) t.version++;
        } catch (e) {
          console.error(e);
          manager.itemError(url);
        }
        manager.itemEnd(url);
        open--;
        setTimeout(next, 60);
      });
      return t as T.Texture;
    },
    send(t: T.Texture) { const s = of.get(t); if (s) return send(s); if (t.image) renderer.initTexture(t); const { width = 0, height = 0 } = (t.image ?? {}) as { width?: number; height?: number }; return width * height; },
    begin() { begun = true; next(); },
    async ease(t: T.Texture, turn: () => Promise<void>) {
      const s = of.get(t);
      if (!s || s.shut || area(s.source.data) < LARGE || !plain(s)) return this.send(t);
      s.shut = true;
      for (const _ of pour(s.source, s.users)) await turn();
      return STRIP;
    },
    swap(now: number) {
      if (flow) { if (flow.next().done) flow = null; return true; }
      if (now < due || !come.length) return false;
      if (area(come[0].map) > LARGE && plain(come[0].s)) { const { s, map } = come.shift()!; flow = change(s, map); flow.next(); return true; }
      let used = 0;
      do {
        const { s, map } = come.shift()!;
        used += area(map);
        for (const t of s.users) t.dispose();
        fill(s, map);
        send(s);
      } while (come.length && used + area(come[0].map) <= ROOM);
      due = now + 30 * Math.max(1, used / ROOM);
      return true;
    },
    get left() { return wanted.length + lanes + come.length + (flow ? 1 : 0); },
  };
};
