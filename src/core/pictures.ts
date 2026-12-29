import * as T from "three";

import { nameOf, pull, small } from "./files";

type Shot = { url: string; flip: boolean; source: T.TextureSource<ImageBitmap | null>; users: T.Texture[]; job: Promise<void>; full: boolean; shut: boolean };

const LANES = 5, ROOM = 1.5e6;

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
  const send = (s: Shot) => {
    if (s.shut || !s.source.data) return 0;
    const size = s.source.data.width * s.source.data.height;
    for (const t of s.users) renderer.initTexture(t);
    s.source.data.close();
    s.shut = true;
    return size;
  };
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
    swap(now: number) {
      if (now < due || !come.length) return false;
      let used = 0;
      do {
        const { s, map } = come.shift()!;
        used += map.width * map.height;
        for (const t of s.users) t.dispose();
        fill(s, map);
        send(s);
      } while (come.length && used + come[0].map.width * come[0].map.height <= ROOM);
      due = now + 30 * Math.max(1, used / ROOM);
      return true;
    },
    get left() { return wanted.length + lanes + come.length; },
  };
};
