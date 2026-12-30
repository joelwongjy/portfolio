import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import { settle, tread as step } from "./plant";
import type { Plant, Shoe, Sole, Tread } from "./plant";

type Slice = [number, number];
export type Packed = { tris: number; verts: number; v: Slice; i: Slice };
export type Cast = {
  name: string; female: boolean; child: boolean; old: boolean; sleeve: number; hem: number; one: boolean; scarf: boolean; cap: boolean; tall: number; back: number;
  hat: number[]; hair: number; lums: number[]; colour: number[][]; skin: number[]; lods: Packed[]; straps: Packed; sling: Packed; eye: number[]; rest: number[]; joint: number[]; ib: Slice; bind: Float32Array;
};
export type Clip = { name: string; frames: number; time: number; stride: number; hip: number; q: Slice; r: Slice; quat: Float32Array; root: Float32Array; once?: boolean; go?: number[]; join?: number; pace?: number; feet?: number[]; plant?: number[]; beat?: number };
/** a foot: where the ball of it was put down and which way it points, how far that is from where the recording has it, and a small step if it has to move */
export type Foot = { on: boolean; x: number; z: number; a: number; ox: number; oz: number; oa: number; step: number; fx: number; fz: number; fa: number; up?: number };
export type Feet = { l: Foot; r: Foot; still: boolean; down?: number };
export type Mesh = { verts: number; words: Uint32Array; index: Uint32Array; nap?: Uint32Array };

export const B = { root: 0, pelvis: 1, spine: 2, spine1: 3, chest: 4, neck: 5, head: 6, armL: 8, foreL: 9, handL: 10, armR: 12, foreR: 13, handR: 14, thighL: 15, calfL: 16, footL: 17, toeL: 18, thighR: 19, calfR: 20, footR: 21, toeR: 22 };
export const BONES = 23;
const ARM_L = [7, 8, 9, 10];
const ARM_R = [11, 12, 13, 14];

export type Reach = { side: 1 | -1; x: number; y: number; z: number; w: number; turn?: number; bar?: number[]; fwd?: number[]; aim?: number; cock?: number; hold?: number[]; knee?: boolean };
export type Perch = { hip: number[]; back: number; feet: number[][] };
export type Pose = {
  perch: Perch | null;
  cast: Cast; x: number; y: number; z: number; yaw: number; size: number;
  a: Clip; pa: number; b: Clip | null; pb: number; mix: number;
  arms: Clip | null; pArms: number; armsMix: number; armsSide: number;
  look: number; nod: number; lean: number; bob: number; seat: number | null; kerb: number; knees: number; slump: number; tilt: number; up: number;
  reach: Reach[];
  ground?: ((x: number, z: number) => number) | null;
  tread?: ((x: number, z: number) => number) | null;
  drop?: number;
  sink?: number;
  plant?: Plant | null;
  /** a third movement over the other two; whole: it also says where the middle of the body is, turns: it never does */
  c?: Clip | null; pc?: number; cMix?: number; whole?: boolean; turns?: boolean;
  /** feet that stay where they were put down */
  feet?: Feet | null; plantL?: number; plantR?: number; liftL?: number; liftR?: number; dt?: number; shift?: number;
};

/** More frames between the recorded ones, on a curve through them instead of straight lines from one to the next. */
const finer = (c: Clip, by: number) => {
  const { frames: n } = c, q = c.quat, r = c.root, quat = new Float32Array(n * by * BONES * 4), root = new Float32Array(n * by * 3), at = [0, 0, 0, 0], sign = [1, 1, 1, 1];
  for (let f = 0; f < n; f++) {
    const [a, b, d, e] = [(f + n - 1) % n, f, (f + 1) % n, (f + 2) % n];
    for (let k = 0; k < by; k++) {
      const t = k / by, t2 = t * t, t3 = t2 * t, w = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2], o = (f * by + k) * 3;
      for (let m = 0; m < 3; m++) root[o + m] = r[a * 3 + m] * w[0] + r[b * 3 + m] * w[1] + r[d * 3 + m] * w[2] + r[e * 3 + m] * w[3];
      for (let m = 0; m < BONES; m++) {
        at[0] = (a * BONES + m) * 4; at[1] = (b * BONES + m) * 4; at[2] = (d * BONES + m) * 4; at[3] = (e * BONES + m) * 4;
        for (let j = 0; j < 4; j++) sign[j] = q[at[1]] * q[at[j]] + q[at[1] + 1] * q[at[j] + 1] + q[at[1] + 2] * q[at[j] + 2] + q[at[1] + 3] * q[at[j] + 3] < 0 ? -1 : 1;
        const i = ((f * by + k) * BONES + m) * 4;
        for (let j = 0; j < 4; j++) quat[i + j] = q[at[0] + j] * w[0] * sign[0] + q[at[1] + j] * w[1] + q[at[2] + j] * w[2] * sign[2] + q[at[3] + j] * w[3] * sign[3];
        const l = 1 / Math.hypot(quat[i], quat[i + 1], quat[i + 2], quat[i + 3]); for (let j = 0; j < 4; j++) quat[i + j] *= l;
      }
    }
  }
  Object.assign(c, { frames: n * by, quat, root });
};
const SWAP = [0, 1, 2, 3, 4, 5, 6, 11, 12, 13, 14, 7, 8, 9, 10, 19, 20, 21, 22, 15, 16, 17, 18];
const LAID = [-0.5, -0.5, -0.5, 0.5], back = (q: ArrayLike<number>) => [-q[0], -q[1], -q[2], q[3]], over = (q: ArrayLike<number>) => [q[0], -q[1], -q[2], q[3]];
const times = (a: ArrayLike<number>, b: ArrayLike<number>) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
/** The same movement as a mirror has it: left for right. */
export const mirrored = (c: Clip): Clip => {
  const quat = new Float32Array(c.quat.length), root = c.root.slice(), n = c.frames;
  for (let f = 0; f < n; f++) { root[f * 3] *= -1; for (let b = 0; b < BONES; b++) { const i = (f * BONES + b) * 4, j = (f * BONES + SWAP[b]) * 4; quat[i] = -c.quat[j]; quat[i + 1] = -c.quat[j + 1]; quat[i + 2] = c.quat[j + 2]; quat[i + 3] = c.quat[j + 3]; }
    // the first two bones lie another way round: their mirror runs through the world, not through the bone
    const o = f * BONES * 4, r = c.quat.subarray(o, o + 4), w = times(r, c.quat.subarray(o + 4, o + 8)), r2 = times(over(times(r, back(LAID))), LAID), base = times(LAID, LAID), w2 = times(over(times(w, back(base))), base);
    quat.set(r2, o); quat.set(times(back(r2), w2), o + 4); }
  const p = c.plant, plant = p && [p[2], p[3], p[0], p[1]], mid = (a: number, b: number) => { const l = b - a - Math.floor(b - a); return (a + l / 2) % 1; };
  return { ...c, quat, root, plant, beat: plant && mid(plant[0], plant[1]), feet: c.feet && [...c.feet.slice(c.feet.length / 2), ...c.feet.slice(0, c.feet.length / 2)], go: c.go?.map((v, i) => (i % 3 === 1 ? v : -v)), join: c.join === undefined ? undefined : (c.join + 0.5) % 1 };
};
const fill = (buffer: ArrayBuffer, base: number, c: Clip) => {
  const q = new Int16Array(buffer, base + c.q[0], c.q[1]);
  c.quat = Float32Array.from(q, (v) => v / 32767);
  c.root = new Float32Array(buffer, base + c.r[0], c.r[1]);
};
/** the recorded starts, stops, turns and ways of walking, tools/people-motion.mjs */
export const moves = (buffer: ArrayBuffer): Clip[] => {
  const size = new Uint32Array(buffer, 0, 1)[0], { clips } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as { clips: (Omit<Clip, "feet"> & { feet?: string | number[] })[] };
  for (const c of clips) { fill(buffer, 4 + size, c as Clip); if (typeof c.feet === "string") c.feet = [...c.feet.replace("|", "")].map(Number); if (!c.stride) c.once = true; }
  return clips as Clip[];
};

export function unpack(buffer: ArrayBuffer, by = 1) {
  const size = new Uint32Array(buffer, 0, 1)[0];
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as { parents: number[]; clips: Clip[]; cast: Cast[] };
  const base = 4 + size;
  // standing about is stored at nine frames a second, a step at twenty
  for (const c of meta.clips) { fill(buffer, base, c); if (by > 1) finer(c, c.stride ? 2 : by); }
  for (const c of meta.cast) c.bind = new Float32Array(buffer, base + c.ib[0], c.ib[1]);
  const mesh = (p: Packed): Mesh => {
    const v = new Uint8Array(p.verts * 28);
    MeshoptDecoder.decodeVertexBuffer(v, p.verts, 28, new Uint8Array(buffer, base + p.v[0], p.v[1]));
    const i = new Uint8Array(p.tris * 12);
    MeshoptDecoder.decodeIndexBuffer(i, p.tris * 3, 4, new Uint8Array(buffer, base + p.i[0], p.i[1]));
    return { verts: p.verts, words: new Uint32Array(v.buffer), index: new Uint32Array(i.buffer) };
  };
  return { ...meta, mesh };
}

export const tailored = (buffer: ArrayBuffer) => {
  const [verts, base, all, v, i] = new Uint32Array(buffer, 0, 5), raw = new Uint8Array(verts * 32), index = new Uint8Array(all * 12);
  MeshoptDecoder.decodeVertexBuffer(raw, verts, 32, new Uint8Array(buffer, 20, v));
  MeshoptDecoder.decodeIndexBuffer(index, all * 3, 4, new Uint8Array(buffer, 20 + v, i));
  return { verts, base, all, rows: new Uint32Array(raw.buffer), index: new Uint32Array(index.buffer) };
};
export const sewn = (buffer: ArrayBuffer): Mesh => {
  const { verts, rows, index } = tailored(buffer), words = new Uint32Array(verts * 7), nap = new Uint32Array(verts);
  for (let i = 0; i < verts; i++) { for (let k = 0; k < 7; k++) words[i * 7 + k] = rows[i * 8 + k]; nap[i] = rows[i * 8 + 7]; }
  return { verts, words, index, nap };
};

export function solver(parents: number[], flat: Clip) {
  const lq = new Float32Array(BONES * 4);
  const wq = new Float32Array(BONES * 4);
  const wp = new Float32Array(BONES * 3);
  const root = new Float32Array(3);
  const soles = new Float32Array(BONES * 4);

  const mul = (o: Float32Array, i: number, ax: number, ay: number, az: number, aw: number, bx: number, by: number, bz: number, bw: number) => {
    o[i] = aw * bx + ax * bw + ay * bz - az * by;
    o[i + 1] = aw * by - ax * bz + ay * bw + az * bx;
    o[i + 2] = aw * bz + ax * by - ay * bx + az * bw;
    o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
  };
  const sample = (c: Clip, phase: number, w: number, bones: number[] | null, set = 0) => {
    const t = c.once ? Math.min(1, Math.max(0, phase)) * (c.frames - 1) : (phase - Math.floor(phase)) * c.frames;
    const f = Math.min(c.frames - 1, Math.floor(t));
    const g = c.once ? Math.min(c.frames - 1, f + 1) : (f + 1) % c.frames;
    const k = t - f;
    const q = c.quat;
    const n = bones ? bones.length : BONES;
    for (let m = 0; m < n; m++) {
      const b = bones ? bones[m] : m;
      const i = (f * BONES + b) * 4;
      const j = (g * BONES + b) * 4;
      const s = q[i] * q[j] + q[i + 1] * q[j + 1] + q[i + 2] * q[j + 2] + q[i + 3] * q[j + 3] < 0 ? -k : k;
      let x = q[i] * (1 - k) + q[j] * s;
      let y = q[i + 1] * (1 - k) + q[j + 1] * s;
      let z = q[i + 2] * (1 - k) + q[j + 2] * s;
      let v = q[i + 3] * (1 - k) + q[j + 3] * s;
      const o = b * 4;
      if (w < 1) {
        const l = Math.hypot(x, y, z, v) || 1;
        const h = ((lq[o] * x + lq[o + 1] * y + lq[o + 2] * z + lq[o + 3] * v < 0 ? -1 : 1) * w) / l;
        x = lq[o] * (1 - w) + x * h;
        y = lq[o + 1] * (1 - w) + y * h;
        z = lq[o + 2] * (1 - w) + z * h;
        v = lq[o + 3] * (1 - w) + v * h;
      }
      const l = 1 / Math.sqrt(x * x + y * y + z * z + v * v);
      lq[o] = x * l;
      lq[o + 1] = y * l;
      lq[o + 2] = z * l;
      lq[o + 3] = v * l;
    }
    if (bones || set === 1) return;
    const r = c.root;
    for (let m = 0; m < 3; m++) {
      const v = (r[f * 3 + m] * (1 - k) + r[g * 3 + m] * k) / (m === 1 ? c.hip : 0.91);
      root[m] = w < 1 && set < 2 ? root[m] * (1 - w) + v * w : v;
    }
  };
  const rotate = (b: number, x: number, y: number, z: number, o: Float32Array) => {
    const i = b * 4;
    const [qx, qy, qz, qw] = [wq[i], wq[i + 1], wq[i + 2], wq[i + 3]];
    const tx = 2 * (qy * z - qz * y);
    const ty = 2 * (qz * x - qx * z);
    const tz = 2 * (qx * y - qy * x);
    o[0] = x + qw * tx + qy * tz - qz * ty;
    o[1] = y + qw * ty + qz * tx - qx * tz;
    o[2] = z + qw * tz + qx * ty - qy * tx;
  };
  const tmp = new Float32Array(4);
  const spin = (b: number, x: number, y: number, z: number, w: number) => {
    const i = b * 4;
    mul(tmp, 0, x, y, z, w, wq[i], wq[i + 1], wq[i + 2], wq[i + 3]);
    wq.set(tmp, i);
  };
  const follow = (b: number, p: Pose) => {
    const a = parents[b];
    rotate(a, p.cast.rest[b * 3] * p.size, p.cast.rest[b * 3 + 1] * p.size, p.cast.rest[b * 3 + 2] * p.size, tmp);
    wp[b * 3] = wp[a * 3] + tmp[0];
    wp[b * 3 + 1] = wp[a * 3 + 1] + tmp[1];
    wp[b * 3 + 2] = wp[a * 3 + 2] + tmp[2];
  };
  const swing = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, bones: number[]) => {
    const la = Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1;
    let x = ay * bz - az * by;
    let y = az * bx - ax * bz;
    let z = ax * by - ay * bx;
    let w = la + ax * bx + ay * by + az * bz;
    const l = Math.hypot(x, y, z, w);
    if (l < 1e-6) return;
    x /= l;
    y /= l;
    z /= l;
    w /= l;
    for (const b of bones) spin(b, x, y, z, w);
  };
  const ik = (a: number, b: number, c: number, tx: number, ty: number, tz: number, px: number, py: number, pz: number, w: number, p: Pose, most = 0.985) => {
    const [A, M, C] = [a * 3, b * 3, c * 3];
    tx = wp[C] + (tx - wp[C]) * w;
    ty = wp[C + 1] + (ty - wp[C + 1]) * w;
    tz = wp[C + 2] + (tz - wp[C + 2]) * w;
    const l1 = Math.hypot(wp[M] - wp[A], wp[M + 1] - wp[A + 1], wp[M + 2] - wp[A + 2]);
    const l2 = Math.hypot(wp[C] - wp[M], wp[C + 1] - wp[M + 1], wp[C + 2] - wp[M + 2]);
    let [dx, dy, dz] = [tx - wp[A], ty - wp[A + 1], tz - wp[A + 2]];
    const raw = Math.hypot(dx, dy, dz) || 1;
    const d = Math.min(raw, (l1 + l2) * most);
    dx /= raw;
    dy /= raw;
    dz /= raw;
    const [ex, ey, ez] = [wp[M] - wp[A], wp[M + 1] - wp[A + 1], wp[M + 2] - wp[A + 2]];
    px = px * w + (ex / l1) * (1 - w);
    py = py * w + (ey / l1) * (1 - w);
    pz = pz * w + (ez / l1) * (1 - w);
    const dot = px * dx + py * dy + pz * dz;
    px -= dx * dot;
    py -= dy * dot;
    pz -= dz * dot;
    const pl = Math.hypot(px, py, pz) || 1;
    const k = (l1 * l1 + d * d - l2 * l2) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) / pl;
    const [mx, my, mz] = [dx * k + px * h, dy * k + py * h, dz * k + pz * h];
    swing(ex, ey, ez, mx, my, mz, [a, b, c]);
    follow(b, p);
    follow(c, p);
    swing(wp[C] - wp[M], wp[C + 1] - wp[M + 1], wp[C + 2] - wp[M + 2], wp[A] + dx * d - wp[M], wp[A + 1] + dy * d - wp[M + 1], wp[A + 2] + dz * d - wp[M + 2], [b, c]);
    follow(c, p);
  };

  const pin = (f: Foot, planted: boolean, still: boolean, busy: boolean, tx: number, tz: number, yaw: number, size: number, dt: number) => {
    if (f.step >= 0) {     // on its way to where the pose wants it
      f.step += dt / 0.36;
      if (f.step >= 1) { f.step = -1; f.on = true; f.x = tx; f.z = tz; f.a = yaw; f.ox = f.oz = f.oa = 0; return 0; }
      const k = 1 - f.step * f.step * (3 - 2 * f.step), d = f.fa - yaw;
      f.ox = (f.fx - tx) * k; f.oz = (f.fz - tz) * k; f.oa = (d - 2 * Math.PI * Math.round(d / 2 / Math.PI)) * k;
      return Math.sin(Math.PI * f.step) * 0.05 * size;
    }
    if (!planted) { f.on = false; const k = Math.exp(-dt * 9); f.ox *= k; f.oz *= k; f.oa *= k; return 0; }
    if (!f.on) { f.on = true; f.x = tx + f.ox; f.z = tz + f.oz; f.a = yaw + f.oa; }
    const d = f.a - yaw; f.ox = f.x - tx; f.oz = f.z - tz; f.oa = d - 2 * Math.PI * Math.round(d / 2 / Math.PI);
    const off = Math.hypot(f.ox, f.oz);
    if (off > 0.7) { f.on = false; f.ox = f.oz = f.oa = 0; }     // they were put somewhere else
    else if (still ? (off > 0.075 || Math.abs(f.oa) > 0.32) && !busy : off > 0.3 * size || Math.abs(f.oa) > 1.1) { f.step = 0; f.fx = f.x; f.fz = f.z; f.fa = f.a; f.on = false; }
    return 0;
  };
  const kept = new Float32Array(16), LEGS = [B.thighL, B.calfL, B.footL, B.toeL, B.thighR, B.calfR, B.footR, B.toeR], goal = new Float32Array(8);
  /** The feet stay where they were put down while the body goes on over them; standing, they are moved one at a time. */
  const tread = (p: Pose) => {
    const F = p.feet!, dt = p.dt ?? 0, shift = p.shift ?? 0, s = p.size, [cx, sx] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    let any = Math.abs(shift) > 5e-4, down = 0;
    for (let i = 0; i < 2; i++) {
      const f = i ? F.r : F.l, o = i ? F.l : F.r, foot = LEGS[i * 4 + 2], toe = LEGS[i * 4 + 3], tx = wp[toe * 3], tz = wp[toe * 3 + 2], up = pin(f, Boolean(i ? p.plantR : p.plantL), F.still, o.step >= 0, tx, tz, p.yaw, s, dt) + (f.up = (f.up ?? 0) + (((i ? p.liftR : p.liftL) ?? 0) - (f.up ?? 0)) * (1 - Math.exp(-dt * 16)));
      const [c, n] = [Math.cos(f.oa), Math.sin(f.oa)], ax = wp[foot * 3] - tx, az = wp[foot * 3 + 2] - tz;
      goal[i * 4] = tx + f.ox + ax * c + az * n; goal[i * 4 + 1] = wp[foot * 3 + 1] + up; goal[i * 4 + 2] = tz + f.oz - ax * n + az * c; goal[i * 4 + 3] = f.oa;
      if (Math.abs(f.ox) + Math.abs(f.oz) + Math.abs(f.oa) * 0.1 + up > 4e-4) any = true;
    }
    if (!any && !(F.down! > 4e-4)) return;
    // the middle goes out over one leg, and down if a foot would not reach
    const mx = shift * cx, mz = -shift * sx;
    for (let i = 0; i < 2; i++) {
      const t = LEGS[i * 4] * 3, l = (Math.hypot(wp[t + 3] - wp[t], wp[t + 4] - wp[t + 1], wp[t + 5] - wp[t + 2]) + Math.hypot(wp[t + 6] - wp[t + 3], wp[t + 7] - wp[t + 4], wp[t + 8] - wp[t + 5])) * 0.998, h = Math.hypot(goal[i * 4] - wp[t] - mx, goal[i * 4 + 2] - wp[t + 2] - mz), v = wp[t + 1] - goal[i * 4 + 1];
      if ((i ? F.r : F.l).on && h < l) down = Math.max(down, v - Math.sqrt(l * l - h * h));
    }
    const was = F.down ?? 0; down = Math.min(down, 0.05 * s); down = F.down = was + (down - was) * (1 - Math.exp(-dt * (down > was ? 30 : 7)));
    for (let b = 0; b < BONES; b++) { wp[b * 3] += mx; wp[b * 3 + 1] -= down; wp[b * 3 + 2] += mz; }
    for (let i = 0; i < 2; i++) {
      const [t, c, f, toe] = [LEGS[i * 4], LEGS[i * 4 + 1], LEGS[i * 4 + 2], LEGS[i * 4 + 3]], a = goal[i * 4 + 3] / 2, [sa, ca] = [Math.sin(a), Math.cos(a)];
      for (let k = 0; k < 4; k++) { kept[k] = wq[f * 4 + k]; kept[4 + k] = wq[toe * 4 + k]; }
      // the knee goes on bending the way the recording bends it: out from the line between hip and ankle
      const [lx, ly, lz, kx, ky, kz] = [wp[f * 3] - wp[t * 3], wp[f * 3 + 1] - wp[t * 3 + 1], wp[f * 3 + 2] - wp[t * 3 + 2], wp[c * 3] - wp[t * 3], wp[c * 3 + 1] - wp[t * 3 + 1], wp[c * 3 + 2] - wp[t * 3 + 2]], on = (kx * lx + ky * ly + kz * lz) / (lx * lx + ly * ly + lz * lz || 1), turn = p.yaw + goal[i * 4 + 3] * 0.5;
      ik(t, c, f, goal[i * 4], goal[i * 4 + 1], goal[i * 4 + 2], kx - lx * on + Math.sin(turn) * 0.02, ky - ly * on, kz - lz * on + Math.cos(turn) * 0.02, 1, p, 0.9995);
      mul(wq, f * 4, 0, sa, 0, ca, kept[0], kept[1], kept[2], kept[3]);
      mul(wq, toe * 4, 0, sa, 0, ca, kept[4], kept[5], kept[6], kept[7]);
      follow(toe, p);
    }
  };

  const chain = (p: Pose, sy: number, cy: number) => {
    const lift = p.cast.rest[1];
    const s = p.size;
    for (let b = 0; b < BONES; b++) {
      const i = b * 4;
      const a = parents[b];
      if (a < 0) {
        mul(wq, i, 0, sy, 0, cy, lq[i], lq[i + 1], lq[i + 2], lq[i + 3]);
        const [rx, rz] = [root[0] * lift * s, root[2] * lift * s];
        const [sn, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
        wp[0] = p.x + rx * cs + rz * sn;
        wp[1] = (p.seat === null ? p.y + root[1] * lift * s : p.seat + 0.1 * s) + p.bob;
        wp[2] = p.z - rx * sn + rz * cs;
      } else {
        const j = a * 4;
        mul(wq, i, wq[j], wq[j + 1], wq[j + 2], wq[j + 3], lq[i], lq[i + 1], lq[i + 2], lq[i + 3]);
        follow(b, p);
      }
      if (p.lean && (b === B.spine || (p.kerb === 0 && (b === B.thighL || b === B.thighR) && a === B.spine))) {
        const h = b === B.spine ? p.lean / 2 : -p.lean / 2;
        spin(b, Math.cos(p.yaw) * Math.sin(h), 0, -Math.sin(p.yaw) * Math.sin(h), Math.cos(h));
      }
      if (p.slump && (b === B.spine1 || b === B.chest || b === B.neck || b === B.head)) {
        const h = (p.slump * (b === B.spine1 ? 0.35 : b === B.chest ? 0.45 : b === B.neck ? 0.3 : -0.95)) / 2;
        spin(b, Math.cos(p.yaw) * Math.sin(h), 0, -Math.sin(p.yaw) * Math.sin(h), Math.cos(h));
      }
      if (p.tilt && (b === B.spine || b === B.chest || b === B.head)) {
        const h = (p.tilt * (b === B.spine ? 0.6 : b === B.chest ? 0.5 : -0.6)) / 2;
        spin(b, Math.sin(p.yaw) * Math.sin(h), 0, Math.cos(p.yaw) * Math.sin(h), Math.cos(h));
      }
      if (p.up && (b === B.chest || b === B.neck || b === B.head)) {
        const h = (-p.up * (b === B.chest ? 0.2 : 0.4)) / 2;
        spin(b, Math.cos(p.yaw) * Math.sin(h), 0, -Math.sin(p.yaw) * Math.sin(h), Math.cos(h));
      }
      if (p.look && (b === B.chest || b === B.neck || b === B.head)) {
        const h = (p.look * (b === B.chest ? 0.16 : b === B.neck ? 0.34 : 0.5)) / 2;
        spin(b, 0, Math.sin(h), 0, Math.cos(h));
      }
      if (p.nod && b === B.head) {
        const h = p.nod / 2;
        const yaw = p.yaw + p.look;
        spin(b, Math.cos(yaw) * Math.sin(h), 0, -Math.sin(yaw) * Math.sin(h), Math.cos(h));
      }
    }
  };
  const rests = new Map<Cast, number[][]>();
  const eased = (c: Cast) => {
    let r = rests.get(c);
    if (r) return r;
    const turned = (b: number) => {
      const m = c.bind.subarray(b * 16, b * 16 + 16), [m00, m10, m20, m01, m11, m21, m02, m12, m22] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];
      return quat([m00, m10, m20], [m01, m11, m21], [m02, m12, m22]);
    };
    const times = (a: number[], b: number[]) => { const o = new Float32Array(4); mul(o, 0, a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3]); return [...o]; };
    r = [[B.foreL, B.handL], [B.foreR, B.handR]].map(([f, h]) => { const q = turned(h); return times(turned(f), [-q[0], -q[1], -q[2], q[3]]); });
    rests.set(c, r);
    return r;
  };
  const quat = (x: number[], y: number[], z: number[]) => {
    const t = x[0] + y[1] + z[2];
    if (t > 0) { const s = 2 * Math.sqrt(t + 1); return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    if (x[0] > y[1] && x[0] > z[2]) { const s = 2 * Math.sqrt(1 + x[0] - y[1] - z[2]); return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    if (y[1] > z[2]) { const s = 2 * Math.sqrt(1 + y[1] - x[0] - z[2]); return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    const s = 2 * Math.sqrt(1 + z[2] - x[0] - y[1]);
    return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  };
  const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const over = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const elbow = (a: number, e: number, h: number, t: number[], pole: number[]) => {
    const [A, M, C] = [a * 3, e * 3, h * 3], l1 = Math.hypot(wp[M] - wp[A], wp[M + 1] - wp[A + 1], wp[M + 2] - wp[A + 2]), l2 = Math.hypot(wp[C] - wp[M], wp[C + 1] - wp[M + 1], wp[C + 2] - wp[M + 2]), to = [t[0] - wp[A], t[1] - wp[A + 1], t[2] - wp[A + 2]], d = Math.min(Math.hypot(...to) || 1, (l1 + l2) * 0.985), n = norm(to), dot = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2], side = norm(pole.map((v, i) => v - n[i] * dot)), k = (l1 * l1 + d * d - l2 * l2) / (2 * d), up = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    return [0, 1, 2].map((i) => wp[A + i] + n[i] * k + side[i] * up);
  };
  const grasp = (r: Reach, a: number, e: number, h: number, pole: number[], p: Pose) => {
    const at = [r.x, r.y, r.z], z = norm(r.bar!.map((v) => v * -r.side)), [gx, gy] = r.hold!, cock = r.cock ?? 0.3, aim = r.aim ?? 0;
    let [f, n, wrist] = [[0, 0, 0], [0, 0, 0], at];
    for (let i = 0; i < 3; i++) {
      const m = elbow(a, e, h, wrist, pole), way = norm([0, 1, 2].map((k) => wrist[k] - m[k])), to = r.fwd ? norm(way.map((v, k) => v * (1 - aim) + r.fwd![k] * aim)) : way, dot = to[0] * z[0] + to[1] * z[1] + to[2] * z[2], flat = norm(to.map((v, k) => v - z[k] * dot)), down = over(z, flat);
      f = flat.map((v, k) => v * Math.cos(cock) - down[k] * Math.sin(cock));
      n = over(z, f);
      wrist = [0, 1, 2].map((k) => at[k] - (f[k] * gx + n[k] * gy) * p.size);
    }
    return { wrist, turn: quat(f, n, z) };
  };
  const twist = (r: Reach, e: number, h: number, to: number[], w: number, p: Pose) => {
    const i = h * 4, j = e * 4, s = wq[i] * to[0] + wq[i + 1] * to[1] + wq[i + 2] * to[2] + wq[i + 3] * to[3] < 0 ? -w : w;
    const q = [0, 1, 2, 3].map((k) => wq[i + k] * (1 - w) + to[k] * s), l = Math.hypot(...q) || 1;
    for (let k = 0; k < 4; k++) wq[i + k] = q[k] / l;
    const rel = eased(p.cast)[r.side > 0 ? 0 : 1];
    mul(tmp, 0, wq[j], wq[j + 1], wq[j + 2], wq[j + 3], rel[0], rel[1], rel[2], rel[3]);
    const [nx, ny, nz, nw] = [-tmp[0], -tmp[1], -tmp[2], tmp[3]];
    mul(tmp, 0, wq[i], wq[i + 1], wq[i + 2], wq[i + 3], nx, ny, nz, nw);
    const d = norm([0, 1, 2].map((k) => wp[h * 3 + k] - wp[e * 3 + k]));
    let a = 2 * Math.atan2(tmp[0] * d[0] + tmp[1] * d[1] + tmp[2] * d[2], tmp[3]);
    a -= Math.PI * 2 * Math.round(a / (Math.PI * 2));
    a *= 0.25;
    spin(e, d[0] * Math.sin(a), d[1] * Math.sin(a), d[2] * Math.sin(a), Math.cos(a));
  };
  const shoes = new Map<Cast, [Shoe, Shoe]>();
  const shod = (c: Cast) => {
    let s = shoes.get(c);
    if (s) return s;
    const into = (b: number, x: number, z: number) => { const m = b * 16, i = c.bind; return [0, 1, 2].map((k) => i[m + k] * x + i[m + 8 + k] * z + i[m + 12 + k]); };
    s = [[B.footL, B.toeL], [B.footR, B.toeR]].map(([f, t]) => {
      const [fx, fz, tx, tz] = [c.joint[f * 3], c.joint[f * 3 + 2], c.joint[t * 3], c.joint[t * 3 + 2]], l = Math.hypot(tx - fx, tz - fz) || 1, [ux, uz] = [(tx - fx) / l, (tz - fz) / l];
      return { heel: into(f, fx - ux * 0.05, fz - uz * 0.05), ball: into(f, tx, tz), tip: into(t, tx + ux * 0.07, tz + uz * 0.07) };
    }) as [Shoe, Shoe];
    shoes.set(c, s);
    return s;
  };
  const LIMBS = [[B.thighL, B.calfL, B.footL, B.toeL], [B.thighR, B.calfR, B.footR, B.toeR]], bare = (): Sole => ({ at: [0, 0, 0], heel: [0, 0, 0], ball: [0, 0, 0], tip: [0, 0, 0], floor: 0 });
  const under: [Sole, Sole] = [bare(), bare()], put: [Tread, Tread] = [{ x: 0, y: 0, z: 0, turn: 0 }, { x: 0, y: 0, z: 0, turn: 0 }], held = new Float32Array(8);
  const stand = (p: Pose) => {
    const plant = p.plant!, cast = shod(p.cast), dt = p.dt ?? 1 / 60;
    LIMBS.forEach(([, , f, toe], i) => {
      const s = under[i];
      for (let k = 0; k < 3; k++) s.at[k] = wp[f * 3 + k];
      for (const [name, b] of [["heel", f], ["ball", f], ["tip", toe]] as const) {
        const v = cast[i][name];
        rotate(b, v[0] * p.size, v[1] * p.size, v[2] * p.size, tmp);
        for (let k = 0; k < 3; k++) s[name][k] = wp[b * 3 + k] + tmp[k];
      }
      s.floor = p.ground ? p.y + Math.max(-0.4, Math.min(0.4, p.ground(s.at[0], s.at[2]) - p.y)) : p.y;
    });
    const fall = settle(plant, under, dt, p.tread);
    if (fall > 1e-4) {
      for (let b = 0; b < BONES; b++) wp[b * 3 + 1] -= fall;
      for (const s of under) for (const q of [s.at, s.heel, s.ball, s.tip]) q[1] -= fall;
    }
    step(plant, under, p.x, p.z, p.yaw, p.size, dt, put);
    let need = 0;
    LIMBS.forEach(([t, c, f], i) => {
      const span = (a: number, b: number) => Math.hypot(wp[a * 3] - wp[b * 3], wp[a * 3 + 1] - wp[b * 3 + 1], wp[a * 3 + 2] - wp[b * 3 + 2]), l = (span(t, c) + span(c, f)) * 0.994, flat = Math.hypot(put[i].x - wp[t * 3], put[i].z - wp[t * 3 + 2]);
      need = Math.max(need, wp[t * 3 + 1] - put[i].y - Math.sqrt(Math.max(0.01, l * l - flat * flat)));
    });
    plant.dip = Math.min(0.12 * p.size, Math.max(need, plant.dip * Math.exp(-dt * 9)));
    if (plant.dip > 1e-4) for (let b = 0; b < BONES; b++) wp[b * 3 + 1] -= plant.dip;
    const [fx, fz] = [Math.sin(p.yaw) * 0.12, Math.cos(p.yaw) * 0.12];
    LIMBS.forEach(([t, c, f, toe], i) => {
      const { x, y, z, turn } = put[i];
      held.set(wq.subarray(f * 4, f * 4 + 4), 0);
      held.set(wq.subarray(toe * 4, toe * 4 + 4), 4);
      const [mx, my, mz] = [0, 1, 2].map((k) => wp[c * 3 + k] - (wp[t * 3 + k] + wp[f * 3 + k]) / 2), l = Math.hypot(mx, my, mz) || 1;
      ik(t, c, f, x, y, z, mx / l + fx, my / l, mz / l + fz, 1, p, 0.995);
      wq.set(held.subarray(0, 4), f * 4);
      wq.set(held.subarray(4), toe * 4);
      const [s, k] = [Math.sin(turn / 2), Math.cos(turn / 2)];
      spin(f, 0, s, 0, k);
      spin(toe, 0, s, 0, k);
      follow(toe, p);
    });
  };
  const still = { yaw: 0, size: 1, x: 0, y: 0, z: 0, seat: null, lean: 0, look: 0, nod: 0, bob: 0, kerb: 0, slump: 0, tilt: 0, up: 0, perch: null } as unknown as Pose;

  return {
    joints: wp,
    prime(cast: Cast) {
      still.cast = cast;
      sample(flat, 0, 1, null);
      chain(still, 0, 1);
      soles.set(wq);
    },
    solve(p: Pose, out: Float32Array, at: number) {
      const over = p.c ? p.cMix ?? 0 : 0, alone = over >= 1 && !p.turns;
      if (!alone) { const only = p.b && p.mix >= 1; if (!only) sample(p.a, p.pa, 1, null); if (p.b && p.mix > 0) sample(p.b, p.pb, p.mix, null); }
      if (over > 0) sample(p.c!, p.pc ?? 0, Math.min(1, over), null, p.turns ? 1 : p.whole ? 2 : 0);
      if (p.arms && p.armsMix > 0) {
        if (p.armsSide >= 0) sample(p.arms, p.pArms, p.armsMix, ARM_L);
        if (p.armsSide <= 0) sample(p.arms, p.pArms, p.armsMix, ARM_R);
      }
      const [sy, cy] = [Math.sin(p.yaw / 2), Math.cos(p.yaw / 2)];
      chain(p, sy, cy);
      const [fx, fz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const sit = (more: number) => {
        const { hip, feet } = p.perch!, back = p.perch!.back + more;
        const [lo, hi] = [B.spine * 3, B.neck * 3];
        const [ox, oy, oz] = [wp[hi] - wp[lo], wp[hi + 1] - wp[lo + 1], wp[hi + 2] - wp[lo + 2]];
        p.lean += back - Math.atan2(ox * fx + oz * fz, oy);
        const k = B.pelvis * 3;
        p.x += hip[0] - wp[k];
        p.bob += hip[1] - wp[k + 1];
        p.z += hip[2] - wp[k + 2];
        chain(p, sy, cy);
        [[B.thighL, B.calfL, B.footL, B.toeL], [B.thighR, B.calfR, B.footR, B.toeR]].forEach(([t, c, f, toe], i) => {
          const o = (i ? -1 : 1) * 0.12;
          ik(t, c, f, feet[i][0], feet[i][1], feet[i][2], fx * 0.6 + fz * o, 0.8, fz * 0.6 - fx * o, 1, p);
          for (const b of [f, toe]) mul(wq, b * 4, 0, sy, 0, cy, soles[b * 4], soles[b * 4 + 1], soles[b * 4 + 2], soles[b * 4 + 3]);
          follow(toe, p);
        });
      };
      if (p.perch) sit(0);
      if ((p.ground || p.sink) && !p.perch) {
        const sink = p.sink ?? 0;
        const [l, r] = [B.footL * 3, B.footR * 3], rise = [l, r].map((k) => (p.ground ? Math.max(-0.4, Math.min(0.4, p.ground(wp[k], wp[k + 2]) - p.y)) : 0)), drop = Math.min(0, ...rise);
        if (Math.max(...rise) > 0.015 || drop < -0.015 || sink > 0.004) {
          p.bob += drop - sink;
          chain(p, sy, cy);
          ([[B.thighL, B.calfL, B.footL, B.toeL], [B.thighR, B.calfR, B.footR, B.toeR]] as number[][]).forEach(([t, c, f, toe], i) => {
            ik(t, c, f, wp[f * 3], wp[f * 3 + 1] + rise[i] - drop + sink, wp[f * 3 + 2], fx, 0.2, fz, 1, p);
            follow(toe, p);
          });
        }
      }
      if (p.plant) { if (p.perch || p.seat !== null || p.kerb > 0) p.plant.fresh = true; else stand(p); }
      if (p.feet && !p.perch) tread(p);
      if (p.kerb > 0) {
        for (const s of [1, -1]) {
          const [t, c, f, toe] = s > 0 ? [B.thighL, B.calfL, B.footL, B.toeL] : [B.thighR, B.calfR, B.footR, B.toeR];
          const reach = p.kerb * p.size * (s > 0 ? 1 : 0.8 + p.knees);
          const wide = s * p.knees * p.size;
          ik(t, c, f, p.x + fx * reach + fz * wide, p.y - (p.drop ?? 0.13) + 0.085 * p.size, p.z + fz * reach - fx * wide, fx * 0.25 + fz * s * 0.16, 1, fz * 0.25 - fx * s * 0.16, 1, p);
          for (const b of [f, toe]) mul(wq, b * 4, 0, sy, 0, cy, soles[b * 4], soles[b * 4 + 1], soles[b * 4 + 2], soles[b * 4 + 3]);
          follow(toe, p);
        }
      }
      if (p.kerb > 0) for (const r of p.reach) {
        if (!r.knee || r.w < 0.01) continue;
        const k = (r.side > 0 ? B.calfL : B.calfR) * 3, h = (r.side > 0 ? B.thighL : B.thighR) * 3, back = 0.16;
        r.x = wp[k] + (wp[h] - wp[k]) * back;
        r.y = wp[k + 1] + (wp[h + 1] - wp[k + 1]) * back + 0.085 * p.size;
        r.z = wp[k + 2] + (wp[h + 2] - wp[k + 2]) * back;
      }
      const limbs = p.reach.filter((r) => r.w > 0.01).map((r) => ({ r, bones: r.side > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR], pole: [fz * r.side * 0.45 - fx * 0.35, -0.85, -fx * r.side * 0.45 - fz * 0.35] }));
      let short = 0;
      for (const { r, bones: [a, e, h] } of limbs) {
        if (!r.turn) continue;
        const span = (i: number, j: number) => Math.hypot(wp[i * 3] - wp[j * 3], wp[i * 3 + 1] - wp[j * 3 + 1], wp[i * 3 + 2] - wp[j * 3 + 2]), far = Math.hypot(r.x - wp[a * 3], r.y - wp[a * 3 + 1], r.z - wp[a * 3 + 2]) - r.hold![0] * p.size;
        short = Math.max(short, (far - (span(a, e) + span(e, h)) * 0.94) * r.w * r.turn);
      }
      if (short > 0.002) {
        const more = Math.min(0.5, short / 0.4);
        if (p.perch) sit(more);
        else { p.lean += more; chain(p, sy, cy); }
      }
      for (const { r, bones: [a, e, h], pole } of limbs) {
        const set = r.turn && r.bar && r.hold ? grasp(r, a, e, h, pole, p) : null, k = r.turn ?? 0, to = set ? [0, 1, 2].map((i) => [r.x, r.y, r.z][i] * (1 - k) + set.wrist[i] * k) : [r.x, r.y, r.z];
        ik(a, e, h, to[0], to[1], to[2], pole[0], pole[1], pole[2], r.w, p);
        if (set) twist(r, e, h, set.turn, r.w * k, p);
      }
      const ib = p.cast.bind;
      const s = p.size;
      for (let b = 0; b < BONES; b++) {
        const i = b * 4;
        const [x, y, z, w] = [wq[i], wq[i + 1], wq[i + 2], wq[i + 3]];
        const r0 = (1 - 2 * (y * y + z * z)) * s;
        const r1 = 2 * (x * y - z * w) * s;
        const r2 = 2 * (x * z + y * w) * s;
        const r3 = 2 * (x * y + z * w) * s;
        const r4 = (1 - 2 * (x * x + z * z)) * s;
        const r5 = 2 * (y * z - x * w) * s;
        const r6 = 2 * (x * z - y * w) * s;
        const r7 = 2 * (y * z + x * w) * s;
        const r8 = (1 - 2 * (x * x + y * y)) * s;
        const m = b * 16;
        const o = at + b * 12;
        for (let c = 0; c < 4; c++) {
          const [i0, i1, i2] = [ib[m + c * 4], ib[m + c * 4 + 1], ib[m + c * 4 + 2]];
          out[o + c] = r0 * i0 + r1 * i1 + r2 * i2;
          out[o + 4 + c] = r3 * i0 + r4 * i1 + r5 * i2;
          out[o + 8 + c] = r6 * i0 + r7 * i1 + r8 * i2;
        }
        out[o + 3] += wp[b * 3];
        out[o + 7] += wp[b * 3 + 1];
        out[o + 11] += wp[b * 3 + 2];
      }
    },
  };
}
