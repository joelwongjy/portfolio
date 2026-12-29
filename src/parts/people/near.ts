import { file } from "../../core/files";
import * as T from "three";

import type { Ctx } from "../../core/types";
import type { Herd } from "./herd";

type Plate = { id: number; tones: Uint8Array[]; bumps: Uint8Array[]; fault?: string };
type Rack = T.DataArrayTexture & { mipmapsAutoUpdate: boolean };
type Hook = { cast: number; show: number; idle: number };

const HOOKS = 14, WIDE = [2048, 1024], CHUNK = 1 << 19, ENTER = 12, LEAVE = 17;

export const closet = (ctx: Ctx, herd: Herd, names: string[], pin: number) => {
  const reach = new Float32Array(names.length).fill(1e9), on = new Int8Array(names.length).fill(-1), hooks: Hook[] = Array.from({ length: HOOKS }, () => ({ cast: -1, show: 0, idle: 0 }));
  const shy = new Set<number>(), jobs: (() => void)[] = [], at = new T.Vector3();
  let worker: Worker | null = null, racks: [Rack, Rack] | null = null, busy = -1, last = 0;
  const rack = (w: number, format: T.PixelFormat) => {
    const t = new T.DataArrayTexture(null, w, w, HOOKS) as Rack;
    Object.assign(t, { format, type: T.UnsignedByteType, colorSpace: T.NoColorSpace, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, mipmapsAutoUpdate: false, anisotropy: 4, unpackAlignment: 1 });
    t.source.dataReady = false;
    t.needsUpdate = true;
    return t;
  };
  const lay = (to: Rack, slot: number, data: Uint8Array, w: number, y: number, h: number, level: number) => {
    const n = to.format === T.RGFormat ? 2 : 1, from = new T.DataTexture(data.subarray(y * w * n, (y + h) * w * n) as Uint8Array<ArrayBuffer>, w, h, to.format as T.PixelFormat);
    ctx.renderer.copyTextureToTexture(from, to, null, at.set(0, y, slot), 0, level);
  };
  const hang = (slot: number, p: Plate) => {
    const [tone, bump] = racks!;
    for (const [to, list, n] of [[tone, p.tones, 1], [bump, p.bumps, 2]] as const) {
      const small: number[] = [];
      list.forEach((data, level) => {
        const w = Math.sqrt(data.length / n), rows = Math.max(1, Math.floor(CHUNK / (w * n)));
        if (w <= 256) { small.push(level); return; }
        for (let y = 0; y < w; y += rows) jobs.push(() => lay(to, slot, data, w, y, Math.min(rows, w - y), level));
      });
      jobs.push(() => { for (const level of small) { const w = Math.sqrt(list[level].length / n); lay(to, slot, list[level], w, 0, w, level); } });
    }
    jobs.push(() => { hooks[slot].cast = p.id; hooks[slot].show = 0; hooks[slot].idle = 0; on[p.id] = slot; busy = -1; });
  };
  const open = () => {
    racks = [rack(WIDE[0], T.RedFormat), rack(WIDE[1], T.RGFormat)];
    herd.near.value = racks[0];
    herd.bump.value = racks[1];
    worker = new Worker(new URL("./press.ts", import.meta.url), { type: "module" });
    const drop = () => { if (busy >= 0) shy.add(busy); busy = -1; };
    worker.onerror = (e) => { e.preventDefault(); drop(); };
    worker.onmessage = ({ data }: MessageEvent<Plate>) => {
      if (data.fault || data.id !== busy) return drop();
      let slot = hooks.findIndex((h) => h.cast < 0);
      if (slot < 0) { slot = worst(); on[hooks[slot].cast] = -1; herd.slots[hooks[slot].cast].y = 0; hooks[slot].cast = -1; }
      hang(slot, data);
    };
  };
  const worst = () => hooks.reduce((m, h, i) => (h.cast !== pin && (hooks[m].cast === pin || reach[h.cast] > reach[hooks[m].cast]) ? i : m), 0);
  const seek = () => {
    let best = -1;
    for (let c = 0; c < names.length; c++) if (on[c] < 0 && !shy.has(c) && reach[c] < ENTER && (best < 0 || reach[c] < reach[best])) best = c;
    if (best < 0) return;
    if (!hooks.some((h) => h.cast < 0)) { const far = reach[hooks[worst()].cast]; if (far < LEAVE && far < reach[best] + 4) return; }
    busy = best;
    worker!.postMessage({ id: best, urls: ["d", "b"].map((k) => new URL(file(`people/near/${names[best]}.${k}.avif`), document.baseURI).href) });
  };
  const tick = (dt: number) => {
    if (!herd.sharp.value) return;
    if (!racks) open();
    reach[pin] = 0;
    const now = performance.now();
    if (jobs.length && now - last > 7) { jobs.shift()!(); last = now; }
    else if (busy < 0) seek();
    hooks.forEach((h, i) => {
      if (h.cast < 0) return;
      h.show = Math.min(1, h.show + dt * 2.2);
      herd.slots[h.cast].set(i, h.show * h.show * (3 - 2 * h.show));
    });
  };
  return { tick, clear: () => reach.fill(1e9), mark: (cast: number, d: number) => { if (d < reach[cast]) reach[cast] = d; }, idle: () => busy < 0 && !jobs.length && hooks.every((h) => h.cast < 0 || h.show === 1) };
};
