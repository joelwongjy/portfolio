import type { Shape, V } from "../orbit/kit";
import { type At, BRASS, gloss, HOLE, INK, ink, IRON, lamp, LEATHER, line, range, trumpet, tufted, wing, WOOD } from "./kit";

export const CAR = { base: 2, front: -1.05, rear: 0.95, r: 0.42, x: 0.62, half: 1.5, wide: 0.74, mid: -0.02, lock: 0.62, top: 5, pull: 1.5, eye: [-0.3, 1.8, 0.16] as V, from: 1.25, fromZ: 0.1 };
const RED = gloss("#8d1712"), CREAM = "#e8d7a4";

export const carriage = (s: Shape, at: At) => {
  s.coat(IRON);
  for (const e of [-1, 1]) {
    s.box(e * 0.34, 0.5, -0.05, 0.05, 0.07, 2.5, 0.01);
    for (const z of [CAR.front, CAR.rear]) {
      for (const k of [0, 1, 2]) s.tube(range(6).map((u): V => [e * 0.44, 0.45 - k * 0.016 - 0.06 * Math.sin(u * Math.PI) + 0.03, z - (0.36 - k * 0.08) + u * (0.72 - k * 0.16)]), 0.011, 6, 10);
    }
  }
  for (const z of [CAR.front, CAR.rear]) s.tube([[-CAR.x, CAR.r, z], [CAR.x, CAR.r, z]], 0.026, 10);
  s.tube([[-0.5, 0.36, CAR.front + 0.16], [0.5, 0.36, CAR.front + 0.16]], 0.011, 8);

  s.coat(WOOD).box(0, 0.655, -0.12, 0.98, 0.04, 1.15);
  s.coat(IRON);
  for (const x of range(8, -0.42, 0.42)) s.box(x, 0.678, -0.33, 0.03, 0.008, 0.62);
  s.coat(RED);
  s.box(0, 0.62, -0.1, 1.04, 0.1, 1.3, 0.02);
  for (const e of [-1, 1]) {
    s.sheet(range(14, -0.02, 0.5), range(6), (z, v) => { const t = (z + 0.02) / 0.52; return [e * (0.52 + 0.035 * Math.sin(v * Math.PI * 0.8)), 0.6 + v * (0.42 + 0.26 * t * t * (3 - 2 * t)), z]; }, { flip: e > 0 });
    s.sheet(range(14, -0.02, 0.5), range(1), (z, v) => { const t = (z + 0.02) / 0.52; return [e * 0.49, 0.6 + v * (0.42 + 0.26 * t * t * (3 - 2 * t)), z]; }, { flip: e < 0 });
    s.sheet(range(14, 0.66, 1.3), range(6), (z, v) => { const t = (z - 0.66) / 0.64; return [e * (0.52 + 0.035 * Math.sin(v * Math.PI * 0.8)), 0.6 + v * (0.4 + 0.32 * t * t * (3 - 2 * t)), z]; }, { flip: e > 0 });
    s.sheet(range(14, 0.66, 1.3), range(1), (z, v) => { const t = (z - 0.66) / 0.64; return [e * 0.49, 0.6 + v * (0.4 + 0.32 * t * t * (3 - 2 * t)), z]; }, { flip: e < 0 });
    s.box(e * 0.505, 0.69, 0.58, 0.05, 0.18, 0.2, 0.01);
  }
  s.box(0, 0.8, 0.2, 0.98, 0.3, 0.5, 0.01);
  s.box(0, 1.1, 0.5, 1.04, 0.34, 0.05, 0.015);
  s.box(0, 0.8, 1.0, 0.98, 0.3, 0.56, 0.01);
  s.box(0, 1.06, 1.31, 1.08, 0.72, 0.05, 0.02);
  s.box(0, 0.62, 0.98, 1.02, 0.1, 0.7, 0.02);
  s.coat({ ...BRASS, rough: 0.28 });
  for (const e of [-1, 1]) {
    s.tube([[e * 0.52, 1.02, -0.02], [e * 0.52, 1.1, 0.16], [e * 0.52, 1.24, 0.34], [e * 0.52, 1.29, 0.52]], 0.011, 8, 14);
    s.tube([[e * 0.52, 1.0, 0.66], [e * 0.52, 1.1, 0.88], [e * 0.52, 1.28, 1.12], [e * 0.52, 1.43, 1.32]], 0.011, 8, 14);
  }
  s.tube([[-0.52, 1.29, 0.52], [0.52, 1.29, 0.52]], 0.011, 8);
  s.tube([[-0.54, 1.43, 1.33], [0.54, 1.43, 1.33]], 0.013, 8);
  s.coat(LEATHER);
  s.box(0, 0.98, 0.2, 0.95, 0.1, 0.48, 0.03);
  s.box(0, 0.98, 1.01, 0.95, 0.1, 0.5, 0.03);
  tufted(s, 0, 1.02, 0.2, 0.94, 0.47, -Math.PI / 2, 0, 6, 3, 0.03);
  tufted(s, 0, 1.02, 1.01, 0.94, 0.49, -Math.PI / 2, 0, 6, 3, 0.03);
  tufted(s, 0, 1.17, 0.46, 0.94, 0.3, 0.12, Math.PI, 6, 2);
  tufted(s, 0, 1.2, 1.26, 0.96, 0.4, 0.12, Math.PI, 6, 3);

  const hood = (z: number) => range(16, 0, Math.PI).map((a): V => [Math.cos(a) * 0.36 * (0.86 + 0.14 * Math.min(1, Math.abs(Math.sin(a)) * 3)), 0.72 + Math.sin(a) ** 0.6 * 0.42, z]);
  const [h0, h1] = [hood(-1.36), hood(-0.76)];
  s.coat(RED).sheet(range(16).map((u) => Math.round(u * 16)), [0, 1], (u, v) => (v ? h1[u] : h0[u]));
  for (const e of [-1, 1]) { s.box(e * 0.33, 0.64, -1.06, 0.05, 0.2, 0.6, 0.01); s.coat(HOLE); for (const z of range(7, -1.27, -0.88)) s.box(e * 0.361, 0.86, z, 0.008, 0.15, 0.02); s.coat(RED); }
  s.coat(BRASS);
  for (const h of [h0, h1]) s.tube(h, 0.013, 8, 28);
  s.tube([[0, 1.145, -1.36], [0, 1.145, -0.76]], 0.009, 8);
  s.sheet(range(16).map((u) => Math.round(u * 16)), [0, 1], (u, v) => { const [x, y] = h0[u]; return [x * (1.03 - 0.17 * v), 0.72 + (y - 0.72) * (1.03 - 0.12 * v), -1.41]; });
  s.sheet(range(16).map((u) => Math.round(u * 16)), [0, 1], (u, v) => { const [x, y] = h0[u]; return [x * 1.03, 0.72 + (y - 0.72) * 1.03, -1.41 + v * 0.06]; }, { flip: true });
  s.box(0, 0.655, -1.385, 0.74, 0.14, 0.055, 0.012);
  s.turn([[0.042, 0], [0.042, 0.03], [0.05, 0.034], [0.05, 0.05], [0.02, 0.07], [0, 0.072]], [0, 1.15, -1.385], 18);
  s.coat(HOLE).box(0, 0.85, -1.39, 0.6, 0.26, 0.03);
  s.box(0, 0.92, -1.39, 0.44, 0.3, 0.03);
  s.coat({ ...BRASS, rough: 0.4, grime: 0.5 });
  for (const x of range(22, -0.29, 0.29)) s.box(x, 0.89, -1.407, 0.006, 0.36 - Math.max(0, Math.abs(x) - 0.2) * 1.2, 0.006);
  s.coat(ink("#8d1712")).print(at.crest, [0, 0.655, -1.416], 0.09, 0.09, Math.PI);

  s.coat(WOOD).box(0, 0.98, -0.73, 1.0, 0.6, 0.035, 0.012);
  s.coat(BRASS);
  s.tube([[-0.5, 1.285, -0.73], [0.5, 1.285, -0.73]], 0.014, 8);
  s.coat(BRASS).put(0.14, 1.14, -0.71, 0, () => s.turn([[0.066, 0], [0.066, 0.02], [0.058, 0.026], [0.056, 0.018]], [0, 0, 0], 28), Math.PI / 2);
  s.coat(INK).put(0.14, 1.14, -0.708, 0, () => s.disc(at.gauge, 0.058, 0.014, 28), Math.PI / 2);
  s.print(at.quadrant, [0.0, 1.0, -0.71], 0.12, 0.074);

  s.coat(BRASS).tube([[-0.3, 1.32, -0.36], [-0.3, 0.98, -0.66], [-0.3, 0.7, -0.9]], 0.017, 12);
  s.coat(BRASS).box(-0.008, 0.695, -0.2, 0.07, 0.03, 0.2, 0.006);
  trumpet(s, [-0.6, 1.24, -0.52]);
  s.tube([[-0.6, 1.24, -0.52], [-0.56, 1.1, -0.7], [-0.49, 1.06, -0.73]], 0.009, 8);

  for (const e of [-1, 1]) {
    lamp(s, [e * 0.44, 1.02, -1.2], 1.05);
    s.coat(BRASS).tube([[e * 0.44, 0.8, -1.11], [e * 0.4, 0.62, -1.11], [e * 0.34, 0.56, -1.11]], 0.012, 8);
    s.put(e * 0.56, 1.16, -0.68, 0, () => { s.box(0, 0, 0, 0.09, 0.13, 0.09, 0.008); s.turn([[0.05, 0.065], [0.03, 0.09], [0.018, 0.1], [0.018, 0.125], [0, 0.13]], [0, 0, 0], 14); });
    s.coat({ c: "#f1e4ba", rough: 0.15, vary: 0, grime: 0.1 }).box(e * 0.56, 1.16, -0.728, 0.06, 0.09, 0.01);
    wing(s, e * 0.63, CAR.r, CAR.front, 0.5, 0.25, 2.55, 0.2, RED);
    wing(s, e * 0.63, CAR.r, CAR.rear, 0.5, 0.6, 2.85, 0.2, RED);
    s.coat(RED).box(e * 0.63, 0.43, -0.04, 0.2, 0.022, 0.98, 0.006);
    s.coat(IRON).box(e * 0.63, 0.443, -0.04, 0.16, 0.008, 0.9);
    s.coat(gloss(CREAM));
    line(s, [[e * 0.559, 0.68, 0.04], [e * 0.559, 0.68, 0.46]], 0.003);
    line(s, [[e * 0.559, 0.68, 0.72], [e * 0.559, 0.68, 1.26]], 0.003);
    s.coat(ink("#8d1712")).print(at.crest, [e * 0.566, 0.86, 1.08], 0.18, 0.18, (e * Math.PI) / 2);
    s.coat(BRASS).put(e * 0.4, 0.78, 1.36, 0, () => s.turn([[0.04, 0], [0.04, 0.03], [0.03, 0.034]], [0, 0, 0], 14), Math.PI / 2);
    s.coat({ c: "#9d120d", rough: 0.2, vary: 0, grime: 0 }).put(e * 0.4, 0.78, 1.39, 0, () => s.turn([[0.032, 0], [0.02, 0.012], [0, 0.015]], [0, 0, 0], 14), Math.PI / 2);
  }
  s.coat(INK).print(at.plate, [0, 0.62, 1.345], 0.26, 0.117);
};
