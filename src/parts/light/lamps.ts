import * as T from "three";

import { BUILDINGS, HUB_LAMPS } from "../../core/castle-plan";
import { F_BUILDINGS, F_LAMPS } from "../../core/fantasy-plan";
import { hour } from "../../core/hour";
import { FACADE_EAST, FACADE_WEST, LAMPS, type P } from "../../core/plan";
import { T_BUILDINGS, T_LAMPS } from "../../core/tomorrow-plan";
import { W_BUILDINGS, W_LAMPS } from "../../core/west-plan";

export const GLOW = { x: -224, z: -472, w: 512, h: 512 };
const FLOOD: [number, number, number, number, [number, number, number]][] = [
  [-0.2, -247, 17, 26, [0.5, 0.42, 1.15]],
  [138, -112, 34, 30, [0.42, 0.62, 1]],
  [100, -262, 30, 40, [0.4, 0.56, 0.95]],
  [60, -172, 6, 14, [1, 0.62, 0.3]],
  [0, -30, 0.01, 1, [0, 0, 0]],
  [0, -30, 0.01, 1, [0, 0, 0]],
];

const along = (line: P[], step: number, out: number, put: (x: number, z: number) => void, shut = false) => {
  const all = shut ? [...line, line[0]] : line;
  let left = step / 2;
  for (let i = 0; i + 1 < all.length; i++) {
    const [ax, az] = all[i], [bx, bz] = all[i + 1], l = Math.hypot(bx - ax, bz - az);
    for (; left < l; left += step) { const t = left / l; put(ax + (bx - ax) * t + ((bz - az) / l) * out, az + (bz - az) * t - ((bx - ax) / l) * out); }
    left -= l;
  }
};
const wound = (p: P[]) => p.reduce((s, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * z; }, 0);

export const buildLamps = (low: boolean) => {
  const N = low ? 512 : 1024, cell = GLOW.w / N, sum = new Float32Array(N * N * 4);
  const put = (x: number, z: number, power: number, cool: number, reach: number, near = 9) => {
    const cx = (x - GLOW.x) / cell, cz = (z - GLOW.z) / cell, r = reach / cell;
    for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(N - 1, cz + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(N - 1, cx + r); i++) {
      const dx = (cx - i - 0.5) * cell, dz = (cz - j - 0.5) * cell, d2 = dx * dx + dz * dz, edge = 1 - d2 / (reach * reach);
      if (edge <= 0) continue;
      const k = power * (near / (near + d2)) ** 1.25 * edge * edge, o = (j * N + i) * 4;
      sum[o] += k; sum[o + 1] += k * dx; sum[o + 2] += k * dz; sum[o + 3] += k * cool;
    }
  };
  const seen: P[] = [];
  for (const [list, cool, power] of [[LAMPS, 0, 0.62], [HUB_LAMPS, 0, 0.85], [T_LAMPS, 0.75, 0.85], [F_LAMPS, 0, 0.75], [W_LAMPS, 0, 0.6]] as const) for (const [x, z] of list) {
    if (seen.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.6)) continue;
    seen.push([x, z]);
    if (list === HUB_LAMPS) put(x, z, power, cool, 30, 24);     // round the hub they stand far apart, and the paving between them must still be seen
    else put(x, z, power, cool, 20);
  }
  for (const [x, z, power, cool, reach] of [[0, -315, 1.1, 0, 16], [4.45, -346.55, 0.7, 0, 16], [63.1, -324.7, 0.8, 0, 14], [61, -172, 0.8, 0.2, 14], [92, -158, 0.6, 1, 15], [150, -166, 0.6, 0.7, 18], [195, -315, 0.7, 0.4, 20]]) put(x, z, power, cool, reach);
  for (let x = 58; x < 152; x += 11) put(x, -165, 0.42, 0.7, 14);
  along(FACADE_WEST, 1.5, -0.9, (x, z) => put(x, z, 0.1, 0, 7));
  along(FACADE_EAST, 1.5, 0.9, (x, z) => put(x, z, 0.1, 0, 7));
  for (const [list, cool, power] of [[BUILDINGS, 0, 0.07], [T_BUILDINGS, 0.8, 0.08], [F_BUILDINGS, 0, 0.08], [W_BUILDINGS, 0, 0.06]] as const) for (const { p } of list) {
    if (list !== BUILDINGS && p.some(([x, z]) => Math.abs(x) < 14 && z > -110)) continue;
    along(p, 2.4, wound(p) > 0 ? 1.2 : -1.2, (x, z) => put(x, z, power, cool, 9), true);
  }
  const data = new Uint16Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const o = i * 4, k = sum[o] || 1;
    data[o] = T.DataUtils.toHalfFloat(sum[o]);
    data[o + 1] = T.DataUtils.toHalfFloat(sum[o + 1] / k);
    data[o + 2] = T.DataUtils.toHalfFloat(sum[o + 2] / k);
    data[o + 3] = T.DataUtils.toHalfFloat(sum[o + 3] / k);
  }
  return { data, N };
};
export const glowMap = () => {
  const map = new T.DataTexture(new Uint16Array(4), 1, 1, T.RGBAFormat, T.HalfFloatType);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  let lit = false;
  FLOOD.forEach(([x, z, r, top, hue], i) => { hour.floodAt.set([x, z, r, top], i * 4); hour.floodHue.set([...hue, 0], i * 4); });
  const shared = Object.create(map, { isTexture: { value: false } }) as T.Texture;
  return {
    map, shared,
    light(low: boolean) {
      if (lit) return;
      lit = true;
      const { data, N } = buildLamps(low);
      shared.dispose();
      map.image = { data, width: N, height: N };
      map.needsUpdate = true;
    },
  };
};
