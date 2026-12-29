import * as T from "three";

import { file, nameOf, small } from "./files";

type Shot = { url: string; flip: boolean; source: T.TextureSource<ImageBitmap | null>; users: T.Texture[]; job: Promise<void>; full: boolean; shut: boolean };

const LANES = 5, ROOM = 1.5e6;

export const makePictures = (renderer: T.WebGLRenderer, manager: T.LoadingManager, brisk: boolean) => {
  const shots = new Map<string, Shot>(), of = new WeakMap<T.Texture, Shot>(), wanted: Shot[] = [], come: { s: Shot; map: ImageBitmap }[] = [];
  let open = 0, lanes = 0, begun = false, last = 0;
  const load = async (url: string, flip: boolean, priority: RequestPriority) => {
    const r = await fetch(url, { priority });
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
    if (s.shut || !s.source.data) return;
    for (const t of s.users) renderer.initTexture(t);
    s.source.data.close();
    s.shut = true;
  };
  const next = () => {
    while (lanes < LANES && wanted.length && (begun || !open)) {
      const s = wanted.shift()!;
      lanes++;
      load(file(s.url), s.flip, "low").then((map) => {
        s.full = true;
        if (s.shut) return void come.push({ s, map });
        s.source.data?.close();
        fill(s, map);
      }, console.error).finally(() => { lanes--; next(); });
    }
  };
  const start = (url: string, flip: boolean): Shot => {
    const less = brisk ? small(url) : null, s: Shot = { url, flip, source: new T.TextureSource<ImageBitmap | null>(null), users: [], full: !less, shut: false, job: Promise.resolve() };
    s.job = load(less ?? file(url), flip, "auto").then((map) => { fill(s, map); if (less) wanted.push(s); });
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
    send(t: T.Texture) { const s = of.get(t); if (s) send(s); else if (t.image) renderer.initTexture(t); },
    begin() { begun = true; next(); },
    swap(now: number) {
      if (now - last < 30) return;
      for (let room = ROOM; come.length && room > 0;) {
        const { s, map } = come.shift()!;
        room -= map.width * map.height;
        for (const t of s.users) t.dispose();
        fill(s, map);
        send(s);
        last = now;
      }
    },
    get left() { return wanted.length + lanes + come.length; },
  };
};
