import { B, BONES } from "./rig";
import type { Cast, Mesh } from "./rig";

const [NOR, UV, EXTRA, LOAD] = [3, 6, 8, 12], NAP = LOAD + BONES, K = NAP + 4;
type Net = { rows: Float32Array; tag: Uint8Array; tris: number[] };
export type Fist = "open" | "half" | "grip" | "point";
export const FISTS: Fist[] = ["open", "half", "grip", "point"];
export const HOLD: Record<Fist, [number, number]> = { open: [0.075, 0.02], half: [0.088, 0.03], grip: [0.088, 0.033], point: [0.162, 0.014] };

const read = (m: Mesh): Net => {
  const s = new Int16Array(m.words.buffer), b = new Uint8Array(m.words.buffer), n = new Int8Array(m.words.buffer), u = new Uint16Array(m.words.buffer), nap = m.nap && new Int8Array(m.nap.buffer), rows = new Float32Array(m.verts * K), tag = new Uint8Array(m.verts);
  for (let i = 0; i < m.verts; i++) {
    const o = i * K, w = i * 14, c = i * 28;
    for (let k = 0; k < 3; k++) { rows[o + k] = s[w + k]; rows[o + NOR + k] = n[c + 8 + k] / 127; }
    tag[i] = Math.round(n[c + 11]);
    for (let k = 0; k < 2; k++) rows[o + UV + k] = u[w + 6 + k];
    for (let k = 0; k < 4; k++) { rows[o + EXTRA + k] = b[c + 24 + k]; rows[o + LOAD + b[c + 16 + k]] += b[c + 20 + k] / 255; if (nap) rows[o + NAP + k] = nap[i * 4 + k]; }
  }
  return { rows, tag, tris: Array.from(m.index) };
};
const write = (net: Net, sewn = false): Mesh => {
  const verts = net.tag.length, words = new Uint32Array(verts * 7), s = new Int16Array(words.buffer), b = new Uint8Array(words.buffer), n = new Int8Array(words.buffer), u = new Uint16Array(words.buffer), nap = new Int8Array(sewn ? verts * 4 : 0);
  for (let i = 0; i < verts; i++) {
    const o = i * K, w = i * 14, c = i * 28, r = net.rows;
    for (let k = 0; k < 3; k++) { s[w + k] = Math.round(r[o + k]); n[c + 8 + k] = Math.round(r[o + NOR + k] * 127); }
    n[c + 11] = net.tag[i];
    for (let k = 0; k < 2; k++) u[w + 6 + k] = Math.round(r[o + UV + k]);
    const best = Array.from({ length: BONES }, (_, j) => j).sort((x, y) => r[o + LOAD + y] - r[o + LOAD + x]).slice(0, 4), sum = best.reduce((t, j) => t + r[o + LOAD + j], 0) || 1;
    let left = 255;
    best.forEach((j, k) => { const v = k === 3 ? left : Math.min(left, Math.round((r[o + LOAD + j] / sum) * 255)); b[c + 16 + k] = j; b[c + 20 + k] = v; left -= v; });
    b[c + 20] += 0;
    for (let k = 0; k < 4; k++) b[c + 24 + k] = Math.round(r[o + EXTRA + k]);
    if (sewn) for (let k = 0; k < 4; k++) nap[i * 4 + k] = Math.round(r[o + NAP + k]);
  }
  return { verts, words, index: Uint32Array.from(net.tris), ...(sewn && { nap: new Uint32Array(nap.buffer) }) };
};
const part = (net: Net, keep: (a: number, b: number, c: number) => boolean): Net => {
  const map = new Map<number, number>(), tris: number[] = [];
  for (let i = 0; i < net.tris.length; i += 3) {
    const t = net.tris.slice(i, i + 3);
    if (!keep(t[0], t[1], t[2])) continue;
    for (const v of t) { if (!map.has(v)) map.set(v, map.size); tris.push(map.get(v)!); }
  }
  const rows = new Float32Array(map.size * K), tag = new Uint8Array(map.size);
  for (const [from, to] of map) { rows.set(net.rows.subarray(from * K, from * K + K), to * K); tag[to] = net.tag[from]; }
  return { rows, tag, tris };
};
const weld = (net: Net) => {
  const ids = new Map<string, number>(), of = new Uint32Array(net.tag.length);
  for (let i = 0; i < of.length; i++) {
    const key = `${net.rows[i * K]},${net.rows[i * K + 1]},${net.rows[i * K + 2]}`;
    if (!ids.has(key)) ids.set(key, ids.size);
    of[i] = ids.get(key)!;
  }
  return { of, count: ids.size };
};
const unit = (a: Float32Array | number[], o: number) => { const l = Math.hypot(a[o], a[o + 1], a[o + 2]) || 1; a[o] /= l; a[o + 1] /= l; a[o + 2] /= l; };
const finer = (net: Net): Net => {
  const { of, count } = weld(net), n = new Float32Array(count * 3), edges = new Map<number, number>(), mids = new Map<number, number>(), { rows, tris } = net, tag = [...net.tag], more: number[] = [], out: number[] = [];
  for (let i = 0; i < of.length; i++) for (let k = 0; k < 3; k++) n[of[i] * 3 + k] += rows[i * K + NOR + k];
  for (let i = 0; i < count; i++) unit(n, i * 3);
  const key = (a: number, b: number, m: number) => (a < b ? a * m + b : b * m + a);
  for (let i = 0; i < tris.length; i++) { const k = key(of[tris[i]], of[tris[i % 3 === 2 ? i - 2 : i + 1]], count); edges.set(k, (edges.get(k) ?? 0) + 1); }
  const mid = (a: number, b: number) => {
    const k = key(a, b, net.tag.length), had = mids.get(k);
    if (had !== undefined) return had;
    const id = tag.length, row = new Array<number>(K), [p, q] = [of[a] * 3, of[b] * 3];
    for (let c = 0; c < K; c++) row[c] = (rows[a * K + c] + rows[b * K + c]) / 2;
    if (edges.get(key(of[a], of[b], count)) === 2) {
      let [da, db] = [0, 0];
      for (let c = 0; c < 3; c++) { da += (row[c] - rows[a * K + c]) * n[p + c]; db += (row[c] - rows[b * K + c]) * n[q + c]; }
      for (let c = 0; c < 3; c++) row[c] -= 0.36 * (da * n[p + c] + db * n[q + c]);
    }
    unit(row, NOR);
    more.push(...row);
    tag.push(net.tag[a]);
    mids.set(k, id);
    return id;
  };
  for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]], [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)]; out.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const all = new Float32Array(rows.length + more.length);
  all.set(rows);
  all.set(more, rows.length);
  return { rows: all, tag: Uint8Array.from(tag), tris: out };
};

const UNIT = 2.2 / 32767, soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
type Bend = { root: number; mid: number; tip: number };
const CURL: Record<Fist, { fingers: Bend[]; thumb: number[] } | null> = {
  open: null,
  half: { fingers: [0, 1, 2, 3].map((i) => ({ root: 0.24 + i * 0.03, mid: 0.42, tip: 0.2 })), thumb: [0.28, 0.12, -0.12] },
  grip: { fingers: [0, 1, 2, 3].map((i) => ({ root: 0.76 + i * 0.03, mid: 1.24, tip: 0.72 })), thumb: [0.86, 0.42, -0.5] },
  point: { fingers: [{ root: 0.16, mid: -0.1, tip: -0.16 }, ...[0, 1, 2].map((i) => ({ root: 0.92 + i * 0.03, mid: 1.35, tip: 0.8 }))], thumb: [0.62, 0.5, -0.45] },
};

const shape = (net: Net, cast: Cast, side: 1 | -1) => {
  const { of, count } = weld(net), ib = cast.bind.subarray((side > 0 ? B.handL : B.handR) * 16), p = new Float32Array(count * 3), near: Set<number>[] = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < of.length; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => net.rows[i * K + k] * UNIT);
    for (let k = 0; k < 3; k++) p[of[i] * 3 + k] = (ib[k] * x + ib[4 + k] * y + ib[8 + k] * z + ib[12 + k]) * (k === 2 ? side : 1);
  }
  for (let i = 0; i < net.tris.length; i++) { const [a, b] = [of[net.tris[i]], of[net.tris[i % 3 === 2 ? i - 2 : i + 1]]]; near[a].add(b); near[b].add(a); }
  const group = (cut: number) => {
    const seen = new Uint8Array(count), list: number[][] = [];
    for (let s = 0; s < count; s++) {
      if (seen[s] || p[s * 3] < cut) continue;
      const own = [s]; seen[s] = 1;
      for (let i = 0; i < own.length; i++) for (const o of near[own[i]]) if (!seen[o] && p[o * 3] >= cut) { seen[o] = 1; own.push(o); }
      if (own.length > 8) list.push(own);
    }
    return list;
  };
  const far = (l: number[]) => l.reduce((m, v) => Math.max(m, p[v * 3]), 0), mean = (l: number[], k: number) => l.reduce((m, v) => m + p[v * 3 + k], 0) / (l.length || 1);
  const thumb = group(0.1).sort((a, b) => far(a) - far(b))[0], fingers = group(0.113).sort((a, b) => mean(a, 2) - mean(b, 2));
  if (fingers.length !== 4) throw new Error(`hand ${side}: ${fingers.length} fingers`);
  const own = new Int8Array(count).fill(-1), dist = new Float32Array(count).fill(9), lines = fingers.map((f) => mean(f, 2));
  fingers.forEach((f, i) => f.forEach((v) => (own[v] = i)));
  const tip = thumb.reduce((m, v) => (p[v * 3] > p[m * 3] ? v : m)), queue = [tip];
  dist[tip] = 0;
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i];
    for (const b of near[a]) {
      if (own[b] >= 0) continue;
      const d = dist[a] + Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
      if (d < dist[b] - 1e-6 && d < 0.09) { dist[b] = d; queue.push(b); }
    }
  }
  const joints = fingers.map((f, i) => {
    const end = far(f), line = lines[i], at = (x: number) => { const l: number[] = []; for (let v = 0; v < count; v++) if ((own[v] === i || (own[v] < 0 && dist[v] > 0.07 && Math.abs(p[v * 3 + 2] - line) < 0.011)) && Math.abs(p[v * 3] - x) < 0.008) l.push(v); return [x, mean(l, 1)]; };
    return { root: at([0.086, 0.088, 0.081, 0.073][i]), mid: at(end - [0.045, 0.048, 0.045, 0.036][i]), tip: at(end - [0.022, 0.024, 0.022, 0.018][i]) };
  });
  const band = (lo: number, hi: number, k: number) => { let [s, n] = [0, 0]; for (let v = 0; v < count; v++) if (dist[v] > lo && dist[v] < hi) { s += p[v * 3 + k]; n++; } return s / (n || 1); };
  const base = [0, 1, 2].map((k) => band(0.052, 0.066, k)), knuckle = [0, 1, 2].map((k) => band(0.024, 0.034, k));
  const spin = (q: number[], at: number[], a: number, u: 0 | 1 | 2, v: 0 | 1 | 2) => { const [c, s, x, y] = [Math.cos(a), Math.sin(a), q[u] - at[u], q[v] - at[v]]; q[u] = at[u] + x * c - y * s; q[v] = at[v] + x * s + y * c; };
  return (how: Fist): Net => {
    const curl = CURL[how], q = p.slice();
    if (curl) for (let v = 0; v < count; v++) {
      const at = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], x = at[0];
      let i = own[v];
      if (i < 0 && dist[v] > 0.07 && x > 0.06) i = lines.reduce((m, l, k) => (Math.abs(l - at[2]) < Math.abs(lines[m] - at[2]) ? k : m), 0);
      if (i >= 0) {
        const j = joints[i], b = curl.fingers[i];
        spin(at, j.tip, b.tip * soft(j.tip[0] - 0.007, j.tip[0] + 0.007, x), 0, 1);
        spin(at, j.mid, b.mid * soft(j.mid[0] - 0.009, j.mid[0] + 0.009, x), 0, 1);
        spin(at, j.root, b.root * soft(j.root[0] - 0.014, j.root[0] + 0.014, x), 0, 1);
      } else if (dist[v] < 0.08) {
        const [up, into, end] = curl.thumb, w = 1 - soft(0.042, 0.078, dist[v]);
        spin(at, knuckle, end * (1 - soft(0.02, 0.036, dist[v])), 0, 1);
        spin(at, base, up * w, 0, 1);
        spin(at, base, into * w, 1, 2);
      }
      q.set(at, v * 3);
    }
    const n = new Float32Array(count * 3), { tris } = net;
    for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = [of[tris[i]] * 3, of[tris[i + 1]] * 3, of[tris[i + 2]] * 3], e = [0, 1, 2].map((k) => q[b + k] - q[a + k]), f = [0, 1, 2].map((k) => q[c + k] - q[a + k]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) n[v + k] += m[k] * side;
    }
    const rows = net.rows.slice();
    for (let i = 0; i < of.length; i++) {
      const v = of[i] * 3, o = i * K, w = soft(-0.01, 0.03, p[v]);
      if (w <= 0) continue;
      const at = [q[v], q[v + 1], q[v + 2] * side], m = [n[v], n[v + 1], n[v + 2] * side], d = [at[0] - ib[12], at[1] - ib[13], at[2] - ib[14]];
      unit(m, 0);
      for (let k = 0; k < 3; k++) {
        if (curl) rows[o + k] = (ib[k * 4] * d[0] + ib[k * 4 + 1] * d[1] + ib[k * 4 + 2] * d[2]) / UNIT;
        rows[o + NOR + k] = rows[o + NOR + k] * (1 - w) + (ib[k * 4] * m[0] + ib[k * 4 + 1] * m[1] + ib[k * 4 + 2] * m[2]) * w;
      }
      unit(rows, o + NOR);
    }
    return { rows, tag: net.tag, tris };
  };
};

export const grasp = (mesh: Mesh, cast: Cast) => {
  const sewn = Boolean(mesh.nap), net = read(mesh), flesh = part(net, (a) => net.tag[a] === 0 || net.tag[a] > 4), skin = sewn ? flesh : finer(flesh), limb = (v: number, s: number) => { const o = v * K + LOAD, [a, f, h] = s > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR]; return skin.rows[o + a] + skin.rows[o + f] + skin.rows[o + h] > 0.6; };
  const arm = (s: number) => (a: number, b: number, c: number) => limb(a, s) && limb(b, s) && limb(c, s), [l, r] = [arm(1), arm(-1)];
  const hand = (s: 1 | -1) => { const own = part(skin, s > 0 ? l : r), make = shape(sewn ? own : finer(own), cast, s); return FISTS.map((f) => write(make(f), sewn)); };
  const high = (v: number) => { const o = v * K + LOAD; return [B.spine1, B.chest, B.neck, B.head, 7, 11, B.armL, B.armR].reduce((t, j) => t + skin.rows[o + j], 0) > 0.45; }, rest = (a: number, b: number, c: number) => !l(a, b, c) && !r(a, b, c), chest = (a: number, b: number, c: number) => high(a) && high(b) && high(c);
  return { body: write(part(skin, (a, b, c) => rest(a, b, c) && !chest(a, b, c)), sewn), chest: write(part(skin, (a, b, c) => rest(a, b, c) && chest(a, b, c)), sewn), head: write(part(net, (a) => net.tag[a] > 0 && net.tag[a] < 5), sewn), hands: [hand(1), hand(-1)] };
};
