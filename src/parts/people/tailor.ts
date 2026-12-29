import { file as stamped } from "../../core/files";
import * as T from "three";

import type { Ctx } from "../../core/types";
import type { Herd } from "./herd";
import { B, BONES, tailored } from "./rig";
import type { Cast } from "./rig";

type Rail = { cast: number; base: number; all: number; idle: number };
type Worn = { row: number; cast: number; rail: number; show: number; on: boolean; d: number };
type Mark = { row: number; cast: number; d: number };

const RAILS = 24, MOST = 3, ENTER = 5.2, LEAVE = 6.4, FETCH = 8, VERTS = 10400, TRIS = 18000, STEP = 1600;
const ANCHORS = [[B.pelvis, 0.17], [B.pelvis, -0.17], [B.thighL, B.calfL], [B.thighR, B.calfR], [B.armL, B.foreL], [B.armR, B.foreR]] as const;
const LAG = [0.02, 0.02, 0.013, 0.013, 0.011, 0.011], WIDE = [0.05, 0.05, 0.03, 0.03, 0.022, 0.022];

export const breeze = (herd: Herd, cast: Cast[]) => {
  const own = new Map<number, { at: Float32Array; lag: Float32Array; pull: Float32Array; beat: number; seen: number }>(), data = herd.joints, rows = data.length / (BONES * 12);
  let turn = 0;
  const blow = (row: number, who: number, dt: number) => {
    const c = cast[who], j = herd.joints, base = (rows - 1 - Math.floor(row / 11)) * BONES * 12 + (row % 11) * 24;
    let s = own.get(row);
    if (dt <= 0 && s) return;
    const fresh = !s || turn - s.seen > 2;
    if (!s) own.set(row, (s = { at: new Float32Array(18), lag: new Float32Array(18), pull: new Float32Array(18), beat: 0, seen: 0 }));
    s.seen = turn;
    let pace = 0;
    ANCHORS.forEach(([bone, to], i) => {
      const o = (row * BONES + bone) * 12, k = i * 3, p = i < 2 ? [c.joint[bone * 3] + to, c.joint[bone * 3 + 1], c.joint[bone * 3 + 2]] : [c.joint[to * 3], c.joint[to * 3 + 1], c.joint[to * 3 + 2]];
      for (let m = 0; m < 3; m++) {
        const v = j[o + m * 4] * p[0] + j[o + m * 4 + 1] * p[1] + j[o + m * 4 + 2] * p[2] + j[o + m * 4 + 3], go = v - s.at[k + m];
        s.at[k + m] = v;
        if (fresh || Math.abs(go) > 0.6) { s.lag[k + m] = s.pull[k + m] = 0; continue; }
        const speed = go / dt, want = WIDE[i] * Math.tanh((-speed * LAG[i] * (m === 1 ? 0.7 : 1)) / WIDE[i]);
        if (i < 2 && m !== 1) pace += speed * speed;
        for (let left = Math.min(dt, 0.05); left > 0; left -= 0.0125) {
          const h = Math.min(0.0125, left);
          s.pull[k + m] += ((want - s.lag[k + m]) * 150 - s.pull[k + m] * 13) * h;
          s.lag[k + m] += s.pull[k + m] * h;
        }
        if (m === 1) s.lag[k + 1] = Math.max(-0.006, s.lag[k + 1]);
      }
    });
    s.beat = (s.beat + dt * (2 + Math.min(16, Math.sqrt(pace / 2) * 3.2))) % (Math.PI * 200);
    for (let i = 0; i < 6; i++) { for (let m = 0; m < 3; m++) data[base + i * 4 + m] = s.lag[i * 3 + m]; data[base + i * 4 + 3] = s.beat; }
  };
  return { blow, tick: () => { if (turn++ % 600 === 0) for (const [row, s] of own) if (turn - s.seen > 600) own.delete(row); } };
};

class Rack extends T.BatchedMesh {
  list: { item: number; start: number; count: number; show: number }[] = [];
  constructor(herd: Herd) {
    super(MOST * 3, 1, 1, herd.material as T.Material);
    Object.assign(this, { frustumCulled: false, perObjectFrustumCulled: false, sortObjects: false, boundingSphere: herd.boundingSphere, boundingBox: herd.boundingBox, receiveShadow: true, visible: false, _multiDrawBytesPerElement: 4 });
  }
  open() {
    const g = new T.BufferGeometry(), n = RAILS * VERTS, put = (name: string, a: T.TypedArray, size: number, unit = false) => g.setAttribute(name, new T.BufferAttribute(a, size, unit));
    put("position", new Int16Array(n * 4), 4, true);
    const nt = new T.BufferAttribute(new Int8Array(n * 4), 4, true), uv = new T.BufferAttribute(new Uint16Array(n * 2), 2, true);
    g.setAttribute("nt", nt).setAttribute("normal", nt).setAttribute("uv", uv).setAttribute("seat", uv);
    put("bone", new Uint8Array(n * 4), 4);
    put("load", new Uint8Array(n * 4), 4, true);
    put("extra", new Uint8Array(n * 4), 4, true);
    put("nap", new Int8Array(n * 4), 4, true);
    g.setIndex(new T.BufferAttribute(new Uint32Array(RAILS * TRIS * 3), 1));
    this.geometry = g;
    this.visible = true;
  }
  onBeforeRender = () => this.fill();
  private fill() {
    const self = this as unknown as { _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _indirectTexture: T.DataTexture }, ids = self._indirectTexture.image.data as unknown as Uint32Array;
    this.list.forEach((l, n) => { self._multiDrawStarts[n] = l.start * 4; self._multiDrawCounts[n] = l.count; ids[n] = l.item | (Math.max(1, Math.round(l.show * 255)) << 12); });
    self._multiDrawCount = this.list.length;
    self._indirectTexture.needsUpdate = true;
  }
}

export const wardrobe = (herd: Herd, cast: Cast[], plain: Set<string>, wind: ReturnType<typeof breeze>) => {
  const rails: Rail[] = Array.from({ length: RAILS }, () => ({ cast: -1, base: 0, all: 0, idle: 0 })), marks: Mark[] = [], worn: Worn[] = [], jobs: (() => void)[] = [], shy = new Set<number>(cast.flatMap((c, i) => (plain.has(c.name) ? [i] : []))), items = new Map<number, number>();
  const rack = new Rack(herd);
  let busy = -1, last = 0;
  const load = async (who: number, rail: number) => {
    busy = who;
    rails[rail].cast = -1;
    try {
      const r = await fetch(stamped(`people/cloth/${cast[who].name}.bin`));
      if (!r.ok) throw new Error(`${r.status}`);
      const file = await r.arrayBuffer();
      jobs.push(() => {
        const { verts, base, all, rows, index } = tailored(file), g = rack.geometry, at = rail * VERTS;
        if (verts > VERTS || all > TRIS) throw new Error("big");
        const lay = (name: string, word: number, per: number) => {
          const a = g.getAttribute(name) as T.BufferAttribute, to = new Uint32Array(a.array.buffer), wide = 4 / a.array.BYTES_PER_ELEMENT;
          return (from: number, n: number) => {
            for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) to[(at + from + i) * per + k] = rows[(from + i) * 8 + word + k];
            a.addUpdateRange((at + from) * per * wide, n * per * wide);
            a.needsUpdate = true;
          };
        };
        const all_ = [lay("position", 0, 2), lay("nt", 2, 1), lay("uv", 3, 1), lay("bone", 4, 1), lay("load", 5, 1), lay("extra", 6, 1), lay("nap", 7, 1)];
        for (let v = 0; v < verts; v += STEP) jobs.push(() => all_.forEach((f) => f(v, Math.min(STEP, verts - v))));
        const ix = g.index!, start = rail * TRIS * 3;
        for (let i = 0; i < index.length; i += STEP * 12) jobs.push(() => {
          const n = Math.min(STEP * 12, index.length - i), to = ix.array as Uint32Array;
          for (let k = 0; k < n; k++) to[start + i + k] = index[i + k] + at;
          ix.addUpdateRange(start + i, n);
          ix.needsUpdate = true;
        });
        jobs.push(() => { Object.assign(rails[rail], { cast: who, base, all, idle: 0 }); busy = -1; });
      });
    } catch { shy.add(who); busy = -1; }
  };
  const seek = () => {
    const near = [...marks].sort((a, b) => a.d - b.d).filter((m, i, l) => m.d < FETCH && l.findIndex((o) => o.cast === m.cast) === i).slice(0, RAILS), want = near.find((m) => !shy.has(m.cast) && !rails.some((r) => r.cast === m.cast));
    if (!want) return;
    let best = rails.findIndex((r) => r.cast < 0);
    if (best < 0) best = rails.reduce((b, r, i) => (worn.some((w) => w.rail === i) || near.some((m) => m.cast === r.cast) ? b : b < 0 || r.idle > rails[b].idle ? i : b), -1);
    if (best >= 0) void load(want.cast, best);
  };
  const tick = (dt: number, jump: boolean) => {
    if (!herd.sharp.value) return;
    if (!rack.visible) rack.open();
    const now = performance.now();
    if (jobs.length) { if (now - last > 7) { try { jobs.shift()!(); } catch { if (busy >= 0) shy.add(busy); busy = -1; jobs.length = 0; } last = now; } }
    else if (busy < 0) seek();
    for (const r of rails) r.idle += dt;
    for (const w of worn) w.on = false;
    for (const m of marks.sort((a, b) => a.d - b.d)) {
      const w = worn.find((o) => o.row === m.row), rail = rails.findIndex((r) => r.cast === m.cast);
      if (rail < 0 || m.d > (w ? LEAVE : ENTER)) continue;
      if (w) { w.d = m.d; w.on = true; continue; }
      if (worn.length < MOST) worn.push({ ...m, rail, show: jump ? 1 : 0, on: true });
    }
    if (worn.length === MOST) {
      const far = worn.reduce((a, b) => (b.d > a.d ? b : a));
      if (marks.some((m) => m.d < far.d - 1 && m.d < ENTER && !worn.some((w) => w.row === m.row) && rails.some((r) => r.cast === m.cast))) far.on = false;
    }
    herd.worn.clear();
    rack.list.length = 0;
    for (let i = worn.length - 1; i >= 0; i--) {
      const w = worn[i], r = rails[w.rail];
      w.show = Math.min(1, Math.max(0, w.show + (w.on ? dt : -dt) * 3));
      if (jump && !w.on) w.show = 0;
      if (herd.seen[w.row] !== 0 || (w.show <= 0 && !w.on)) { worn.splice(i, 1); continue; }
      if (w.show <= 0) continue;
      let item = items.get(w.row);
      if (item === undefined) items.set(w.row, (item = herd.items.findIndex((it) => it.person === w.row)));
      r.idle = 0;
      const at = item * 44 + 24, cut = herd.rows[at] < 0.98 || herd.rows[at + 1] < 0.98;
      herd.worn.set(item, w.show);
      rack.list.push({ item, start: w.rail * TRIS * 3, count: (cut ? r.all : r.base) * 3, show: w.show });
      wind.blow(w.row, w.cast, dt);
    }
  };
  return { rack, tick, clear: () => { marks.length = 0; }, mark: (row: number, who: number, d: number) => { if (d < FETCH && !shy.has(who)) marks.push({ row, cast: who, d }); }, idle: () => busy < 0 && !jobs.length && worn.every((w) => !w.on || w.show === 1), worn, rails };
};
