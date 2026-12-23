import { lantern, turned, word } from "../inn/bits";
import { place, solid } from "../halls/parts";
import { dim, rgb, type Kit, type V2, type V3 } from "../shops/kit";
import { C, log, shade, shakes, stockade } from "./timber";

const NORTH: V2[] = [[-56.46, -177.7], [-54.62, -181.61], [-58.57, -183.38], [-60.3, -179.44]], SOUTH: V2[] = [[-63.01, -161.99], [-68.17, -162.1], [-68.05, -157.75], [-62.88, -157.9]];

const house = (k: Kit, plan: V2[], fine: boolean, doorOn: number) => {
  const p = turned(plan), D = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
  place(k, p[0], p[1], (W) => {
    k.outside = true;
    const r = 0.145, pen = (x0: number, x1: number, z0: number, z1: number, y0: number, n: number) => {
      k.box("wood", x0 + 0.06, x1 - 0.06, y0 - 0.02, y0 + n * r * 1.86 + 0.05, z0 + 0.06, z1 - 0.06, C.dark, { b: 0, skip: fine ? "" : "d" });
      const step = fine ? 1 : 2, R = fine ? r : r * 2;
      for (let i = 0; i < n; i += step) {
        const y = y0 + R + i * r * 1.86, o = 0.3 + k.rnd() * 0.12, seg = fine ? 8 : 5;
        for (const z of [z0, z1]) log(k, [x0 - o, y, z], [x1 + o, y, z], R, C.log, { seg });
        for (const x of [x0, x1]) log(k, [x, y + r * 0.93, z0 - o], [x, y + r * 0.93, z1 + o], R, C.log, { seg });
      }
      return y0 + n * r * 1.86;
    };
    const a = 0.45, top = pen(0, W, -D, 0, 0, 12);
    for (const x of [0.1, W * 0.5, W - 0.1]) log(k, [x, top + 0.12, -D - a - 0.35], [x, top + 0.12, a + 0.35], 0.15, C.old, { seg: 7 });
    k.box("floor", -a, W + a, top + 0.24, top + 0.32, -D - a, a, C.deck, { b: 0 });
    shade(k, -0.4, W + 0.4, top - 0.7, top + 0.25, -D - 0.4, 0.4, 0.5);
    const up = pen(-a, W + a, -D - a, a, top + 0.32, 9), e = a + 0.75, H = up + 2.1, m = 0.35, x0 = -e, x1 = W + e, z0 = -D - e, z1 = e, y = up + 0.08, cx = W / 2, cz = -D / 2;
    shade(k, -a - 0.2, W + a + 0.2, up - 0.6, up + 0.1, -D - a - 0.2, a + 0.2, 0.55);
    const A: V3 = [x0, y, z1], B: V3 = [x1, y, z1], F: V3 = [x1, y, z0], G: V3 = [x0, y, z0], tA: V3 = [cx - m, H, cz], tB: V3 = [cx + m, H, cz];
    shakes(k, A, B, tB, tA, fine); shakes(k, F, G, tA, tB, fine); shakes(k, B, F, tB, tB, fine); shakes(k, G, A, tA, tA, fine);
    k.quad("floor", G, F, B, A, dim(C.deck, 0.4));
    log(k, [cx - m - 0.15, H + 0.03, cz], [cx + m + 0.15, H + 0.03, cz], 0.1, C.old, { seg: 6 });
    if (!fine) return;
    for (const [q, w] of [[A, tA], [B, tB], [F, tB], [G, tA]] as V3[][]) log(k, [q[0], q[1] + 0.05, q[2]], [w[0], w[1] + 0.05, w[2]], 0.06, C.old, { seg: 5 });
    log(k, [cx, H, cz], [cx, H + 2.6, cz], 0.045, C.cut, { seg: 6 });
    k.grid("soft", 8, 3, (u, v) => [cx + 0.05 + u * 1.3, H + 1.75 + v * (0.62 - u * 0.4) + u * 0.18, cz + Math.sin(u * 5) * 0.07], rgb("#8f3226")); k.grid("soft", 8, 3, (u, v) => [cx + 0.05 + u * 1.3, H + 1.75 + (1 - v) * (0.62 - u * 0.4) + u * 0.18, cz + Math.sin(u * 5) * 0.07 - 0.004], rgb("#8f3226"));
    const shutter = (x: number, z: number, yaw: number, y0: number, w: number, h: number) => k.at(x, y0, z, yaw, () => {
      k.box("wood", -w / 2, w / 2, 0, h, 0, 0.19, C.night, { b: 0 });
      for (const s of [-1, 1]) { k.box("wood", s * (w / 2 + 0.06) - 0.06, s * (w / 2 + 0.06) + 0.06, -0.12, h + 0.12, 0, 0.24, C.old); k.box("floor", s * (w * 0.78 + 0.12) - w * 0.22, s * (w * 0.78 + 0.12) + w * 0.22, 0, h, 0.17, 0.215, C.raw); }
      k.box("wood", -w / 2, w / 2, h, h + 0.12, 0, 0.24, C.old); k.box("wood", -w / 2, w / 2, -0.12, 0, 0, 0.26, C.old);
    });
    const v = top + 1.25;
    for (const f of [0.27, 0.73]) { shutter(W * f, a, 0, v, 0.55, 0.7); shutter(W * f, -D - a, Math.PI, v, 0.55, 0.7); shutter(W + a, -D * f, Math.PI / 2, v, 0.55, 0.7); shutter(-a, -D * f, -Math.PI / 2, v, 0.55, 0.7); }
    const door = ([[W / 2, 0, 0], [W, -D / 2, Math.PI / 2], [W / 2, -D, Math.PI], [0, -D / 2, -Math.PI / 2]] as V3[])[doorOn];
    k.at(door[0], 0, door[1], door[2], () => { k.box("floor", -0.52, 0.52, 0.05, 2.1, 0, 0.18, C.raw); for (const s of [-1, 1]) k.box("wood", s * 0.6 - 0.09, s * 0.6 + 0.09, 0, 2.2, 0, 0.25, C.old); k.box("wood", -0.75, 0.75, 2.1, 2.3, 0, 0.27, C.old); for (const h of [0.45, 1.65]) k.box("iron", -0.5, 0.25, h, h + 0.06, 0.18, 0.2, C.black); k.lathe("iron", 0.38, 1.05, 0.2, [[0.03, -0.03], [0.045, 0], [0.03, 0.03]], 6, C.black); });
  });
  solid(k, [...p, p[0]]);
};

export const gate = (k: Kit, fine: boolean) => {
  house(k, NORTH, fine, 3); house(k, SOUTH, fine, 1);
  stockade(k, [[-57.2, -175.4], [-56.46, -177.7]], 3.5, fine); stockade(k, [[-57.4, -169.1], [-57.08, -165.71], [-63.01, -161.99]], 3.5, fine);
  stockade(k, [[-58.57, -183.38], [-62.04, -184.37], [-64.9, -183.38], [-66.27, -184.62]], 3.3, fine); stockade(k, [[-66.59, -157.79], [-65.85, -155.48], [-68.77, -155.33]], 2.4, fine);
  if (fine) stockade(k, [[-62.04, -184.37], [-56.36, -187.12], [-51.94, -187.45]], 2.4, fine);
  place(k, [-57.4, -169.2], [-57.2, -175.3], (L) => {
    k.outside = true;
    const seg = fine ? 12 : 6;
    for (const x of [0.15, L - 0.15]) { log(k, [x, -0.05, 0], [x, 6.2, 0], 0.34, C.log, { seg, tip: 0.6, ends: "", taper: 0.88 }); for (const z of [-0.62, 0.62]) log(k, [x, -0.05, z], [x, 4.0, z * 0.72], 0.17, C.old, { seg: fine ? 8 : 5, tip: 0.25, ends: "" }); }
    log(k, [-0.95, 4.32, 0], [L + 0.95, 4.32, 0], 0.23, C.log, { seg }); log(k, [-0.75, 5.42, 0], [L + 0.75, 5.42, 0], 0.19, C.log, { seg });
    for (const s of [0, 1]) { const x = s ? L - 0.15 : 0.15, d = s ? -1 : 1; log(k, [x + d * 0.1, 3.1, 0], [x + d * 1.15, 4.2, 0], 0.11, C.old, { seg: 7 }); }
    k.box("floor", 0.65, L - 0.65, 4.52, 5.26, -0.09, 0.09, rgb("#6b4a30"), { b: 0.02 });
    for (const s of [0, 1]) k.at(L / 2, 0, 0, s * Math.PI, () => {
      word(k, "FRONTIERLAND", "circus", fine ? 0.44 : 0.4, 0, 4.9, 0.09, 0.03, rgb("#f0d9a2"), { max: L - 1.7, keep: fine ? 0.02 : 0.07 });
      if (!fine) return;
      for (const y of [4.55, 5.2]) k.box("paint", -L / 2 + 0.72, L / 2 - 0.72, y, y + 0.025, 0.09, 0.1, C.gold, { b: 0 });
    });
    if (!fine) return;
    for (const x of [0.15, L - 0.15]) for (const y of [4.1, 4.2, 4.5, 5.3, 5.5]) k.tube("soft", Array.from({ length: 11 }, (_, i) => [x + Math.cos(i * 0.6283) * 0.35, y + Math.sin(i * 1.9) * 0.02, Math.sin(i * 0.6283) * 0.35] as V3), 0.022, 4, rgb("#b79a68"));
    for (const x of [1.35, L - 1.35]) lantern(k, x, 3.4, 0, 0.28);
    for (const s of [0, 1]) {
      const x = s ? L + 0.1 : -0.1;
      for (let i = 0; i < 9; i++) log(k, [x, 0.08, -0.55 - i * 0.27], [x, 3.3 + Math.sin(i * 0.35) * 0.35, -0.55 - i * 0.27], 0.13, C.log, { seg: 7, tip: 0.28 });
      const f = s ? -1 : 1; for (const y of [0.7, 2.6]) k.box("wood", Math.min(x + f * 0.1, x + f * 0.2), Math.max(x + f * 0.1, x + f * 0.2), y, y + 0.2, -2.85, -0.4, C.old); log(k, [x + f * 0.15, 0.8, -0.5], [x + f * 0.15, 2.65, -2.75], 0.07, C.old, { seg: 6 });
    }
    const w = (x: number, z: number): V2 => { const q = k.world(x, 0, z); return [q[0], q[2]]; };
    for (const x of [0.15, L - 0.15]) solid(k, [w(x, 0.8), w(x, -2.95)]);
  });
};
